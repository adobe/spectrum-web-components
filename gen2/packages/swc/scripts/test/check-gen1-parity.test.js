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

import {
  applyAllowlist,
  checkDeprecations,
  compareDefaults,
} from '../check-gen1-parity.js';

const avatar = (prefix, size) => ({
  tagName: `${prefix}-avatar`,
  attributes: [{ name: 'size', fieldName: 'size' }, { name: 'src' }],
  members: [{ kind: 'field', name: 'size', default: size }],
});

describe('check-gen1-parity', () => {
  test('a changed default fails, as #6905 would have', () => {
    const gen2 = new Map([['swc-avatar', avatar('swc', '500')]]);
    const gen1 = new Map([['sp-avatar', avatar('sp', "'100'")]]);
    assert.deepEqual(
      compareDefaults(gen2, gen1).map(({ rule, element, name }) => ({
        rule,
        element,
        name,
      })),
      [{ rule: 'default-changed', element: 'swc-avatar', name: 'size' }]
    );
  });

  test('a literal gen1 default in a backing field counts; an expression does not', () => {
    const gen2 = new Map([
      ['swc-avatar', avatar('swc', '500')],
      ['swc-badge', avatar('swc', 's')],
    ]);
    const gen1 = new Map([
      [
        'sp-avatar',
        {
          tagName: 'sp-avatar',
          attributes: [{ name: 'size', fieldName: 'size' }],
          members: [
            { kind: 'field', name: 'size' },
            { kind: 'field', name: '_size', default: '100' },
          ],
        },
      ],
      [
        'sp-badge',
        {
          tagName: 'sp-badge',
          attributes: [{ name: 'size', fieldName: 'size' }],
          members: [{ kind: 'field', name: '_size', default: 'defaultSize' }],
        },
      ],
    ]);
    assert.deepEqual(
      compareDefaults(gen2, gen1).map(({ rule }) => rule),
      ['default-changed']
    );
  });

  test('quoting differences and new attributes are not changes', () => {
    const gen2 = new Map([['swc-avatar', avatar('swc', "'100'")]]);
    const gen1 = new Map([['sp-avatar', avatar('sp', '100')]]);
    assert.deepEqual(compareDefaults(gen2, gen1), []);
  });

  test('a default that gen2 dropped is reported', () => {
    const gen2 = new Map([['swc-avatar', avatar('swc', undefined)]]);
    const gen1 = new Map([['sp-avatar', avatar('sp', '100')]]);
    assert.equal(compareDefaults(gen2, gen1)[0].rule, 'default-removed');
  });

  test('a deprecated member needs a deprecation warning that names it', () => {
    const manifest = {
      modules: [
        {
          path: 'packages/light/src/Light.js',
          declarations: [
            {
              kind: 'class',
              name: 'Light',
              members: [
                { kind: 'field', name: 'disabled', deprecated: true },
                { kind: 'field', name: 'tone', deprecated: 'Use variant.' },
              ],
            },
          ],
        },
      ],
    };
    const source = `
      if (this.tone) {
        window.__swc.warn(this, 'tone is deprecated', url, { level: 'deprecation' });
      }
      window.__swc.warn(this, 'disabled has no effect', url, { level: 'default' });
    `;
    assert.deepEqual(
      checkDeprecations(manifest, () => source).map((finding) => finding.name),
      ['disabled']
    );
  });

  test('the allowlist removes matches and reports stale entries', () => {
    const findings = [
      { rule: 'default-changed', element: 'swc-badge', name: 'variant' },
    ];
    const remaining = applyAllowlist(findings, [
      { rule: 'default-changed', element: 'swc-badge', name: 'variant' },
      { rule: 'default-changed', element: 'swc-card', name: 'variant' },
    ]);
    assert.deepEqual(
      remaining.map((finding) => `${finding.rule} ${finding.element}`),
      ['stale-allowlist swc-card']
    );
  });
});
