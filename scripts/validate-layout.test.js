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
 * Seeded-violation fixtures for `scripts/validate-layout.js`, all in memory.
 *
 * Usage:
 *   node --test scripts/validate-layout.test.js
 */

import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { checkLayout, expectedFiles } from './validate-layout.js';

const SWC = 'gen2/packages/swc/components/badge';
const CORE = 'gen2/packages/core/components/badge';
const badgeFiles = [
  `${SWC}/Badge.ts`,
  `${SWC}/badge.css`,
  'gen2/packages/swc/components/badge.ts',
  `${SWC}/swc-badge.ts`,
  `${SWC}/badge.mdx`,
  `${SWC}/migration-guide.mdx`,
  `${SWC}/stories/badge.stories.ts`,
  `${SWC}/test/badge.test.ts`,
  `${SWC}/test/badge.a11y.spec.ts`,
  `${SWC}/test/vrt/badge.vrt.ts`,
  `${CORE}/Badge.base.ts`,
];
const manifest = (unit = {}) => ({
  units: {
    badge: {
      kind: 'full',
      genre: 'component',
      path: SWC,
      core: CORE,
      elements: ['swc-badge'],
      ...unit,
    },
  },
});

describe('validate:layout', () => {
  test('passes the Badge layout', () => {
    assert.deepEqual(checkLayout(manifest(), badgeFiles), []);
  });
  test('expects the sibling barrel, not a folder index.ts', () => {
    const files = [
      ...badgeFiles.filter(
        (f) => f !== 'gen2/packages/swc/components/badge.ts'
      ),
      `${SWC}/index.ts`,
    ];
    const errors = checkLayout(manifest(), files);
    assert.equal(errors.length, 1);
    assert.match(errors[0], /components\/badge\.ts: layout\/missing.*'index'/);
  });
  test('fails when the a11y spec is deleted', () => {
    const files = badgeFiles.filter((f) => !f.endsWith('.a11y.spec.ts'));
    const errors = checkLayout(manifest(), files);
    assert.equal(errors.length, 1);
    assert.match(errors[0], /badge\.a11y\.spec\.ts: layout\/missing/);
  });
  test('accepts an exception or todo, and fails once the file exists', () => {
    const files = badgeFiles.filter((f) => !f.endsWith('.a11y.spec.ts'));
    assert.deepEqual(
      checkLayout(manifest({ todo: { a11y: 'later' } }), files),
      []
    );
    assert.match(
      checkLayout(manifest({ exceptions: { a11y: 'reason' } }), badgeFiles)[0],
      /layout\/stale-exception/
    );
  });
  test('fails on an unlisted unit directory', () => {
    const files = [...badgeFiles, 'gen2/packages/swc/components/chip/Chip.ts'];
    assert.match(
      checkLayout(manifest(), files).join(),
      /chip: layout\/unlisted/
    );
  });
  test('fails on a kind that does not match the elements', () => {
    const errors = checkLayout(manifest({ kind: 'multi-element' }), badgeFiles);
    assert.match(errors.join(), /layout\/manifest/);
  });
  test('fails on a missing or unknown genre', () => {
    for (const genre of [undefined, 'controller']) {
      assert.match(
        checkLayout(manifest({ genre }), badgeFiles).join(),
        /layout\/manifest: genre must be one of/
      );
    }
  });
  test('expects the base class in the default core folder when core is omitted', () => {
    const files = badgeFiles.filter((f) => !f.endsWith('Badge.base.ts'));
    assert.match(
      checkLayout(manifest({ core: undefined }), files).join(),
      /Badge\.base\.ts: layout\/missing/
    );
    assert.deepEqual(
      checkLayout(
        manifest({ core: undefined, exceptions: { core: 'shared base' } }),
        files.filter((f) => !f.startsWith(CORE))
      ),
      []
    );
  });
  test('derives files for multi-element, css-only, internal, and core-only kinds', () => {
    const files = (unit) => expectedFiles(unit).map((entry) => entry.file);
    const tabs = files({
      kind: 'multi-element',
      genre: 'component',
      path: 'p/tabs',
      core: 'c/tabs',
      elements: ['swc-tabs', 'swc-tab-panel'],
    });
    assert.ok(tabs.includes('p/tabs/TabPanel.ts'));
    assert.ok(tabs.includes('p/tabs/tab-panel.css'));
    assert.ok(tabs.includes('c/tabs/TabPanel.base.ts'));
    const link = files({
      kind: 'css-only',
      genre: 'component',
      path: 'p/link',
      elements: [],
    });
    assert.ok(
      !link.some(
        (f) =>
          f.endsWith('.ts') && !f.includes('/test/') && !f.includes('/stories/')
      )
    );
    const internal = files({
      kind: 'internal',
      genre: 'component',
      path: 'p/x',
      elements: [],
    });
    assert.ok(internal.includes('p/x/x.internal.mdx'));
    assert.ok(!internal.includes('p/x/migration-guide.mdx'));
    const coreOnly = files({
      kind: 'core-only',
      core: 'c/alert',
      elements: ['swc-alert'],
    });
    assert.deepEqual(coreOnly, ['c/alert/Alert.base.ts']);
  });
});
