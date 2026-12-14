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

import swcHeader from '../index.js';

const HEADER = `/**
 * Copyright 2026 Example. All rights reserved.
 * Licensed under the Example License, Version 2.0.
 * See the LICENSE file for terms and conditions of use.
 */`;

const lint = (code, fix = false) =>
  stylelint.lint({
    code,
    config: { plugins: [swcHeader], rules: { 'swc/header': HEADER } },
    fix,
  });

const messages = async (code) =>
  (await lint(code)).results[0].warnings.map((warning) => warning.text);

test('accepts the exact header', async () => {
  assert.deepEqual(await messages(`${HEADER}\n\n.a {\n  color: red;\n}\n`), []);
});

test('reports a missing header', async () => {
  const [message] = await messages('.a {\n  color: red;\n}\n');
  assert.match(message, /Header is missing/);
});

test('reports an outdated header', async () => {
  const [message] = await messages(
    `${HEADER.replace('2026', '2019')}\n\n.a {\n  color: red;\n}\n`
  );
  assert.match(message, /Header is outdated/);
});

test('fix adds the header to a file without one', async () => {
  const { code } = await lint('.a {\n  color: red;\n}\n', true);
  assert.ok(code.startsWith(HEADER));
  assert.deepEqual(await messages(code), []);
});

test('fix replaces an outdated header', async () => {
  const { code } = await lint(
    `${HEADER.replace('2026', '2019')}\n\n.a {\n  color: red;\n}\n`,
    true
  );
  assert.ok(code.startsWith(HEADER));
  assert.ok(!code.includes('2019'));
});
