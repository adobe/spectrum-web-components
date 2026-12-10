/**
 * Copyright 2026 Adobe. All rights reserved.
 * This file is licensed to you under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License. You may obtain a copy
 * of the License at http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software distributed under
 * the License is distributed on an "AS IS" BASIS, WITHOUT WARRANTIES OR REPRESENTATIONS
 * OF ANY KIND, either express or implied. See the License for the specific language
 * governing permissions and limitations under the License.
 */

/**
 * Compares gen2 elements with their gen1 counterparts through both Custom
 * Elements Manifests, and checks gen1 deprecations.
 *
 * Rules:
 * - `default-changed`: an attribute of `swc-x` has a different default than
 *   the same attribute of `sp-x`. A migration must not change a default
 *   silently (#6905 changed the avatar size for 7 months).
 * - `default-removed`: `sp-x` has a default for an attribute that `swc-x`
 *   declares without one.
 * - `deprecation-without-warning`: a gen1 member marked `@deprecated` has
 *   no `window.__swc.warn(…)` call with `level: 'deprecation'` that names it.
 *
 * Intended differences go in `gen1-parity.allowlist.json` with a reason;
 * document a changed default in the component's migration guide first. An
 * entry that no longer matches fails, so the list only shrinks.
 *
 * Usage:
 *   node scripts/check-gen1-parity.js
 */

import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

import {
  loadGen1Manifest,
  loadGen2Manifest,
  REPO_ROOT,
  resolvedElementsByTag,
  SWC_DIR,
} from './manifest.js';

export const ALLOWLIST = path.join(
  SWC_DIR,
  'scripts/gen1-parity.allowlist.json'
);

/** A manifest default without its quotes, so `'m'` and `m` compare equal. */
const normalize = (value) =>
  value === undefined
    ? undefined
    : String(value)
        .trim()
        .replace(/^(['"`])(.*)\1$/, '$2');

const LITERAL = /^(?:(['"`]).*\1|-?\d+(?:\.\d+)?|true|false|null)$/;

const attributeDefault = (declaration, name) => {
  const attribute = (declaration.attributes ?? []).find(
    (entry) => entry.name === name
  );
  if (!attribute) {
    return { declared: false };
  }
  const fieldName = attribute.fieldName ?? name;
  const fieldDefault = (fieldNameToFind) =>
    (declaration.members ?? []).find(
      (member) => member.kind === 'field' && member.name === fieldNameToFind
    )?.default;
  // A getter/setter pair such as gen1 `progress` keeps its default in a
  // backing field (`_progress`), which the analyzer records on its own. Only
  // a literal counts: an expression such as `defaultSize` can't be compared.
  const backing = fieldDefault(`_${fieldName}`);
  return {
    declared: true,
    value: normalize(
      attribute.default ??
        fieldDefault(fieldName) ??
        (LITERAL.test(String(backing).trim()) ? backing : undefined)
    ),
  };
};

/**
 * Compares the attribute defaults of each gen2 element with its gen1
 * counterpart.
 *
 * @param {Map<string, object>} gen2 gen2 declarations by tag, with inherited API.
 * @param {Map<string, object>} gen1 gen1 declarations by tag, with inherited API.
 * @returns {{ rule: string, element: string, name: string, message: string }[]}
 *   The findings.
 */
export function compareDefaults(gen2, gen1) {
  const findings = [];
  for (const [tagName, declaration] of gen2) {
    const counterpart = gen1.get(tagName.replace(/^swc-/, 'sp-'));
    if (!counterpart) {
      continue;
    }
    const names = new Set(
      (declaration.attributes ?? []).map((attribute) => attribute.name)
    );
    for (const name of [...names].sort()) {
      const before = attributeDefault(counterpart, name);
      const after = attributeDefault(declaration, name);
      if (!before.declared || before.value === undefined) {
        continue;
      }
      if (after.value === undefined) {
        findings.push({
          rule: 'default-removed',
          element: tagName,
          name,
          message: `<${counterpart.tagName}> ${name} defaults to ${before.value}, but <${tagName}> ${name} has no default.`,
        });
      } else if (after.value !== before.value) {
        findings.push({
          rule: 'default-changed',
          element: tagName,
          name,
          message: `<${tagName}> ${name} defaults to ${after.value}, but <${counterpart.tagName}> defaulted to ${before.value}.`,
        });
      }
    }
  }
  return findings;
}

/**
 * Each `__swc.warn(…)` call, and the call with the 700 characters before it,
 * where the condition that names the member usually is.
 */
const warnCalls = (source) => {
  const calls = [];
  for (const match of source.matchAll(/__swc\.warn\(/g)) {
    let index = match.index + match[0].length;
    for (let depth = 1; index < source.length && depth > 0; index += 1) {
      depth += source[index] === '(' ? 1 : source[index] === ')' ? -1 : 0;
    }
    calls.push({
      call: source.slice(match.index, index),
      context: source.slice(Math.max(0, match.index - 700), index),
    });
  }
  return calls;
};

/**
 * Finds gen1 members marked `@deprecated` that no deprecation warning
 * names.
 *
 * @param {object} manifest The gen1 manifest.
 * @param {(modulePath: string) => string | undefined} readSource Returns the
 *   TypeScript source of a manifest module, if it exists.
 * @returns {{ rule: string, element: string, name: string, message: string }[]}
 *   The findings.
 */
export function checkDeprecations(manifest, readSource) {
  const findings = [];
  for (const module of manifest.modules ?? []) {
    if (!module.path.startsWith('packages/')) {
      continue;
    }
    const source = readSource(module.path);
    if (!source) {
      continue;
    }
    const deprecationWarnings = warnCalls(source)
      .filter(({ call }) => /['"]deprecation['"]/.test(call))
      .map(({ context }) => context);
    for (const declaration of module.declarations ?? []) {
      if (declaration.kind !== 'class') {
        continue;
      }
      const seen = new Set();
      for (const entry of [
        ...(declaration.members ?? []),
        ...(declaration.attributes ?? []),
      ]) {
        const name = entry.fieldName ?? entry.name;
        if (
          entry.deprecated === undefined ||
          entry.inheritedFrom ||
          seen.has(name)
        ) {
          continue;
        }
        seen.add(name);
        const names = [entry.name, entry.attribute, entry.fieldName].filter(
          Boolean
        );
        if (
          !deprecationWarnings.some((call) =>
            names.some((candidate) => call.includes(candidate))
          )
        ) {
          findings.push({
            rule: 'deprecation-without-warning',
            element: declaration.name,
            name,
            message: `${module.path.replace(/\.js$/, '.ts')}: ${declaration.name}.${name} is @deprecated, but no window.__swc.warn(…, { level: 'deprecation' }) names it.`,
          });
        }
      }
    }
  }
  return findings;
}

/** Drops allowlisted findings and reports entries that match nothing. */
export function applyAllowlist(findings, allowlist) {
  const key = (item) => `${item.rule}|${item.element}|${item.name}`;
  const allowed = new Map(allowlist.map((item) => [key(item), item]));
  const used = new Set();
  const remaining = findings.filter((finding) => {
    if (!allowed.has(key(finding))) {
      return true;
    }
    used.add(key(finding));
    return false;
  });
  for (const item of allowlist) {
    if (!used.has(key(item))) {
      remaining.push({
        ...item,
        rule: 'stale-allowlist',
        message: `The allowlist entry ${key(item)} matches nothing. Remove it.`,
      });
    }
  }
  return remaining;
}

function main() {
  const gen1Manifest = loadGen1Manifest();
  const gen2 = resolvedElementsByTag(loadGen2Manifest());
  const gen1 = resolvedElementsByTag(gen1Manifest);
  const readSource = (modulePath) => {
    const file = path.join(
      REPO_ROOT,
      '1st-gen',
      modulePath.replace(/\.js$/, '.ts')
    );
    return existsSync(file) ? readFileSync(file, 'utf8') : undefined;
  };

  const findings = applyAllowlist(
    [
      ...compareDefaults(gen2, gen1),
      ...checkDeprecations(gen1Manifest, readSource),
    ],
    JSON.parse(readFileSync(ALLOWLIST, 'utf8'))
  );
  if (findings.length === 0) {
    console.log(
      'gen2 defaults match gen1, and every gen1 deprecation warns, apart from the reviewed allowlist.'
    );
    return;
  }
  for (const finding of findings) {
    console.error(`${finding.message}  [${finding.rule}]`);
  }
  console.error(
    `\n${findings.length} problem(s). For an intended difference, document it in the migration guide and add { rule, element, name, reason } to gen2/packages/swc/scripts/gen1-parity.allowlist.json.`
  );
  process.exitCode = 1;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main();
}
