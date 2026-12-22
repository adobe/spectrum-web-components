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

import '@adobe/spectrum-wc/components/menu-item/swc-menu-item.js';
import '@adobe/spectrum-wc/components/menu-section/swc-menu-section.js';

import type { CustomPropertyCase } from '../../../../.storybook/helpers/index.js';
import {
  coveredCustomProperties,
  customPropertyRows,
  theme,
  verifyCustomPropertyCoverage,
  vrtParameters,
} from '../../../../.storybook/helpers/index.js';
import customElementsManifest from '../../../../dist/custom-elements.json';

const meta: Meta = {
  title: 'Menu/Menu section/Menu section VRT',
  component: 'swc-menu-section',
  tags: ['dev'],
};

export default meta;

const SECTION_INLINE_SIZE = 320;

type MenuSectionCase = CustomPropertyCase<`--swc-menu-section-${string}`>;

const MENU_SECTION_PROPERTY_CASES: readonly MenuSectionCase[] = [
  {
    property: '--swc-menu-section-header-min-block-size',
    value: '56px',
  },
  {
    property: '--swc-menu-section-header-padding-block',
    value: '16px',
  },
  {
    property: '--swc-menu-section-header-padding-inline',
    value: '28px',
  },
  {
    property: '--swc-menu-section-label-color',
    value: '#1473e6',
  },
  {
    property: '--swc-menu-section-label-font-size',
    value: '20px',
  },
  {
    property: '--swc-menu-section-label-font-weight',
    value: '400',
  },
  {
    property: '--swc-menu-section-label-line-height',
    value: '32px',
  },
  {
    property: '--swc-menu-section-text-gap',
    value: '12px',
  },
  {
    property: '--swc-menu-section-description-color',
    value: '#e34850',
  },
  {
    property: '--swc-menu-section-description-font-size',
    value: '16px',
  },
  {
    property: '--swc-menu-section-description-line-height',
    value: '26px',
  },
];

const renderSection = (_testCase: MenuSectionCase, style?: string) => html`
  <div style="inline-size: ${SECTION_INLINE_SIZE}px;">
    <swc-menu-section style=${ifDefined(style)}>
      <span slot="label">Export</span>
      <span slot="description">Save to your device</span>
      <swc-menu-item><span slot="label">Image</span></swc-menu-item>
    </swc-menu-section>
  </div>
`;

const coveredProperties = coveredCustomProperties(MENU_SECTION_PROPERTY_CASES);

export const CustomProperties: Story = {
  render: () =>
    theme(
      customPropertyRows(MENU_SECTION_PROPERTY_CASES, renderSection),
      'light',
      'ltr'
    ),
  parameters: vrtParameters,
  play: async () => {
    verifyCustomPropertyCoverage({
      customElementsManifest,
      modulePath: 'components/menu-section/MenuSection.ts',
      declarationName: 'MenuSection',
      coveredProperties,
    });
  },
};
CustomProperties.storyName = 'Custom properties';
