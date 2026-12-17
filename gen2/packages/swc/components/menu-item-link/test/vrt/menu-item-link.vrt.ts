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
import { ifDefined } from 'lit/directives/if-defined.js';
import type { Meta, StoryObj as Story } from '@storybook/web-components';

import { MenuItemLink } from '@adobe/spectrum-wc/components/menu-item-link.js';
import { MENU_ITEM_VALID_SIZES } from '@adobe/spectrum-wc-core/components/menu-item/MenuItem.types.js';

import '@adobe/spectrum-wc-icons/swc-icon-copy.js';
import '@adobe/spectrum-wc/components/menu-item-link/swc-menu-item-link.js';
import '@adobe/spectrum-wc/components/thumbnail/swc-thumbnail.js';

import type { ForcedPseudoState } from '../../../../.storybook/helpers/index.js';
import {
  forcedColorsVrtParameters,
  forcePseudoState,
  theme,
  vrtParameters,
} from '../../../../.storybook/helpers/index.js';

const meta: Meta = {
  title: 'Menu/Menu item link/Menu item link VRT',
  component: 'swc-menu-item-link',
  tags: ['dev'],
};

export default meta;

const ROW_INLINE_SIZE = 300;
const SQUARE_SRC = './images/avatar-preview.png';

const renderLinkRows = (size: (typeof MENU_ITEM_VALID_SIZES)[number]) => html`
  <div
    style="display: flex; flex-direction: column; gap: 4px; inline-size: ${ROW_INLINE_SIZE}px;"
  >
    <span class="swc-Detail swc-Detail--sizeM">size=${size}</span>
    <swc-menu-item-link size=${size} href="#docs" current>
      <span slot="label">Documentation (current)</span>
    </swc-menu-item-link>
    <swc-menu-item-link
      size=${size}
      href="https://adobe.com"
      target="_blank"
      rel="noopener noreferrer"
    >
      <swc-icon-copy slot="visual"></swc-icon-copy>
      <span slot="label">Adobe</span>
      <span slot="description">Opens in a new tab</span>
    </swc-menu-item-link>
    <swc-menu-item-link
      size=${size}
      href="https://spectrum.adobe.com"
      target="_blank"
      rel="noopener noreferrer"
      hide-link-out-icon
    >
      <swc-thumbnail slot="visual">
        <img src=${SQUARE_SRC} alt="" />
      </swc-thumbnail>
      <span slot="label">Spectrum</span>
      <span slot="secondary">S2</span>
    </swc-menu-item-link>
    <swc-menu-item-link
      size=${size}
      href="https://adobe.com"
      target="_blank"
      disabled
    >
      <span slot="label">Disabled external link</span>
      <span slot="description">Unavailable destination</span>
    </swc-menu-item-link>
  </div>
`;

const statesSection = () => {
  const states: readonly {
    label: string;
    state?: ForcedPseudoState;
    disabled?: boolean;
  }[] = [
    { label: 'Default' },
    { label: 'Hover', state: 'hover' },
    { label: 'Keyboard focus', state: 'focus-visible' },
    { label: 'Active / down', state: 'active' },
    { label: 'Disabled', disabled: true },
    { label: 'Disabled focus', state: 'focus-visible', disabled: true },
  ];

  return html`
    <div
      style="display: flex; flex-direction: column; gap: 8px; inline-size: ${ROW_INLINE_SIZE}px;"
    >
      <span class="swc-Detail swc-Detail--sizeM">Interactive states</span>
      ${states.map(
        ({ label, state, disabled }) => html`
          <swc-menu-item-link
            href="https://adobe.com"
            target="_blank"
            ?disabled=${Boolean(disabled)}
            data-force-state=${ifDefined(state)}
          >
            <span slot="label">${label}</span>
            <span slot="description">External destination</span>
          </swc-menu-item-link>
        `
      )}
    </div>
  `;
};

const permutationsContent = () => html`
  <div
    style="display: flex; flex-wrap: wrap; gap: 24px; align-items: flex-start;"
  >
    ${MENU_ITEM_VALID_SIZES.map((size) => renderLinkRows(size))}
    ${statesSection()}
  </div>
`;

const applyForcedStates: NonNullable<Story['play']> = async ({
  canvasElement,
}) => {
  const items = [
    ...canvasElement.querySelectorAll<MenuItemLink>(
      'swc-menu-item-link[data-force-state]'
    ),
  ];
  await Promise.all(items.map((item) => item.updateComplete));
  items.forEach((item) => {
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
  });
};

export const LightLtr: Story = {
  render: () => theme(permutationsContent(), 'light', 'ltr'),
  parameters: vrtParameters,
  play: applyForcedStates,
};

export const DarkLtr: Story = {
  render: () => theme(permutationsContent(), 'dark', 'ltr'),
  parameters: vrtParameters,
  play: applyForcedStates,
};

export const LightRtl: Story = {
  render: () => theme(permutationsContent(), 'light', 'rtl'),
  parameters: vrtParameters,
  play: applyForcedStates,
};

export const ForcedColors: Story = {
  render: () => theme(permutationsContent(), 'light', 'ltr'),
  parameters: forcedColorsVrtParameters,
  play: applyForcedStates,
};
