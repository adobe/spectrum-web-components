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
 * Entry discovery for `@adobe/spectrum-wc-core`. `vite.config.js` builds these
 * entries, and `scripts/package-exports.js` generates the `exports` map from
 * the same list, so every built entry is exported and every export is built.
 */

import { existsSync, readdirSync, statSync } from 'fs';
import { dirname, resolve } from 'path';
import { fileURLToPath } from 'url';

export const coreRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');

/**
 * Deprecated subpaths kept so existing imports keep resolving. Each maps an
 * extra export key to an entry name. Don't add new ones: use the canonical
 * `./<folder>/<name>` form instead.
 */
export const LEGACY_EXPORT_ALIASES = {
  './controllers/color-controller.js': 'controllers/color-controller/index',
  './controllers/drag-and-drop-controller.js':
    'controllers/drag-and-drop-controller/index',
  // Published with a misspelled folder name that never existed in `dist`.
  './controllers/focus-group-navigation-controller.js':
    'controllers/focusgroup-navigation-controller/index',
  './controllers/hover-controller.js': 'controllers/hover-controller/index',
  './controllers/page-scroll-lock-controller.js':
    'controllers/page-scroll-lock-controller/index',
  './controllers/slot-attribute-propagation-controller.js':
    'controllers/slot-attribute-propagation-controller/index',
};

function isSourceFile(name) {
  return (
    name.endsWith('.ts') &&
    !name.endsWith('.d.ts') &&
    !name.endsWith('.test.ts') &&
    !name.endsWith('.stories.ts')
  );
}

// Every `<folder>/*.ts` file.
function scanTsFiles(root, folder) {
  const dir = resolve(root, folder);
  if (!existsSync(dir)) {
    return {};
  }
  const entries = {};
  for (const item of readdirSync(dir).sort()) {
    const itemPath = resolve(dir, item);
    if (statSync(itemPath).isFile() && isSourceFile(item)) {
      entries[`${folder}/${item.replace(/\.ts$/, '')}`] = itemPath;
    }
  }
  return entries;
}

// Every `<folder>/*/index.ts` file.
function scanSubdirIndexes(root, folder) {
  const dir = resolve(root, folder);
  if (!existsSync(dir)) {
    return {};
  }
  const entries = {};
  for (const item of readdirSync(dir).sort()) {
    const indexPath = resolve(dir, item, 'index.ts');
    if (statSync(resolve(dir, item)).isDirectory() && existsSync(indexPath)) {
      entries[`${folder}/${item}/index`] = indexPath;
    }
  }
  return entries;
}

/**
 * Returns the build entries as `{ [entryName]: absoluteSourcePath }`, where
 * `entryName` is the output path in `dist/` without the extension.
 *
 * Controllers and directives have both file and folder entries. Without the
 * folder entries, Rollup's `preserveModules` output can inline a re-export
 * barrel into its parent chunk and drop the standalone file that the export
 * points at.
 *
 * @param {string} [root] - Package root. Defaults to this package.
 */
export function getEntries(root = coreRoot) {
  return {
    ...scanSubdirIndexes(root, 'components'),
    ...scanTsFiles(root, 'element'),
    ...scanTsFiles(root, 'mixins'),
    ...scanTsFiles(root, 'controllers'),
    ...scanSubdirIndexes(root, 'controllers'),
    ...scanTsFiles(root, 'directives'),
    ...scanSubdirIndexes(root, 'directives'),
    ...scanTsFiles(root, 'utils'),
    ...scanTsFiles(root, 'types'),
  };
}

function exportTarget(entryName) {
  return {
    // Workspace tools (TypeScript, Vite, Vitest, Storybook) resolve this
    // condition to source. It's removed from the packed manifest.
    source: `./${entryName}.ts`,
    types: `./dist/${entryName}.d.ts`,
    development: `./dist/${entryName}.dev.js`,
    import: `./dist/${entryName}.js`,
  };
}

/**
 * Generates the `exports` map from the entries. One canonical form per entry:
 *
 * - `<folder>/index` (a barrel file): `./<folder>` and `./<folder>/index.js`
 * - `<folder>/<name>/index` (a folder): `./<folder>/<name>` and
 *   `./<folder>/<name>/index.js`
 * - `<folder>/<name>` (a file): `./<folder>/<name>.js`
 *
 * plus the `LEGACY_EXPORT_ALIASES`.
 *
 * @param {string} [root] - Package root. Defaults to this package.
 * @param {Record<string, string>} [legacyAliases] - Extra keys to keep.
 */
export function generateExports(
  root = coreRoot,
  legacyAliases = LEGACY_EXPORT_ALIASES
) {
  const entries = getEntries(root);
  const map = {};
  for (const entryName of Object.keys(entries)) {
    const target = exportTarget(entryName);
    if (entryName.endsWith('/index')) {
      map[`./${entryName.slice(0, -'/index'.length)}`] = target;
      map[`./${entryName}.js`] = target;
    } else {
      map[`./${entryName}.js`] = target;
    }
  }
  for (const [key, entryName] of Object.entries(legacyAliases)) {
    if (!entries[entryName]) {
      throw new Error(
        `Legacy export ${key} points at ${entryName}, which is not a build entry.`
      );
    }
    map[key] = exportTarget(entryName);
  }
  return Object.fromEntries(
    Object.keys(map)
      .sort()
      .map((key) => [key, map[key]])
  );
}
