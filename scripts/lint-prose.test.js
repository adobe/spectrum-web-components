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
 * Seeded-violation fixtures for `scripts/lint-prose.js`, all in memory.
 *
 * Usage:
 *   node --test scripts/lint-prose.test.js
 */

import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { boldRatio, kindOf, lintProse, runProseLint } from './lint-prose.js';

const rules = (rel, source) => lintProse(rel, source).map((f) => f.rule);
const MDX = 'gen2/packages/swc/components/badge/badge.mdx';

describe('lint:prose scope', () => {
  test('classifies files', () => {
    assert.equal(kindOf('gen2/.changeset/fix-badge.md'), 'changeset');
    assert.equal(kindOf('gen2/.changeset/README.md'), null);
    assert.equal(kindOf('1st-gen/.changeset/fix-badge.md'), null);
    assert.equal(
      kindOf('gen2/packages/core/components/badge/Badge.base.ts'),
      'jsdoc'
    );
    assert.equal(kindOf(MDX), 'markdown');
    assert.equal(kindOf('CONTRIBUTOR-DOCS/a.md'), 'markdown');
    assert.equal(kindOf('gen2/AGENTS.md'), 'markdown');
    assert.equal(kindOf('1st-gen/AGENTS.md'), null);
    assert.equal(kindOf('1st-gen/packages/badge/README.md'), null);
  });
});

describe('lint:prose rules', () => {
  test('prose/em-dash in running prose, not in code', () => {
    assert.deepEqual(rules(MDX, 'Text — more.\n'), ['prose/em-dash']);
    assert.deepEqual(
      rules(MDX, 'A paragraph.\n\n> Read this — it matters.\n'),
      ['prose/em-dash']
    );
    assert.deepEqual(rules(MDX, 'Text `a — b` more.\n\n```\nx — y\n```\n'), []);
  });
  test('prose/em-dash allows tables, lists, headings, and descriptions', () => {
    const allowed = [
      '| `size` | — | The badge size |\n| - | - | - |\n',
      '- **Anatomy** — the parts of the badge\n- Plain item — with an aside\n',
      '1. First step — then the next\n   continued — on the next line\n',
      '## Phase 1 — Preparation\n',
      '**Status table** — use it to track progress.\n',
      '`Badge` — Fixed the size.\n',
      '`Meter`, `Progress Bar` — Added a warning.\n',
      '**Step 0 — Read the plan first.** Then start.\n',
      '---\ndescription: Badge docs — sizes and variants\n---\n\nBody.\n',
    ];
    for (const source of allowed) {
      assert.deepEqual(rules(MDX, source), [], source);
    }
    assert.deepEqual(rules(MDX, '**Status** is shown — or hidden.\n'), [
      'prose/em-dash',
    ]);
  });
  test('prose/em-dash in a changeset fails validate:changesets', () => {
    const rel = 'gen2/.changeset/fix-badge.md';
    const source =
      "---\n'@adobe/spectrum-wc': patch\n---\n\n**fix(badge):** Fixed it — finally.\n";
    const { errors } = runProseLint([rel], {}, () => source);
    assert.equal(errors.length, 1);
    assert.match(errors[0], /fix-badge\.md:5: prose\/em-dash/);
    const entry =
      "---\n'@adobe/spectrum-wc': patch\n---\n\n`Badge` — Fixed it.\n";
    assert.deepEqual(runProseLint([rel], {}, () => entry).errors, []);
    const code =
      "---\n'@adobe/spectrum-wc': patch\n---\n\nUse `a — b` now.\n\n```ts\nconst label = 'x — y';\n```\n";
    assert.deepEqual(runProseLint([rel], {}, () => code).errors, []);
  });
  test('changesets ignore the baseline', () => {
    const rel = 'gen2/.changeset/fix-badge.md';
    const { errors } = runProseLint(
      [rel],
      { [rel]: { 'prose/em-dash': 5 } },
      () => 'Fixed it — finally.\n'
    );
    assert.equal(errors.length, 1);
  });
  test('prose/em-dash in JSDoc prose, not in tags or code', () => {
    const rel = 'gen2/packages/core/components/badge/Badge.base.ts';
    const source =
      '/**\n * Size — the badge size.\n *\n * @param size — the badge size\n *   that wraps — here\n */\nconst a = "—";\n// x — y\n/** Plus icon — for the add button. */\n';
    assert.deepEqual(
      lintProse(rel, source).map((f) => [f.rule, f.line]),
      [['prose/em-dash', 2]]
    );
  });
  test('prose/em-dash skips fenced JSDoc examples, not one-line prose', () => {
    const rel = 'gen2/packages/core/components/badge/Badge.base.ts';
    const example =
      '/**\n * Example:\n *\n * ```ts\n * const label = "x — y";\n * ```\n */\n';
    assert.deepEqual(rules(rel, example), []);
    assert.deepEqual(
      rules(rel, '/** Called when a drag enters — not on every tick. */\n'),
      ['prose/em-dash']
    );
  });
  test('prose/kbd-chord', () => {
    assert.deepEqual(rules(MDX, 'Press <kbd>Shift+Tab</kbd>.\n'), [
      'prose/kbd-chord',
    ]);
    assert.deepEqual(
      rules(MDX, 'Press <kbd>Shift</kbd> + <kbd>Tab</kbd>.\n'),
      []
    );
    assert.deepEqual(rules(MDX, 'Press <kbd>+</kbd>.\n'), []);
  });
  test('prose/hard-wrap', () => {
    const wrapped =
      'This paragraph is long enough to count as prose that wraps onto\nthe next line in the middle of a sentence.\n';
    assert.deepEqual(rules(MDX, wrapped), ['prose/hard-wrap']);
    const list = '- First item\n- Second item\n\n| a | b |\n| - | - |\n';
    assert.deepEqual(rules(MDX, list), []);
    const jsx =
      '- <kbd>Tab</kbd>: Prettier prints this JSX-led paragraph and wraps it\n  at the print width, so it is not flagged.\n';
    assert.deepEqual(rules(MDX, jsx), []);
    const block =
      '<Callout>\n  Prettier formats JSX children at the print width, so this text\n  wraps on purpose.\n</Callout>\n';
    assert.deepEqual(rules(MDX, block), []);
  });
  test('prose/callout', () => {
    assert.deepEqual(rules(MDX, '> **Important**: read this.\n'), [
      'prose/callout',
    ]);
    assert.deepEqual(rules(MDX, '> ⚠️ **Important:** read this.\n'), []);
  });
  test('prose/wcag-link', () => {
    assert.deepEqual(rules(MDX, 'Meets WCAG 1.4.11 contrast.\n'), [
      'prose/wcag-link',
    ]);
    const linked =
      'Meets [WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html). Again, WCAG 1.4.11.\n';
    assert.deepEqual(rules(MDX, linked), []);
    assert.deepEqual(rules(MDX, '### WCAG 1.4.13 pointer bridge\n'), []);
  });
  test('prose/class-dot', () => {
    assert.deepEqual(rules(MDX, 'Apply the `.swc-Link` class.\n'), [
      'prose/class-dot',
    ]);
    assert.deepEqual(rules(MDX, 'Apply the `swc-Link` class.\n'), []);
  });
  test('prose/lorem-ipsum and prose/picsum', () => {
    assert.deepEqual(rules(MDX, 'Lorem ipsum dolor.\n'), ['prose/lorem-ipsum']);
    assert.deepEqual(
      rules(MDX, '```html\n<img src="https://picsum.photos/200" />\n```\n'),
      ['prose/picsum']
    );
  });
  test('Jira IDs are allowed', () => {
    assert.deepEqual(rules(MDX, 'Tracked in SWC-1234.\n'), []);
  });
  test('prose/bold-ratio in accessibility specifications', () => {
    const rel =
      'CONTRIBUTOR-DOCS/03_project-planning/03_components/badge/component-accessibility-specification.md';
    assert.ok(boldRatio('**all bold here** and a bit') > 0.3);
    assert.deepEqual(rules(rel, '**Mostly bold text here.** Short.\n'), [
      'prose/bold-ratio',
    ]);
    assert.deepEqual(
      rules(rel, 'Plain prose with one **bold** word in a long sentence.\n'),
      []
    );
  });
});

describe('lint:prose baseline', () => {
  const rel = '.ai/rules/example.md';
  const source = 'One — two — three.\n';
  test('tolerates findings up to the baseline count', () => {
    const { errors } = runProseLint(
      [rel],
      { [rel]: { 'prose/em-dash': 2 } },
      () => source
    );
    assert.deepEqual(errors, []);
  });
  test('fails when findings exceed the baseline', () => {
    const { errors } = runProseLint(
      [rel],
      { [rel]: { 'prose/em-dash': 1 } },
      () => source
    );
    assert.match(errors.at(-1), /baseline allows 1/);
  });
  test('fails when findings drop below the baseline, unless shrinking', () => {
    const baseline = { [rel]: { 'prose/em-dash': 3 } };
    const { errors } = runProseLint([rel], baseline, () => source);
    assert.match(errors.join(), /2 finding\(s\), baseline allows 3/);
    assert.deepEqual(
      runProseLint([rel], baseline, () => source, { allowShrink: true }).errors,
      []
    );
  });
  test('fails on a baseline entry for a file that is gone, in a full run', () => {
    const baseline = { 'gone.md': { 'prose/em-dash': 1 } };
    assert.deepEqual(runProseLint([], baseline).errors, []);
    assert.match(
      runProseLint([], baseline, undefined, { full: true }).errors.join(),
      /gone\.md: prose\/em-dash: not linted/
    );
  });
});
