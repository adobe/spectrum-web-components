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
 * Fixtures for `scripts/generate-status-tables.js`, all in memory.
 *
 * Usage:
 *   node --test scripts/generate-status-tables.test.js
 */

import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import {
  listResources,
  phaseCells,
  renderStatus,
  replaceBlock,
  usedBy,
} from './generate-status-tables.js';

describe('status table', () => {
  const unit = {
    kind: 'full',
    genre: 'component',
    path: 's/badge',
    core: 'c/badge',
    elements: ['swc-badge'],
  };
  const all = new Set([
    's/badge/Badge.ts',
    's/badge/badge.css',
    's/badge/swc-badge.ts',
    's/badge.ts',
    's/badge/stories/badge.stories.ts',
    's/badge/badge.mdx',
    's/badge/migration-guide.mdx',
    's/badge/test/badge.test.ts',
    's/badge/test/badge.a11y.spec.ts',
    's/badge/test/vrt/badge.vrt.ts',
    'c/badge/Badge.base.ts',
  ]);

  test('marks every phase done for a complete unit', () => {
    assert.deepEqual(phaseCells(unit, all, true), Array(8).fill('✓'));
  });
  test('leaves a phase open when its artifact is missing', () => {
    const files = new Set([...all].filter((f) => !f.endsWith('.a11y.spec.ts')));
    const cells = phaseCells(unit, files, false);
    assert.equal(cells[0], '');
    assert.equal(cells[3], '');
    assert.equal(cells[7], '');
  });
  test('gives a gen1 child element the row of the unit that holds it', () => {
    const manifest = {
      units: {
        'radio-group': {
          ...unit,
          kind: 'multi-element',
          elements: ['swc-radio', 'swc-radio-group'],
        },
      },
    };
    const row = renderStatus(
      manifest,
      new Set(['1st-gen/packages/radio/package.json'])
    )
      .split('\n')
      .find((line) => line.startsWith('| Radio '));
    assert.match(row, /\| in Radio group \|/);
    assert.ok(row.includes('✓'));
  });
  test('shows not started without a unit', () => {
    assert.deepEqual(phaseCells(undefined, all, false), Array(8).fill(''));
  });
  test('replaces only the marked block and reports damaged markers', () => {
    const text =
      'a\n<!-- swc:status:start -->\nold\n<!-- swc:status:end -->\nb';
    assert.equal(
      replaceBlock(text, 'status', 'new').text,
      'a\n<!-- swc:status:start -->\n\nnew\n\n<!-- swc:status:end -->\nb'
    );
    assert.match(replaceBlock('a', 'status', 'new').error, /expected one/);
  });
});

describe('shared resources', () => {
  test('leave out barrels and Vitest setup files', () => {
    const ids = listResources([
      'gen2/packages/core/utils/index.ts',
      'gen2/packages/core/utils/progress-range.ts',
      'gen2/packages/swc/utils/test-setup.ts',
      'gen2/packages/swc/utils/fast-check-global-setup.ts',
    ]).map(({ module }) => module);
    assert.deepEqual(ids, ['gen2/packages/core/utils/progress-range']);
  });
});

describe('used-by table', () => {
  const sources = {
    'gen2/packages/core/controllers/slot-presence-controller/src/slot-presence-controller.ts':
      'export class SlotPresenceController {}',
    'gen2/packages/core/controllers/slot-presence-controller.ts':
      "export * from './slot-presence-controller/src/slot-presence-controller.js';",
    'gen2/packages/core/mixins/linear-progress-mixin.ts':
      "import { SlotPresenceController } from '../controllers/slot-presence-controller.js';\nexport const LinearProgressMixin = 1;",
    'gen2/packages/core/components/meter/Meter.base.ts':
      "import { LinearProgressMixin } from '@adobe/spectrum-wc-core/mixins.js';",
    'gen2/packages/core/components/badge/Badge.base.ts':
      "import {\n  SlotPresenceController,\n} from '@adobe/spectrum-wc-core/controllers.js';",
    // Only the concrete class uses the mixin, so units that extend BadgeBase don't.
    'gen2/packages/swc/components/badge/Badge.ts':
      "import { LinearProgressMixin } from '@adobe/spectrum-wc-core/mixins.js';",
    'gen2/packages/swc/components/chip/Chip.ts':
      "import { BadgeBase } from '@adobe/spectrum-wc-core/components/badge/Badge.base.js';\nexport class Chip extends BadgeBase {}",
    'gen2/packages/swc/components/tag/Tag.ts':
      "import { BadgeBase } from '@adobe/spectrum-wc-core/components/badge/Badge.base.js';\nconst isBadge = (el) => el instanceof BadgeBase;",
    'gen2/packages/swc/components/badge/stories/badge.stories.ts':
      "import { LinearProgressMixin } from '@adobe/spectrum-wc-core/mixins.js';",
  };
  test('finds direct and indirect users from imports, ignoring stories', () => {
    const rows = usedBy(Object.keys(sources), (f) => sources[f]);
    const users = (id) =>
      Object.fromEntries(rows.find((r) => r.resource.id === id).users);
    assert.deepEqual(users('slot-presence-controller'), {
      badge: null,
      chip: 'BadgeBase',
      meter: 'linear-progress-mixin',
    });
    assert.deepEqual(users('linear-progress-mixin'), {
      badge: null,
      meter: null,
    });
  });
  test('follows a base class chain through a unit that is also a direct user', () => {
    const chain = {
      ...sources,
      'gen2/packages/swc/components/chip/Chip.ts':
        "import { SlotPresenceController } from '@adobe/spectrum-wc-core/controllers.js';",
      'gen2/packages/core/components/chip/Chip.base.ts':
        "import { BadgeBase } from '../badge/Badge.base.js';\nexport class ChipBase extends BadgeBase {}",
      'gen2/packages/core/components/pill/Pill.base.ts':
        "import { ChipBase } from '../chip/Chip.base.js';\nexport class PillBase extends ChipBase {}",
    };
    const row = usedBy(Object.keys(chain), (f) => chain[f]).find(
      (r) => r.resource.id === 'slot-presence-controller'
    );
    assert.equal(row.users.get('chip'), null);
    assert.equal(row.users.get('pill'), 'ChipBase');
  });
});
