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
import type { StoryObj as Story } from '@storybook/web-components';
import { expect, waitFor } from 'storybook/test';

import type { Menu } from '@adobe/spectrum-wc/components/menu/Menu.js';
import { MENU_VALID_SIZES } from '@adobe/spectrum-wc-core/components/menu/Menu.types.js';

import '@adobe/spectrum-wc/components/button/swc-button.js';
import '@adobe/spectrum-wc/components/menu/swc-menu.js';
import '@adobe/spectrum-wc/components/menu-item/swc-menu-item.js';
import '@adobe/spectrum-wc/components/menu-separator/swc-menu-separator.js';

import {
  forcedColorsVrtParameters,
  theme,
  vrtParameters,
} from '../../../../.storybook/helpers/index.js';
import preview from '../../../../.storybook/preview';

// Metadata

const meta = preview.meta({
  title: 'Menu/Menu separator/Menu separator VRT',
  component: 'swc-menu-separator',
  tags: ['dev'],
});

// Helpers
//
// The separator has no properties and no interactive states. Its inline
// inset follows the menu's `size` through `--swc-menu-item-padding-inline`,
// so the axes are theme, direction, forced colors, menu size and that
// property. Each menu also holds one `hidden` separator that must not render.

const SHADOW_BLEED = 24;

const separatorVrtParameters = {
  ...vrtParameters,
  styles: {
    ...vrtParameters.styles,
    paddingBlock: `${SHADOW_BLEED}px`,
    paddingBlockEnd: `${SHADOW_BLEED + 220}px`,
    paddingInline: `${SHADOW_BLEED * 2}px`,
  },
};

const separatorForcedColorsVrtParameters = {
  ...separatorVrtParameters,
  chromatic: forcedColorsVrtParameters.chromatic,
};

const renderMenu = (id: string, size = 'm', style = '') => html`
  <swc-button id=${id}>Edit</swc-button>
  <swc-menu for=${id} size=${size} style=${style} placement="bottom-start">
    <swc-menu-item><span slot="label">Cut</span></swc-menu-item>
    <swc-menu-item><span slot="label">Copy</span></swc-menu-item>
    <swc-menu-separator></swc-menu-separator>
    <swc-menu-item><span slot="label">Paste</span></swc-menu-item>
    <swc-menu-separator hidden></swc-menu-separator>
    <swc-menu-item><span slot="label">Paste special</span></swc-menu-item>
    <swc-menu-separator></swc-menu-separator>
    <swc-menu-item><span slot="label">Delete</span></swc-menu-item>
  </swc-menu>
`;

// Each column is wider than the 320px surface cap, so neighbouring surfaces
// never overlap. Surfaces are out of flow: each row's gap has to clear the
// tallest surface above it, and the themed panel needs an explicit height to
// hold the last row's surfaces.
const COLUMN_WIDTH = 340;
const COLUMN_GAP = 24;
const ROW_GAP = 320;
const SIZES_BLOCK_HEIGHT = 800;
const PADDING_OVERRIDE = '--swc-menu-item-padding-inline: 48px;';

const column = (id: string, label: string, size: string, style = '') => html`
  <div style="inline-size: ${COLUMN_WIDTH}px;">
    <div class="swc-Detail swc-Detail--sizeS">${label}</div>
    ${renderMenu(id, size, style)}
  </div>
`;

const columnRow = (columns: readonly unknown[]) => html`
  <div style="display: flex; gap: ${COLUMN_GAP}px;">${columns}</div>
`;

// Three columns at most, so every trigger stays inside the viewport at open
// time; otherwise `shift` clamps surfaces onto each other. The override sits
// next to its `m` reference.
const sizesPage = (prefix: string) => {
  const [s, m, l, xl] = MENU_VALID_SIZES.map((size) =>
    column(`${prefix}-${size}`, `size="${size}"`, size)
  );
  const override = column(
    `${prefix}-override`,
    `size="m", ${PADDING_OVERRIDE}`,
    'm',
    PADDING_OVERRIDE
  );
  return html`
    <div style="display: grid; min-block-size: ${SIZES_BLOCK_HEIGHT}px;">
      ${theme(
        html`
          <div
            style="display: flex; flex-direction: column; gap: ${ROW_GAP}px;"
          >
            ${columnRow([s, m, override])} ${columnRow([l, xl])}
          </div>
        `,
        'light',
        'ltr'
      )}
    </div>
  `;
};

// A captured still can't open the menu through interaction. VRT-only.
const openMenuForVrt: NonNullable<Story['play']> = async ({
  canvasElement,
}) => {
  const menus = [...canvasElement.querySelectorAll<Menu>('swc-menu')];
  await Promise.all(menus.map((menu) => menu.updateComplete));
  // `popover="auto"` light-dismisses the others, so `Sizes` could only show
  // one open menu. `manual` keeps every surface open.
  menus.forEach((menu) => {
    menu.shouldFlip = false;
    const surface = menu.shadowRoot?.querySelector<HTMLElement>('.swc-Menu');
    surface?.setAttribute('popover', 'manual');
    // The available-height cap would clip surfaces low on a tall page.
    surface?.style.setProperty('max-block-size', 'none');
  });
  menus.forEach((menu) => {
    menu.open = true;
  });
  await Promise.all(
    menus.map((menu) =>
      waitFor(() => expect(menu.hasAttribute('actual-placement')).toBe(true))
    )
  );
  (document.activeElement as HTMLElement | null)?.blur();
};

// VRT stories

export const Light = meta.story({
  render: () => theme(renderMenu('vrt-light'), 'light', 'ltr'),
  parameters: separatorVrtParameters,
  play: openMenuForVrt,
});

export const Dark = meta.story({
  render: () => theme(renderMenu('vrt-dark'), 'dark', 'ltr'),
  parameters: separatorVrtParameters,
  play: openMenuForVrt,
});

export const Rtl = meta.story({
  name: 'RTL',
  render: () => theme(renderMenu('vrt-rtl'), 'light', 'rtl'),
  parameters: separatorVrtParameters,
  play: openMenuForVrt,
});

// Forced colors replaces the whole palette, so the line needs its own snapshot.
export const ForcedColors = meta.story({
  render: () => theme(renderMenu('vrt-forced'), 'light', 'ltr'),
  parameters: separatorForcedColorsVrtParameters,
  play: openMenuForVrt,
});

// The inset tracks row padding at every size, and an override on the menu
// moves both the rows and the separators.
export const Sizes = meta.story({
  render: () => sizesPage('vrt-sizes'),
  parameters: separatorVrtParameters,
  play: openMenuForVrt,
});
