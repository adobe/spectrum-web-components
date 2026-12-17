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

import '@adobe/spectrum-wc/components/menu-item-checkbox/swc-menu-item-checkbox.js';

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
import { MenuItemCheckbox } from '../../MenuItemCheckbox.js';

const meta: Meta = {
  title: 'Menu/Menu item checkbox/Menu item checkbox VRT',
  component: 'swc-menu-item-checkbox',
  tags: ['dev'],
};

export default meta;

const ROW_INLINE_SIZE = 320;

interface MenuItemCheckboxCase extends CustomPropertyCase<`--swc-menu-item-checkbox-${string}`> {
  checked?: boolean;
  disabled?: boolean;
  forceState?: ForcedPseudoState;
}

const MENU_ITEM_CHECKBOX_PROPERTY_CASES: readonly MenuItemCheckboxCase[] = [
  {
    property: '--swc-menu-item-checkbox-size',
    value: '28px',
    checked: true,
  },
  {
    property: '--swc-menu-item-checkbox-corner-radius',
    value: '999px',
    checked: true,
  },
  {
    property: '--swc-menu-item-checkbox-border-color-default',
    value: '#e34850',
    checked: false,
  },
  {
    property: '--swc-menu-item-checkbox-border-color-hover',
    value: '#e34850',
    checked: false,
    forceState: 'hover',
  },
  {
    property: '--swc-menu-item-checkbox-border-color-focus',
    value: '#e34850',
    checked: false,
    forceState: 'focus-visible',
  },
  {
    property: '--swc-menu-item-checkbox-border-color-down',
    value: '#e34850',
    checked: false,
    forceState: 'active',
  },
  {
    property: '--swc-menu-item-checkbox-border-color-disabled',
    value: '#e34850',
    checked: false,
    disabled: true,
  },
  {
    property: '--swc-menu-item-checkbox-background-color-checked-default',
    value: '#1473e6',
    checked: true,
  },
  {
    property: '--swc-menu-item-checkbox-background-color-checked-hover',
    value: '#1473e6',
    checked: true,
    forceState: 'hover',
  },
  {
    property: '--swc-menu-item-checkbox-background-color-checked-focus',
    value: '#1473e6',
    checked: true,
    forceState: 'focus-visible',
  },
  {
    property: '--swc-menu-item-checkbox-background-color-checked-down',
    value: '#1473e6',
    checked: true,
    forceState: 'active',
  },
  {
    property: '--swc-menu-item-checkbox-background-color-checked-disabled',
    value: '#1473e6',
    checked: true,
    disabled: true,
  },
  {
    property: '--swc-menu-item-checkbox-checkmark-color',
    value: '#ffd700',
    checked: true,
  },
];

const renderRow = (testCase: MenuItemCheckboxCase, style?: string) => html`
  <div style="inline-size: ${ROW_INLINE_SIZE}px;">
    <swc-menu-item-checkbox
      ?checked=${Boolean(testCase.checked)}
      ?disabled=${Boolean(testCase.disabled)}
      data-force-state=${ifDefined(testCase.forceState)}
      style=${ifDefined(style)}
    >
      <span slot="label">Show rulers</span>
    </swc-menu-item-checkbox>
  </div>
`;

const coveredProperties = coveredCustomProperties(
  MENU_ITEM_CHECKBOX_PROPERTY_CASES
);

export const CustomProperties: Story = {
  render: () =>
    theme(
      customPropertyRows(MENU_ITEM_CHECKBOX_PROPERTY_CASES, renderRow),
      'light',
      'ltr'
    ),
  parameters: vrtParameters,
  play: async ({ canvasElement }) => {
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
    verifyCustomPropertyCoverage({
      customElementsManifest,
      modulePath: 'components/menu-item-checkbox/MenuItemCheckbox.ts',
      declarationName: 'MenuItemCheckbox',
      coveredProperties,
    });
  },
};
CustomProperties.storyName = 'Custom properties';
