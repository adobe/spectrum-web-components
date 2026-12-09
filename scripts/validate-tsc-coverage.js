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
 * Checks that `yarn type-check:gen2` type-checks every tracked gen2 TypeScript file.
 * It reads the projects from the `type-check:gen2` script (plus the projects they
 * reference, which `tsc -b` builds too), asks each one for its
 * program files (`tsc -p <project> --listFilesOnly`), and compares the union with
 * `git ls-files 'gen2/*.ts' 'gen2/*.tsx'` (a pathspec `*` also matches `/`).
 *
 * Rules (IDs in brackets):
 * - [tsc-coverage/unchecked] a tracked gen2 `.ts` or `.tsx` file is in no project;
 *   add it to a tsconfig `include` (or a new project in `type-check:gen2`)
 * - [tsc-coverage/stale-exclusion] an `EXCLUDED` entry matches no tracked file
 *
 * Usage:
 *   node scripts/validate-tsc-coverage.js
 */

import { execFileSync } from 'child_process';
import { readFileSync } from 'fs';
import { createRequire } from 'module';
import path from 'path';
import { fileURLToPath } from 'url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);

/**
 * Tracked files that no project type-checks on purpose, with the reason. Keep it
 * short; prefer a tsconfig.
 */
export const EXCLUDED = new Map([]);

/** Returns the project paths that a `tsc -b ...` script builds. */
export function projectsFromScript(script) {
  const args = script.trim().split(/\s+/);
  const start = args.indexOf('-b');
  if (args[0] !== 'tsc' || start === -1) {
    throw new Error(`expected "tsc -b <projects>", got "${script}"`);
  }
  return args
    .slice(start + 1)
    .filter((arg) => !arg.startsWith('-') && !/^(true|false)$/.test(arg));
}

/**
 * `tracked` is the repo-relative gen2 TS files; `listed` the repo-relative files in
 * any project's program; `excluded` maps a path to its reason. Returns error strings.
 */
export function checkCoverage(tracked, listed, excluded = EXCLUDED) {
  const errors = [];
  const covered = new Set(listed);
  for (const rel of tracked) {
    if (!covered.has(rel) && !excluded.has(rel)) {
      errors.push(
        `${rel}:1: tsc-coverage/unchecked: no project in \`type-check:gen2\` type-checks this file; add it to a tsconfig \`include\``
      );
    }
  }
  const trackedSet = new Set(tracked);
  for (const rel of excluded.keys()) {
    if (!trackedSet.has(rel)) {
      errors.push(
        `${rel}:1: tsc-coverage/stale-exclusion: excluded in scripts/validate-tsc-coverage.js but not tracked; remove the entry`
      );
    }
  }
  return errors;
}

/** Adds the projects that `tsc -b` also builds through `references`. */
function withReferences(projects) {
  const ts = require('typescript');
  const seen = new Set();
  const visit = (project) => {
    const abs = path.resolve(ROOT, project);
    const configPath = ts.sys.directoryExists(abs)
      ? path.join(abs, 'tsconfig.json')
      : abs;
    if (seen.has(configPath)) {
      return;
    }
    seen.add(configPath);
    const parsed = ts.getParsedCommandLineOfConfigFile(
      configPath,
      {},
      { ...ts.sys, onUnRecoverableConfigFileDiagnostic: () => {} }
    );
    for (const reference of parsed?.projectReferences ?? []) {
      visit(reference.path);
    }
  };
  projects.forEach(visit);
  return [...seen].map((configPath) => path.relative(ROOT, configPath));
}

export function validateTscCoverage() {
  const pkg = JSON.parse(readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  const projects = withReferences(
    projectsFromScript(pkg.scripts['type-check:gen2'])
  );
  const tsc = require.resolve('typescript/bin/tsc');
  const listed = projects.flatMap((project) =>
    execFileSync(process.execPath, [tsc, '-p', project, '--listFilesOnly'], {
      cwd: ROOT,
      encoding: 'utf8',
      maxBuffer: 64 * 1024 * 1024,
    })
      .split('\n')
      .filter(Boolean)
      .map((file) => path.relative(ROOT, file).split(path.sep).join('/'))
  );
  const tracked = execFileSync(
    'git',
    ['ls-files', '--', 'gen2/*.ts', 'gen2/*.tsx'],
    { cwd: ROOT, encoding: 'utf8' }
  )
    .split('\n')
    .filter(Boolean);
  return {
    errors: checkCoverage(tracked, listed),
    fileCount: tracked.length,
    projectCount: projects.length,
  };
}

if (
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  const { errors, fileCount, projectCount } = validateTscCoverage();
  errors.forEach((error) => console.error(error));
  console.log(
    `${fileCount} tracked gen2 TS file(s), ${projectCount} project(s), ${errors.length} error(s)`
  );
  process.exit(errors.length ? 1 : 0);
}
