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

import { html } from 'lit';
import type { Meta, StoryObj as Story } from '@storybook/web-components';

import {
  MENU_PLACEMENTS,
  type MenuPlacement,
} from '@adobe/spectrum-wc-core/components/menu/Menu.types.js';

import '@adobe/spectrum-wc/components/button/swc-button.js';
import '@adobe/spectrum-wc/components/menu/swc-menu.js';
import '@adobe/spectrum-wc/components/menu-item/swc-menu-item.js';

import { theme } from '../../../../.storybook/helpers/index.js';
import type { PlacementBase } from './menu-vrt-helpers.js';
import {
  createOpenPlay,
  menuVrtParameters,
  row,
  vrtPage,
} from './menu-vrt-helpers.js';

// Metadata

const meta: Meta = {
  title: 'Menu/Menu VRT',
  component: 'swc-menu',
  tags: ['dev'],
};

export default meta;

// Helpers

const DEFAULT_ROWS = html`
  <swc-menu-item><span slot="label">Cut</span></swc-menu-item>
  <swc-menu-item><span slot="label">Copy</span></swc-menu-item>
  <swc-menu-item><span slot="label">Paste</span></swc-menu-item>
`;

// The trigger carries the permutation's name: an open surface can cover or
// sit beside its trigger, so labelling the trigger keeps every case
// identifiable in a Chromatic diff.

const renderMenu = (
  placement: MenuPlacement,
  id: string,
  rows: unknown = DEFAULT_ROWS
) => html`
  <div style="display: grid; place-items: center;">
    <swc-button id=${id}>${placement}</swc-button>
    <swc-menu for=${id} placement=${placement}>${rows}</swc-menu>
  </div>
`;

const PLACEMENT_BASES = [
  'start',
  'end',
  'left',
  'right',
  'top',
  'bottom',
] as const satisfies readonly PlacementBase[];

const placementGroup = (base: PlacementBase, prefix: string) => {
  const placements = MENU_PLACEMENTS.filter((placement) =>
    placement.startsWith(`${base}-`)
  );
  return row(
    placements.map((placement, i) =>
      renderMenu(placement, `${prefix}-${base}-${i}`)
    ),
    base
  );
};

const placementRows = (prefix: string) =>
  PLACEMENT_BASES.map((base) => placementGroup(base, prefix));

// `--swc-placement-available-height` is the remaining viewport, so a tall
// surface low on a long page collapses. `uncapped` lifts the surface's own
// height cap for the row stories, whose point is to see every row rather than
// a scrolled slice.

const openManyMenusForVrt = createOpenPlay();

// VRT stories

export const Permutations: Story = {
  render: () =>
    theme(
      vrtPage(html`
        ${placementRows('permutations')}
      `),
      'light',
      'ltr'
    ),
  parameters: menuVrtParameters,
  play: openManyMenusForVrt,
};

// menu.css has `:dir()`-specific transforms for `start`/`end`. Runs every
// base, not just the logical ones, to confirm the physical sides stay put.
export const PermutationsRtl: Story = {
  render: () =>
    theme(
      vrtPage(html`
        ${placementRows('permutations-rtl')}
      `),
      'dark',
      'rtl'
    ),
  parameters: menuVrtParameters,
  play: openManyMenusForVrt,
};
PermutationsRtl.storyName = 'Permutations (RTL)';
