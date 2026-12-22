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
 * Runs `yarn analyze` only when `dist/custom-elements.json` is missing or
 * older than the sources it is generated from. The test scripts call this
 * before Vitest, because Storybook reads the manifest.
 *
 * In CI (`CI` is set), an existing manifest counts as fresh: the build job
 * generates it for the same commit and the test jobs attach it, but checkout
 * gives the sources a newer mtime.
 */

import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SWC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const CEM = path.join(SWC, 'dist/custom-elements.json');
const SOURCE_DIRS = ['components', 'patterns', '../core'];
const SKIP_DIRS = new Set(['node_modules', 'dist', 'test', 'stories']);

/**
 * Finds the newest change to the CEM's sources. Directories count too: deleting
 * or renaming a source only changes the mtime of its directory.
 *
 * @returns {number} Newest mtime of the files the CEM is generated from.
 */
export function newestCemSource(
  directories = SOURCE_DIRS.map((directory) => path.join(SWC, directory)),
  files = ['cem.config.js', 'tsconfig.cem.json'].map((file) =>
    path.join(SWC, file)
  )
) {
  let newest = Math.max(...files.map((file) => statSync(file).mtimeMs));
  const walk = (directory) => {
    newest = Math.max(newest, statSync(directory).mtimeMs);
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
      if (SKIP_DIRS.has(entry.name)) {
        continue;
      }
      const full = path.join(directory, entry.name);
      if (entry.isDirectory()) {
        walk(full);
      } else if (/\.(ts|css)$/.test(entry.name)) {
        newest = Math.max(newest, statSync(full).mtimeMs);
      }
    }
  };
  directories.forEach(walk);
  return newest;
}

/** @returns {'missing' | 'stale' | 'fresh'} State of the CEM. */
export function cemState() {
  if (!existsSync(CEM)) {
    return 'missing';
  }
  return statSync(CEM).mtimeMs < newestCemSource() ? 'stale' : 'fresh';
}

if (
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  const state = cemState();
  if (state === 'fresh' || (state === 'stale' && process.env.CI)) {
    process.exit(0);
  }
  console.log(`custom-elements.json is ${state}; running yarn analyze.`);
  const { status } = spawnSync('yarn', ['analyze'], {
    cwd: SWC,
    stdio: 'inherit',
  });
  process.exit(status ?? 1);
}
