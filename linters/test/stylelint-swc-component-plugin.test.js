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

const lint = async (code, rule, codeFilename) => {
  const { results } = await stylelint.lint({
    code,
    codeFilename,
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

const count = async (code, rule, codeFilename) =>
  (await lint(code, rule, codeFilename)).length;

test('swc/no-size-suffixed-property', async () => {
  assert.equal(
    await count(
      '.swc-A { --swc-a-padding-s: 1px; --_swc-a-gap-large: 1px; }',
      'swc/no-size-suffixed-property'
    ),
    2
  );
  assert.equal(
    await count(
      '.swc-A { --swc-a-padding: 1px; --swc-a-size: 1px; }',
      'swc/no-size-suffixed-property'
    ),
    0
  );
});

test('swc/no-focus-outline-removal', async () => {
  assert.equal(
    await count(
      '.swc-A:focus { outline: none; } :host(:focus) { outline: 0; }',
      'swc/no-focus-outline-removal'
    ),
    2
  );
  assert.equal(
    await count(
      ':host(:focus-visible) { outline: none; } .swc-A:focus-within { outline: none; } .swc-A:focus { outline: 2px solid; }',
      'swc/no-focus-outline-removal'
    ),
    0
  );
});

test('swc/important-only-on-slotted', async () => {
  assert.equal(
    await count(
      '.swc-A { color: red !important; }',
      'swc/important-only-on-slotted'
    ),
    1
  );
  assert.equal(
    await count(
      '::slotted(h2:not([class])) { margin: 0 !important; } .swc-A ::slotted(*) { &:hover { color: red !important; } }',
      'swc/important-only-on-slotted'
    ),
    0
  );
});

test('swc/reduced-motion reports movement without a reduced-motion block', async () => {
  assert.equal(
    await count('.swc-A { transition: transform 1s; }', 'swc/reduced-motion'),
    1
  );
  assert.equal(
    await count(
      '.swc-A { transition-property: color, inline-size; }',
      'swc/reduced-motion'
    ),
    1
  );
  assert.equal(
    await count(
      '@keyframes spin { to { rotate: 1turn; } } .swc-A { animation: spin 1s; }',
      'swc/reduced-motion'
    ),
    1
  );
});

test('swc/reduced-motion reports repeating animations of any property', async () => {
  assert.equal(
    await count(
      '@keyframes pulse { to { opacity: 0; } } .swc-A { animation: pulse 1s infinite; }',
      'swc/reduced-motion'
    ),
    1
  );
  assert.equal(
    await count(
      '@keyframes pulse { to { opacity: 0; } } .swc-A { animation-name: pulse; animation-iteration-count: infinite; }',
      'swc/reduced-motion'
    ),
    1
  );
});

test('swc/reduced-motion allows fades and covered movement', async () => {
  assert.equal(
    await count(
      '.swc-A { transition: color 1s, opacity 1s, box-shadow 1s; }',
      'swc/reduced-motion'
    ),
    0
  );
  assert.equal(
    await count(
      '@keyframes fade { to { mask-image: none; } } .swc-A { animation-name: fade; }',
      'swc/reduced-motion'
    ),
    0
  );
  assert.equal(
    await count(
      '.swc-A { transition: transform 1s; } @media (prefers-reduced-motion: reduce) { .swc-A { transition-duration: 0ms; } }',
      'swc/reduced-motion'
    ),
    0
  );
});

test('swc/reduced-motion reports each moving element the block leaves out', async () => {
  const rule = 'swc/reduced-motion';
  // The accordion chevron case: the block covers the panel, not the chevron.
  assert.equal(
    await count(
      `.swc-A-panel { transition: height 1s; }
      .swc-A-chevron { transition: rotate 1s; }
      @media (prefers-reduced-motion: reduce) { .swc-A-panel { transition-duration: 0ms; } }`,
      rule
    ),
    1
  );
  // A pseudo-element is a separate box.
  assert.equal(
    await count(
      `.swc-A::before { transition: transform 1s; }
      @media (prefers-reduced-motion: reduce) { .swc-A { transition-duration: 0ms; } }`,
      rule
    ),
    1
  );
  // Stopping a transition doesn't stop an animation on the same element.
  assert.equal(
    await count(
      `@keyframes spin { to { rotate: 1turn; } }
      .swc-A { transition: transform 1s; animation: spin 1s infinite; }
      @media (prefers-reduced-motion: reduce) { .swc-A { transition-duration: 0ms; } }`,
      rule
    ),
    1
  );
});

test('swc/reduced-motion matches the element across states, nesting, and hiding', async () => {
  assert.equal(
    await count(
      `.swc-A { &:hover { transition: transform 1s; } }
      :host([open]) .swc-A.swc-A--open:focus-visible { transition: rotate 1s; }
      @keyframes sweep { to { translate: 100% 0; } }
      :host([status="active"]) .swc-B::after { animation: sweep 1s infinite; }
      .swc-C { scroll-behavior: smooth; }
      @media (prefers-reduced-motion: reduce) {
        .swc-A { transition-duration: 0ms; }
        .swc-B { display: none; }
        .swc-C { scroll-behavior: auto; }
      }`,
      'swc/reduced-motion'
    ),
    0
  );
});

test('swc/reduced-motion reports transition: none in the reduced-motion block', async () => {
  assert.equal(
    await count(
      '.swc-A { transition: transform 1s; } @media (prefers-reduced-motion: reduce) { .swc-A { transition: none; } }',
      'swc/reduced-motion'
    ),
    1
  );
});

test('swc/no-condition-after-host', async () => {
  assert.equal(
    await count(
      ':host:focus-visible {} :host:where([size="l"]) {} :host[open] {}',
      'swc/no-condition-after-host'
    ),
    3
  );
  assert.equal(
    await count(
      ':host(:focus-visible) {} :host([size="l"]) .swc-A {} :host::before {}',
      'swc/no-condition-after-host'
    ),
    0
  );
});

test('swc/no-nested-host-pseudo', async () => {
  assert.equal(
    await count(
      ':host([open]) { &:dir(rtl) { color: red; } &[hidden] { display: none; } }',
      'swc/no-nested-host-pseudo'
    ),
    2
  );
  assert.equal(
    await count(
      ':host([open]) { &::before { content: ""; } } :host([open]) .swc-A { &:hover { color: red; } }',
      'swc/no-nested-host-pseudo'
    ),
    0
  );
});

test('swc/slotted-box-sizing', async () => {
  assert.equal(
    await count(
      '::slotted(img) { aspect-ratio: 1; } ::slotted(*) { inline-size: 100%; }',
      'swc/slotted-box-sizing'
    ),
    2
  );
  assert.equal(
    await count(
      '::slotted(img) { box-sizing: border-box; aspect-ratio: 1; } ::slotted(*) { inline-size: unset; } ::slotted(a) { inline-size: fit-content; }',
      'swc/slotted-box-sizing'
    ),
    0
  );
});

test('swc/compound-class-where', async () => {
  assert.equal(
    await count(
      '.swc-A.swc-A--b {} .swc-A .swc-B.is-open::before {}',
      'swc/compound-class-where'
    ),
    2
  );
  assert.equal(
    await count(
      '.swc-A--b:where(.swc-A--l) {} .swc-A:is(.x, .y) {} .swc-A .swc-B {} :host([a="b.c"]) .swc-A[data-x=".y"] {}',
      'swc/compound-class-where'
    ),
    0
  );
});

test('swc/size-variant-sets-custom-properties', async () => {
  assert.equal(
    await count(
      ':host([size="s"]) { padding: 4px; --swc-a-gap: 1px; } :host([variant="accent"]) { color: red; }',
      'swc/size-variant-sets-custom-properties'
    ),
    2
  );
  assert.equal(
    await count(
      ':host([size="l"]) { --swc-a-height: 1px; inline-size: 40px; display: block; } :host([variant="quiet"]:focus-visible) { outline: 2px solid; } :host([size="s"]) .swc-A { padding: 4px; } :host([disabled]) { pointer-events: none; }',
      'swc/size-variant-sets-custom-properties'
    ),
    0
  );
});

test('swc/no-single-use-private-property reports single-use renames', async () => {
  assert.equal(
    await count(
      '.swc-A { --_swc-a-gap: var(--swc-a-gap, token("spacing-100")); --_swc-a-width: token("border-width-200"); gap: var(--_swc-a-gap); border-width: var(--_swc-a-width); }',
      'swc/no-single-use-private-property'
    ),
    2
  );
  assert.equal(
    await count(
      '.swc-A { --_swc-a-color: var(--swc-a-color, token("gray-800")); } .swc-A-label { color: var(--_swc-a-color); }',
      'swc/no-single-use-private-property'
    ),
    1
  );
});

test('swc/no-single-use-private-property allows reuse, calc(), overrides, and conditional values', async () => {
  assert.equal(
    await count(
      `.swc-A {
        --_swc-a-border: token("border-width-200");
        --_swc-a-pad: var(--swc-a-pad, token("spacing-100"));
        --_swc-a-start: token("spacing-75");
        --_swc-a-soft: token("spacing-400");
        --_swc-a-mix: color-mix(in srgb, red, blue);
        padding: calc(var(--_swc-a-pad) - var(--_swc-a-border));
        border-width: var(--_swc-a-border);
        margin-block: calc(((var(--_swc-a-start) - 1px) / 2) * -1);
        --_swc-a-fade: calc(1px + var(--_swc-a-soft));
        color: var(--_swc-a-mix);
        gap: var(--_swc-a-hook, token("spacing-200"));
        inline-size: var(--_swc-a-fade);
      }
      :host([size="s"]) .swc-A { --_swc-a-hook: token("spacing-100"); --_swc-a-only-small: token("spacing-50"); }
      .swc-A { row-gap: var(--_swc-a-only-small); }
      @media (min-width: 1px) { .swc-B { --_swc-b-gap: token("spacing-100"); } }
      .swc-B { gap: var(--_swc-b-gap); }`,
      'swc/no-single-use-private-property'
    ),
    0
  );
});

test('swc/exposed-property-on-host', async () => {
  const rule = 'swc/exposed-property-on-host';
  const file = 'components/tabs/tabs.css';
  assert.equal(
    await count(
      `:host([density="compact"]) .tablist { --swc-tabs-gap: 0; }
      :host([disabled]) { .indicator { --swc-tabs-indicator-color: red; } }`,
      rule,
      file
    ),
    2
  );
  assert.equal(
    await count(
      `:host([density="compact"]) { --swc-tabs-gap: 0; --swc-tab-height: 1px; }
      :host([disabled]) ::slotted(swc-tab) { --swc-tabs-text-color: red; }
      :host([density="compact"]) .tablist { --swc-tab-height: 1px; }
      .swc-Tabs--static { --swc-tabs-indicator-color: white; }
      @media (forced-colors: active) { :host([disabled]) .indicator { --swc-tabs-indicator-color: GrayText; } }`,
      rule,
      file
    ),
    0
  );
});

const fixed = async (code, rule) => {
  const { code: output } = await stylelint.lint({
    code,
    fix: true,
    config: { plugins: swcComponentRules, rules: { [rule]: true } },
  });
  return output;
};

test('swc/reduced-motion fixes transition: none', async () => {
  assert.equal(
    await fixed(
      '.swc-A { transition: transform 1s; } @media (prefers-reduced-motion: reduce) { .swc-A { transition: none; } }',
      'swc/reduced-motion'
    ),
    '.swc-A { transition: transform 1s; } @media (prefers-reduced-motion: reduce) { .swc-A { transition-duration: 0ms; } }'
  );
});

test('swc/compound-class-where fixes chained classes', async () => {
  assert.equal(
    await fixed(
      '.swc-A.swc-A--quiet.swc-A--big:hover > .swc-B.swc-C, .swc-D { color: red; } .swc-E { &.swc-F.swc-G { color: red; } }',
      'swc/compound-class-where'
    ),
    '.swc-A:where(.swc-A--quiet.swc-A--big):hover > .swc-B:where(.swc-C), .swc-D { color: red; } .swc-E { &.swc-F:where(.swc-G) { color: red; } }'
  );
});

test('swc/section-banner fixes the form but not the label case', async () => {
  const rule = 'swc/section-banner';
  assert.equal(
    await fixed('/*── Icon slot ──*/', rule),
    `/* ── Icon slot ${'─'.repeat(38)} */`
  );
  assert.equal(
    await fixed('/* ─────\n * Icon slot\n * ───── */', rule),
    `/* ── Icon slot ${'─'.repeat(38)} */`
  );
  const output = await fixed('/* ─────\n * ICON SLOT\n * ───── */', rule);
  assert.equal(output, `/* ── ICON SLOT ${'─'.repeat(38)} */`);
  assert.equal(await count(output, rule), 1);
});

test('swc/no-condition-after-host reports conditions after :host()', async () => {
  const warnings = await lint(
    ':host([size="s"]):hover {} :host(.a).b {} :host([size="s"])::before {} :host-context(.a) {}',
    'swc/no-condition-after-host'
  );
  assert.equal(warnings.length, 2);
  assert.match(warnings[0], /:host\(\[size="s"\]\):hover/);
});

test('swc/no-private-property-on-host reports nested and conditional host rules', async () => {
  const warnings = await lint(
    ':host { @media (forced-colors: active) { --_swc-a: 1px; } &[size] { --_swc-b: 1px; } } :host::before { --_swc-c: 1px; }',
    'swc/no-private-property-on-host'
  );
  assert.equal(warnings.length, 2);
});

test('swc/no-nested-host-pseudo reports classes and rules inside at-rules', async () => {
  const warnings = await lint(
    ':host([size="s"]) { &.a {} @media (hover: hover) { &:hover {} } &::before {} & .b {} }',
    'swc/no-nested-host-pseudo'
  );
  assert.equal(warnings.length, 2);
});

test('swc/reduced-motion matches nested rules and nested reduced-motion blocks', async () => {
  const rule = 'swc/reduced-motion';
  assert.deepEqual(
    await lint(
      `:host([open]) .swc-A { transition-property: transform; &:dir(rtl) { animation: spin 1s infinite; } }
      .swc-B::after { animation: spin 1s infinite; }
      .swc-C { transition: rotate 1s; @media (prefers-reduced-motion: reduce) { transition-duration: 0ms; } }
      @media (prefers-reduced-motion: reduce) { .swc-A { transition-duration: 0ms; animation: none; } .swc-B { display: none; } }`,
      rule
    ),
    []
  );
  // Stopping the transition doesn't stop the nested animation.
  assert.equal(
    await count(
      `:host([open]) .swc-A { transition-property: transform; &:dir(rtl) { animation: spin 1s infinite; } }
      @media (prefers-reduced-motion: reduce) { .swc-A { transition-duration: 0ms; } }`,
      rule
    ),
    1
  );
});

test('swc/host-hidden', async () => {
  const rule = 'swc/host-hidden';
  for (const code of [
    ':host { color: red; }',
    ':host { display: none; }',
    ':host { display: block; } * { box-sizing: border-box; } :host([hidden]) { display: none; }',
    ':host([hidden]) { display: none; } :host { display: flex; }',
    '.swc-Badge { display: flex; }',
    ':host(:not([hidden])) { display: block; }',
    ':host([open][quiet]) { display: flex; } :host([hidden]) { display: none !important; }',
    ':host([quiet]) { display: flex; } :host([hidden]) { display: none; }',
  ]) {
    assert.deepEqual(await lint(code, rule), [], code);
  }
  for (const code of [
    ':host { display: inline-flex; }',
    ':host, :host([size="s"]) { display: block; }',
    '@media (min-width: 1px) { :host { display: grid; } }',
    ':host { display: block; } :host([hidden]) { color: red; }',
    ':host([hidden]) { display: none; } :host([quiet]) { display: flex; }',
    ':host([open][quiet]) { display: flex; } :host([hidden]) { display: none; }',
    ':host { display: block !important; } :host([hidden]) { display: none; }',
    ':host { display: block; } @media (forced-colors: active) { :host([hidden]) { display: none; } }',
    ':host([hidden]) { display: none; } :host([hidden][open]) { display: block; }',
  ]) {
    assert.equal(await count(code, rule), 1, code);
  }
});

test('swc/host-hidden fixes by adding the hidden rule after the * rule', async () => {
  const rule = 'swc/host-hidden';
  const output = await fixed(
    ':host {\n  display: block;\n}\n\n* {\n  box-sizing: border-box;\n}\n\n.swc-A {\n  color: red;\n}\n',
    rule
  );
  assert.equal(
    output,
    ':host {\n  display: block;\n}\n\n* {\n  box-sizing: border-box;\n}\n\n:host([hidden]) {\n  display: none;\n}\n\n.swc-A {\n  color: red;\n}\n'
  );
  assert.deepEqual(await lint(output, rule), []);
  assert.deepEqual(await lint(output, 'swc/component-rule-order'), []);
});

test('swc/host-hidden fix follows a later :host display rule and uses !important when one outranks it', async () => {
  const rule = 'swc/host-hidden';
  const later = await fixed(
    ':host {\n  display: block;\n}\n\n* {\n  box-sizing: border-box;\n}\n\n:host([quiet]) {\n  display: flex;\n}\n',
    rule
  );
  assert.match(
    later,
    /:host\(\[quiet\]\) \{\n {2}display: flex;\n\}\n\n:host\(\[hidden\]\) \{\n {2}display: none;\n\}/
  );
  assert.deepEqual(await lint(later, rule), []);

  const outranked = await fixed(
    ':host([open][quiet]) {\n  display: flex;\n}\n',
    rule
  );
  assert.match(outranked, /display: none !important;/);
  assert.deepEqual(await lint(outranked, rule), []);
});

test('swc/no-invalid-attribute-selector', async () => {
  const rule = 'swc/no-invalid-attribute-selector';
  assert.deepEqual(
    await lint(
      '.swc-A:not(.swc-A--x) { color: red; } :host([size="s"]) { color: red; }',
      rule
    ),
    []
  );
  assert.equal(
    await count(
      '.swc-A:not([.swc-A--x]) { color: red; } .swc-A:has([#id]) { color: red; }',
      rule
    ),
    2
  );
});
