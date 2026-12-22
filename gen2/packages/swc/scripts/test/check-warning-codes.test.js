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

import { checkWarningCodes, unionMembers } from '../check-warning-codes.js';

const GUIDE = `
## Warning codes

### SWC-ENUM-INVALID

Text.

### INV-IDREF

Text.
`;

describe('checkWarningCodes', () => {
  test('reads the members of a union type', () => {
    const source = `export type Code =\n  | 'SWC-A-B'\n  | 'SWC-C-D';`;
    assert.deepEqual(unionMembers(source, 'Code'), ['SWC-A-B', 'SWC-C-D']);
  });

  test('passes when codes, headings, and usage match', () => {
    assert.deepEqual(
      checkWarningCodes({
        codes: ['SWC-ENUM-INVALID', 'INV-IDREF'],
        guide: GUIDE,
        used: new Map([['a.ts', ['SWC-ENUM-INVALID']]]),
      }),
      []
    );
  });

  test('reports a code without a section, a stray section, and an undeclared code', () => {
    const problems = checkWarningCodes({
      codes: ['SWC-ENUM-INVALID', 'SWC-NEW-CODE'],
      guide: GUIDE,
      used: new Map([['a.ts', ['SWC-TYPO-CODE']]]),
    });
    assert.equal(problems.length, 3);
    assert.match(problems[0], /SWC-NEW-CODE has no "### SWC-NEW-CODE" section/);
    assert.match(problems[1], /"### INV-IDREF" section, but INV-IDREF isn't/);
    assert.match(problems[2], /a\.ts uses the warning code SWC-TYPO-CODE/);
  });
});
