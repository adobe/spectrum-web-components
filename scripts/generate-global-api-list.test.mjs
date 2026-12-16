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
import { spawnSync } from 'node:child_process';
import {
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

test('generates the complete public API from the gen2 manifest', (context) => {
  const root = mkdtempSync(join(tmpdir(), 'swc-global-api-'));
  context.after(() => rmSync(root, { recursive: true, force: true }));
  const packageDir = join(root, 'gen2/packages/swc');
  const docsDir = join(
    root,
    'CONTRIBUTOR-DOCS/03_project-planning/05_strategies'
  );
  mkdirSync(join(root, 'scripts'), { recursive: true });
  mkdirSync(join(packageDir, 'dist'), { recursive: true });
  mkdirSync(docsDir, { recursive: true });
  const script = join(root, 'scripts/generate-global-api-list.mjs');
  copyFileSync(
    new URL('./generate-global-api-list.mjs', import.meta.url),
    script
  );
  writeFileSync(
    join(packageDir, 'package.json'),
    JSON.stringify({ version: '1.2.3' })
  );
  writeFileSync(
    join(packageDir, 'dist/custom-elements.json'),
    JSON.stringify({
      modules: [
        {
          path: 'components/example/Example.ts',
          declarations: [
            {
              name: 'Example',
              tagName: 'swc-example',
              customElement: true,
              members: [
                {
                  kind: 'field',
                  name: 'size',
                  attribute: 'size',
                  description: 'The component size.',
                  type: { text: 'ExampleSize' },
                  parsedType: { text: "'s' | 'm' | 'l'" },
                  default: 'm',
                },
                { kind: 'field', name: 'internalValue', privacy: 'private' },
                {
                  kind: 'method',
                  name: 'focus',
                  parameters: [{ name: 'options', optional: true }],
                  return: { type: { text: 'void' } },
                },
              ],
              slots: [{ name: 'icon', description: 'An optional icon.' }],
              events: [
                {
                  name: 'change',
                  type: { text: 'Event' },
                  description: 'The value changed.',
                },
              ],
            },
          ],
        },
      ],
    })
  );
  const result = spawnSync(process.execPath, [script], { encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
  const output = readFileSync(join(docsDir, 'global-api-list.md'), 'utf8');
  assert.match(output, /updated from v\.1\.2\.3/);
  assert.match(
    output,
    /Example \| Component \| size \| The component size\. \| ExampleSize \| s \\\| m \\\| l \| m/
  );
  assert.match(output, /### `icon`/);
  assert.match(output, /An optional icon\./);
  assert.match(output, /### `change`/);
  assert.match(output, /The value changed\. \| Event/);
  assert.match(output, /### `focus`/);
  assert.match(output, /\(options\?\) => void/);
  assert.doesNotMatch(output, /internalValue/);
});
