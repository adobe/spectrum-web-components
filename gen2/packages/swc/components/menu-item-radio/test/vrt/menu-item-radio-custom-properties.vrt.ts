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

import { MenuItemRadio } from '@adobe/spectrum-wc/components/menu-item-radio.js';

import '@adobe/spectrum-wc/components/menu-item-radio/swc-menu-item-radio.js';

import type {
  CustomPropertyCase,
  ForcedPseudoState,
} from '../../../../.storybook/helpers/index.js';
import {
  coveredCustomProperties,
  customPropertyRows,
  forcePseudoState,
  theme,
  verifyCustomPropertyCoverage,
  vrtParameters,
} from '../../../../.storybook/helpers/index.js';
import customElementsManifest from '../../../../dist/custom-elements.json';

const meta: Meta = {
  title: 'Menu/Menu item radio/Menu item radio VRT',
  component: 'swc-menu-item-radio',
  tags: ['dev'],
};

export default meta;

const ROW_INLINE_SIZE = 320;

interface MenuItemRadioCase extends CustomPropertyCase<`--swc-menu-item-radio-${string}`> {
  checked?: boolean;
  disabled?: boolean;
  forceState?: ForcedPseudoState;
}

const MENU_ITEM_RADIO_PROPERTY_CASES: readonly MenuItemRadioCase[] = [
  {
    property: '--swc-menu-item-radio-size',
    value: '24px',
    checked: true,
  },
  {
    property: '--swc-menu-item-radio-checkmark-color-default',
    value: '#e34850',
    checked: true,
  },
  {
    property: '--swc-menu-item-radio-checkmark-color-hover',
    value: '#2d9d78',
    checked: true,
    forceState: 'hover',
  },
  {
    property: '--swc-menu-item-radio-checkmark-color-focus',
    value: '#9256d9',
    checked: true,
    forceState: 'focus-visible',
  },
  {
    property: '--swc-menu-item-radio-checkmark-color-down',
    value: '#e68619',
    checked: true,
    forceState: 'active',
  },
  {
    property: '--swc-menu-item-radio-checkmark-color-disabled',
    value: '#6e6e6e',
    checked: true,
    disabled: true,
  },
];

const renderRow = (testCase: MenuItemRadioCase, style?: string) => html`
  <div style="inline-size: ${ROW_INLINE_SIZE}px;">
    <swc-menu-item-radio
      ?checked=${Boolean(testCase.checked)}
      ?disabled=${Boolean(testCase.disabled)}
      data-force-state=${ifDefined(testCase.forceState)}
      style=${ifDefined(style)}
    >
      <span slot="label">Name</span>
    </swc-menu-item-radio>
  </div>
`;

const coveredProperties = coveredCustomProperties(
  MENU_ITEM_RADIO_PROPERTY_CASES
);

export const CustomProperties: Story = {
  render: () =>
    theme(
      customPropertyRows(MENU_ITEM_RADIO_PROPERTY_CASES, renderRow),
      'light',
      'ltr'
    ),
  parameters: vrtParameters,
  play: async ({ canvasElement }) => {
    const items = [
      ...canvasElement.querySelectorAll<MenuItemRadio>(
        'swc-menu-item-radio[data-force-state]'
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

    verifyCustomPropertyCoverage({
      customElementsManifest,
      modulePath: 'components/menu-item-radio/MenuItemRadio.ts',
      declarationName: 'MenuItemRadio',
      coveredProperties,
    });
  },
};
CustomProperties.storyName = 'Custom properties';
