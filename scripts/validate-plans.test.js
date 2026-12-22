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
 * Seeded-violation fixtures for `scripts/validate-plans.js`, all in memory.
 *
 * Usage:
 *   node --test scripts/validate-plans.test.js
 */

import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { lintPlan, parseApiTable, runPlanLint } from './validate-plans.js';

const HEADINGS = [
  'TL;DR',
  'gen2 API decisions',
  'Blockers and open questions',
  'Decision log',
];
const plan = ({ api, open = '', log = '', checklist = '', extra = '' } = {}) =>
  [
    '# Badge migration plan',
    '## TL;DR',
    'Summary.',
    '## gen2 API decisions',
    '#### Properties / attributes (gen2)',
    '',
    api ??
      '| Property | Type | Default | Attribute | Notes |\n| --- | --- | --- | --- | --- |\n| `size` | `string` | `m` | `size` | Sizes. |',
    '',
    checklist,
    '## Blockers and open questions',
    '| # | Item | Blocking? | Status | Owner |',
    '| --- | --- | --- | --- | --- |',
    open,
    '## Decision log',
    log,
    extra,
  ].join('\n');
const rules = (source) => lintPlan(source, HEADINGS).map((f) => f.rule);

describe('validate:plans', () => {
  test('passes a well-formed plan', () => {
    assert.deepEqual(
      rules(plan({ open: '| Q1 | Size? | Yes | Open | Design |' })),
      []
    );
  });
  test('reports a missing template section', () => {
    assert.deepEqual(
      lintPlan('# Plan\n## TL;DR\n', HEADINGS)
        .filter((f) => f.rule === 'plans/heading')
        .map((f) => f.message),
      [
        'missing the template section "## gen2 API decisions"',
        'missing the template section "## Blockers and open questions"',
        'missing the template section "## Decision log"',
      ]
    );
  });
  test('reports duplicate and skipped question IDs', () => {
    const open = '| Q1 | A | No | Open | x |\n| Q3 | B | No | Open | x |';
    const log = '| Q1 | Duplicate | Because |';
    const found = rules(plan({ open, log }));
    assert.equal(found.filter((r) => r === 'plans/question-id').length, 2);
  });
  test('reports a settled row in an open-question table', () => {
    assert.deepEqual(
      rules(plan({ open: '| Q1 | Size? | No | **Resolved**: m | Design |' })),
      ['plans/resolved-open']
    );
  });
  test('reports placeholders and duplicate checklist items', () => {
    const checklist = '- [ ] Add tests\n- [x] add tests';
    assert.deepEqual(
      rules(plan({ checklist, extra: 'The [Component] API.' })),
      ['plans/placeholder', 'plans/duplicate-checklist']
    );
  });
  test('parses the API table and reports a broken one', () => {
    assert.deepEqual(parseApiTable(plan()).rows, [
      {
        property: '`size`',
        type: '`string`',
        default: '`m`',
        attribute: '`size`',
        notes: 'Sizes.',
      },
    ]);
    assert.deepEqual(rules(plan({ api: '| Name | Type |\n| --- | --- |' })), [
      'plans/api-table',
    ]);
    assert.deepEqual(
      rules(
        plan({
          api: '| Property | Type | Default | Attribute | Notes |\n| --- | --- | --- | --- | --- |\n| `a` | b |',
        })
      ),
      ['plans/api-table']
    );
  });
  test('tolerates baselined findings and fails above them', () => {
    const source = plan({ extra: 'The [Component] API.' });
    const run = (allowed) =>
      runPlanLint(
        ['p.md'],
        { 'p.md': { 'plans/placeholder': allowed } },
        () => source,
        HEADINGS
      ).errors;
    assert.deepEqual(run(1), []);
    assert.equal(run(0).length, 1);
    assert.match(run(2).join(), /1 finding\(s\), baseline allows 2/);
  });
});
