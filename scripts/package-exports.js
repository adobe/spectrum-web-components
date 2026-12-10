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
 * Keeps the `exports` maps of the published gen2 packages correct.
 *
 * Usage:
 *   node scripts/package-exports.js           Check (`yarn validate:exports`).
 *   node scripts/package-exports.js --write   Regenerate core's `exports`.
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
 * - core's `exports` equals the map generated from the build entries
 *   (`gen2/packages/core/tools/entries.js`), so a new or renamed core module
 *   is exported, and every export points at a built file;
 * - every JavaScript export lists the `source` condition first, pointing at a
 *   TypeScript file (or pattern) that exists, so TypeScript, Vite, Vitest, and
 *   Storybook resolve the same subpaths consumers do;
 * - no `typesVersions`, and `main`/`module` match the `"."` export;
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
const SCRIPT = 'node ../../../scripts/package-exports.js';
export const LIFECYCLE_SCRIPTS = {
  prepack: `${SCRIPT} prepack`,
  postpack: `${SCRIPT} postpack`,
  postpublish: `${SCRIPT} postpublish`,
};

async function generateCoreExports(root) {
  const { generateExports } = await import(
    pathToFileURL(join(root, 'gen2/packages/core/tools/entries.js')).href
  );
  return generateExports(join(root, 'gen2/packages/core'));
}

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
 * @param {object} [options.expectedExports] - Generated `exports`, if any.
 * @param {string} [options.root] - Repository root.
 */
export function checkPackage({
  name,
  dir,
  pkg,
  expectedExports,
  root = repoRoot,
}) {
  const problems = [];
  const exportsMap = pkg.exports ?? {};

  if (
    expectedExports &&
    JSON.stringify(exportsMap) !== JSON.stringify(expectedExports)
  ) {
    const actual = new Set(Object.keys(exportsMap));
    const expected = new Set(Object.keys(expectedExports));
    const missing = [...expected].filter((key) => !actual.has(key));
    const extra = [...actual].filter((key) => !expected.has(key));
    problems.push(
      `\`exports\` is out of date with the build entries. Run \`yarn validate:exports --write\`.${
        missing.length ? ` Missing: ${missing.join(', ')}.` : ''
      }${extra.length ? ` Not built: ${extra.join(', ')}.` : ''}`
    );
  }

  if (pkg.typesVersions) {
    problems.push(
      '`typesVersions` is not needed: TypeScript resolves types through `exports`.'
    );
  }

  const rootExport = resolveExport(exportsMap, '.', ['import']);
  for (const field of ['main', 'module']) {
    if (pkg[field] === undefined) {
      continue;
    }
    if (!rootExport) {
      problems.push(`\`${field}\` is set, but there is no \`"."\` export.`);
    } else if (pkg[field] !== rootExport) {
      problems.push(
        `\`${field}\` (${pkg[field]}) doesn't match the \`"."\` export (${rootExport}).`
      );
    }
  }

  for (const [key, target] of Object.entries(exportsMap)) {
    if (!isJavaScriptExport(target)) {
      continue;
    }
    const conditions = Object.keys(target);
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

async function formatJson(file, value) {
  const prettier = await import('prettier');
  const options = (await prettier.resolveConfig(file)) ?? {};
  return prettier.format(JSON.stringify(value, null, 2), {
    ...options,
    filepath: file,
  });
}

async function check({ write }) {
  const problems = [];
  for (const [name, dir] of Object.entries(GEN2_PACKAGES)) {
    let pkg = readPackageJson(dir);
    const expectedExports =
      name === '@adobe/spectrum-wc-core'
        ? await generateCoreExports(repoRoot)
        : undefined;
    if (write && expectedExports) {
      const file = join(repoRoot, dir, 'package.json');
      pkg = { ...pkg, exports: expectedExports };
      delete pkg.typesVersions;
      writeFileSync(file, await formatJson(file, pkg));
      pkg = readPackageJson(dir);
    }
    problems.push(...checkPackage({ name, dir, pkg, expectedExports }));
  }
  if (problems.length) {
    console.error(
      `Package exports check failed:\n${problems.map((problem) => `  - ${problem}`).join('\n')}`
    );
    process.exitCode = 1;
  } else {
    console.log(
      `Package exports are up to date for ${Object.keys(GEN2_PACKAGES).join(', ')}.`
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
      await check({ write: process.argv.includes('--write') });
  }
}
