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
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../..'
);

function runValidator(t, stories, canvases) {
  const root = fs.mkdtempSync(path.join(repoRoot, '.docs-validator-test-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const scripts = path.join(root, 'scripts');
  const component = path.join(root, 'gen2/packages/swc/components/example');
  fs.mkdirSync(scripts, { recursive: true });
  fs.mkdirSync(path.join(component, 'stories'), { recursive: true });
  fs.copyFileSync(
    path.join(repoRoot, 'scripts/validate-docs-pages.js'),
    path.join(scripts, 'validate-docs-pages.js')
  );
  fs.writeFileSync(path.join(root, 'package.json'), '{"type":"module"}');
  fs.writeFileSync(path.join(component, 'stories/example.stories.ts'), stories);
  fs.writeFileSync(
    path.join(component, 'example.mdx'),
    [
      "import * as Stories from './stories/example.stories';",
      '<Meta of={Stories} />',
      '<DocsFooter />',
      ...canvases.map((name) => `<Canvas of={Stories.${name}} />`),
    ].join('\n')
  );
  return spawnSync(
    process.execPath,
    [path.join(scripts, 'validate-docs-pages.js')],
    {
      encoding: 'utf8',
    }
  );
}

test('accepts CSF 3 object stories and their documentation references', (t) => {
  const result = runValidator(
    t,
    `const meta: Meta = { title: 'Example' };
     export const Options: Story = { tags: ['options'] };`,
    ['Options']
  );
  assert.equal(result.status, 0, result.stdout + result.stderr);
});

test('accepts CSF 4 stories, including custom typed factories', (t) => {
  const result = runValidator(
    t,
    `const meta = preview.type<{ args: { label: string } }>().meta({ title: 'Example' });
     export const Overview = meta.story({});
     export const lowerCase = meta.story();
     export const Options = meta.type<{ args: { extra: boolean } }>().story({
       tags: ['options'],
     });`,
    ['Overview', 'lowerCase', 'Options']
  );
  assert.equal(result.status, 0, result.stdout + result.stderr);
});

test('detects missing references and undocumented tagged CSF 4 stories', (t) => {
  const result = runValidator(
    t,
    `const meta = preview.meta({ title: 'Example' });
     export const Known = meta.story({});
     export const Unshown = meta.story({ tags: ['options'] });`,
    ['Known', 'Missing']
  );
  assert.equal(result.status, 1);
  assert.match(
    result.stdout,
    /Stories\.Missing.*references a story that does not exist/
  );
  assert.match(
    result.stdout,
    /story `Unshown` is tagged `options`.*has no <Canvas/
  );
  assert.doesNotMatch(
    result.stdout,
    /Stories\.Known.*references a story that does not exist/
  );
});

test('validates CSF 4 metadata titles', (t) => {
  const result = runValidator(
    t,
    `const meta = preview.type<{ args: { label: string } }>().meta({ title: 'Example Title' });
     export const Overview = meta.story({});`,
    ['Overview']
  );
  assert.equal(result.status, 1);
  assert.match(
    result.stdout,
    /meta title segment "Example Title" is not sentence case/
  );
});

test('continues to validate CSF 3 metadata titles', (t) => {
  const result = runValidator(
    t,
    `const meta: Meta = { title: 'Example Title' };
     export const Overview: Story = {};`,
    ['Overview']
  );
  assert.equal(result.status, 1);
  assert.match(
    result.stdout,
    /meta title segment "Example Title" is not sentence case/
  );
});

test('validates inherited and removed tags on extended stories', (t) => {
  const result = runValidator(
    t,
    `const meta = preview.meta({ title: 'Example' });
     const base = meta.story({ tags: ['options'] });
     export const Base = base.extend({});
     export const Derived = Base.extend({});
     export const Excluded = Base.extend({ tags: ['!options'] });`,
    ['Base']
  );
  assert.equal(result.status, 1);
  assert.match(
    result.stdout,
    /story `Derived` is tagged `options`.*has no <Canvas/
  );
  assert.doesNotMatch(result.stdout, /story `Excluded` is tagged/);
});
