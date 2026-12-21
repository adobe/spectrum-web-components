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
 * Loads the gen2 and gen1 Custom Elements Manifests for the CEM-driven
 * checks (`validate:api-report`, `validate:cssprops`, `validate:docs-claims`).
 * Each manifest is rebuilt when a source or config file was added, deleted,
 * or changed since the last build through this module.
 */

import { globSync } from 'glob';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const SWC_DIR = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..'
);
export const REPO_ROOT = path.resolve(SWC_DIR, '../../..');
const GEN1_DIR = path.join(REPO_ROOT, '1st-gen');

export const GEN2_MANIFEST = path.join(SWC_DIR, 'dist/custom-elements.json');
// Under `node_modules`, so git ignores it and `yarn install` keeps it.
export const GEN1_MANIFEST = path.join(
  REPO_ROOT,
  'node_modules/.cache/swc-cem-gen1/custom-elements.json'
);

/**
 * A fingerprint of every file that `patterns` match: their paths and
 * contents. Adding, deleting, or editing any of them changes it.
 */
function fingerprint(patterns, cwd, ignore = []) {
  const hash = createHash('sha256');
  const files = globSync(patterns, {
    cwd,
    absolute: true,
    nodir: true,
    ignore: ['**/node_modules/**', ...ignore],
  }).sort();
  for (const file of files) {
    hash.update(`${path.relative(cwd, file)}\0`);
    hash.update(readFileSync(file));
    hash.update('\0');
  }
  return hash.digest('hex');
}

/**
 * Rebuilds `output` with `build` when it is missing or when the files that
 * `patterns` match changed since the last build, then returns it parsed.
 * The fingerprint is stored next to the gen1 cache, not in `dist/`.
 */
function loadCached(output, { name, patterns, cwd, ignore, force, build }) {
  const stamp = path.join(path.dirname(GEN1_MANIFEST), `${name}.sha256`);
  const current = fingerprint(patterns, cwd, ignore);
  if (
    force ||
    !existsSync(output) ||
    !existsSync(stamp) ||
    readFileSync(stamp, 'utf8') !== current
  ) {
    build();
    mkdirSync(path.dirname(stamp), { recursive: true });
    writeFileSync(stamp, current);
  }
  return JSON.parse(readFileSync(output, 'utf8'));
}

function run(command, args, cwd) {
  const result = spawnSync(command, args, { cwd, stdio: 'inherit' });
  if (result.status !== 0) {
    throw new Error(`\`${command} ${args.join(' ')}\` failed in ${cwd}`);
  }
}

/**
 * Returns the gen2 manifest, running `yarn analyze` in `@adobe/spectrum-wc`
 * first when `dist/custom-elements.json` is missing or out of date.
 *
 * @param {{ force?: boolean }} [options] `force` rebuilds even when fresh.
 * @returns {object} The parsed manifest.
 */
export function loadGen2Manifest({ force = false } = {}) {
  // All of core, not only the analyzed folders: an analyzed module can import
  // types from any of it (for example `core/types/`).
  return loadCached(GEN2_MANIFEST, {
    name: 'gen2',
    patterns: [
      'components/**/*.ts',
      'patterns/**/*.ts',
      '../core/**/*.ts',
      'cem.config.js',
      'tsconfig.cem.json',
      'tsconfig.json',
      'package.json',
    ],
    cwd: SWC_DIR,
    ignore: ['**/dist/**', '../core/dist/**'],
    force,
    build: () => run('yarn', ['analyze'], SWC_DIR),
  });
}

/**
 * Returns the gen1 manifest, built with the gen1 analyzer config into a
 * cache under `node_modules/.cache` when it is missing or out of date.
 *
 * @param {{ force?: boolean }} [options] `force` rebuilds even when fresh.
 * @returns {object} The parsed manifest.
 */
export function loadGen1Manifest({ force = false } = {}) {
  return loadCached(GEN1_MANIFEST, {
    name: 'gen1',
    patterns: [
      'packages/*/src/**/*.ts',
      'tools/*/src/**/*.ts',
      'custom-elements-manifest.config.js',
      path.join(SWC_DIR, 'scripts/gen1-cem.config.js'),
    ],
    cwd: GEN1_DIR,
    ignore: ['**/*.d.ts'],
    force,
    build: () =>
      run(
        'yarn',
        [
          'cem',
          'analyze',
          '--config',
          path.relative(
            GEN1_DIR,
            path.join(SWC_DIR, 'scripts/gen1-cem.config.js')
          ),
          '--outdir',
          path.relative(GEN1_DIR, path.dirname(GEN1_MANIFEST)),
        ],
        GEN1_DIR
      ),
  });
}

/**
 * The custom element declarations of a manifest, keyed by tag name. When two
 * declarations share a tag (a core base class that documents `@element` and
 * the concrete class that registers it), the one outside `../core` wins.
 *
 * @param {object} manifest A parsed Custom Elements Manifest.
 * @returns {Map<string, object>} Tag name -> declaration, with its `modulePath`.
 */
export function customElementsByTag(manifest) {
  const elements = new Map();
  for (const module of manifest.modules ?? []) {
    for (const declaration of module.declarations ?? []) {
      if (!declaration.tagName) {
        continue;
      }
      const existing = elements.get(declaration.tagName);
      if (existing && !existing.modulePath.startsWith('../')) {
        continue;
      }
      elements.set(declaration.tagName, {
        ...declaration,
        modulePath: module.path,
      });
    }
  }
  return elements;
}

/**
 * Finds the declaration that a `superclass` or `mixins` reference points
 * to. The gen1 manifest records many references by package name only, so a
 * bare name can match a declaration in the wrong generation. Resolve by module path first, then by package path, then
 * by name within the same generation.
 */
function resolveReference(reference, index, fromPath) {
  const candidates = index.get(reference.name) ?? [];
  const byPath = (prefix) =>
    candidates.find((candidate) => candidate.path.startsWith(prefix));
  if (reference.module) {
    const found = byPath(reference.module.replace(/^\//, ''));
    if (found) {
      return found.declaration;
    }
  }
  const pkg = reference.package ?? '';
  const prefixes = [];
  const gen1 = pkg.match(/^@spectrum-web-components\/([^/]+)(\/.*)?$/);
  if (gen1) {
    const [, name, rest = ''] = gen1;
    const root = ['base', 'shared', 'reactive-controllers'].includes(name)
      ? `tools/${name}`
      : `packages/${name}`;
    prefixes.push(rest ? `${root}${rest}` : `${root}/`);
  }
  const core = pkg.match(/^@adobe\/spectrum-wc-core(\/.*)?$/);
  if (core) {
    prefixes.push('../gen2/packages/core/', '../core/');
  }
  for (const prefix of prefixes) {
    const found = byPath(prefix.replace(/\.js$/, ''));
    if (found) {
      return found.declaration;
    }
  }
  const sameGeneration = candidates.find(
    (candidate) =>
      candidate.path.startsWith('../gen2/') === fromPath.startsWith('../gen2/')
  );
  return (sameGeneration ?? candidates[0])?.declaration;
}

/**
 * Like `customElementsByTag`, but each declaration also carries the
 * attributes, members, slots, events, parts, and CSS properties of its
 * superclasses and mixins, which the gen1 manifest doesn't always inline.
 *
 * @param {object} manifest A parsed Custom Elements Manifest.
 * @returns {Map<string, object>} Tag name -> declaration with inherited API.
 */
export function resolvedElementsByTag(manifest) {
  const index = new Map();
  for (const module of manifest.modules ?? []) {
    for (const declaration of module.declarations ?? []) {
      const entries = index.get(declaration.name) ?? [];
      entries.push({
        path: module.path,
        declaration: { ...declaration, modulePath: module.path },
      });
      index.set(declaration.name, entries);
    }
  }
  const keys = [
    'attributes',
    'members',
    'slots',
    'events',
    'cssParts',
    'cssProperties',
  ];
  const collect = (declaration, seen) => {
    if (!declaration || seen.has(declaration)) {
      return Object.fromEntries(keys.map((key) => [key, []]));
    }
    seen.add(declaration);
    const result = Object.fromEntries(
      keys.map((key) => [key, [...(declaration[key] ?? [])]])
    );
    for (const reference of [
      declaration.superclass,
      ...(declaration.mixins ?? []),
    ].filter(Boolean)) {
      const inherited = collect(
        resolveReference(reference, index, declaration.modulePath),
        seen
      );
      keys.forEach((key) => result[key].push(...inherited[key]));
    }
    return result;
  };
  const elements = customElementsByTag(manifest);
  for (const [tagName, declaration] of elements) {
    elements.set(tagName, {
      ...declaration,
      ...collect(declaration, new Set()),
    });
  }
  return elements;
}

/** Whether a manifest member is part of the public API. */
export function isPublicMember(member) {
  return (
    !member.static &&
    member.privacy !== 'private' &&
    member.privacy !== 'protected' &&
    !member.name.startsWith('_') &&
    !member.name.startsWith('#')
  );
}

/** The most specific type text a manifest entry records. */
export function typeText(entry) {
  return entry.parsedType?.text ?? entry.type?.text;
}

// `yarn validate` runs this once before its checks run in parallel, so they
// read fresh manifests instead of each starting `yarn analyze` on the same
// output file.
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  loadGen2Manifest();
  loadGen1Manifest();
}
