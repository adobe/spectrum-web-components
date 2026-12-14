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
import stylelint from 'stylelint';

import plugins from '../index.js';

/**
 * Lints `code` with one plugin rule turned on and returns the rule's
 * warnings.
 *
 * @param {string} rule - The rule name.
 * @param {string} code - The CSS.
 * @param {boolean} [fix] - Whether to apply fixes.
 * @returns {Promise<{ warnings: string[], code: string }>} The result.
 */
async function lint(rule, code, fix = false) {
  const result = await stylelint.lint({
    code,
    config: { plugins, rules: { [rule]: true } },
    fix,
  });
  return {
    warnings: result.results[0].warnings.map((warning) => warning.rule),
    code: result.code,
  };
}

const cases = {
  'swc/host-hidden': {
    valid: [
      ':host { color: red; }',
      ':host { display: none; }',
      ':host { display: block; }\n:host([hidden]) { display: none; }',
      ':host([hidden]) { display: none; }\n:host { display: flex; }',
      '.swc-Badge { display: flex; }',
      ':host(:not([hidden])) { display: block; }',
      ':host { display: block; }\n:host([hidden]) { display: none !important; }',
      ':host([open][quiet]) { display: flex; }\n:host([hidden]) { display: none !important; }',
      ':host([quiet]) { display: flex; }\n:host([hidden]) { display: none; }',
    ],
    invalid: [
      ':host { display: inline-flex; }',
      ':host, :host([size="s"]) { display: block; }',
      '@media (min-width: 1px) { :host { display: grid; } }',
      ':host { display: block; }\n:host([hidden]) { color: red; }',
      ':host([hidden]) { display: none; }\n:host([quiet]) { display: flex; }',
      ':host([open][quiet]) { display: flex; }\n:host([hidden]) { display: none; }',
      ':host { display: block !important; }\n:host([hidden]) { display: none; }',
      ':host { display: block; }\n@media (forced-colors: active) { :host([hidden]) { display: none; } }',
    ],
  },
  'swc/no-focus-outline-none': {
    valid: [
      '.swc-A:focus-visible { outline: none; }',
      '.swc-A:focus { color: red; }',
      '.swc-A:focus { outline: 2px solid; }',
      ':host(:focus-within) { outline: 0; }',
    ],
    invalid: [
      '.swc-A:focus { outline: none; }',
      ':host(:focus) { outline: 0; }',
      '.swc-A:focus, .swc-B { outline-style: none; }',
    ],
  },
  'swc/no-host-compound-nesting': {
    valid: [
      ':host([open]) { .swc-A { &:dir(rtl) { color: red; } } }',
      ':host([open]) { & .swc-A { color: red; } }',
      ':host { &::before { content: ""; } }',
      '.swc-A { &:hover { color: red; } }',
      ':host(:dir(rtl)[open]) { color: red; }',
    ],
    invalid: [
      ':host([placement="start"]:popover-open) { &:dir(rtl) { color: red; } }',
      ':host { &[open] { color: red; } }',
      ':host { @media (forced-colors: active) { &.swc-A { color: red; } } }',
    ],
  },
  'swc/no-invalid-attribute-selector': {
    valid: [
      '.swc-A:not(.swc-A--x) { color: red; }',
      ':host([size="s"]) { color: red; }',
    ],
    invalid: [
      '.swc-A:not([.swc-A--x]) { color: red; }',
      '.swc-A:has([#id]) { color: red; }',
    ],
  },
  'swc/no-private-property-on-host': {
    valid: [
      '.swc-A { --_swc-a: 1px; }',
      ':host { --swc-a: 1px; }',
      ':host([x]) .swc-A { --_swc-a: 1px; }',
      ':host { --_swc-a: 1px; inline-size: var(--_swc-a); }',
      ':host([x]) { --_swc-flag: true; }\n@container style(--_swc-flag: true) { .swc-A { color: red; } }',
    ],
    invalid: [
      ':host { --_swc-a: 1px; }\n.swc-A { inline-size: var(--_swc-a); }',
      ':host([size="s"]) { --_swc-a: 1px; }',
    ],
  },
};

for (const [rule, { valid, invalid }] of Object.entries(cases)) {
  describe(rule, () => {
    for (const code of valid) {
      test(`accepts ${JSON.stringify(code)}`, async () => {
        assert.deepEqual((await lint(rule, code)).warnings, []);
      });
    }
    for (const code of invalid) {
      test(`reports ${JSON.stringify(code)}`, async () => {
        const { warnings } = await lint(rule, code);
        assert.ok(warnings.length > 0, 'expected a warning');
        assert.ok(warnings.every((warning) => warning === rule));
      });
    }
  });
}

test('swc/host-hidden fix adds the hidden rule after the last :host display rule', async () => {
  const { code } = await lint(
    'swc/host-hidden',
    ':host {\n  display: block;\n}\n\n.swc-A {\n  color: red;\n}\n',
    true
  );
  assert.equal(
    code,
    ':host {\n  display: block;\n}\n\n:host([hidden]) {\n  display: none;\n}\n\n.swc-A {\n  color: red;\n}\n'
  );
  assert.deepEqual((await lint('swc/host-hidden', code)).warnings, []);
});

test('swc/host-hidden fix uses !important when a :host rule outranks the hidden rule', async () => {
  const { code } = await lint(
    'swc/host-hidden',
    ':host([open][quiet]) {\n  display: flex;\n}\n',
    true
  );
  assert.equal(
    code,
    ':host([open][quiet]) {\n  display: flex;\n}\n\n:host([hidden]) {\n  display: none !important;\n}\n'
  );
  assert.deepEqual((await lint('swc/host-hidden', code)).warnings, []);
});
