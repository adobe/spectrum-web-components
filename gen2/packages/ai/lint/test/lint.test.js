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

import { Linter } from 'eslint';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { after, before, describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  buildDescriptors,
  compactIcons,
  expandIcons,
  loadDescriptors,
  normalizeCem,
  parseUnionValues,
} from '../src/descriptors/index.js';
import swc, {
  configs,
  parseDocument,
  rules,
  walkElements,
} from '../src/index.js';
import { getPresetRules, ruleDefinitions } from '../src/rules/index.js';
import {
  applyFixes,
  validatePaths,
  validateTemplate,
} from '../src/validator.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const RULE_NAMES = Object.keys(ruleDefinitions);

/** Runs a single rule and returns its diagnostics. */
function run(rule, content, options = {}) {
  const only = Object.fromEntries(
    RULE_NAMES.map((name) => [name, name === rule ? 'error' : 'off'])
  );
  return validateTemplate(content, {
    ...options,
    rules: { ...only, ...options.rules },
  }).diagnostics;
}

function assertReports(rule, content, options) {
  const diagnostics = run(rule, content, options);
  assert.ok(
    diagnostics.some((d) => d.rule === `swc/${rule}`),
    `expected swc/${rule} for ${options?.lang ?? 'html'}:\n${content}\ngot: ${JSON.stringify(diagnostics, null, 2)}`
  );
  return diagnostics;
}

function assertClean(rule, content, options) {
  const diagnostics = run(rule, content, options);
  assert.deepEqual(
    diagnostics.map((d) => `${d.rule}: ${d.message}`),
    [],
    `expected no swc/${rule} for ${options?.lang ?? 'html'}:\n${content}`
  );
}

/**
 * Passing and failing fixtures for every rule, across syntaxes.
 * `lang` defaults to `html`.
 */
const CASES = {
  'accessible-component': {
    fail: [
      { code: '<swc-button><swc-icon slot="icon"></swc-icon></swc-button>' },
      { code: '<swc-close-button></swc-close-button>' },
      { code: '<swc-avatar src="a.png"></swc-avatar>' },
      { code: '<swc-progress-bar value="20"></swc-progress-bar>' },
      {
        code: 'const t = html`<swc-action-button><swc-icon slot="icon"></swc-icon></swc-action-button>`;',
        lang: 'js',
      },
      { code: 'const t = <SwcInfieldButton />;', lang: 'jsx' },
      {
        code: 'const t = <SpActionMenu><sp-menu-item>One</sp-menu-item></SpActionMenu>;',
        lang: 'jsx',
      },
      { code: '<sp-avatar is-decorative href="/me"></sp-avatar>' },
    ],
    pass: [
      { code: '<swc-button>Save</swc-button>' },
      {
        code: '<swc-button accessible-label="Edit"><swc-icon slot="icon"></swc-icon></swc-button>',
      },
      { code: '<swc-button><span>Save</span></swc-button>' },
      {
        code: '<swc-close-button accessible-label="Close"></swc-close-button>',
      },
      {
        code: '<swc-avatar src="a.png" alt="Ann"></swc-avatar><swc-avatar src="b.png" decorative></swc-avatar>',
      },
      {
        code: '<swc-meter value="3"><span slot="label">Storage</span></swc-meter>',
      },
      {
        code: 'const t = html`<swc-button>${label}</swc-button><swc-close-button accessible-label=${l}></swc-close-button>`;',
        lang: 'js',
      },
      {
        code: 'const t = <SpActionMenu label="More"><sp-menu-item>One</sp-menu-item></SpActionMenu>;',
        lang: 'jsx',
      },
    ],
  },
  'no-deprecated': {
    fail: [
      { code: '<sp-button variant="cta">Go</sp-button>' },
      { code: '<sp-button href="/x">Go</sp-button>' },
      { code: '<sp-slider>Volume</sp-slider>' },
      {
        code: 'const t = html`<sp-status-light variant="accent">On</sp-status-light>`;',
        lang: 'js',
      },
      {
        code: 'const t = <SpButton variant="overBackground">Go</SpButton>;',
        lang: 'jsx',
      },
    ],
    pass: [
      { code: '<sp-button variant="accent">Go</sp-button>' },
      {
        code: 'const t = html`<sp-button variant=${v}>Go</sp-button>`;',
        lang: 'js',
      },
    ],
  },
  'required-attributes': {
    fail: [
      {
        code: '<swc-tabs accessible-label="x"><swc-tab>One</swc-tab></swc-tabs>',
      },
      { code: '<swc-ui-icon></swc-ui-icon>' },
      { code: '<sp-theme color="light" scale="medium"></sp-theme>' },
      { code: 'const t = <SwcTabPanel>Body</SwcTabPanel>;', lang: 'jsx' },
    ],
    pass: [
      { code: '<swc-ui-icon icon="checkmark"></swc-ui-icon>' },
      {
        code: 'const t = html`<swc-tab tab-id=${id}>One</swc-tab>`;',
        lang: 'js',
      },
      {
        code: 'const t = html`<swc-ui-icon ...${spread}></swc-ui-icon>`;',
        lang: 'js',
      },
    ],
  },
  'valid-attribute-values': {
    fail: [
      { code: '<swc-button variant="cta">Go</swc-button>' },
      { code: '<swc-badge size="M">New</swc-badge>' },
      { code: '<swc-button disabled="false">Go</swc-button>' },
      {
        code: 'const t = html`<swc-accordion level="9"></swc-accordion>`;',
        lang: 'js',
      },
      {
        code: 'const t = <SwcButton fillStyle="outlined">Go</SwcButton>;',
        lang: 'jsx',
      },
      {
        code: '<sp-theme color="blue" scale="medium" system="spectrum"></sp-theme>',
      },
    ],
    pass: [
      {
        code: '<swc-button variant="accent" fill-style="outline" size="xl">Go</swc-button>',
      },
      { code: '<swc-avatar size="100" src="a.png" alt="A"></swc-avatar>' },
      {
        code: 'const t = html`<swc-button variant=${v} ?disabled=${d}>Go</swc-button>`;',
        lang: 'js',
      },
      {
        code: 'const t = <SwcButton variant={variant} fillStyle="outline">Go</SwcButton>;',
        lang: 'jsx',
      },
    ],
  },
  'valid-slot-names': {
    fail: [
      { code: '<swc-card><span slot="titel">Title</span></swc-card>' },
      {
        code: 'const t = html`<swc-accordion-item><span slot="heading">x</span></swc-accordion-item>`;',
        lang: 'js',
      },
      {
        code: 'const t = <SwcCard><h3 slot="header">x</h3></SwcCard>;',
        lang: 'jsx',
      },
    ],
    pass: [
      {
        code: '<swc-card><span slot="title">Title</span><p slot="description">x</p></swc-card>',
      },
      {
        code: 'const t = html`<swc-card><span slot=${s}>x</span></swc-card>`;',
        lang: 'js',
      },
      { code: '<div><span slot="anything">x</span></div>' },
    ],
  },
  'valid-slot-children': {
    fail: [
      { code: '<swc-accordion><div>x</div></swc-accordion>' },
      {
        code: '<swc-tabs accessible-label="x"><swc-tab-panel tab-id="1" slot="">x</swc-tab-panel></swc-tabs>',
      },
      {
        code: 'const t = html`<swc-thread-alert>x<swc-button slot="dismiss">Close</swc-button></swc-thread-alert>`;',
        lang: 'js',
      },
      {
        code: 'const t = <SpActionMenu label="x"><SwcButton>x</SwcButton></SpActionMenu>;',
        lang: 'jsx',
      },
    ],
    pass: [
      {
        code: '<swc-tabs accessible-label="x"><swc-tab tab-id="1">One</swc-tab><swc-tab-panel tab-id="1">Body</swc-tab-panel></swc-tabs>',
      },
      {
        code: '<sp-button><sp-icon-help slot="icon"></sp-icon-help>Help</sp-button>',
      },
      {
        code: '<swc-accordion><template><div></div></template></swc-accordion>',
      },
      {
        code: 'const t = <SwcAccordion><MyItem /></SwcAccordion>;',
        lang: 'jsx',
      },
    ],
  },
  'no-unknown-tags': {
    fail: [
      { code: '<swc-btn>Go</swc-btn>' },
      { code: 'const t = html`<swc-dropdown></swc-dropdown>`;', lang: 'js' },
      { code: 'const t = <SwcModal />;', lang: 'jsx' },
      { code: '<swc-icon-edti></swc-icon-edti>' },
    ],
    pass: [
      {
        code: '<swc-button>Go</swc-button><swc-icon-edit></swc-icon-edit><my-element></my-element><sp-made-up></sp-made-up>',
      },
      { code: 'const t = <SwcButton>Go</SwcButton>;', lang: 'jsx' },
    ],
  },
  'no-misprefixed-tags': {
    fail: [
      { code: '<spectrum-button>Go</spectrum-button>' },
      { code: '<s2-badge>New</s2-badge>' },
      { code: '<swc-button>Save</swc-button><sp-button>Cancel</sp-button>' },
      {
        code: 'const t = html`<swc-badge>x</swc-badge><sp-divider></sp-divider>`;',
        lang: 'js',
      },
    ],
    pass: [
      { code: '<sp-button>Go</sp-button><sp-picker label="x"></sp-picker>' },
      {
        code: '<swc-button>Go</swc-button><sp-picker label="Size"></sp-picker>',
      },
      { code: '<spectrum-custom-widget></spectrum-custom-widget>' },
    ],
  },
  'no-restricted-attributes': {
    fail: [
      { code: '<swc-button label="Save">Save</swc-button>' },
      { code: '<swc-button treatment="outline">Go</swc-button>' },
      {
        code: 'const t = html`<swc-badge colour=${c}>x</swc-badge>`;',
        lang: 'js',
      },
      { code: 'const t = <SwcButton isPrimary>Go</SwcButton>;', lang: 'jsx' },
    ],
    pass: [
      {
        code: '<swc-button id="a" class="b" data-x="1" aria-describedby="d" slot="s" title="t" accessible-label="x">Go</swc-button>',
      },
      {
        code: 'const t = html`<swc-button .foo=${x} @click=${y} ?disabled=${z}>Go</swc-button>`;',
        lang: 'js',
      },
      {
        code: 'const t = <SwcButton fillStyle="outline" accessibleLabel="Go" className="x" onClick={go} key="k">Go</SwcButton>;',
        lang: 'jsx',
      },
      { code: '<sp-button whatever="x">Go</sp-button><div madeup="x"></div>' },
    ],
  },
  'no-unknown-css-variable': {
    fail: [
      { code: 'swc-button { --swc-button-bg: red; }', lang: 'css' },
      { code: '.card { color: var(--swc-gray-8000); }', lang: 'css' },
      { code: '<swc-badge style="--swc-badge-colour: red">x</swc-badge>' },
      {
        code: 'const s = css`:host { padding: var(--swc-spacing-huge); }`;',
        lang: 'js',
      },
    ],
    pass: [
      {
        code: 'swc-button { --swc-button-border-radius: 4px; color: var(--swc-gray-800); }',
        lang: 'css',
      },
      { code: '.x { --my-var: 1; color: var(--other); }', lang: 'css' },
    ],
  },
  'no-mod-css-var-on-gen2': {
    fail: [
      {
        code: 'swc-button { --mod-button-background-color-default: red; }',
        lang: 'css',
      },
      {
        code: '<swc-button style="--spectrum-button-padding: 0">Go</swc-button>',
      },
      {
        code: '.toolbar > swc-badge:hover { color: var(--mod-badge-color); }',
        lang: 'css',
      },
      {
        code: '<swc-badge>x</swc-badge><style>.x { color: var(--spectrum-gray-800); }</style>',
      },
      {
        code: 'const t = <SwcButton style={{ "--mod-button-height": "40px" }}>Go</SwcButton>;',
        lang: 'jsx',
      },
    ],
    pass: [
      {
        code: 'sp-button { --mod-button-background-color-default: red; }',
        lang: 'css',
      },
      { code: '.card { color: var(--spectrum-gray-800); }', lang: 'css' },
      { code: 'swc-button span { --mod-x: 1; }', lang: 'css' },
    ],
  },
  'no-tailwind-classes': {
    fail: [
      { code: '<swc-button class="px-4 py-2 rounded-lg">Go</swc-button>' },
      {
        code: 'const t = html`<swc-badge class="bg-blue-500 text-sm ${extra}">x</swc-badge>`;',
        lang: 'js',
      },
      {
        code: 'const t = <SwcCard className="flex hover:shadow-lg md:w-1/2" />;',
        lang: 'jsx',
      },
    ],
    pass: [
      {
        code: '<div class="flex p-4"><swc-button class="save-action">Go</swc-button></div>',
      },
      { code: '<swc-button class="swc-theme-ish primary-cta">Go</swc-button>' },
    ],
  },
  'no-custom-background-gradients': {
    fail: [
      {
        code: 'swc-button { background: linear-gradient(90deg, #f0f, #0ff); }',
        lang: 'css',
      },
      {
        code: '<swc-card style="background-image: radial-gradient(red, blue)"></swc-card>',
      },
      {
        code: 'const s = css`swc-badge { --swc-badge-background-color-default: conic-gradient(red, blue); }`;',
        lang: 'js',
      },
    ],
    pass: [
      {
        code: '.hero { background: linear-gradient(red, blue); }',
        lang: 'css',
      },
      { code: 'swc-button { background: var(--swc-gray-100); }', lang: 'css' },
    ],
  },
  'no-display-override': {
    fail: [
      { code: 'swc-button { display: block !important; }', lang: 'css' },
      { code: '<swc-badge style="display: flex">x</swc-badge>' },
      {
        code: 'const t = <SwcButton style={{ display: "inline-grid" }}>Go</SwcButton>;',
        lang: 'jsx',
      },
    ],
    pass: [
      { code: 'swc-button.hidden { display: none; }', lang: 'css' },
      {
        code: '.wrapper { display: flex; } swc-button::part(x) { display: block; }',
        lang: 'css',
      },
    ],
  },
  'no-excessive-primary-actions': {
    fail: [
      {
        code: '<swc-button variant="accent">A</swc-button><swc-button variant="accent">B</swc-button><div><swc-button variant="accent">C</swc-button></div>',
      },
      {
        code: 'const t = html`<sp-button variant="cta">A</sp-button><swc-button variant="accent">B</swc-button>`;',
        lang: 'js',
        rules: { 'no-excessive-primary-actions': ['error', { max: 1 }] },
      },
    ],
    pass: [
      {
        code: '<swc-button variant="accent">Save</swc-button><swc-button variant="secondary">Cancel</swc-button>',
      },
      {
        code: 'const a = html`<swc-button variant="accent">A</swc-button>`; const b = html`<swc-button variant="accent">B</swc-button>`; const c = html`<swc-button variant="accent">C</swc-button>`;',
        lang: 'js',
      },
    ],
  },
  'no-invalid-parent-elements': {
    fail: [
      {
        code: '<swc-accordion-item><span slot="label">x</span></swc-accordion-item>',
      },
      { code: '<div><swc-tab tab-id="1">One</swc-tab></div>' },
      {
        code: 'const t = html`<section><swc-conversation-turn></swc-conversation-turn></section>`;',
        lang: 'js',
      },
      { code: 'const t = <div><SwcResponseStatusStep /></div>;', lang: 'jsx' },
      { code: '<swc-suggestion-item>Try</swc-suggestion-item>' },
    ],
    pass: [
      {
        code: '<swc-accordion><swc-accordion-item><span slot="label">x</span></swc-accordion-item></swc-accordion>',
      },
      {
        code: 'const t = html`<swc-tab tab-id="1">One</swc-tab>`;',
        lang: 'js',
      },
      {
        code: 'const t = <Wrapper><SwcConversationTurn /></Wrapper>;',
        lang: 'jsx',
      },
      {
        code: 'const t = html`<swc-conversation-thread>${turns.map((t) => html`<swc-conversation-turn></swc-conversation-turn>`)}</swc-conversation-thread>`;',
        lang: 'js',
      },
    ],
  },
  'no-missing-slotted-elements': {
    fail: [
      {
        code: '<swc-accordion><swc-accordion-item>Body</swc-accordion-item></swc-accordion>',
      },
      { code: '<swc-thread-alert>Something failed</swc-thread-alert>' },
      {
        code: 'const t = html`<swc-suggestion-group><swc-suggestion-item>x</swc-suggestion-item></swc-suggestion-group>`;',
        lang: 'js',
      },
      { code: 'const t = <SwcAccordion></SwcAccordion>;', lang: 'jsx' },
    ],
    pass: [
      {
        code: '<swc-thread-alert>Oops<swc-close-button slot="dismiss" accessible-label="Close"></swc-close-button></swc-thread-alert>',
      },
      {
        code: 'const t = html`<swc-accordion>${items}</swc-accordion>`;',
        lang: 'js',
      },
      {
        code: '<swc-suggestion-group><h3 slot="heading">Next</h3></swc-suggestion-group>',
      },
    ],
  },
  'no-nested-interactive-elements': {
    fail: [
      { code: '<a href="/x"><swc-button>Go</swc-button></a>' },
      {
        code: '<swc-button><swc-action-button>x</swc-action-button></swc-button>',
      },
      {
        code: '<swc-link><swc-close-button accessible-label="x"></swc-close-button></swc-link>',
      },
      {
        code: '<swc-accordion><swc-accordion-item><swc-button slot="label">x</swc-button></swc-accordion-item></swc-accordion>',
      },
      {
        code: 'const t = <button><SwcButton>Go</SwcButton></button>;',
        lang: 'jsx',
      },
    ],
    pass: [
      { code: '<a><swc-button>Go</swc-button></a>' },
      {
        code: '<swc-accordion><swc-accordion-item><span slot="label">x</span><swc-button slot="actions">Edit</swc-button></swc-accordion-item></swc-accordion>',
      },
      {
        code: '<sp-action-menu label="More"><sp-menu-item>One</sp-menu-item></sp-action-menu>',
      },
      {
        code: '<swc-text-field><span slot="description">See <a href="/rules">rules</a></span></swc-text-field>',
      },
    ],
  },
  'no-inline-event-handlers': {
    fail: [
      { code: '<swc-button onclick="save()">Save</swc-button>' },
      { code: '<div onmouseover="x()"></div>' },
      {
        code: 'const t = html`<swc-text-field oninput=${handler}></swc-text-field>`;',
        lang: 'js',
      },
    ],
    pass: [
      {
        code: 'const t = html`<swc-button @click=${save}>Save</swc-button>`;',
        lang: 'js',
      },
      {
        code: 'const t = <SwcButton onClick={save}>Save</SwcButton>;',
        lang: 'jsx',
      },
    ],
  },
  'no-per-component-theme-class': {
    fail: [
      { code: '<swc-button class="swc-theme--dark">Go</swc-button>' },
      {
        code: 'const t = <SwcCard className="swc-theme swc-theme--light" />;',
        lang: 'jsx',
      },
    ],
    pass: [
      {
        code: '<div class="swc-theme swc-theme--dark"><swc-button>Go</swc-button></div>',
      },
    ],
  },
  'no-deprecated-sp-tags': {
    fail: [
      { code: '<sp-button>Go</sp-button>' },
      { code: 'const t = <SpTextfield />;', lang: 'jsx' },
    ],
    pass: [
      {
        code: '<sp-picker label="x"></sp-picker><sp-dialog-wrapper headline="x"></sp-dialog-wrapper>',
      },
      {
        code: '<swc-button>Go</swc-button><sp-button>Mixed is reported by no-misprefixed-tags</sp-button>',
      },
    ],
  },
  'no-deprecated-packages': {
    fail: [
      {
        code: '{\n  "dependencies": {\n    "@spectrum-web-components/button": "^1.0.0"\n  }\n}',
        lang: 'json',
        filename: 'package.json',
      },
      {
        code: '{ "devDependencies": { "@spectrum-web-components/theme": "1.0.0" } }',
        lang: 'json',
        filename: 'package.json',
      },
    ],
    pass: [
      {
        code: '{ "dependencies": { "@adobe/spectrum-wc": "2.0.0", "@spectrum-web-components/picker": "1.0.0" } }',
        lang: 'json',
        filename: 'package.json',
      },
    ],
  },
};

describe('rule catalog', () => {
  test('ships 22 rules, each with fixtures', () => {
    assert.equal(RULE_NAMES.length, 22);
    assert.deepEqual(Object.keys(CASES).sort(), [...RULE_NAMES].sort());
    assert.deepEqual(Object.keys(rules).sort(), [...RULE_NAMES].sort());
  });

  test('presets', () => {
    const recommended = getPresetRules('recommended');
    const strict = getPresetRules('strict');
    const migration = getPresetRules('migration');
    assert.equal(recommended['swc/no-deprecated-sp-tags'], 'off');
    assert.equal(migration['swc/no-deprecated-packages'], 'warn');
    assert.ok(
      Object.entries(strict).every(
        ([id, s]) =>
          s === 'error' ||
          ruleDefinitions[id.slice(4)].meta.category === 'migration'
      )
    );
    assert.equal(configs.recommended[0].rules['swc/no-unknown-tags'], 'error');
  });
});

for (const [rule, { fail, pass }] of Object.entries(CASES)) {
  describe(rule, () => {
    fail.forEach(({ code, ...options }, index) => {
      test(`reports invalid ${options.lang ?? 'html'} #${index + 1}`, () => {
        assertReports(rule, code, options);
      });
    });
    pass.forEach(({ code, ...options }, index) => {
      test(`accepts valid ${options.lang ?? 'html'} #${index + 1}`, () => {
        assertClean(rule, code, options);
      });
    });
  });
}

describe('Firefly regressions (nested elements)', () => {
  test('finds an unlabeled <sp-picker> inside <sp-dialog-wrapper>', () => {
    const diagnostics = run(
      'accessible-component',
      '<sp-dialog-wrapper headline="Settings">\n  <sp-picker></sp-picker>\n</sp-dialog-wrapper>'
    );
    assert.equal(diagnostics.length, 1);
    assert.match(diagnostics[0].message, /<sp-picker>/);
    assert.equal(diagnostics[0].line, 2);
    assert.equal(diagnostics[0].column, 3);
  });

  test('finds a deprecated variant="cta" <sp-button> inside <sp-dialog-wrapper> and fixes it', () => {
    const source =
      'const t = html`<sp-dialog-wrapper headline="Save"><sp-button variant="cta">OK</sp-button></sp-dialog-wrapper>`;';
    const result = validateTemplate(source, { lang: 'js' });
    const deprecated = result.diagnostics.find(
      (d) => d.rule === 'swc/no-deprecated'
    );
    assert.ok(deprecated);
    assert.equal(deprecated.fixable, true);
    assert.equal(
      applyFixes(source, result.diagnostics),
      source.replace('variant="cta"', 'variant="accent"')
    );
  });

  test('walkElements visits every depth with parent and ancestors', () => {
    const doc = parseDocument(
      '<swc-card><div><swc-button>Go</swc-button></div></swc-card>',
      { lang: 'html' }
    );
    const seen = [];
    walkElements(doc.templates[0].elements, (element, parent, ancestors) => {
      seen.push(
        `${element.tagName}<${parent?.tagName ?? 'root'}>${ancestors.length}`
      );
    });
    assert.deepEqual(seen, [
      'swc-card<root>0',
      'div<swc-card>1',
      'swc-button<div>2',
    ]);
  });
});

describe('LLM hallucination stress test', () => {
  test('catches every invented detail on one element', () => {
    const result = validateTemplate(
      '<swc-btn variant="blue" class="p-4 bg-blue-500" onclick="go()" style="--mod-button-bg: red">Go</swc-btn>',
      { preset: 'strict' }
    );
    const byRule = Object.fromEntries(
      result.diagnostics.map((d) => [d.rule, d])
    );
    assert.equal(result.ok, false);
    assert.match(byRule['swc/no-unknown-tags'].suggestion, /<swc-button>/);
    assert.match(
      byRule['swc/no-tailwind-classes'].message,
      /"p-4", "bg-blue-500"/
    );
    assert.ok(byRule['swc/no-inline-event-handlers']);
    assert.match(
      byRule['swc/no-mod-css-var-on-gen2'].suggestion,
      /--swc-button-background-color-default/
    );
  });

  test('a corrected template passes', () => {
    const result = validateTemplate(
      '<div class="p-4"><swc-button variant="accent" style="--swc-button-background-color-default: red">Go</swc-button></div>',
      { preset: 'strict' }
    );
    assert.deepEqual(result.diagnostics, []);
    assert.equal(result.ok, true);
  });
});

describe('validator API', () => {
  test('returns the documented result shape', () => {
    const result = validateTemplate('<swc-badge size="M">x</swc-badge>');
    assert.deepEqual(Object.keys(result), ['ok', 'summary', 'diagnostics']);
    assert.deepEqual(result.summary, { errors: 1, warnings: 0, fixable: 0 });
    const [diagnostic] = result.diagnostics;
    assert.equal(diagnostic.rule, 'swc/valid-attribute-values');
    assert.equal(diagnostic.severity, 'error');
    assert.equal(diagnostic.line, 1);
    assert.equal(diagnostic.column, 12);
    assert.equal(diagnostic.suggestion, 'Did you mean "m"?');
    assert.equal(
      applyFixes('<swc-badge size="M">x</swc-badge>', result.diagnostics, {
        includeSuggestions: true,
      }),
      '<swc-badge size="m">x</swc-badge>'
    );
  });

  test('infers lang from filename and reports Markdown positions in the file', () => {
    const markdown =
      '# Title\n\nSome text.\n\n```html\n<swc-card>\n  <swc-btn>Go</swc-btn>\n</swc-card>\n```\n';
    const result = validateTemplate(markdown, { filename: 'docs/README.md' });
    const unknown = result.diagnostics.find(
      (d) => d.rule === 'swc/no-unknown-tags'
    );
    assert.deepEqual([unknown.line, unknown.column], [7, 3]);
  });

  test('reads TS templates and JSX trees nested in expressions', () => {
    const tsx = `
      type Props = { items: string[] };
      export const List = ({ items }: Props) => (
        <SwcAccordion>
          {items.map((item) => <SwcAccordionItem key={item}><p>Body</p></SwcAccordionItem>)}
        </SwcAccordion>
      );
    `;
    const diagnostics = run('no-missing-slotted-elements', tsx, {
      lang: 'tsx',
    });
    assert.equal(diagnostics.length, 1);
    assert.match(diagnostics[0].message, /slot="label"/);
  });

  test('rejects unknown rules, presets, and languages', () => {
    assert.throws(
      () => validateTemplate('', { rules: { 'swc/nope': 'error' } }),
      /Unknown rule/
    );
    assert.throws(
      () => validateTemplate('', { preset: 'loose' }),
      /Unknown preset/
    );
    assert.throws(
      () => validateTemplate('', { lang: 'vue' }),
      /Unsupported lang/
    );
  });

  test('reports invalid package.json as a parse error', () => {
    const result = validateTemplate('{ nope', { filename: 'package.json' });
    assert.equal(result.diagnostics[0].rule, 'swc/parse-error');
    assert.equal(result.ok, false);
  });

  describe('validatePaths', () => {
    let dir;
    before(() => {
      dir = fs.mkdtempSync(path.join(here, '.fixtures-'));
      fs.mkdirSync(path.join(dir, 'src'));
      fs.mkdirSync(path.join(dir, 'node_modules', 'dep'), { recursive: true });
      fs.writeFileSync(
        path.join(dir, 'src', 'page.html'),
        '<swc-btn>Go</swc-btn>'
      );
      fs.writeFileSync(
        path.join(dir, 'src', 'app.jsx'),
        'export const A = () => <SwcButton fillStyle="outlined">Go</SwcButton>;'
      );
      fs.writeFileSync(
        path.join(dir, 'src', 'theme.css'),
        'swc-button { display: flex; }'
      );
      fs.writeFileSync(path.join(dir, 'src', 'notes.txt'), '<swc-btn>');
      fs.writeFileSync(
        path.join(dir, 'node_modules', 'dep', 'index.html'),
        '<swc-btn>Go</swc-btn>'
      );
      fs.writeFileSync(
        path.join(dir, 'package.json'),
        JSON.stringify(
          { dependencies: { '@spectrum-web-components/badge': '^1.0.0' } },
          null,
          2
        )
      );
    });
    after(() => fs.rmSync(dir, { recursive: true, force: true }));

    test('scans directories, skips node_modules, and aggregates', async () => {
      const result = await validatePaths(['.'], {
        rootDir: dir,
        preset: 'migration',
      });
      assert.equal(result.summary.files, 4);
      assert.equal(result.ok, false);
      assert.deepEqual(
        result.diagnostics.map((d) => `${d.filename}:${d.rule}`).sort(),
        [
          'package.json:swc/no-deprecated-packages',
          path.join('src', 'app.jsx') + ':swc/valid-attribute-values',
          path.join('src', 'page.html') + ':swc/no-unknown-tags',
          path.join('src', 'theme.css') + ':swc/no-display-override',
        ].sort()
      );
    });

    test('supports globs and maxFiles', async () => {
      const result = await validatePaths(['src/*.{html,css}'], {
        rootDir: dir,
        maxFiles: 1,
      });
      assert.equal(result.summary.files, 1);
      assert.equal(result.summary.truncated, true);
    });
  });
});

describe('ESLint plugin', () => {
  const linter = new Linter({ configType: 'flat' });

  test('lints Lit templates with recursive traversal and autofix', () => {
    const code =
      'const t = html`<sp-dialog-wrapper headline="x"><sp-picker></sp-picker><sp-button variant="cta">Go</sp-button></sp-dialog-wrapper>`;';
    const messages = linter.verify(code, configs.recommended, {
      filename: 'app.js',
    });
    assert.deepEqual(
      messages.map((m) => [m.ruleId, m.line, m.column]),
      [
        ['swc/accessible-component', 1, 48],
        ['swc/no-deprecated', 1, 82],
      ]
    );
    const fixed = linter.verifyAndFix(code, configs.recommended, {
      filename: 'app.js',
    });
    assert.match(fixed.output, /variant="accent"/);
  });

  test('lints JSX with PascalCase wrappers and offers suggestions', () => {
    const messages = linter.verify(
      'const t = <SpActionMenu label="More"><SwcBtn>Go</SwcBtn></SpActionMenu>;',
      configs.recommended,
      { filename: 'app.jsx' }
    );
    const unknown = messages.find((m) => m.ruleId === 'swc/no-unknown-tags');
    assert.ok(unknown);
    assert.equal(unknown.suggestions.length, 1);
  });

  test('lints HTML, CSS, Markdown, and package.json through the processor', () => {
    const html = linter.verifyAndFix(
      '<p>\n  <sp-button variant="cta">Go</sp-button>\n</p>',
      configs.recommended,
      {
        filename: 'index.html',
      }
    );
    assert.equal(
      html.output,
      '<p>\n  <sp-button variant="accent">Go</sp-button>\n</p>'
    );

    const css = linter.verify(
      'swc-button {\n  display: grid;\n}',
      configs.recommended,
      { filename: 'app.css' }
    );
    assert.deepEqual(
      css.map((m) => [m.ruleId, m.line, m.column]),
      [['swc/no-display-override', 2, 3]]
    );

    const md = linter.verify(
      '# Hi\n\n```html\n<swc-btn>Go</swc-btn>\n```\n',
      configs.recommended,
      { filename: 'README.md' }
    );
    assert.deepEqual(
      md.map((m) => [m.ruleId, m.line]),
      [['swc/no-unknown-tags', 4]]
    );

    const pkg = linter.verify(
      '{\n  "dependencies": { "@spectrum-web-components/button": "1" }\n}',
      configs.migration,
      {
        filename: 'package.json',
      }
    );
    assert.deepEqual(
      pkg.map((m) => [m.ruleId, m.line]),
      [['swc/no-deprecated-packages', 2]]
    );
  });

  test('exposes plugin metadata and processors', () => {
    assert.equal(swc.meta.name, '@adobe/swc-lint');
    assert.ok(swc.processors.templates);
    assert.equal(configs.strict.length, 3);
  });
});

describe('descriptors', () => {
  test('parses CEM union types', () => {
    assert.deepEqual(parseUnionValues("'s' | 'm' | undefined"), ['s', 'm']);
    assert.deepEqual(parseUnionValues('3 | 2'), ['3', '2']);
    assert.equal(parseUnionValues('string | undefined'), null);
    assert.equal(parseUnionValues('null | number'), null);
  });

  test('builds descriptors from the live CEM (or snapshot) with tokens and icons', () => {
    const descriptors = loadDescriptors();
    const button = descriptors.components['swc-button'];
    assert.deepEqual(button.validAttributeValues.variant, [
      'primary',
      'secondary',
      'accent',
      'negative',
    ]);
    assert.ok(button.slots.some((s) => s.name === 'icon'));
    assert.ok(descriptors.cssProperties.has('--swc-button-border-radius'));
    assert.ok(descriptors.tokens.has('--swc-gray-800'));
    assert.ok(descriptors.components['swc-icon-edit']?.icon);
    assert.equal(descriptors.gen1ToGen2.get('sp-textfield'), 'swc-text-field');
    assert.deepEqual(
      descriptors.migratedPackages
        .get('@spectrum-web-components/radio')
        .tags.sort(),
      ['swc-radio', 'swc-radio-group']
    );
  });

  test('builds from a raw manifest and applies the overlay', () => {
    const cem = {
      modules: [
        {
          path: 'components/widget/Widget.ts',
          declarations: [
            {
              tagName: 'swc-widget',
              deprecated: 'Use swc-gadget.',
              attributes: [
                {
                  name: 'tone',
                  type: { text: "'calm' | 'loud'" },
                  deprecated: true,
                },
              ],
              slots: [{ name: 'label' }],
              cssProperties: [{ name: '--swc-widget-gap' }],
            },
          ],
        },
      ],
    };
    const descriptors = buildDescriptors({
      cem,
      tokens: ['--swc-gray-100'],
      overlay: { gen2: { 'swc-widget': { requiredAttributes: ['tone'] } } },
    });
    const widget = descriptors.components['swc-widget'];
    assert.equal(widget.deprecated, 'Use swc-gadget.');
    assert.deepEqual(widget.validAttributeValues.tone, ['calm', 'loud']);
    assert.deepEqual(widget.requiredAttributes, ['tone']);
    assert.ok(descriptors.cssProperties.has('--swc-widget-gap'));
    assert.deepEqual(
      normalizeCem(cem).components['swc-widget'].attributes[0].deprecated,
      'This API is deprecated.'
    );
  });

  test('icon snapshots round-trip', () => {
    const normalized = normalizeCem({
      modules: [
        {
          path: 'a',
          declarations: [
            {
              tagName: 'swc-icon-a',
              attributes: [{ name: 'size', type: { text: 'string' } }],
            },
          ],
        },
        {
          path: 'b',
          declarations: [
            {
              tagName: 'swc-icon-b',
              attributes: [{ name: 'size', type: { text: 'string' } }],
            },
          ],
        },
      ],
    });
    const expanded = expandIcons(compactIcons(normalized));
    assert.deepEqual(Object.keys(expanded.components), [
      'swc-icon-a',
      'swc-icon-b',
    ]);
    assert.equal(expanded.components['swc-icon-b'].attributes[0].name, 'size');
  });

  test('the bundled snapshot builds a complete fallback', () => {
    const snapshot = JSON.parse(
      fs.readFileSync(
        path.join(here, '../src/descriptors/snapshot.json'),
        'utf8'
      )
    );
    const descriptors = buildDescriptors({
      cem: snapshot.cem,
      icons: expandIcons(snapshot.icons),
      tokens: snapshot.tokens,
    });
    assert.ok(descriptors.components['swc-button'].fromCem);
    assert.ok(descriptors.components['swc-icon-edit']);
    assert.ok(descriptors.tokens.has('--swc-gray-800'));
  });
});
