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
 * Proves that the gen2 test files run.
 *
 * - Asks every Vitest project which files it collects (`vitest list
 *   --filesOnly`), and reads the `node --test` and `node <file>.test.mjs`
 *   commands in the gen2 and root package.json scripts.
 * - Fails when a `*.test.{ts,js,mjs,cjs}` file under `gen2/` or `scripts/`
 *   isn't collected by any of them.
 * - Fails when the number of test files or tests in a project drops below the
 *   committed baseline in `scripts/verify-test-collection.baseline.json`.
 *
 * Test counts are static: an exported story in a Storybook test or stories
 * file, or an `it`/`test` call in a Vitest or `node:test` file, counts as one
 * test. That is enough to catch a glob or config change that silently drops
 * tests.
 *
 * Usage:
 *   yarn validate:test-collection            Check.
 *   yarn validate:test-collection --update   Write the current counts to the
 *                                            baseline. Commit the result.
 */

import { execFile } from 'node:child_process';
import { globSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { promisify } from 'node:util';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BASELINE = path.join(
  ROOT,
  'scripts/verify-test-collection.baseline.json'
);

// Packages whose tests run with Vitest. The swc package hosts the gen2
// browser project and any other project its config defines.
const VITEST_PACKAGES = [
  'gen2/packages/swc',
  'gen2/packages/tools/postcss-token',
  'gen2/packages/tools/swc-tokens',
  'gen2/packages/tools/swc-vscode-token',
  'gen2/packages/tools/vite-global-elements-css',
];

// Packages whose scripts run `node --test` or `node <file>.test.mjs`.
const NODE_TEST_PACKAGES = ['.', 'gen2/packages/icons', 'gen2/packages/swc'];

const TEST_FILE = /\.test\.(ts|js|mjs|cjs)$/;
const SEARCH_ROOTS = ['gen2/**', 'scripts/**'];

/** Counts the tests in a file without running it. */
export function countTests(source, file) {
  if (file.endsWith('.mdx')) {
    return 0;
  }
  if (/\.(stories|test)\.ts$/.test(file) && /\bMeta\b/.test(source)) {
    // A Storybook CSF file: each named story export is one test.
    return (source.match(/^export const \w+/gm) ?? []).length;
  }
  return (
    source.match(
      /(?:^|[^\w.])(?:it|test)(?:\.(?:only|skip|todo|fails|concurrent|sequential|each\([^)]*\)))*\s*\(/gm
    ) ?? []
  ).length;
}

/**
 * Extracts test files from the `node --test <globs>` and
 * `node <file>.test.mjs` commands in package.json scripts.
 */
export function nodeTestGlobs(scripts) {
  const globs = [];
  for (const command of Object.values(scripts)) {
    for (const segment of command.split(/&&|\|\||;/)) {
      const tokens = segment.trim().split(/\s+/);
      if (tokens[0] !== 'node') {
        continue;
      }
      const args = tokens.slice(1).filter((token) => !token.startsWith('-'));
      if (tokens.includes('--test')) {
        globs.push(...args);
      } else if (args[0] && TEST_FILE.test(args[0])) {
        globs.push(args[0]);
      }
    }
  }
  return globs;
}

/** Compares current counts with the baseline. */
export function compare(baseline, current) {
  const errors = [];
  const notes = [];
  for (const [project, expected] of Object.entries(baseline)) {
    const actual = current[project];
    if (!actual) {
      errors.push(
        `${project}: project no longer collects any tests (baseline ${expected.files} files, ${expected.tests} tests).`
      );
      continue;
    }
    for (const key of ['files', 'tests']) {
      if (actual[key] < expected[key]) {
        errors.push(
          `${project}: ${actual[key]} ${key === 'files' ? 'test files' : 'tests'} collected, baseline is ${expected[key]}.`
        );
      } else if (actual[key] > expected[key]) {
        notes.push(
          `${project}: ${key} went up from ${expected[key]} to ${actual[key]}.`
        );
      }
    }
  }
  for (const project of Object.keys(current)) {
    if (!baseline[project]) {
      notes.push(`${project}: new project, not in the baseline yet.`);
    }
  }
  return { errors, notes };
}

/**
 * Runs a command that prints a JSON file list and returns the list.
 *
 * The list counts even when the exit code isn't 0: Rolldown, which Vite loads,
 * can abort in a worker thread while Node shuts down, after Vitest printed
 * everything. A list that is too short still fails the check against the files
 * on disk.
 */
export async function readFileList(command, args, options) {
  let failure;
  const { stdout } = await promisify(execFile)(command, args, options).catch(
    (error) => (failure = error)
  );
  // Storybook can log warnings to stdout first, some with ANSI color codes
  // such as `\u001b[34m`, so the list starts at the first line that opens a
  // JSON array.
  const start = (stdout ?? '').search(/^\[\s*[{\]]/m);
  try {
    if (start !== -1) {
      return JSON.parse(stdout.slice(start));
    }
  } catch (error) {
    failure ??= error;
  }
  throw (
    failure ??
    new Error(`No JSON file list in the output of vitest list:\n${stdout}`)
  );
}

async function vitestFiles(directory) {
  const files = await readFileList(
    'yarn',
    ['vitest', 'list', '--filesOnly', '--json'],
    {
      cwd: path.join(ROOT, directory),
      env: { ...process.env, VITEST_BROWSER_INSTANCES: 'chromium' },
      maxBuffer: 64 * 1024 * 1024,
    }
  );
  const name = JSON.parse(
    readFileSync(path.join(ROOT, directory, 'package.json'), 'utf8')
  ).name;
  return files.map((entry) => ({
    file: path.relative(ROOT, entry.file),
    // Browser projects are named `<project> (<browser>)`.
    project: entry.projectName
      ? `${name}:${entry.projectName.replace(/ \(\w+\)$/, '')}`
      : name,
  }));
}

function nodeTestFiles() {
  const entries = [];
  for (const directory of NODE_TEST_PACKAGES) {
    const pkg = JSON.parse(
      readFileSync(path.join(ROOT, directory, 'package.json'), 'utf8')
    );
    for (const pattern of nodeTestGlobs(pkg.scripts ?? {})) {
      for (const file of globSync(pattern, {
        cwd: path.join(ROOT, directory),
      })) {
        entries.push({
          file: path.relative(ROOT, path.join(ROOT, directory, file)),
          project: `node:test (${directory === '.' ? 'root' : pkg.name})`,
        });
      }
    }
  }
  return entries;
}

async function collect() {
  const collected = [
    ...(await Promise.all(VITEST_PACKAGES.map(vitestFiles))).flat(),
    ...nodeTestFiles(),
  ];
  const counts = {};
  const seen = new Set();
  for (const { file, project } of collected) {
    if (seen.has(`${project}\0${file}`)) {
      continue;
    }
    seen.add(`${project}\0${file}`);
    const source = readFileSync(path.join(ROOT, file), 'utf8');
    counts[project] ??= { files: 0, tests: 0 };
    counts[project].files += 1;
    counts[project].tests += countTests(source, file);
  }
  const collectedFiles = new Set(collected.map((entry) => entry.file));
  const uncollected = SEARCH_ROOTS.flatMap((pattern) =>
    globSync(pattern, {
      cwd: ROOT,
      // Vitest browser mode saves failure screenshots under
      // `__screenshots__/<test file name>/`, so skip that folder too.
      exclude: (name) =>
        [
          'node_modules',
          'dist',
          'storybook-static',
          '__screenshots__',
        ].includes(path.basename(typeof name === 'string' ? name : name.name)),
    })
  )
    .filter((file) => TEST_FILE.test(file))
    .filter((file) => !collectedFiles.has(file))
    .sort();
  return {
    counts: Object.fromEntries(Object.entries(counts).sort()),
    uncollected,
  };
}

async function main() {
  const update = process.argv.includes('--update');
  const { counts, uncollected } = await collect();

  if (update) {
    writeFileSync(BASELINE, `${JSON.stringify(counts, null, 2)}\n`);
    console.log(
      `Wrote ${path.relative(ROOT, BASELINE)}. Commit it with your change.`
    );
  }

  const baseline = JSON.parse(readFileSync(BASELINE, 'utf8'));
  const { errors, notes } = compare(baseline, counts);
  for (const file of uncollected) {
    errors.push(
      `${file} is not collected by any Vitest project or node:test script. Move it under a collected path or add it to a test command.`
    );
  }

  for (const [project, { files, tests }] of Object.entries(counts)) {
    console.log(`${project}: ${files} files, ${tests} tests`);
  }
  if (notes.length && !update) {
    console.log(
      `\n${notes.join('\n')}\nRun \`yarn validate:test-collection --update\` and commit the baseline to lock in the higher counts.`
    );
  }
  if (errors.length) {
    console.error(
      `\n✖ Test collection check failed:\n- ${errors.join('\n- ')}`
    );
    console.error(
      '\nIf you removed tests on purpose, run `yarn validate:test-collection --update` and commit the baseline.'
    );
    process.exitCode = 1;
  } else {
    console.log('\n✔ Every test file is collected and no project lost tests.');
  }
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href
) {
  await main();
}
