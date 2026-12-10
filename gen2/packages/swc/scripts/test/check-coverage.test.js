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

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { checkCoverage, thresholdFor } from '../check-coverage.mjs';

const metric = (covered, total) => ({
  covered,
  total,
  pct: total ? (covered / total) * 100 : 100,
});
const file = (statements, branches = [1, 1]) => ({
  lines: metric(...statements),
  functions: metric(1, 1),
  statements: metric(...statements),
  branches: metric(...branches),
});
const thresholds = (globs, below = {}) => ({
  globs,
  perFile: { minimum: { statements: 80, branches: 60 }, below },
});
const floor = { lines: 90, functions: 100, statements: 90, branches: 100 };

test('passes covered files at their thresholds', () => {
  const { errors } = checkCoverage(
    { '../core/utils/a.ts': file([9, 10]) },
    thresholds({ '../core/utils/*.{ts,js}': floor })
  );
  assert.deepEqual(errors, []);
});

test('fails a glob that matches no file', () => {
  const { errors } = checkCoverage(
    { '../core/utils/a.ts': file([9, 10]) },
    thresholds({
      '../core/utils/*.{ts,js}': floor,
      '**/packages/core/utils/*.ts': floor,
    })
  );
  assert.match(
    errors.join('\n'),
    /"\*\*\/packages\/core\/utils\/\*\.ts" matches no covered file/
  );
});

test('fails a source file that is missing from the summary', () => {
  const { errors } = checkCoverage(
    { '../core/utils/a.ts': file([9, 10]) },
    thresholds({ '../core/utils/*.{ts,js}': floor }),
    ['../core/utils/a.ts', '../core/utils/never-loaded.ts', 'other/b.ts']
  );
  assert.deepEqual(errors, [
    "../core/utils/never-loaded.ts is missing from the coverage summary: no test loads it, or Vitest couldn't parse it. Add tests for it, or check the coverage include list in vitest.config.js.",
  ]);
  const listed = checkCoverage(
    { '../core/utils/a.ts': file([9, 10]) },
    thresholds(
      { '../core/utils/*.{ts,js}': floor },
      { '../core/utils/never-loaded.ts': 'Baseline.' }
    ),
    ['../core/utils/a.ts', '../core/utils/never-loaded.ts']
  );
  assert.deepEqual(listed.errors, []);
  assert.deepEqual(listed.stillBelow, {
    '../core/utils/never-loaded.ts': 'Baseline.',
  });
});

test('fails a new file below the per-file minimum', () => {
  const { errors } = checkCoverage(
    {
      '../core/utils/a.ts': file([100, 100]),
      '../core/utils/untested.ts': file([0, 30]),
    },
    thresholds({ '../core/utils/*.{ts,js}': { statements: 70 } })
  );
  assert.match(errors.join('\n'), /untested\.ts: statements 0%/);
});

test('allows a listed file below the minimum, and fails the entry once it passes', () => {
  const below = { '../core/utils/old.ts': 'Baseline.' };
  const globs = { '../core/utils/*.{ts,js}': { statements: 50 } };
  assert.deepEqual(
    checkCoverage(
      { '../core/utils/old.ts': file([5, 10]) },
      thresholds(globs, below)
    ).errors,
    []
  );
  assert.match(
    checkCoverage(
      { '../core/utils/old.ts': file([10, 10]) },
      thresholds(globs, below)
    ).errors.join('\n'),
    /listed in perFile.below but now meets the minimum/
  );
});

test('asks to raise a threshold once coverage supports one 2 points higher', () => {
  const area = (covered) => ({ '../core/utils/a.ts': file([covered, 1000]) });
  const globs = { '../core/utils/*.{ts,js}': { statements: 90 } };
  assert.deepEqual(checkCoverage(area(915), thresholds(globs)).errors, []);
  const { errors, measured } = checkCoverage(area(930), thresholds(globs));
  assert.equal(measured['../core/utils/*.{ts,js}'].statements, 92);
  assert.match(errors.join('\n'), /supports a threshold of 92/);
});

test('leaves two units of slack, from half a point to three points', () => {
  assert.equal(thresholdFor(95.04, 2000), 94);
  assert.equal(thresholdFor(100, 60), 97);
  assert.equal(thresholdFor(100, 4), 97);
  assert.equal(thresholdFor(99.3, 530), 98);
  assert.equal(thresholdFor(100, 0), 99);
});

test('ignores files with no statements', () => {
  const { errors } = checkCoverage(
    { '../core/utils/index.ts': file([0, 0], [0, 0]) },
    thresholds({ '../core/utils/*.{ts,js}': { statements: 100 } })
  );
  assert.deepEqual(errors, []);
});
