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

import { html, nothing } from 'lit';
import { ifDefined } from 'lit/directives/if-defined.js';
import type { Meta, StoryObj as Story } from '@storybook/web-components';

import { MenuItemLink } from '@adobe/spectrum-wc/components/menu-item-link.js';
import { MENU_VALID_SIZES } from '@adobe/spectrum-wc-core/components/menu/Menu.types.js';

import '@adobe/spectrum-wc-icons/swc-icon-copy.js';
import '@adobe/spectrum-wc/components/button/swc-button.js';
import '@adobe/spectrum-wc/components/menu/swc-menu.js';
import '@adobe/spectrum-wc/components/menu-item-link/swc-menu-item-link.js';
import '@adobe/spectrum-wc/components/thumbnail/swc-thumbnail.js';

import type { ForcedPseudoState } from '../../../../.storybook/helpers/index.js';
import {
  forcedColorsVrtParameters,
  forcePseudoState,
  theme,
} from '../../../../.storybook/helpers/index.js';
import {
  createOpenPlay,
  menuVrtParameters,
  vrtPage,
} from '../../../menu/test/vrt/menu-vrt-helpers.js';

const meta: Meta = {
  title: 'Menu/Menu item link/Menu item link VRT',
  component: 'swc-menu-item-link',
  tags: ['dev'],
};

export default meta;

const COLUMN_WIDTH = 340;
const COLUMN_GAP = 24;
const SIZE_ROW_GAP = 320;
const SIZE_BLOCK_HEIGHT = 960;
const SINGLE_BLOCK_HEIGHT = 500;
const SQUARE_SRC = './images/avatar-preview.png';

const menuForcedColorsVrtParameters = {
  ...menuVrtParameters,
  chromatic: forcedColorsVrtParameters.chromatic,
};

const openUncappedMenusForVrt = createOpenPlay({ uncapped: true });

interface LinkRowOptions {
  label: string;
  href?: string;
  target?: string;
  rel?: string;
  current?: boolean;
  disabled?: boolean;
  hideLinkOutIcon?: boolean;
  visual?: 'none' | 'icon' | 'thumbnail';
  description?: string;
  secondary?: string;
  forceState?: ForcedPseudoState;
}

const linkRow = ({
  label,
  href = 'https://adobe.com',
  target,
  rel,
  current = false,
  disabled = false,
  hideLinkOutIcon = false,
  visual = 'none',
  description,
  secondary,
  forceState,
}: LinkRowOptions) => html`
  <swc-menu-item-link
    href=${href}
    target=${ifDefined(target)}
    rel=${ifDefined(rel)}
    ?current=${current}
    ?disabled=${disabled}
    ?hide-link-out-icon=${hideLinkOutIcon}
    data-force-state=${ifDefined(forceState)}
  >
    ${visual === 'icon'
      ? html`
          <swc-icon-copy slot="visual"></swc-icon-copy>
        `
      : visual === 'thumbnail'
        ? html`
            <swc-thumbnail slot="visual">
              <img src=${SQUARE_SRC} alt="" />
            </swc-thumbnail>
          `
        : nothing}
    <span slot="label">${label}</span>
    ${description
      ? html`
          <span slot="description">${description}</span>
        `
      : nothing}
    ${secondary
      ? html`
          <span slot="secondary">${secondary}</span>
        `
      : nothing}
  </swc-menu-item-link>
`;

const SHAPE_ROWS: readonly LinkRowOptions[] = [
  { label: 'Documentation (current)', href: '#docs', current: true },
  {
    label: 'Adobe',
    target: '_blank',
    rel: 'noopener noreferrer',
    visual: 'icon',
    description: 'Opens in a new tab',
  },
  {
    label: 'Spectrum',
    href: 'https://spectrum.adobe.com',
    target: '_blank',
    rel: 'noopener noreferrer',
    hideLinkOutIcon: true,
    visual: 'thumbnail',
    secondary: 'S2',
  },
  {
    label: 'Disabled external link',
    target: '_blank',
    disabled: true,
    description: 'Unavailable destination',
  },
];

const STATE_ROWS: readonly LinkRowOptions[] = [
  { label: 'Default', target: '_blank', description: 'External destination' },
  {
    label: 'Hover',
    target: '_blank',
    description: 'External destination',
    forceState: 'hover',
  },
  {
    label: 'Keyboard focus',
    target: '_blank',
    description: 'External destination',
    forceState: 'focus-visible',
  },
  {
    label: 'Active / down',
    target: '_blank',
    description: 'External destination',
    forceState: 'active',
  },
  {
    label: 'Disabled',
    target: '_blank',
    description: 'External destination',
    disabled: true,
  },
  {
    label: 'Disabled focus',
    target: '_blank',
    description: 'External destination',
    disabled: true,
    forceState: 'focus-visible',
  },
];

const menuColumn = (
  id: string,
  label: string,
  rows: readonly LinkRowOptions[],
  size = 'm'
) => html`
  <div style="inline-size: ${COLUMN_WIDTH}px;">
    <swc-button id=${id}>${label}</swc-button>
    <swc-menu for=${id} size=${size} placement="bottom-start">
      ${rows.map((row) => linkRow(row))}
    </swc-menu>
  </div>
`;

const forceRowStates: NonNullable<Story['play']> = async ({
  canvasElement,
}) => {
  const items = [
    ...canvasElement.querySelectorAll<MenuItemLink>(
      'swc-menu-item-link[data-force-state]'
    ),
  ];
  await Promise.all(items.map((item) => item.updateComplete));
  for (const item of items) {
    const state = item.dataset.forceState as ForcedPseudoState;
    if (state === 'focus-visible') {
      if (item.focusElement) {
        forcePseudoState(item.focusElement, 'focus-visible');
      }
    } else {
      forcePseudoState(item, state);
      if (state === 'hover') {
        item.setAttribute('pointer-focus', '');
      }
    }
  }
};

const openMenusAndForceStates: NonNullable<Story['play']> = async (context) => {
  await openUncappedMenusForVrt(context);
  await forceRowStates(context);
};

export const Permutations: Story = {
  render: () =>
    vrtPage(html`
      <div
        style="display: flex; gap: ${COLUMN_GAP}px; align-items: flex-start;"
      >
        <div style="display: grid; min-block-size: ${SIZE_BLOCK_HEIGHT}px;">
          ${theme(
            html`
              <div
                style="display: flex; flex-direction: column; gap: ${SIZE_ROW_GAP}px;"
              >
                <div style="display: flex; gap: ${COLUMN_GAP}px;">
                  ${MENU_VALID_SIZES.slice(0, 2).map((size) =>
                    menuColumn(`link-perm-${size}`, size, SHAPE_ROWS, size)
                  )}
                </div>
                <div style="display: flex; gap: ${COLUMN_GAP}px;">
                  ${MENU_VALID_SIZES.slice(2).map((size) =>
                    menuColumn(`link-perm-${size}`, size, SHAPE_ROWS, size)
                  )}
                </div>
              </div>
            `,
            'light',
            'ltr'
          )}
        </div>
        <div
          style="display: flex; flex-direction: column; gap: ${COLUMN_GAP}px;"
        >
          <div style="display: grid; min-block-size: ${SINGLE_BLOCK_HEIGHT}px;">
            ${theme(
              menuColumn('link-perm-dark', 'm, dark', SHAPE_ROWS),
              'dark',
              'ltr'
            )}
          </div>
          <div style="display: grid; min-block-size: ${SINGLE_BLOCK_HEIGHT}px;">
            ${theme(
              menuColumn('link-perm-rtl', 'm, RTL', SHAPE_ROWS),
              'light',
              'rtl'
            )}
          </div>
        </div>
      </div>
    `),
  parameters: menuVrtParameters,
  play: openUncappedMenusForVrt,
};

export const States: Story = {
  render: () =>
    vrtPage(html`
      <div
        style="display: flex; gap: ${COLUMN_GAP}px; align-items: flex-start;"
      >
        <div style="display: grid; min-block-size: ${SINGLE_BLOCK_HEIGHT}px;">
          ${theme(
            menuColumn('link-states-light', 'm, light', STATE_ROWS),
            'light',
            'ltr'
          )}
        </div>
        <div style="display: grid; min-block-size: ${SINGLE_BLOCK_HEIGHT}px;">
          ${theme(
            menuColumn('link-states-dark', 'm, dark', STATE_ROWS),
            'dark',
            'ltr'
          )}
        </div>
      </div>
    `),
  parameters: menuVrtParameters,
  play: openMenusAndForceStates,
};

export const ForcedColors: Story = {
  render: () =>
    vrtPage(html`
      <div style="display: grid; min-block-size: ${SINGLE_BLOCK_HEIGHT}px;">
        ${theme(
          menuColumn('link-forced', 'Forced colors', STATE_ROWS),
          'light',
          'ltr'
        )}
      </div>
    `),
  parameters: menuForcedColorsVrtParameters,
  play: openMenusAndForceStates,
};
ForcedColors.storyName = 'Forced colors';
