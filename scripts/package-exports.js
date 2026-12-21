#!/usr/bin/env node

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
 * Keeps the export conditions of the published gen2 packages correct.
 *
 * Usage:
 *   node scripts/package-exports.js           Check (`yarn validate:exports`).
 *
 * Package lifecycle scripts (run in the package folder):
 *   prepack      Remove the `source` condition from package.json, keeping a backup.
 *   postpack     Restore package.json (skipped during `npm publish`, see below).
 *   postpublish  Restore package.json after `npm publish`.
 *   restore      Restore package.json by hand after a failed publish (prepack
 *                also does this first). Fields edited since prepack keep
 *                their new values.
 *
 * Checks:
 * - every JavaScript export lists the `source` condition first, pointing at a
 *   TypeScript file (or pattern) that exists, so TypeScript, Vite, Vitest, and
 *   Storybook resolve the same subpaths consumers do;
 * - every JavaScript export of core and swc, which have a development build,
 *   lists a `development` condition before `import` (or `default`) that
 *   points at the `*.dev.js` twin of its production file;
 * - the lifecycle scripts that strip `source` before packing are in place.
 */

import {
  copyFileSync,
  existsSync,
  globSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'fs';
import { join } from 'path';
import { pathToFileURL } from 'url';

import {
  GEN2_PACKAGES,
  readPackageJson,
  repoRoot,
  resolveExport,
  SOURCE_CONDITION,
  stripCondition,
} from './gen2-packages.js';

const BACKUP = 'package.json.backup';
const DEVELOPMENT_CONDITION = 'development';
/** Packages built twice, with `*.dev.js` files for the `development` condition. */
export const DEV_BUILD_PACKAGES = new Set([
  '@adobe/spectrum-wc-core',
  '@adobe/spectrum-wc',
]);
const SCRIPT = 'node ../../../scripts/package-exports.js';
export const LIFECYCLE_SCRIPTS = {
  prepack: `${SCRIPT} prepack`,
  postpack: `${SCRIPT} postpack`,
  postpublish: `${SCRIPT} postpublish`,
};

// An entry with types whose runtime target is a JavaScript file. CSS and JSON
// exports have no TypeScript source.
function isJavaScriptExport(target) {
  return (
    target &&
    typeof target === 'object' &&
    !Array.isArray(target) &&
    'types' in target &&
    /\.js$/.test(resolveExport({ '.': target }, '.', ['import']) ?? '')
  );
}

/**
 * Checks one package. Returns a list of problems.
 *
 * @param {object} options - The package to check.
 * @param {string} options.name - Package name.
 * @param {string} options.dir - Package folder, relative to `root`.
 * @param {object} options.pkg - Parsed package.json.
 * @param {string} [options.root] - Repository root.
 */
export function checkPackage({ name, dir, pkg, root = repoRoot }) {
  const problems = [];
  const exportsMap = pkg.exports ?? {};

  for (const [key, target] of Object.entries(exportsMap)) {
    if (!isJavaScriptExport(target)) {
      continue;
    }
    const conditions = Object.keys(target);
    if (DEV_BUILD_PACKAGES.has(name)) {
      const production = resolveExport({ '.': target }, '.', ['import']);
      const expected = production.replace(/\.js$/, '.dev.js');
      const index = conditions.indexOf(DEVELOPMENT_CONDITION);
      const runtime = 'import' in target ? 'import' : 'default';
      if (
        target[DEVELOPMENT_CONDITION] !== expected ||
        index > conditions.indexOf(runtime)
      ) {
        problems.push(
          `\`exports["${key}"]\` must list \`"${DEVELOPMENT_CONDITION}": "${expected}"\` before \`${runtime}\`.`
        );
      }
    }
    if (conditions[0] !== SOURCE_CONDITION) {
      problems.push(
        `\`exports["${key}"]\` must list the \`${SOURCE_CONDITION}\` condition first.`
      );
      continue;
    }
    const source = target[SOURCE_CONDITION];
    if (typeof source !== 'string' || !source.endsWith('.ts')) {
      problems.push(
        `\`exports["${key}"].${SOURCE_CONDITION}\` must point at a .ts file.`
      );
      continue;
    }
    const sourcePath = join(root, dir, source);
    // A `*` in an export pattern can match across folders.
    const found = source.includes('*')
      ? globSync(sourcePath.replaceAll('*', '**/*')).length > 0
      : existsSync(sourcePath);
    if (!found) {
      problems.push(
        `\`exports["${key}"].${SOURCE_CONDITION}\` points at ${source}, which doesn't exist.`
      );
    }
  }

  for (const [script, command] of Object.entries(LIFECYCLE_SCRIPTS)) {
    if (pkg.scripts?.[script] !== command) {
      problems.push(
        `\`scripts.${script}\` must be \`${command}\`, so the \`${SOURCE_CONDITION}\` condition never ships.`
      );
    }
  }

  return problems.map((problem) => `${name}: ${problem}`);
}

function check() {
  const problems = [];
  for (const [name, dir] of Object.entries(GEN2_PACKAGES)) {
    problems.push(...checkPackage({ name, dir, pkg: readPackageJson(dir) }));
  }
  if (problems.length) {
    console.error(
      `Package exports check failed:\n${problems.map((problem) => `  - ${problem}`).join('\n')}`
    );
    process.exitCode = 1;
  } else {
    console.log(
      `Package export conditions are correct for ${Object.keys(GEN2_PACKAGES).join(', ')}.`
    );
  }
}

const readJson = (file) => JSON.parse(readFileSync(file, 'utf-8'));
const sameJson = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const stripped = (pkg) => ({
  ...pkg,
  exports: stripCondition(pkg.exports, SOURCE_CONDITION),
});
const serialize = (pkg) => `${JSON.stringify(pkg, null, 2)}\n`;

/**
 * Puts the `exports` from the backup back into package.json and deletes the
 * backup. Other fields keep their current values, so a version bump or other
 * edit made after a failed publish isn't lost. Throws, and keeps both files,
 * when `exports` changed since the backup was taken.
 */
function restore(cwd) {
  const file = join(cwd, 'package.json');
  const backup = join(cwd, BACKUP);
  if (!existsSync(backup)) {
    return;
  }
  const original = readJson(backup);
  const current = readJson(file);
  if (readFileSync(file, 'utf-8') === serialize(stripped(original))) {
    // Unchanged since prepack: restore the original bytes.
    copyFileSync(backup, file);
  } else if (sameJson(current.exports, stripped(original).exports)) {
    writeFileSync(file, serialize({ ...current, exports: original.exports }));
  } else if (!sameJson(current.exports, original.exports)) {
    throw new Error(
      `${BACKUP} is left from an earlier pack, but the \`exports\` in package.json changed since. Compare the two files, keep the \`exports\` you want (with the \`${SOURCE_CONDITION}\` condition), and delete ${BACKUP}.`
    );
  }
  rmSync(backup);
}

function prepack(cwd) {
  const file = join(cwd, 'package.json');
  // A backup left by a pack or publish that failed before restoring.
  restore(cwd);
  copyFileSync(file, join(cwd, BACKUP));
  writeFileSync(file, serialize(stripped(readJson(file))));
}

const isMain = import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) {
  const [command] = process.argv.slice(2);
  switch (command) {
    case 'prepack':
      prepack(process.cwd());
      break;
    case 'postpack':
      // `npm publish` reads package.json again after packing to build the
      // registry metadata, so keep the stripped file until `postpublish`.
      if (process.env.npm_command !== 'publish') {
        restore(process.cwd());
      }
      break;
    case 'postpublish':
    case 'restore':
      restore(process.cwd());
      break;
    default:
      check();
  }
}
