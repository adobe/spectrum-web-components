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
 * Checks that the API names that gen2 docs pages and migration guides claim
 * exist in the Custom Elements Manifest: the gen2 manifest for `swc-*`
 * elements, and the gen1 manifest for `sp-*` elements, such as the
 * "Before" snippets of a migration guide.
 *
 * What it checks, in every `*.mdx` under `components/` and `patterns/`:
 * - `unknown-tag`: an `<swc-*>` or `<sp-*>` tag, in a snippet or in prose,
 *   that no manifest defines.
 * - `unknown-attribute`: an attribute on such a tag that the element doesn't
 *   declare and that isn't a global HTML attribute.
 * - `unknown-slot`: a `slot="…"` on a direct child of such a tag that the
 *   element doesn't declare.
 * - `unknown-api`: a backticked name next to the word attribute, property,
 *   slot, event, or part that none of the page's elements declares (their
 *   gen1 counterparts count in a migration guide).
 * - `unknown-custom-property`: a backticked `--swc-*` property that no
 *   element documents and that isn't a token or global hook.
 * - `unknown-import`: an `@adobe/spectrum-wc*` or `@spectrum-web-components/*`
 *   import, in a snippet or backticks, that the package's `exports` (or, for
 *   gen1, its sources) can't resolve.
 *
 * Reviewed exceptions live in `docs-claims.allowlist.json`, one entry per
 * file and claim, each with a reason.
 *
 * Usage:
 *   node scripts/check-docs-claims.js
 */

import { globSync } from 'glob';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

import { customPropertyUsage, RUNTIME_PROPERTIES } from './check-cssprops.js';
import {
  loadGen1Manifest,
  loadGen2Manifest,
  REPO_ROOT,
  resolvedElementsByTag,
  SWC_DIR,
} from './manifest.js';

export const ALLOWLIST = path.join(
  SWC_DIR,
  'scripts/docs-claims.allowlist.json'
);

/** Attributes every HTML element accepts. */
const GLOBAL_ATTRIBUTES = new Set([
  'accesskey',
  'autofocus',
  'class',
  'contenteditable',
  'dir',
  'draggable',
  'hidden',
  'id',
  'inert',
  'is',
  'lang',
  'part',
  'popover',
  'role',
  'slot',
  'spellcheck',
  'style',
  'tabindex',
  'title',
  'translate',
]);

/** DOM events that every element can dispatch, so docs may name them. */
const NATIVE_EVENTS = new Set([
  'beforeinput',
  'blur',
  'change',
  'click',
  'error',
  'focus',
  'focusin',
  'focusout',
  'input',
  'keydown',
  'keyup',
  'load',
  'pointerdown',
  'pointerup',
  'slotchange',
  'submit',
  'toggle',
]);

const isGlobalAttribute = (name) =>
  GLOBAL_ATTRIBUTES.has(name) ||
  name.startsWith('aria-') ||
  name.startsWith('data-') ||
  name.startsWith('on');

/**
 * The API that one manifest declares for each element.
 *
 * @param {object} manifest A parsed Custom Elements Manifest.
 * @returns {Map<string, { attributes: Set<string>, properties: Set<string>,
 *   slots: Set<string>, events: Set<string>, parts: Set<string>,
 *   cssProperties: Set<string>, module: string }>} Tag name -> API.
 */
export function elementApis(manifest) {
  const apis = new Map();
  for (const [tagName, declaration] of resolvedElementsByTag(manifest)) {
    const names = (entries) =>
      new Set((entries ?? []).map((entry) => entry.name ?? ''));
    apis.set(tagName, {
      module: declaration.modulePath,
      attributes: names(declaration.attributes),
      properties: names(
        (declaration.members ?? []).filter((member) => member.kind === 'field')
      ),
      slots: names(declaration.slots),
      events: names(declaration.events),
      parts: names(declaration.cssParts),
      cssProperties: names(declaration.cssProperties),
    });
  }
  return apis;
}

/**
 * Resolves a package subpath through an `exports` map the way Node does: an
 * exact key first, then the `*` pattern with the longest prefix.
 *
 * @param {object} exportsMap The package's `exports`.
 * @param {string} subpath For example `./components/badge/swc-badge.js`.
 * @returns {string | undefined} The target, such as `./dist/….js`.
 */
export function resolveExport(exportsMap, subpath) {
  const target = (entry) =>
    typeof entry === 'string'
      ? entry
      : (entry?.import ?? entry?.default ?? entry?.types);
  if (exportsMap[subpath]) {
    return target(exportsMap[subpath]);
  }
  const [key, match] =
    Object.keys(exportsMap)
      .filter((pattern) => pattern.includes('*'))
      .map((pattern) => {
        const [prefix, suffix] = pattern.split('*');
        return subpath.startsWith(prefix) &&
          subpath.endsWith(suffix) &&
          subpath.length >= prefix.length + suffix.length
          ? [
              pattern,
              subpath.slice(prefix.length, subpath.length - suffix.length),
            ]
          : undefined;
      })
      .filter(Boolean)
      .sort(
        ([a], [b]) => b.indexOf('*') - a.indexOf('*') || b.length - a.length
      )[0] ?? [];
  return key ? target(exportsMap[key])?.replaceAll('*', match) : undefined;
}

/**
 * Returns a function that tells whether a docs import specifier resolves to a
 * file that the build ships: through `exports` for the gen2 packages, mapped
 * back from `dist/` to its source, and to a source file for gen1.
 *
 * @param {string} repoRoot The repository root.
 * @returns {(specifier: string) => boolean} The resolver.
 */
export function createImportResolver(repoRoot) {
  const gen2Packages = {
    '@adobe/spectrum-wc': 'gen2/packages/swc',
    '@adobe/spectrum-wc-core': 'gen2/packages/core',
    '@adobe/spectrum-wc-icons': 'gen2/packages/icons',
  };
  const exists = (...parts) => existsSync(path.join(repoRoot, ...parts));
  const sourceExists = (dir, target) => {
    const built = target.replace(/^\.\/dist\//, '');
    if (/^(index\.js|custom-elements\.json)$/.test(built)) {
      return true;
    }
    if (built.endsWith('.css')) {
      // Stylesheets build flat into dist/, so a target in a subfolder of
      // dist/ never ships.
      return (
        !built.includes('/') &&
        globSync(`stylesheets/**/${path.basename(built)}`, {
          cwd: path.join(repoRoot, dir),
          ignore: ['stylesheets/_lit-styles/**'],
        }).length > 0
      );
    }
    const source = built.replace(/\.js$/, '.ts');
    return exists(dir, source) || exists(dir, 'src', source);
  };
  return (specifier) => {
    const gen2 = specifier.match(
      /^(@adobe\/spectrum-wc(?:-core|-icons)?)(\/.*)?$/
    );
    if (gen2) {
      const dir = gen2Packages[gen2[1]];
      const { exports: exportsMap } = JSON.parse(
        readFileSync(path.join(repoRoot, dir, 'package.json'), 'utf8')
      );
      const target = resolveExport(exportsMap, `.${gen2[2] ?? ''}`);
      return Boolean(target) && sourceExists(dir, target);
    }
    const gen1 = specifier.match(/^@spectrum-web-components\/([^/]*)(\/.*)?$/);
    if (gen1) {
      const [, name, rest = ''] = gen1;
      const dir = ['packages', 'tools']
        .map((root) => path.join('1st-gen', root, name))
        .find((candidate) => name && exists(candidate));
      if (!dir) {
        return false;
      }
      return (
        !rest || exists(dir, rest) || exists(dir, rest.replace(/\.js$/, '.ts'))
      );
    }
    return true;
  };
}

const IMPORT =
  /(?:\bfrom\s+|\bimport\s*\(?\s*)['"]((?:@adobe\/spectrum-wc|@spectrum-web-components)[^'"]*)['"]/g;
const GEN2_PACKAGE_NAME = /^@adobe\/spectrum-wc(?:-core|-icons)?$/;
const PACKAGE_SPECIFIER =
  /^(?:@adobe\/spectrum-wc(?:-core|-icons)?|@spectrum-web-components\/[^\s]*)(?:\/[^\s]*)?$/;

const lineOf = (text, index) => text.slice(0, index).split('\n').length;

const TAG = /<(\/?)((?:swc|sp)-[a-z0-9-]+)((?:\s+[^<>]*?)?)\s*(\/?)>/g;
const ATTRIBUTE =
  /([:@.?]?[A-Za-z_][\w:.-]*)(?:\s*=\s*("[^"]*"|'[^']*'|\$\{[^}]*\}|[^\s"'>]+))?/g;
const FENCE = /^(`{3,})[^\n]*\n([\s\S]*?)^\1\s*$/gm;
const INLINE_CODE = /`([^`\n]+)`|<code>\{?['"]?([^<'"}]+)['"]?\}?<\/code>/g;
const KIND_WORDS = '(attributes?|properties|property|slots?|events?|parts?)';
const AFTER = new RegExp(`^\\s+${KIND_WORDS}\\b`, 'i');
// "has no `size` attribute" denies the claim instead of making it.
const NEGATION = /\b(?:no|not|without|never)\s+(?:an?\s+|the\s+)?$/i;
const BEFORE = new RegExp(`\\b${KIND_WORDS}\\s+$`, 'i');

// Stands in for a `${...}` binding, whose value is unknown.
const DYNAMIC = '\u0001';

/**
 * Replaces each Lit `${…}` expression, including nested template literals,
 * with the `DYNAMIC` marker, so attribute parsing sees one value per binding
 * and the slot check can skip values it can't know.
 */
const stripExpressions = (text) => {
  let result = '';
  let depth = 0;
  for (let index = 0; index < text.length; index += 1) {
    if (text.startsWith('${', index)) {
      if (depth === 0) {
        // An unquoted binding (`slot=${x}`) becomes a quoted value.
        result += /=\s*$/.test(result) ? `"${DYNAMIC}"` : DYNAMIC;
      }
      depth += 1;
      index += 1;
      continue;
    }
    if (depth > 0) {
      if (text[index] === '{') {
        depth += 1;
      } else if (text[index] === '}') {
        depth -= 1;
      }
      continue;
    }
    result += text[index];
  }
  return result;
};

const kindOf = (word) => {
  const lower = word.toLowerCase();
  if (lower.startsWith('attribute') || lower.startsWith('propert')) {
    return 'member';
  }
  if (lower.startsWith('slot')) {
    return 'slot';
  }
  if (lower.startsWith('event')) {
    return 'event';
  }
  return 'part';
};

/**
 * Checks one docs page.
 *
 * @param {object} input The page and the manifests to check it against.
 * @param {string} input.file The page path, for findings and the allowlist.
 * @param {string} input.text The page source.
 * @param {Map<string, object>} input.gen2 gen2 element APIs by tag.
 * @param {Map<string, object>} input.gen1 gen1 element APIs by tag.
 * @param {Set<string>} input.knownCustomProperties Documented properties,
 *   tokens, and global hooks.
 * @param {Set<string>} [input.iconTags] The `swc-icon-*` elements that
 *   `@adobe/spectrum-wc-icons` defines.
 * @param {(specifier: string) => boolean} [input.resolveImport] Whether an
 *   import specifier resolves; see `createImportResolver`.
 * @returns {{ rule: string, file: string, line: number, claim: string,
 *   message: string }[]} The findings.
 */
export function checkDocsPage({
  file,
  text: source,
  gen2,
  gen1,
  knownCustomProperties,
  iconTags = new Set(),
  resolveImport = () => true,
}) {
  const findings = [];
  // Comments don't make claims. Blank them out, keeping offsets and lines.
  const blank = (match) => match.replace(/[^\n]/g, ' ');
  const text = source
    .replace(/\{\/\*[\s\S]*?\*\/\}/g, blank)
    .replace(/<!--[\s\S]*?-->/g, blank);
  const report = (rule, index, claim, message) =>
    findings.push({ rule, file, line: lineOf(text, index), claim, message });
  const apiOf = (tagName) =>
    tagName.startsWith('swc-') ? gen2.get(tagName) : gen1.get(tagName);
  const isMigrationGuide = path.basename(file) === 'migration-guide.mdx';

  // Tags, their attributes, and the slots their direct children use. Fenced
  // snippets keep a stack of open tags; prose tags stand alone.
  const fences = [...text.matchAll(FENCE)].map((match) => ({
    start: match.index + match[0].indexOf(match[2]),
    body: match[2],
  }));
  const checkTags = (source, offset, trackNesting) => {
    const stack = [];
    for (const match of source.matchAll(TAG)) {
      const [, closing, tagName, attributeText, selfClosing] = match;
      const index = offset + match.index;
      if (closing) {
        const open = stack.lastIndexOf(tagName);
        if (open !== -1) {
          stack.length = open;
        }
        continue;
      }
      const api = apiOf(tagName);
      if (!api) {
        // gen1 icon elements come from generated packages that the
        // gen1 manifest excludes.
        if (!/^sp-icons?-/.test(tagName) && !iconTags.has(tagName)) {
          report(
            'unknown-tag',
            index,
            `<${tagName}>`,
            `<${tagName}> is not defined in the ${tagName.startsWith('swc-') ? 'gen2' : '1st-gen'} manifest.`
          );
        }
      } else {
        for (const [, rawName, rawValue] of stripExpressions(
          attributeText
        ).matchAll(ATTRIBUTE)) {
          const [, prefix, name] = rawName.match(/^([:@.?]?)(.*)$/);
          if (prefix === '@' || prefix === ':') {
            continue;
          }
          const known =
            prefix === '.'
              ? api.properties.has(name)
              : api.attributes.has(name) || isGlobalAttribute(name);
          if (!known) {
            report(
              'unknown-attribute',
              index,
              `<${tagName} ${prefix}${name}>`,
              `<${tagName}> has no ${prefix === '.' ? 'property' : 'attribute'} "${name}".`
            );
          }
          if (name === 'slot' && trackNesting && rawValue) {
            const parent = stack.at(-1);
            const slot = rawValue.replace(/^["']|["']$/g, '');
            const parentApi = parent && apiOf(parent);
            if (
              parentApi &&
              !parentApi.slots.has(slot) &&
              !slot.includes(DYNAMIC)
            ) {
              report(
                'unknown-slot',
                index,
                `<${parent}> slot="${slot}"`,
                `<${parent}> has no "${slot}" slot.`
              );
            }
          }
        }
      }
      if (trackNesting && !selfClosing) {
        stack.push(tagName);
      }
    }
    // Plain children (`<span slot="label">`) of a custom element.
    if (trackNesting) {
      checkPlainChildSlots(source, offset);
    }
  };

  const checkPlainChildSlots = (source, offset) => {
    const OPEN_OR_CLOSE = /<(\/?)([a-z][a-z0-9-]*)((?:\s+[^<>]*?)?)\s*(\/?)>/g;
    const stack = [];
    for (const match of source.matchAll(OPEN_OR_CLOSE)) {
      const [, closing, tagName, attributeText, selfClosing] = match;
      if (closing) {
        const open = stack.lastIndexOf(tagName);
        if (open !== -1) {
          stack.length = open;
        }
        continue;
      }
      if (!tagName.includes('-')) {
        const slot = attributeText.match(/\bslot\s*=\s*["']([^"'$]+)["']/)?.[1];
        const parent = stack.at(-1);
        const parentApi = parent && apiOf(parent);
        if (slot && parentApi && !parentApi.slots.has(slot)) {
          report(
            'unknown-slot',
            offset + match.index,
            `<${parent}> slot="${slot}"`,
            `<${parent}> has no "${slot}" slot.`
          );
        }
      }
      const isVoid = /^(br|hr|img|input|meta|link|source|wbr)$/.test(tagName);
      if (!selfClosing && !isVoid) {
        stack.push(tagName);
      }
    }
  };

  let prose = text;
  for (const fence of fences) {
    checkTags(fence.body, fence.start, true);
    prose =
      prose.slice(0, fence.start) +
      ' '.repeat(fence.body.length) +
      prose.slice(fence.start + fence.body.length);
  }
  checkTags(prose, 0, false);

  const checkImport = (specifier, index) => {
    // `…/accordion/*` and `…/button/...` stand for a family of paths.
    if (/\*|\.\.\.|…/.test(specifier)) {
      return;
    }
    if (!resolveImport(specifier)) {
      report(
        'unknown-import',
        index,
        specifier,
        `${specifier} doesn't resolve through the package's exports.`
      );
    }
  };
  for (const fence of fences) {
    for (const match of fence.body.matchAll(IMPORT)) {
      checkImport(match[1], fence.start + match.index);
    }
  }

  // Backticked API names in prose belong to the page's own elements and, on a
  // page that has elements, to the gen2 elements it names, such as
  // `swc-menu-item` on the menu page.
  const pageDir = path.posix.dirname(file);
  const ownTags = [...gen2.entries()]
    .filter(([, api]) => path.posix.dirname(api.module) === pageDir)
    .map(([tagName]) => tagName);
  const namedTags = ownTags.length
    ? new Set(text.match(/\bswc-[a-z0-9-]+/g))
    : new Set();
  const pageTags = [
    ...ownTags,
    ...[...gen2.keys()].filter(
      (tagName) => namedTags.has(tagName) && !ownTags.includes(tagName)
    ),
  ];
  const candidates = [
    ...pageTags.map((tagName) => gen2.get(tagName)),
    ...(isMigrationGuide
      ? [
          ...pageTags.map((tagName) => tagName.replace(/^swc-/, 'sp-')),
          ...[...text.matchAll(/\bsp-[a-z0-9-]+/g)].map(([tagName]) => tagName),
        ]
          .map((tagName) => gen1.get(tagName))
          .filter(Boolean)
      : []),
  ];

  for (const match of prose.matchAll(INLINE_CODE)) {
    const code = (match[1] ?? match[2]).trim();
    const index = match.index;

    if (PACKAGE_SPECIFIER.test(code)) {
      // A bare gen2 package name in prose names the package, not an import:
      // the packages ship no root entry, so only subpaths are imported.
      if (!GEN2_PACKAGE_NAME.test(code)) {
        checkImport(code, index);
      }
      continue;
    }

    if (/^--swc-[\w-]+$/.test(code)) {
      if (!knownCustomProperties.has(code)) {
        report(
          'unknown-custom-property',
          index,
          code,
          `${code} is not a documented custom property, token, or global hook.`
        );
      }
      continue;
    }

    const name = code.match(/^([a-z][\w-]*)(?:=["'][^"']*["'])?$/)?.[1];
    // A tag name next to "slot" names what goes in the slot, not the slot.
    if (!name || candidates.length === 0 || gen2.has(name) || gen1.has(name)) {
      continue;
    }
    const after = prose.slice(
      index + match[0].length,
      index + match[0].length + 30
    );
    const before = prose.slice(Math.max(0, index - 20), index);
    const word = after.match(AFTER)?.[1] ?? before.match(BEFORE)?.[1];
    if (!word) {
      continue;
    }
    if (NEGATION.test(before)) {
      continue;
    }
    const kind = kindOf(word);
    // Elements named on the same line, such as "`swc-asset` exposes a
    // `loadState` property", are candidates too.
    const lineStart = prose.lastIndexOf('\n', index) + 1;
    const lineEnd = prose.indexOf('\n', index);
    const line = prose.slice(lineStart, lineEnd === -1 ? undefined : lineEnd);
    const lineApis = [...line.matchAll(/\b(?:swc|sp)-[a-z0-9-]+/g)]
      .map(([tagName]) => apiOf(tagName))
      .filter(Boolean);
    const known = [...candidates, ...lineApis].some((api) =>
      kind === 'member'
        ? api.attributes.has(name) ||
          api.properties.has(name) ||
          isGlobalAttribute(name)
        : kind === 'slot'
          ? api.slots.has(name)
          : kind === 'event'
            ? api.events.has(name) || NATIVE_EVENTS.has(name)
            : api.parts.has(name)
    );
    if (!known) {
      report(
        'unknown-api',
        index,
        `${name} ${kind}`,
        `\`${name}\` is called a ${word.toLowerCase()} here, but ${pageTags.join(', ') || 'no element'}${isMigrationGuide ? ' (and their gen1 counterparts)' : ''} declares no such ${kind === 'member' ? 'attribute or property' : kind}.`
      );
    }
  }
  return findings;
}

/** Drops the findings that the allowlist covers, and reports stale entries. */
export function applyAllowlist(findings, allowlist) {
  const used = new Set();
  const remaining = findings.filter((finding) => {
    const entry = allowlist.findIndex(
      (item) => item.file === finding.file && item.claim === finding.claim
    );
    if (entry === -1) {
      return true;
    }
    used.add(entry);
    return false;
  });
  allowlist.forEach((item, index) => {
    if (!used.has(index)) {
      remaining.push({
        rule: 'stale-allowlist',
        file: 'scripts/docs-claims.allowlist.json',
        line: 0,
        claim: item.claim,
        message: `The allowlist entry for "${item.claim}" in ${item.file} matches nothing. Remove it.`,
      });
    }
  });
  return remaining;
}

function main() {
  const gen2Manifest = loadGen2Manifest();
  const gen2 = elementApis(gen2Manifest);
  const gen1 = elementApis(loadGen1Manifest());

  const knownCustomProperties = new Set(Object.keys(RUNTIME_PROPERTIES));
  for (const api of gen2.values()) {
    api.cssProperties.forEach((name) => knownCustomProperties.add(name));
  }
  for (const file of globSync('stylesheets/*.css', { cwd: SWC_DIR })) {
    const { reads, sets } = customPropertyUsage(
      readFileSync(path.join(SWC_DIR, file), 'utf8')
    );
    reads.forEach((_, name) => knownCustomProperties.add(name));
    sets.forEach((_, name) => knownCustomProperties.add(name));
  }

  const iconTags = new Set(
    globSync('swc-icon-*.ts', { cwd: path.join(SWC_DIR, '../icons/src') }).map(
      (file) => file.replace(/\.ts$/, '')
    )
  );

  const resolveImport = createImportResolver(REPO_ROOT);

  const findings = globSync(['components/**/*.mdx', 'patterns/**/*.mdx'], {
    cwd: SWC_DIR,
    ignore: ['**/node_modules/**', '**/dist/**'],
  })
    .sort()
    .flatMap((file) =>
      checkDocsPage({
        file,
        text: readFileSync(path.join(SWC_DIR, file), 'utf8'),
        gen2,
        gen1,
        knownCustomProperties,
        iconTags,
        resolveImport,
      })
    );

  const allowlist = JSON.parse(readFileSync(ALLOWLIST, 'utf8'));
  const remaining = applyAllowlist(findings, allowlist);
  if (remaining.length === 0) {
    console.log('Every API name in the gen2 docs exists in the manifests.');
    return;
  }
  for (const finding of remaining) {
    console.error(
      `gen2/packages/swc/${finding.file}:${finding.line}  ${finding.message}  [${finding.rule}]`
    );
  }
  console.error(
    `\n${remaining.length} docs claim(s) don't match the manifests. Fix the docs, or, for a false positive, add { file, claim, reason } to gen2/packages/swc/scripts/docs-claims.allowlist.json.`
  );
  process.exitCode = 1;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main();
}
