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

// Seeded violations linted with the repository's stylelint.config.js, so a
// change to the config's file globs or rule options can't silently disable
// a check.

import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import stylelint from 'stylelint';

const repoRoot = fileURLToPath(new URL('../../', import.meta.url));

const HEADER = `/**
 * Copyright ${new Date().getFullYear()} Adobe. All rights reserved.
 * This file is licensed to you under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License. You may obtain a copy
 * of the License at http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software distributed under
 * the License is distributed on an "AS IS" BASIS, WITHOUT WARRANTIES OR REPRESENTATIONS
 * OF ANY KIND, either express or implied. See the License for the specific language
 * governing permissions and limitations under the License.
 */
`;

const GEN2_FILE = 'gen2/packages/swc/components/example/example.css';

/**
 * Lints `css` as if it were the file at `path` and returns the rule IDs
 * reported, including `--report-*-disables` problems.
 *
 * @param {string} css - The CSS after the license header.
 * @param {string} [path] - The repository-relative file path.
 * @returns {Promise<string[]>} The reported rule IDs.
 */
async function rulesFor(css, path = GEN2_FILE) {
  const { results } = await stylelint.lint({
    code: `${HEADER}\n${css}`,
    codeFilename: resolve(repoRoot, path),
    cwd: repoRoot,
  });
  return results[0].warnings.map((warning) => warning.rule);
}

test('a clean gen2 stylesheet passes', async () => {
  const rules = await rulesFor(
    ':host {\n  display: block;\n}\n\n:host([hidden]) {\n  display: none;\n}\n\n.swc-Example {\n  --_swc-example-size: 1px;\n\n  inline-size: var(--swc-example-size, var(--_swc-example-size));\n}\n'
  );
  assert.deepEqual(rules, []);
});

for (const [name, css, rule] of [
  [
    '--mod-* custom property',
    '.swc-Example {\n  --mod-example-size: 1px;\n}\n',
    'custom-property-pattern',
  ],
  [
    '--spectrum-* reference',
    '.swc-Example {\n  inline-size: var(--spectrum-example-size);\n}\n',
    'custom-property-pattern',
  ],
  [
    'unprefixed keyframes',
    '@keyframes spin {\n  to {\n    rotate: 1turn;\n  }\n}\n',
    'keyframes-name-pattern',
  ],
  [
    'non-swc class',
    '.selection-indicator {\n  inline-size: 1px;\n}\n',
    'selector-class-pattern',
  ],
  [
    'cursor: pointer on a control',
    '.swc-Example {\n  cursor: pointer;\n}\n',
    'declaration-property-value-disallowed-list',
  ],
  [
    ':host display without :host([hidden])',
    ':host {\n  display: block;\n}\n',
    'swc/host-hidden',
  ],
  [
    'invalid [.class] selector',
    '.swc-Example:not([.swc-Example--quiet]) {\n  inline-size: 1px;\n}\n',
    'swc/no-invalid-attribute-selector',
  ],
  [
    'disable without a description',
    '.swc-Example {\n  /* stylelint-disable-next-line declaration-property-value-disallowed-list */\n  cursor: pointer;\n}\n',
    '--report-descriptionless-disables',
  ],
  [
    'needless disable',
    '.swc-Example {\n  /* stylelint-disable-next-line declaration-property-value-disallowed-list -- not needed */\n  cursor: default;\n}\n',
    '--report-needless-disables',
  ],
]) {
  test(`gen2 reports ${name}`, async () => {
    assert.ok((await rulesFor(css)).includes(rule));
  });
}

test('the swc/host-hidden fix passes every other gen2 rule', async () => {
  const { code } = await stylelint.lint({
    code: `${HEADER}\n:host([open][quiet]) {\n  display: flex;\n}\n`,
    codeFilename: resolve(repoRoot, GEN2_FILE),
    cwd: repoRoot,
    fix: true,
  });
  assert.match(code, /display: none !important/);
  assert.deepEqual(await rulesFor(code.slice(HEADER.length + 1)), []);
});

test('gen1 keeps its --spectrum-* and --mod-* names', async () => {
  const rules = await rulesFor(
    '.spectrum-Example {\n  --mod-example-size: 1px;\n\n  inline-size: var(--spectrum-example-size);\n}\n',
    '1st-gen/packages/example/src/example.css'
  );
  assert.ok(!rules.includes('custom-property-pattern'));
});
