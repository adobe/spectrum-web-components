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
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';

import {
  buildEntries,
  checkBuildEntries,
  expectedEntrySpecifiers,
} from '../check-packed-packages.js';
import { repoRoot, stripCondition } from '../gen2-packages.js';

const name = '@adobe/spectrum-wc';
const pkg = {
  exports: stripCondition(
    JSON.parse(
      readFileSync(join(repoRoot, 'gen2/packages/swc/package.json'), 'utf-8')
    ).exports,
    'source'
  ),
};
const badge = [
  'dist/components/badge.js',
  'dist/components/badge.dev.js',
  'dist/components/badge.d.ts',
  'dist/components/badge/swc-badge.js',
  'dist/components/badge/swc-badge.dev.js',
  'dist/components/badge/swc-badge.d.ts',
  'dist/components/badge/Badge.js',
  'dist/components/badge/Badge.dev.js',
  'dist/components/badge/Badge.d.ts',
];
const isBadge = (problem) => /\/components\/badge(\.|\/)/.test(problem);

describe('build entries', () => {
  it('reads the library entries from the Vite config', async () => {
    const swc = await buildEntries('gen2/packages/swc');
    assert.ok(swc.includes('components/badge.ts'));
    assert.ok(swc.includes('components/badge/swc-badge.ts'));
    assert.ok(swc.includes('registry/index.ts'));
    assert.ok(
      (await buildEntries('gen2/packages/icons')).includes('src/Edit.ts')
    );
    assert.ok(
      (await buildEntries('gen2/packages/core')).includes(
        'components/badge/Badge.base.ts'
      )
    );
  });

  it('reports a build entry whose registration file is missing from the tarball', async () => {
    const expected = await expectedEntrySpecifiers(name);
    assert.ok(expected.includes(`${name}/components/badge.js`));
    const problems = checkBuildEntries(
      {
        name,
        pkg,
        files: badge.filter(
          (file) => file !== 'dist/components/badge/swc-badge.js'
        ),
      },
      expected
    ).filter(isBadge);
    assert.ok(
      problems.some((problem) =>
        problem.startsWith(
          `${name}/components/badge/swc-badge.js: the production target`
        )
      ),
      problems.join('\n')
    );
    assert.deepEqual(
      checkBuildEntries({ name, pkg, files: badge }, expected).filter(isBadge),
      []
    );
  });
});
