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
import stylelint from 'stylelint';

import swcComponentRules from '../stylelint-swc-component-plugin.js';

const lint = async (code, rule) => {
  const { results } = await stylelint.lint({
    code,
    config: { plugins: swcComponentRules, rules: { [rule]: true } },
  });
  return results[0].warnings.map((warning) => warning.text);
};

test('swc/valid-token accepts known tokens', async () => {
  const warnings = await lint(
    '.swc-A { color: token("neutral-content-color-default"); }',
    'swc/valid-token'
  );
  assert.deepEqual(warnings, []);
});

test('swc/valid-token reports unknown tokens', async () => {
  const warnings = await lint(
    '.swc-A { gap: token("not-a-real-token"); }',
    'swc/valid-token'
  );
  assert.equal(warnings.length, 1);
  assert.match(warnings[0], /"not-a-real-token"\) does not exist/);
});

test('swc/valid-token suggests a renamed token', async () => {
  const warnings = await lint(
    '.swc-A { gap: token("text-to-control-100"); }',
    'swc/valid-token'
  );
  assert.equal(warnings.length, 1);
  assert.match(warnings[0], /was renamed to "base-gap-medium"/);
});

test('swc/no-private-property-on-host reports :host and :host()', async () => {
  const warnings = await lint(
    ':host { --_swc-a: 1px; } :host([size="s"]) { --_swc-b: 1px; }',
    'swc/no-private-property-on-host'
  );
  assert.equal(warnings.length, 2);
});

test('swc/no-private-property-on-host allows the internal wrapper', async () => {
  const warnings = await lint(
    '.swc-A { --_swc-a: 1px; } :host([size="s"]) .swc-A { --_swc-a: 2px; } :host { --swc-a: 1px; }',
    'swc/no-private-property-on-host'
  );
  assert.deepEqual(warnings, []);
});

test('swc/no-spectrum-css-artifacts reports legacy properties and classes', async () => {
  const warnings = await lint(
    '.swc-A { color: var(--mod-a, var(--spectrum-b)); --highcontrast-c: red; } .spectrum-A { color: red; }',
    'swc/no-spectrum-css-artifacts'
  );
  assert.equal(warnings.length, 3);
});

test('swc/component-rule-order accepts the documented order', async () => {
  const warnings = await lint(
    ':host { display: block; } :host { inline-size: fit-content; } * { box-sizing: border-box; } .swc-A {} :host([size="s"]) {} @media (prefers-reduced-motion: reduce) {} @media (forced-colors: active) {}',
    'swc/component-rule-order'
  );
  assert.deepEqual(warnings, []);
});

test('swc/component-rule-order reports misplaced rules', async () => {
  const warnings = await lint(
    '.swc-A {} :host { display: block; } :host([size="s"]) {} * { box-sizing: border-box; } @media (forced-colors: active) {} .swc-B {}',
    'swc/component-rule-order'
  );
  assert.equal(warnings.length, 3);
});

test('swc/no-slot-styles reports rules that target a slot element', async () => {
  const warnings = await lint(
    'slot { display: contents; } slot[name="heading"] { font-size: 1rem; } .swc-A > slot:not([hidden]) { gap: 4px; } :host(:has([slot="a"])) slot[name="a"] { margin: 0; }',
    'swc/no-slot-styles'
  );
  assert.equal(warnings.length, 4);
});

test('swc/no-slot-styles allows ::slotted() and non-slot selectors', async () => {
  const warnings = await lint(
    '::slotted([slot="visual"]) { display: block; } slot[name="prefix"]::slotted(*) { color: red; } .swc-A ::slotted(*) {} :host([slot="x"]) {} .slot-wrapper { display: grid; }',
    'swc/no-slot-styles'
  );
  assert.deepEqual(warnings, []);
});

test('swc/section-banner accepts both banner forms', async () => {
  const warnings = await lint(
    `/* ── Sizes ────────── */
.swc-A {}

/* ── RTL ────────── */
.swc-A2 {}

/* ─────────────
   BASE TOOLTIP
   Defaults to top placement.
   ───────────── */
.swc-B {}

/*
  .swc-A  (diagram, not a banner)
  ┌──────┐
*/
.swc-C {}`,
    'swc/section-banner'
  );
  assert.deepEqual(warnings, []);
});

test('swc/section-banner reports nonstandard banners', async () => {
  const warnings = await lint(
    `/* ── SIZES ────────── */
.swc-A {}

/* ──Sizes── */
.swc-B {}

/* ─────────────
   VARIANTS
   ───────────── */
.swc-C {}

/* ─────────────
   Base wrapper
   Explains something.
   ───────────── */
.swc-D {}`,
    'swc/section-banner'
  );
  assert.equal(warnings.length, 4);
});
