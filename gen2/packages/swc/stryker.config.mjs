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
 * StrykerJS configuration for mutation testing core logic.
 *
 * Mutation testing changes the code under test (for example `<` to `<=`, or
 * a removed condition) and checks that a test fails. The score is the share
 * of these mutants the tests catch. Modules and their minimum score
 * (`break`) live in `scripts/mutation-modules.json`; `yarn test:mutation [module...]`
 * runs them one by one through `scripts/run-mutation.mjs`, which sets
 * `STRYKER_MODULE`. Stryker's Vitest runner doesn't support browser mode, so
 * only the Node `core-unit` tests (vitest.unit.config.js) take part.
 *
 * Stryker runs from `gen2/packages` so it can reach core, and mutates in
 * place: a sandbox copy would break the paths to `gen2/test/helpers`. Paths
 * in `mutation-modules.json` are relative to `gen2/packages`.
 */
import { readFileSync } from 'node:fs';

const modules = JSON.parse(
  readFileSync(
    new URL('./scripts/mutation-modules.json', import.meta.url),
    'utf8'
  )
);
// Without STRYKER_MODULE, one run mutates every module (no `break`).
const name = process.env.STRYKER_MODULE;
if (name && !modules[name]) {
  throw new Error(
    `Unknown STRYKER_MODULE "${name}". Known: ${Object.keys(modules).join(', ')}`
  );
}
const module = name
  ? modules[name]
  : {
      mutate: Object.values(modules).flatMap((entry) => entry.mutate),
      tests: Object.values(modules).flatMap((entry) => entry.tests),
      break: null,
    };
const reportName = name ?? 'all';

export default {
  testRunner: 'vitest',
  vitest: {
    configFile: 'swc/vitest.unit.config.js',
    related: false,
  },
  // Static mutants change module-level values (lookup tables, constants)
  // that are evaluated once at import. With this runner setup they are never
  // activated: a static mutant that empties a fallback list survives although
  // the same edit made by hand fails the tests. Leave them out rather than
  // report false survivors; the exhaustive table tests cover those values.
  ignoreStatic: true,
  plugins: ['@stryker-mutator/vitest-runner'],
  mutate: module.mutate,
  // Only the module's own tests run, so mutants are judged by the tests
  // written for that code, and runs stay short.
  testFiles: module.tests,
  coverageAnalysis: 'perTest',
  checkers: [],
  reporters: ['clear-text', 'progress', 'html', 'json'],
  htmlReporter: { fileName: `swc/reports/mutation/${reportName}.html` },
  jsonReporter: { fileName: `swc/reports/mutation/${reportName}.json` },
  thresholds: { high: 90, low: 75, break: module.break },
  inPlace: true,
  // In-place runs back up and restore every project file, so keep the
  // project to what the unit tests load.
  ignorePatterns: [
    '/*',
    '!/core',
    '/core/**/node_modules',
    '/core/dist',
    '!/swc',
    '/swc/*',
    '!/swc/package.json',
    '!/swc/vitest.unit.config.js',
    '!/swc/utils',
  ],
  tempDirName: 'swc/.stryker-tmp',
  cleanTempDir: 'always',
  concurrency: Number(process.env.STRYKER_CONCURRENCY) || 2,
  timeoutMS: 20000,
};
