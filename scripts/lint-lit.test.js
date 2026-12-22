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
 * Tests for the Lit 3 `nothing` handling in `scripts/lint-lit.js`. The seeded
 * template check runs lit-analyzer on a fixture, so it takes a few seconds.
 *
 * Usage:
 *   node --test scripts/lint-lit.test.js
 */

import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { resolveNothing } from './lint-lit.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const NOTHING = { kind: 'ES_SYMBOL_UNIQUE', value: '__@nothing@118' };
const S = { kind: 'STRING_LITERAL', value: 's' };
const M = { kind: 'STRING_LITERAL', value: 'm' };

describe('lint:lit', () => {
  test('an attribute binding drops `nothing` from the union', () => {
    assert.deepEqual(
      resolveNothing({ kind: 'UNION', types: [S, M, NOTHING] }, '', S),
      { kind: 'UNION', types: [S, M] }
    );
    assert.deepEqual(
      resolveNothing({ kind: 'UNION', types: [S, NOTHING] }, '?', S),
      S
    );
  });
  test('a property binding reads `nothing` as undefined', () => {
    assert.deepEqual(
      resolveNothing({ kind: 'UNION', types: [S, NOTHING] }, '.', S),
      { kind: 'UNION', types: [S, { kind: 'UNDEFINED' }] }
    );
  });
  test('only `nothing` matches what the attribute accepts', () => {
    assert.deepEqual(resolveNothing(NOTHING, '', M), M);
  });
  test('other types are unchanged', () => {
    const type = { kind: 'UNION', types: [S, M] };
    assert.equal(resolveNothing(type, '', S), type);
  });

  test('seeded template errors fail and valid bindings pass', () => {
    // Outside the source tree, so a parallel ESLint or Prettier run never
    // sees the fixture.
    const cache = path.join(ROOT, 'node_modules/.cache');
    mkdirSync(cache, { recursive: true });
    const dir = mkdtempSync(path.join(cache, 'lint-lit-'));
    const file = path.join(dir, 'seed.ts');
    writeFileSync(
      file,
      `import { html, nothing } from 'lit';
import '@adobe/spectrum-wc/components/badge/swc-badge.js';

export const bad = html\`
  <swc-badge .variant=\${42}>Seed</swc-badge>
  <swc-badgee>Seed</swc-badgee>
\`;
export const good = (size?: 's' | 'm') => html\`
  <swc-badge size=\${size ?? nothing}>Seed</swc-badge>
\`;
`
    );
    try {
      let output = '';
      assert.throws(() => {
        try {
          execFileSync(process.execPath, ['scripts/lint-lit.js', file], {
            cwd: ROOT,
            encoding: 'utf8',
            stdio: 'pipe',
          });
        } catch (error) {
          output = error.stderr;
          throw error;
        }
      });
      const rules = output
        .trim()
        .split('\n')
        .map((line) => line.split(': ')[1]);
      assert.deepEqual(rules, [
        'no-incompatible-type-binding',
        'no-unknown-tag-name',
      ]);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
