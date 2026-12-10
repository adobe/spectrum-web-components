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
 * Builds the public API report of `@adobe/spectrum-wc` from the Custom
 * Elements Manifest and compares it with the committed `api/swc.api.json`.
 *
 * Usage:
 *   node scripts/api-report.js           Fails when the API differs from the report.
 *   node scripts/api-report.js --update  Rewrites the report.
 */

import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import * as prettier from 'prettier';

import {
  customElementsByTag,
  isPublicMember,
  loadGen2Manifest,
  REPO_ROOT,
  SWC_DIR,
  typeText,
} from './manifest.js';

export const API_REPORT = path.join(SWC_DIR, 'api/swc.api.json');
const CHANGESETS = 'gen2/.changeset';

const byName = (a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0);

/**
 * Drops `undefined`, `false`, and empty-list values so the report lists only
 * what is set.
 */
const compact = (entry) =>
  Object.fromEntries(
    Object.entries(entry).filter(
      ([, value]) =>
        value !== undefined &&
        value !== false &&
        !(Array.isArray(value) && value.length === 0)
    )
  );

/** Sorts object keys at every depth, as the repository's `jsonc/sort-keys` rule expects. */
const sortKeys = (value) => {
  if (Array.isArray(value)) {
    return value.map(sortKeys);
  }
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.keys(value)
        .sort()
        .map((key) => [key, sortKeys(value[key])])
    );
  }
  return value;
};

const names = (entries) =>
  [...new Set((entries ?? []).map((entry) => entry.name))].sort();

/**
 * The normalized public API of one custom element: no descriptions and no
 * source locations, so only API changes change the report.
 *
 * @param {object} declaration A custom element declaration from the manifest.
 * @returns {object} The element's entry in the report.
 */
export function elementApi(declaration) {
  const members = (declaration.members ?? []).filter(isPublicMember);
  const fields = members.filter((member) => member.kind === 'field');
  const methods = members.filter((member) => member.kind === 'method');

  return compact({
    class: declaration.name,
    attributes: (declaration.attributes ?? [])
      .filter((attribute) => attribute.name)
      .map((attribute) => {
        const field = fields.find(
          (member) => member.name === attribute.fieldName
        );
        return compact({
          name: attribute.name,
          property: attribute.fieldName,
          type: typeText(attribute),
          default: attribute.default ?? field?.default,
          reflects: field?.reflects,
        });
      })
      .sort(byName),
    properties: fields
      .map((field) =>
        compact({
          name: field.name,
          type: typeText(field),
          default: field.default,
          attribute: field.attribute,
          readonly: field.readonly,
        })
      )
      .sort(byName),
    methods: methods
      .map((method) =>
        compact({
          name: method.name,
          parameters: method.parameters?.map((parameter) =>
            compact({
              name: parameter.name,
              type: typeText(parameter),
              optional: parameter.optional,
            })
          ),
          return: method.return ? typeText(method.return) : undefined,
        })
      )
      .sort(byName),
    events: (declaration.events ?? [])
      .filter((event) => event.name)
      .map((event) => compact({ name: event.name, type: typeText(event) }))
      .sort(byName),
    slots: names(declaration.slots),
    cssProperties: names(declaration.cssProperties),
    cssParts: names(declaration.cssParts),
    cssStates: names(declaration.cssStates),
  });
}

/**
 * The API report for every custom element in a manifest, keyed by tag name in
 * alphabetical order.
 *
 * @param {object} manifest A parsed Custom Elements Manifest.
 * @returns {object} The report.
 */
export function buildApiReport(manifest) {
  const elements = customElementsByTag(manifest);
  return sortKeys(
    Object.fromEntries(
      [...elements.keys()]
        .sort()
        .map((tagName) => [tagName, elementApi(elements.get(tagName))])
    )
  );
}

/** The report as JSON, formatted the way ESLint and Prettier expect it. */
export async function serialize(report) {
  const options = await prettier.resolveConfig(API_REPORT);
  return prettier.format(JSON.stringify(report), {
    ...options,
    filepath: API_REPORT,
  });
}

/**
 * Describes how two reports differ, one line per changed element section.
 *
 * @param {object} committed The committed report.
 * @param {object} current The report built from the current source.
 * @returns {string[]} Human-readable differences; empty when equal.
 */
export function diffReports(committed, current) {
  const changes = [];
  const tags = [
    ...new Set([...Object.keys(committed), ...Object.keys(current)]),
  ].sort();
  for (const tag of tags) {
    if (!(tag in current)) {
      changes.push(`<${tag}> was removed`);
      continue;
    }
    if (!(tag in committed)) {
      changes.push(`<${tag}> was added`);
      continue;
    }
    const sections = [
      ...new Set([
        ...Object.keys(committed[tag]),
        ...Object.keys(current[tag]),
      ]),
    ];
    for (const section of sections) {
      const before = JSON.stringify(committed[tag][section]);
      const after = JSON.stringify(current[tag][section]);
      if (before === after) {
        continue;
      }
      const entries = (value) =>
        new Map(
          (Array.isArray(value)
            ? value
            : value === undefined
              ? []
              : [value]
          ).map((entry) =>
            typeof entry === 'object'
              ? [entry.name, JSON.stringify(entry)]
              : [String(entry), String(entry)]
          )
        );
      const old = entries(committed[tag][section]);
      const now = entries(current[tag][section]);
      for (const [name, value] of old) {
        if (!now.has(name)) {
          changes.push(`<${tag}> ${section}: removed ${name}`);
        } else if (now.get(name) !== value) {
          changes.push(
            `<${tag}> ${section}: changed ${name}\n      was: ${value}\n      now: ${now.get(name)}`
          );
        }
      }
      for (const name of now.keys()) {
        if (!old.has(name)) {
          changes.push(`<${tag}> ${section}: added ${name}`);
        }
      }
    }
  }
  return changes;
}

const git = (args) => {
  const result = spawnSync('git', args, { cwd: REPO_ROOT, encoding: 'utf8' });
  return result.status === 0 ? result.stdout.trim() : undefined;
};

const SWC_PACKAGE = '@adobe/spectrum-wc';

/**
 * Reads the releases from a changeset's frontmatter, such as
 * `'@adobe/spectrum-wc': minor`.
 *
 * @param {string} text The changeset file.
 * @returns {Map<string, string> | undefined} Package -> bump, or `undefined`
 *   when the frontmatter is missing or malformed.
 */
export function changesetReleases(text) {
  const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
  if (!match) {
    return undefined;
  }
  const releases = new Map();
  for (const line of match[1].split(/\r?\n/)) {
    if (!line.trim()) {
      continue;
    }
    const entry = line.match(
      /^\s*(['"]?)(@?[\w./-]+)\1\s*:\s*(patch|minor|major|none)\s*$/
    );
    if (!entry) {
      return undefined;
    }
    releases.set(entry[2], entry[3]);
  }
  return releases;
}

/**
 * Returns the problem with a set of added changesets, or `undefined` when
 * one of them releases `@adobe/spectrum-wc`.
 *
 * @param {{ file: string, text: string }[]} changesets The added changesets.
 * @returns {string | undefined} The problem.
 */
export function changesetProblem(changesets) {
  const malformed = [];
  for (const { file, text } of changesets) {
    const releases = changesetReleases(text);
    if (!releases) {
      malformed.push(file);
    } else if (
      ['patch', 'minor', 'major'].includes(releases.get(SWC_PACKAGE))
    ) {
      return undefined;
    }
  }
  return malformed.length
    ? `no added changeset releases ${SWC_PACKAGE}, and ${malformed.join(', ')} has malformed frontmatter`
    : `no added changeset releases ${SWC_PACKAGE}`;
}

/**
 * When the report differs from the base branch, a gen2 changeset that
 * releases `@adobe/spectrum-wc` must be added too. The base is `API_REPORT_BASE` or `origin/main`; the check is
 * skipped when that ref isn't available, for example in a shallow clone.
 *
 * @returns {string | undefined} The failure message, if any.
 */
function missingChangeset() {
  const base = process.env.API_REPORT_BASE ?? 'origin/main';
  const mergeBase = git(['merge-base', 'HEAD', base]);
  if (!mergeBase) {
    console.log(
      `Skipped the changeset check: ${base} is not available (set API_REPORT_BASE).`
    );
    return undefined;
  }
  const report = path.relative(REPO_ROOT, API_REPORT);
  const changed = git(['diff', '--name-only', mergeBase, '--', report]);
  const untracked = git(['ls-files', '--others', '--exclude-standard', report]);
  if (!changed && !untracked) {
    return undefined;
  }
  const changesets = [
    git([
      'diff',
      '--name-only',
      '--diff-filter=A',
      mergeBase,
      '--',
      CHANGESETS,
    ]),
    git(['ls-files', '--others', '--exclude-standard', CHANGESETS]),
  ]
    .join('\n')
    .split('\n')
    .filter((file) => file.endsWith('.md') && !file.endsWith('README.md'));
  const problem = changesetProblem(
    changesets.map((file) => ({
      file,
      text: readFileSync(path.join(REPO_ROOT, file), 'utf8'),
    }))
  );
  if (!problem) {
    return undefined;
  }
  return `${report} changed since ${base}, but ${problem}. Add one with \`yarn changeset:gen2\` that releases ${SWC_PACKAGE} and describes the API change for consumers.`;
}

async function main() {
  const update = process.argv.includes('--update');
  const current = buildApiReport(loadGen2Manifest());

  if (update) {
    writeFileSync(API_REPORT, await serialize(current));
    console.log(`Updated ${path.relative(process.cwd(), API_REPORT)}.`);
    return;
  }

  let committed;
  try {
    committed = JSON.parse(readFileSync(API_REPORT, 'utf8'));
  } catch {
    committed = {};
  }
  const changes = diffReports(committed, current);
  if (changes.length === 0) {
    console.log('The public API matches gen2/packages/swc/api/swc.api.json.');
    const failure = missingChangeset();
    if (failure) {
      console.error(failure);
      process.exitCode = 1;
    }
    return;
  }
  console.error(
    [
      'The public API of @adobe/spectrum-wc differs from the committed API report (gen2/packages/swc/api/swc.api.json):',
      '',
      ...changes.map((change) => `  - ${change}`),
      '',
      'If the change is intended, run `yarn api:update`, commit gen2/packages/swc/api/swc.api.json,',
      'and add a changeset (`yarn changeset:gen2`) that describes the API change for consumers.',
      'If it is not intended, fix the source so the API matches the report again.',
    ].join('\n')
  );
  process.exitCode = 1;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await main();
}
