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
 * Each manifest is rebuilt only when a source file is newer than it.
 */

import { globSync } from 'glob';
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, statSync } from 'node:fs';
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

/** The newest modification time of the files that match `patterns`. */
function newestMtime(patterns, cwd, ignore = []) {
  let newest = 0;
  for (const file of globSync(patterns, {
    cwd,
    absolute: true,
    ignore: ['**/node_modules/**', ...ignore],
  })) {
    newest = Math.max(newest, statSync(file).mtimeMs);
  }
  return newest;
}

/** Whether `output` is missing or older than any file that `patterns` match. */
function isStale(output, patterns, cwd, ignore) {
  if (!existsSync(output)) {
    return true;
  }
  return newestMtime(patterns, cwd, ignore) > statSync(output).mtimeMs;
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
  const { include } = JSON.parse(
    readFileSync(path.join(SWC_DIR, 'tsconfig.cem.json'), 'utf8')
  );
  const sources = [...include, 'cem.config.js', 'tsconfig.cem.json'];
  if (force || isStale(GEN2_MANIFEST, sources, SWC_DIR)) {
    run('yarn', ['analyze'], SWC_DIR);
  }
  return JSON.parse(readFileSync(GEN2_MANIFEST, 'utf8'));
}

/**
 * Returns the gen1 manifest, built with the gen1 analyzer config into a
 * cache under `node_modules/.cache` when it is missing or out of date.
 *
 * @param {{ force?: boolean }} [options] `force` rebuilds even when fresh.
 * @returns {object} The parsed manifest.
 */
export function loadGen1Manifest({ force = false } = {}) {
  const sources = [
    'packages/*/src/**/*.ts',
    'tools/*/src/**/*.ts',
    'custom-elements-manifest.config.js',
    '../gen2/packages/core/components/**/*.ts',
    path.join(SWC_DIR, 'scripts/gen1-cem.config.js'),
  ];
  if (force || isStale(GEN1_MANIFEST, sources, GEN1_DIR, ['**/*.d.ts'])) {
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
    );
  }
  return JSON.parse(readFileSync(GEN1_MANIFEST, 'utf8'));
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
 * to. The gen1 manifest records many references by package name only, and
 * it analyzes gen2 core too, so a bare name can match a declaration in the
 * wrong generation. Resolve by module path first, then by package path, then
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
