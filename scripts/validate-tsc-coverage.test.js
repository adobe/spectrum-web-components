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
 * Fixtures for `scripts/validate-tsc-coverage.js`, all in memory.
 *
 * Usage:
 *   node --test scripts/validate-tsc-coverage.test.js
 */

import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { checkCoverage, projectsFromScript } from './validate-tsc-coverage.js';

const DEMO_HOST = 'gen2/packages/core/controllers/foo/stories/demo-hosts.ts';

describe('validate:tsc-coverage', () => {
  test('passes when every tracked file is in a program', () => {
    assert.deepEqual(checkCoverage([DEMO_HOST], [DEMO_HOST], new Map()), []);
  });
  test('fails on a tracked file that no project checks', () => {
    const errors = checkCoverage([DEMO_HOST], [], new Map());
    assert.match(errors[0], /tsc-coverage\/unchecked/);
  });
  test('passes an excluded file and fails a stale exclusion', () => {
    const excluded = new Map([[DEMO_HOST, 'reason']]);
    assert.deepEqual(checkCoverage([DEMO_HOST], [], excluded), []);
    assert.match(
      checkCoverage([], [], excluded)[0],
      /tsc-coverage\/stale-exclusion/
    );
  });
  test('reads the projects from the type-check script', () => {
    assert.deepEqual(
      projectsFromScript(
        'tsc -b gen2/packages/core a/tsconfig.test.json --pretty false'
      ),
      ['gen2/packages/core', 'a/tsconfig.test.json']
    );
  });
});
