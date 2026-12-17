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
 * Runs StrykerJS once per module in `mutation-modules.json` (or the modules
 * named on the command line) and prints each mutation score next to its
 * `break` threshold. Exits non-zero when any module is below its threshold.
 *
 * Usage: yarn workspace @adobe/spectrum-wc test:mutation [module...]
 */
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

// The package doesn't export its bin, so resolve it next to package.json.
const stryker = createRequire(import.meta.url)
  .resolve('@stryker-mutator/core/package.json')
  .replace(/package\.json$/, 'bin/stryker.js');

const packages = fileURLToPath(new URL('../../', import.meta.url));
const report = (name) =>
  fileURLToPath(new URL(`../reports/mutation/${name}.json`, import.meta.url));

const modules = JSON.parse(
  readFileSync(new URL('./mutation-modules.json', import.meta.url), 'utf8')
);
const requested = process.argv.slice(2);
const unknown = requested.filter((name) => !modules[name]);
if (unknown.length) {
  console.error(
    `Unknown module(s): ${unknown.join(', ')}. Known: ${Object.keys(modules).join(', ')}`
  );
  process.exit(2);
}

const results = [];
for (const name of requested.length ? requested : Object.keys(modules)) {
  console.log(`\n=== Mutation testing: ${name} ===`);
  const result = spawnSync(
    process.execPath,
    [stryker, 'run', 'swc/stryker.config.mjs'],
    {
      cwd: packages,
      stdio: 'inherit',
      // A fixed fast-check seed makes the score repeatable, so it can be
      // compared with the module's `break` threshold.
      env: { FC_SEED: '1', ...process.env, STRYKER_MODULE: name },
    }
  );
  // A child killed by a signal (for example out of memory) has no status;
  // only an exit code of 0 passes.
  const failure =
    result.error?.message ??
    (result.signal ? `killed by ${result.signal}` : undefined) ??
    (result.status !== 0 ? `exit code ${result.status}` : undefined);
  let score = null;
  try {
    const json = JSON.parse(readFileSync(report(name), 'utf8'));
    const mutants = Object.values(json.files).flatMap((file) => file.mutants);
    const detected = mutants.filter((m) =>
      ['Killed', 'Timeout'].includes(m.status)
    ).length;
    const valid = mutants.filter(
      (m) => !['CompileError', 'RuntimeError', 'Ignored'].includes(m.status)
    ).length;
    score = valid ? (detected / valid) * 100 : 100;
  } catch {
    // No report: Stryker failed before scoring; the exit status says why.
  }
  results.push({ name, failure, score, break: modules[name].break });
}

console.log('\nModule                     Score    Break');
for (const result of results) {
  console.log(
    `${result.name.padEnd(26)} ${(result.score?.toFixed(2) ?? 'n/a').padStart(6)}  ${String(result.break).padStart(6)}${result.failure ? `  FAILED (${result.failure})` : ''}`
  );
}
process.exit(results.some((result) => result.failure) ? 1 : 0);
