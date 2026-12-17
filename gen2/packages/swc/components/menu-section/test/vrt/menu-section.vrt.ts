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

import { MENU_VALID_SIZES } from '@adobe/spectrum-wc-core/components/menu/Menu.types.js';

import '@adobe/spectrum-wc-icons/swc-icon-copy.js';
import '@adobe/spectrum-wc/components/button/swc-button.js';
import '@adobe/spectrum-wc/components/menu/swc-menu.js';
import '@adobe/spectrum-wc/components/menu-item/swc-menu-item.js';
import '@adobe/spectrum-wc/components/menu-section/swc-menu-section.js';
import '@adobe/spectrum-wc/components/menu-separator/swc-menu-separator.js';

import {
  forcedColorsVrtParameters,
  theme,
} from '../../../../.storybook/helpers/index.js';
import {
  createOpenPlay,
  menuVrtParameters,
  vrtPage,
} from '../../../menu/test/vrt/menu-vrt-helpers.js';

const meta: Meta = {
  title: 'Menu/Menu section/Menu section VRT',
  component: 'swc-menu-section',
  tags: ['dev'],
};

export default meta;

const COLUMN_WIDTH = 300;
const COLUMN_GAP = 24;
const SIZE_ROW_GAP = 420;
const SIZE_BLOCK_HEIGHT = 1040;
const SINGLE_BLOCK_HEIGHT = 500;

const menuSectionForcedColorsVrtParameters = {
  ...menuVrtParameters,
  chromatic: forcedColorsVrtParameters.chromatic,
};

const sectionedMenuColumn = (id: string, label: string, size = 'm') => html`
  <div style="inline-size: ${COLUMN_WIDTH}px;">
    <swc-button id=${id}>${label}</swc-button>
    <swc-menu for=${id} size=${size} placement="bottom-start">
      <swc-menu-section>
        <span slot="label">Export</span>
        <span slot="description">Save to your device</span>
        <swc-menu-item>
          <swc-icon-copy slot="visual"></swc-icon-copy>
          <span slot="label">Image</span>
        </swc-menu-item>
        <swc-menu-item>
          <span slot="label">Video</span>
        </swc-menu-item>
      </swc-menu-section>
      <swc-menu-separator></swc-menu-separator>
      <swc-menu-section>
        <span slot="label">Share</span>
        <swc-menu-item>
          <span slot="label">Copy link</span>
        </swc-menu-item>
        <swc-menu-item>
          <span slot="label">Email</span>
        </swc-menu-item>
      </swc-menu-section>
      <swc-menu-separator></swc-menu-separator>
      <swc-menu-section aria-label="Account actions">
        <swc-menu-item>
          <span slot="label">Sign out</span>
        </swc-menu-item>
      </swc-menu-section>
    </swc-menu>
  </div>
`;

const openMenus = createOpenPlay({ uncapped: true });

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
                    sectionedMenuColumn(`sec-perm-${size}`, size, size)
                  )}
                </div>
                <div style="display: flex; gap: ${COLUMN_GAP}px;">
                  ${MENU_VALID_SIZES.slice(2).map((size) =>
                    sectionedMenuColumn(`sec-perm-${size}`, size, size)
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
              sectionedMenuColumn('sec-perm-dark', 'm, dark'),
              'dark',
              'ltr'
            )}
          </div>
          <div style="display: grid; min-block-size: ${SINGLE_BLOCK_HEIGHT}px;">
            ${theme(
              sectionedMenuColumn('sec-perm-rtl', 'm, RTL'),
              'light',
              'rtl'
            )}
          </div>
        </div>
      </div>
    `),
  parameters: menuVrtParameters,
  play: openMenus,
};

export const ForcedColors: Story = {
  render: () =>
    vrtPage(html`
      <div style="display: grid; min-block-size: ${SINGLE_BLOCK_HEIGHT}px;">
        ${theme(
          sectionedMenuColumn('sec-forced', 'Forced colors'),
          'light',
          'ltr'
        )}
      </div>
    `),
  parameters: menuSectionForcedColorsVrtParameters,
  play: openMenus,
};
ForcedColors.storyName = 'Forced colors';
