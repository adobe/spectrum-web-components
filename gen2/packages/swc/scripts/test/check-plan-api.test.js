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
import { describe, test } from 'node:test';

import { comparePlan, plannedProperties } from '../check-plan-api.js';

const PLAN = `
## gen2 API decisions

| Property | Attribute | Type | Default | Status |
| --- | --- | --- | --- | --- |
| \`size\` | \`size\` | \`'s' \\| 'm'\` | \`'m'\` | Confirmed |
| \`disabled\` | \`disabled\` | \`boolean\` | \`false\` | Confirmed |
| \`hasSubmenu\` | \`has-submenu\` | \`boolean\` | \`false\` | Deferred to phase B |

## Architecture
`;

describe('check-plan-api', () => {
  test('reads planned properties and skips deferred rows', () => {
    assert.deepEqual([...plannedProperties(PLAN)], ['size', 'disabled']);
    assert.equal(plannedProperties('## Other\n'), undefined);
  });

  test('reads the decision from the status, not from links or later prose', () => {
    const statuses = {
      linked: 'Confirmed; mapping via [Q20](#blockers-and-open-questions)',
      prose: '**Confirmed.** Has no effect while `open` is set.',
      dropped: '**Decided: dropped** ([Q16](#q16)).',
      open: '**Open question** (Q3)',
    };
    const rows = Object.entries(statuses).map(
      ([name, status]) => `| \`${name}\` | ${status} |`
    );
    const plan = `## gen2 API decisions\n\n| Property | Status |\n| --- | --- |\n${rows.join('\n')}\n`;
    assert.deepEqual([...plannedProperties(plan)], ['linked', 'prose']);
  });

  test('reports planned members that are missing and unplanned extras', () => {
    const declaration = {
      members: [
        { kind: 'field', name: 'size', attribute: 'size' },
        { kind: 'field', name: 'tone', attribute: 'tone' },
        { kind: 'field', name: 'internal' },
        { kind: 'field', name: '_private', attribute: 'x' },
      ],
    };
    assert.deepEqual(comparePlan(plannedProperties(PLAN), declaration), {
      missing: ['disabled'],
      extra: ['tone'],
    });
  });
});
