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
 * Shared helpers for the published gen2 packages: where they live, and how a
 * specifier resolves through their `exports` map.
 */

import { readFileSync } from 'fs';
import { dirname, join, resolve } from 'path';
import { fileURLToPath } from 'url';

export const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');

/** The published gen2 packages, keyed by name. */
export const GEN2_PACKAGES = {
  '@adobe/spectrum-wc-core': 'gen2/packages/core',
  '@adobe/spectrum-wc': 'gen2/packages/swc',
  '@adobe/spectrum-wc-icons': 'gen2/packages/icons',
};

/**
 * The export condition that points workspace tools at TypeScript source. The
 * `prepack` step removes it, so it never ships.
 */
export const SOURCE_CONDITION = 'source';

export function readPackageJson(dir, root = repoRoot) {
  return JSON.parse(readFileSync(join(root, dir, 'package.json'), 'utf-8'));
}

/**
 * Splits a bare specifier into its package name and `exports` subpath, for the
 * gen2 packages only. Returns `null` for anything else.
 *
 * @param {string} specifier - For example `@adobe/spectrum-wc/badge`.
 */
export function splitSpecifier(specifier) {
  // Longest name first, so `@adobe/spectrum-wc-core` doesn't match as
  // `@adobe/spectrum-wc` plus `-core`.
  const names = Object.keys(GEN2_PACKAGES).sort((a, b) => b.length - a.length);
  for (const name of names) {
    if (specifier === name) {
      return { name, subpath: '.' };
    }
    if (specifier.startsWith(`${name}/`)) {
      return { name, subpath: `.${specifier.slice(name.length)}` };
    }
  }
  return null;
}

// Node's PATTERN_KEY_COMPARE: longer prefix first, then longer key.
function comparePatternKeys(a, b) {
  const aPrefix = a.indexOf('*');
  const bPrefix = b.indexOf('*');
  if (aPrefix !== bPrefix) {
    return bPrefix - aPrefix;
  }
  return b.length - a.length;
}

function resolveTarget(target, conditions, match) {
  if (typeof target === 'string') {
    return match === undefined ? target : target.replaceAll('*', match);
  }
  if (Array.isArray(target)) {
    for (const item of target) {
      const resolved = resolveTarget(item, conditions, match);
      if (resolved) {
        return resolved;
      }
    }
    return null;
  }
  if (target && typeof target === 'object') {
    for (const [condition, value] of Object.entries(target)) {
      if (condition === 'default' || conditions.includes(condition)) {
        const resolved = resolveTarget(value, conditions, match);
        if (resolved) {
          return resolved;
        }
      }
    }
  }
  return null;
}

/**
 * Finds the `exports` key that a subpath matches, the way Node does: an exact
 * key first, then the most specific `*` pattern.
 *
 * @param {object} exportsMap - A package's `exports` map.
 * @param {string} subpath - For example `./components/badge`.
 * @returns {{ key: string, match?: string } | null} The key, and what `*` matched.
 */
export function matchExportKey(exportsMap, subpath) {
  if (!exportsMap || typeof exportsMap !== 'object') {
    return null;
  }
  if (Object.hasOwn(exportsMap, subpath) && !subpath.includes('*')) {
    return { key: subpath };
  }
  const patterns = Object.keys(exportsMap)
    .filter((key) => key.split('*').length === 2)
    .sort(comparePatternKeys);
  for (const key of patterns) {
    const [prefix, suffix] = key.split('*');
    if (
      subpath.startsWith(prefix) &&
      subpath.endsWith(suffix) &&
      subpath.length >= key.length
    ) {
      return {
        key,
        match: subpath.slice(prefix.length, subpath.length - suffix.length),
      };
    }
  }
  return null;
}

/**
 * Resolves a subpath through an `exports` map for a list of conditions, and
 * returns the package-relative target (for example `./dist/badge/index.js`),
 * or `null` when the subpath isn't exported.
 */
export function resolveExport(exportsMap, subpath, conditions) {
  const matched = matchExportKey(exportsMap, subpath);
  if (!matched) {
    return null;
  }
  return resolveTarget(exportsMap[matched.key], conditions, matched.match);
}

/** Returns a copy of an `exports` map with one condition removed everywhere. */
export function stripCondition(value, condition) {
  if (Array.isArray(value)) {
    return value.map((item) => stripCondition(item, condition));
  }
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value)
        .filter(([key]) => key !== condition)
        .map(([key, item]) => [key, stripCondition(item, condition)])
    );
  }
  return value;
}
