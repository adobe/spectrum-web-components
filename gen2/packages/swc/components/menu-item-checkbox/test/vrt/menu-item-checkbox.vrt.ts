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

import { MenuItemCheckbox } from '@adobe/spectrum-wc/components/menu-item-checkbox.js';
import { MENU_VALID_SIZES } from '@adobe/spectrum-wc-core/components/menu/Menu.types.js';

import '@adobe/spectrum-wc-icons/swc-icon-copy.js';
import '@adobe/spectrum-wc/components/button/swc-button.js';
import '@adobe/spectrum-wc/components/menu/swc-menu.js';
import '@adobe/spectrum-wc/components/menu-item-checkbox/swc-menu-item-checkbox.js';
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
  title: 'Menu/Menu item checkbox/Menu item checkbox VRT',
  component: 'swc-menu-item-checkbox',
  tags: ['dev'],
};

export default meta;

const COLUMN_WIDTH = 340;
const COLUMN_GAP = 24;
const SIZE_ROW_GAP = 420;
const SIZE_BLOCK_HEIGHT = 1120;
const SINGLE_BLOCK_HEIGHT = 560;
const SQUARE_SRC = './images/avatar-preview.png';
const DESCRIPTION = 'Displays alignment guides';
const SHORTCUT = '⌘R';

const menuCheckboxForcedColorsVrtParameters = {
  ...menuVrtParameters,
  chromatic: forcedColorsVrtParameters.chromatic,
};

const openUncappedMenusForVrt = createOpenPlay({ uncapped: true });

interface CheckboxRowOptions {
  label?: string;
  checked?: boolean;
  disabled?: boolean;
  visual?: 'none' | 'icon' | 'thumbnail';
  description?: string;
  secondary?: string;
  forceState?: ForcedPseudoState;
}

const checkboxRow = ({
  label = 'Show rulers',
  checked = false,
  disabled = false,
  visual = 'none',
  description,
  secondary,
  forceState,
}: CheckboxRowOptions = {}) => html`
  <swc-menu-item-checkbox
    ?checked=${checked}
    ?disabled=${disabled}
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
  </swc-menu-item-checkbox>
`;

const SHAPE_ROWS: readonly CheckboxRowOptions[] = [
  { label: 'Unchecked' },
  { label: 'Checked', checked: true },
  { label: 'With icon', checked: true, visual: 'icon', secondary: SHORTCUT },
  {
    label: 'With description',
    checked: false,
    visual: 'icon',
    description: DESCRIPTION,
    secondary: SHORTCUT,
  },
  {
    label: 'With thumbnail',
    checked: true,
    visual: 'thumbnail',
  },
  {
    label: 'With thumbnail and description',
    checked: true,
    visual: 'thumbnail',
    description: DESCRIPTION,
  },
  { label: 'Disabled unchecked', disabled: true },
  { label: 'Disabled checked', checked: true, disabled: true },
];

const STATE_ROWS: readonly CheckboxRowOptions[] = [
  { label: 'Default unchecked' },
  { label: 'Hover unchecked', forceState: 'hover' },
  { label: 'Focus unchecked', forceState: 'focus-visible' },
  { label: 'Pressed unchecked', forceState: 'active' },
  { label: 'Disabled unchecked', disabled: true },
  { label: 'Default checked', checked: true },
  { label: 'Hover checked', checked: true, forceState: 'hover' },
  { label: 'Focus checked', checked: true, forceState: 'focus-visible' },
  { label: 'Pressed checked', checked: true, forceState: 'active' },
  { label: 'Disabled checked', checked: true, disabled: true },
];

const menuColumn = (
  id: string,
  label: string,
  rows: readonly CheckboxRowOptions[],
  size = 'm'
) => html`
  <div style="inline-size: ${COLUMN_WIDTH}px;">
    <swc-button id=${id}>${label}</swc-button>
    <swc-menu for=${id} size=${size} placement="bottom-start">
      ${rows.map((row) => checkboxRow(row))}
    </swc-menu>
  </div>
`;

const forceRowStates: NonNullable<Story['play']> = async ({
  canvasElement,
}) => {
  const items = [
    ...canvasElement.querySelectorAll<MenuItemCheckbox>(
      'swc-menu-item-checkbox[data-force-state]'
    ),
  ];
  await Promise.all(items.map((item) => item.updateComplete));
  for (const item of items) {
    const state = item.dataset.forceState as ForcedPseudoState;
    forcePseudoState(item, state);
    if (state === 'hover') {
      item.setAttribute('pointer-focus', '');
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
                    menuColumn(`cb-perm-${size}`, size, SHAPE_ROWS, size)
                  )}
                </div>
                <div style="display: flex; gap: ${COLUMN_GAP}px;">
                  ${MENU_VALID_SIZES.slice(2).map((size) =>
                    menuColumn(`cb-perm-${size}`, size, SHAPE_ROWS, size)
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
              menuColumn('cb-perm-dark', 'm, dark', SHAPE_ROWS),
              'dark',
              'ltr'
            )}
          </div>
          <div style="display: grid; min-block-size: ${SINGLE_BLOCK_HEIGHT}px;">
            ${theme(
              menuColumn('cb-perm-rtl', 'm, RTL', SHAPE_ROWS),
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
            menuColumn('cb-states-light', 'm, light', STATE_ROWS),
            'light',
            'ltr'
          )}
        </div>
        <div style="display: grid; min-block-size: ${SINGLE_BLOCK_HEIGHT}px;">
          ${theme(
            menuColumn('cb-states-dark', 'm, dark', STATE_ROWS),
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
          menuColumn('cb-forced', 'Forced colors', STATE_ROWS),
          'light',
          'ltr'
        )}
      </div>
    `),
  parameters: menuCheckboxForcedColorsVrtParameters,
  play: openMenusAndForceStates,
};
ForcedColors.storyName = 'Forced colors';
