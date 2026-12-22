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
 * Checks that every `@adobe/spectrum-wc-core/...`, `@adobe/spectrum-wc/...`,
 * and `@adobe/spectrum-wc-icons/...` specifier in gen2 source, stories, tests,
 * docs, `.ai/`, `CONTRIBUTOR-DOCS/`, and `linters/` is exported by its package, and that
 * the export points at a source file that exists. Run with
 * `yarn validate:package-specifiers`.
 *
 * Subpath specifiers are checked wherever they appear, including prose and
 * code samples. A bare package name is checked only in an import statement.
 * Placeholders such as `@adobe/spectrum-wc/<name>` and `.../*` are skipped.
 *
 * Known exceptions live in `scripts/package-specifiers-allowlist.json`. Each
 * needs a reason, and an entry that no longer matches anything fails the check,
 * so the list can only shrink.
 */

import { execFileSync } from 'child_process';
import { existsSync, globSync, readFileSync } from 'fs';
import { basename, join, sep } from 'path';
import { pathToFileURL } from 'url';

import {
  GEN2_PACKAGES,
  matchExportKey,
  readPackageJson,
  repoRoot,
  resolveExport,
  SOURCE_CONDITION,
  splitSpecifier,
} from './gen2-packages.js';

export const SCAN_PATHS = ['gen2', '.ai', 'CONTRIBUTOR-DOCS', 'linters'];
const EXTENSIONS = /\.(?:[cm]?[jt]s|mdx?|css|html)$/;
// Release history describes what shipped then, not what resolves now.
// Tests of the repository tooling seed unresolvable specifiers on purpose.
const SKIPPED =
  /(?:^|\/)(?:CHANGELOG\.md|\.changeset\/|dist\/|node_modules\/|(?:scripts|linters)\/(?:.+\/)?[^/]+\.test\.js$)/;

const SPECIFIER =
  /@adobe\/spectrum-wc(?:-core|-icons)?(?![\w-])(?:\/[^\s'"`()<>{}[\],;:*$\\|]*)?/g;
const PLACEHOLDER_AFTER = /^(?:[*<{$[]|\.\.\.)/;
const IMPORT_BEFORE = /(?:\bfrom|\bimport|\bimport\(|\brequire\()\s*['"]$/;

export const ALLOWLIST_PATH = 'scripts/package-specifiers-allowlist.json';

/** Lists the files to scan, relative to the repository root. */
export function listTrackedFiles(root = repoRoot) {
  return execFileSync('git', ['ls-files', '-z', '--', ...SCAN_PATHS], {
    cwd: root,
    encoding: 'utf-8',
    maxBuffer: 64 * 1024 * 1024,
  })
    .split('\0')
    .filter((file) => file && EXTENSIONS.test(file) && !SKIPPED.test(file));
}

/**
 * Finds the gen2 package specifiers in a file's text.
 *
 * @param {string} text - File contents.
 * @returns {{ specifier: string, line: number }[]} Specifiers and their lines.
 */
export function extractSpecifiers(text) {
  const found = [];
  for (const match of text.matchAll(SPECIFIER)) {
    let specifier = match[0];
    const before = text.slice(Math.max(0, match.index - 20), match.index);
    const after = text.slice(match.index + specifier.length);
    // Part of a longer path or URL, such as `node_modules/@adobe/...` or an
    // npm or CDN link.
    if (before.endsWith('/')) {
      continue;
    }
    if (PLACEHOLDER_AFTER.test(after)) {
      continue;
    }
    // Prose: a trailing period ends the sentence, not the subpath.
    specifier = specifier.replace(/\.+$/, '');
    if (specifier.endsWith('/')) {
      continue;
    }
    const isSubpath = splitSpecifier(specifier)?.subpath !== '.';
    if (!isSubpath && !IMPORT_BEFORE.test(before)) {
      continue;
    }
    const line = text.slice(0, match.index).split('\n').length;
    found.push({ specifier, line });
  }
  return found;
}

/**
 * Explains why a specifier doesn't resolve, or returns `null` when it does.
 *
 * @param {string} specifier - For example `@adobe/spectrum-wc/badge`.
 * @param {Record<string, object>} manifests - package.json by package name.
 * @param {string} root - Repository root.
 */
export function checkSpecifier(specifier, manifests, root = repoRoot) {
  const { name, subpath } = splitSpecifier(specifier);
  const pkg = manifests[name];
  const matched = matchExportKey(pkg.exports, subpath);
  if (!matched) {
    return `"${subpath}" is not in the \`exports\` of ${name}.`;
  }
  const target = resolveExport(pkg.exports, subpath, [SOURCE_CONDITION]);
  if (!target) {
    return `"${subpath}" is blocked (\`null\`) in the \`exports\` of ${name}.`;
  }
  const packageDir = join(root, GEN2_PACKAGES[name]);
  // The build flattens `stylesheets/**/*.css` (not `_lit-styles/`) into `dist/`.
  if (target.endsWith('.css')) {
    const file = basename(target);
    if (target !== `./dist/${file}`) {
      return `"${subpath}" matches \`exports["${matched.key}"]\`, but stylesheets are published at the package top level, so nothing builds ${target}.`;
    }
    const sources = globSync(`stylesheets/**/${file}`, {
      cwd: packageDir,
    }).filter((path) => !path.split(sep).includes('_lit-styles'));
    return sources.length
      ? null
      : `"${subpath}" matches \`exports["${matched.key}"]\`, but no stylesheets/**/${file} builds ${target}.`;
  }
  // JSON exports point at build output only; the key match is the check.
  if (!target.endsWith('.ts')) {
    return null;
  }
  if (
    /\/(?:stories|test)\//.test(target) ||
    /\.(?:stories|test|spec|vrt)\.ts$/.test(target)
  ) {
    return `"${subpath}" matches \`exports["${matched.key}"]\`, but resolves to ${target}, a story or test module that isn't published.`;
  }
  if (!existsSync(join(packageDir, target))) {
    return `"${subpath}" matches \`exports["${matched.key}"]\`, but its source ${target} doesn't exist.`;
  }
  return null;
}

/**
 * Checks the files and returns the problems and the allowlist entries that
 * matched nothing.
 *
 * @param {object} options - What to check.
 * @param {string[]} options.files - Paths relative to `root`.
 * @param {string} [options.root] - Repository root.
 * @param {{ file: string, specifier: string, reason: string }[]} [options.allowlist] - Known exceptions.
 */
export function findProblems({ files, root = repoRoot, allowlist = [] }) {
  const manifests = Object.fromEntries(
    Object.entries(GEN2_PACKAGES).map(([name, dir]) => [
      name,
      readPackageJson(dir, root),
    ])
  );
  const allowed = new Map(
    allowlist.map((entry) => [`${entry.file}\0${entry.specifier}`, entry])
  );
  const usedAllowlist = new Set();
  const problems = [];
  let checked = 0;
  for (const file of files) {
    const text = readFileSync(join(root, file), 'utf-8');
    for (const { specifier, line } of extractSpecifiers(text)) {
      checked++;
      const problem = checkSpecifier(specifier, manifests, root);
      if (!problem) {
        continue;
      }
      const key = `${file}\0${specifier}`;
      if (allowed.has(key)) {
        usedAllowlist.add(key);
        continue;
      }
      problems.push(`${file}:${line}: ${specifier}: ${problem}`);
    }
  }
  const staleAllowlist = [...allowed.keys()]
    .filter((key) => !usedAllowlist.has(key))
    .map((key) => allowed.get(key));
  return { problems, staleAllowlist, checked };
}

function main() {
  const allowlistFile = join(repoRoot, ALLOWLIST_PATH);
  const allowlist = existsSync(allowlistFile)
    ? JSON.parse(readFileSync(allowlistFile, 'utf-8'))
    : [];
  const { problems, staleAllowlist, checked } = findProblems({
    files: listTrackedFiles(),
    allowlist,
  });
  for (const entry of staleAllowlist) {
    problems.push(
      `${ALLOWLIST_PATH}: "${entry.specifier}" in ${entry.file} no longer fails. Remove the entry.`
    );
  }
  if (problems.length) {
    console.error(
      `${problems.length} package specifier problem(s). Use a subpath from the package's \`exports\`, or fix the export:\n${problems
        .map((problem) => `  ${problem}`)
        .join('\n')}`
    );
    process.exitCode = 1;
    return;
  }
  console.log(`All ${checked} gen2 package specifiers resolve.`);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  main();
}
