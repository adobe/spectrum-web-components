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

import { aggregate, overBudget, parseJunit } from './flake-report.mjs';

const junit = (cases) => `<?xml version="1.0" encoding="UTF-8" ?>
<testsuites name="vitest tests">
  <testsuite name="a.test.ts">
${cases}
  </testsuite>
</testsuites>`;

const pass = (name) =>
  `<testcase classname="a.test.ts" name="${name}" time="0.1"></testcase>`;
const fail = (name, message = 'expected null to be &lt;button&gt;') =>
  `<testcase classname="a.test.ts" name="${name}" time="0.1"><failure message="${message}" type="AssertionError"></failure></testcase>`;
const skip = (name) =>
  `<testcase classname="a.test.ts" name="${name}"><skipped/></testcase>`;

test('parses passed, failed, and skipped test cases', () => {
  assert.deepEqual(
    parseJunit(junit([pass('A'), fail('B'), skip('C')].join(''))),
    [
      { id: 'a.test.ts > A', status: 'passed', message: '' },
      {
        id: 'a.test.ts > B',
        status: 'failed',
        message: 'expected null to be <button>',
      },
      { id: 'a.test.ts > C', status: 'skipped', message: '' },
    ]
  );
});

test('a test that passed and failed is flaky; one that always failed is not', () => {
  const runs = [
    parseJunit(junit(pass('Focus') + fail('Broken'))),
    parseJunit(junit(fail('Focus') + fail('Broken'))),
    parseJunit(junit(pass('Focus') + fail('Broken'))),
    parseJunit(junit(pass('Focus') + fail('Broken'))),
  ];
  const report = aggregate(runs);
  assert.equal(report.runs, 4);
  assert.deepEqual(
    report.flaky.map(({ id, failureRate }) => [id, failureRate]),
    [['a.test.ts > Focus', 0.25]]
  );
  assert.deepEqual(
    report.broken.map(({ id }) => id),
    ['a.test.ts > Broken']
  );
});

test('the budget allows flakes up to the given failure rate', () => {
  const report = aggregate([
    parseJunit(junit(pass('Focus'))),
    parseJunit(junit(fail('Focus'))),
    parseJunit(junit(pass('Focus'))),
    parseJunit(junit(pass('Focus'))),
  ]);
  assert.equal(overBudget(report, 0).length, 1);
  assert.equal(overBudget(report, 0.25).length, 0);
});

test('skipped runs do not count toward the failure rate', () => {
  const report = aggregate([
    parseJunit(junit(skip('Scoped'))),
    parseJunit(junit(fail('Scoped'))),
    parseJunit(junit(pass('Scoped'))),
  ]);
  assert.equal(report.flaky[0].failureRate, 0.5);
});
