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

import '@adobe/spectrum-wc-icons/swc-icon-copy.js';
import '@adobe/spectrum-wc/components/menu-item-link/swc-menu-item-link.js';
import '@adobe/spectrum-wc/components/thumbnail/swc-thumbnail.js';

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
  title: 'Menu/Menu item link/Menu item link VRT',
  component: 'swc-menu-item-link',
  tags: ['dev'],
};

export default meta;

const SQUARE_SRC = './images/avatar-preview.png';
const ROW_INLINE_SIZE = 320;
const DESCRIPTION = 'Opens the reference documentation';
const SECONDARY = 'Docs';
const WRAPPING_LABEL =
  'Open the complete Spectrum Web Components migration documentation page';
const WRAPPING_DESCRIPTION =
  'Includes component API tables, accessibility guidance, and styling tokens for Spectrum 2';

interface RowContent {
  label?: string;
  icon?: boolean;
  thumbnail?: boolean;
  description?: string;
  secondary?: string;
  external?: boolean;
  disabled?: boolean;
}

interface MenuItemLinkCase extends CustomPropertyCase<`--swc-menu-item-${string}`> {
  content: RowContent;
  forceState?: ForcedPseudoState;
}

const MENU_ITEM_LINK_PROPERTY_CASES: readonly MenuItemLinkCase[] = [
  {
    property: '--swc-menu-item-min-block-size',
    value: '72px',
    content: {},
    forceState: 'hover',
  },
  {
    property: '--swc-menu-item-padding-block',
    value: '24px',
    content: {},
    forceState: 'hover',
  },
  {
    property: '--swc-menu-item-padding-inline',
    value: '48px',
    content: {},
    forceState: 'hover',
  },
  {
    property: '--swc-menu-item-gap',
    value: '40px',
    content: { icon: true, secondary: SECONDARY },
    forceState: 'hover',
  },
  {
    property: '--swc-menu-item-corner-radius',
    value: '24px',
    content: {},
    forceState: 'hover',
  },
  {
    property: '--swc-menu-item-background-color',
    value: 'magenta',
    content: {},
  },
  {
    property: '--swc-menu-item-background-color-hover',
    value: 'magenta',
    content: {},
    forceState: 'hover',
  },
  {
    property: '--swc-menu-item-background-color-focus',
    value: 'magenta',
    content: {},
    forceState: 'focus-visible',
  },
  {
    property: '--swc-menu-item-background-color-down',
    value: 'magenta',
    content: {},
    forceState: 'active',
  },
  {
    property: '--swc-menu-item-label-color',
    value: 'magenta',
    content: {},
  },
  {
    property: '--swc-menu-item-label-font-size',
    value: '28px',
    content: {},
  },
  {
    property: '--swc-menu-item-label-line-height',
    value: '48px',
    content: { label: WRAPPING_LABEL },
  },
  {
    property: '--swc-menu-item-text-gap',
    value: '24px',
    content: { description: DESCRIPTION },
  },
  {
    property: '--swc-menu-item-description-color',
    value: 'magenta',
    content: { description: DESCRIPTION },
  },
  {
    property: '--swc-menu-item-description-font-size',
    value: '24px',
    content: { description: DESCRIPTION },
  },
  {
    property: '--swc-menu-item-description-line-height',
    value: '48px',
    content: { description: WRAPPING_DESCRIPTION },
  },
  {
    property: '--swc-menu-item-secondary-color',
    value: 'magenta',
    content: { secondary: SECONDARY },
  },
  {
    property: '--swc-menu-item-icon-size',
    value: '48px',
    content: { icon: true },
  },
  {
    property: '--swc-menu-item-thumbnail-size',
    value: '80px',
    content: { thumbnail: true, description: DESCRIPTION },
  },
  {
    property: '--swc-menu-item-link-out-icon-color-default',
    value: 'magenta',
    content: { external: true },
  },
  {
    property: '--swc-menu-item-link-out-icon-color-hover',
    value: 'magenta',
    content: { external: true },
    forceState: 'hover',
  },
  {
    property: '--swc-menu-item-link-out-icon-color-focus',
    value: 'magenta',
    content: { external: true },
    forceState: 'focus-visible',
  },
  {
    property: '--swc-menu-item-link-out-icon-color-down',
    value: 'magenta',
    content: { external: true },
    forceState: 'active',
  },
  {
    property: '--swc-menu-item-link-out-icon-color-disabled',
    value: 'magenta',
    content: { external: true, disabled: true },
  },
];

const renderPropertyCase = (testCase: MenuItemLinkCase, style?: string) => {
  const {
    label = 'Documentation',
    icon,
    thumbnail,
    description,
    secondary,
    external,
    disabled,
  } = testCase.content;
  return html`
    <div style="inline-size: ${ROW_INLINE_SIZE}px;">
      <swc-menu-item-link
        href="https://adobe.com"
        target=${ifDefined(external ? '_blank' : undefined)}
        ?disabled=${Boolean(disabled)}
        style=${ifDefined(style)}
        data-force-state=${ifDefined(testCase.forceState)}
      >
        ${icon
          ? html`
              <swc-icon-copy slot="visual"></swc-icon-copy>
            `
          : nothing}
        ${thumbnail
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
    </div>
  `;
};

const customPropertiesContent = () =>
  customPropertyRows(MENU_ITEM_LINK_PROPERTY_CASES, renderPropertyCase);

const forceRowStates: NonNullable<Story['play']> = async ({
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

const verifyCoverage = async () => {
  await verifyCustomPropertyCoverage({
    customElementsManifest,
    modulePath: 'components/menu-item-link/MenuItemLink.ts',
    declarationName: 'MenuItemLink',
    coveredProperties: coveredCustomProperties(MENU_ITEM_LINK_PROPERTY_CASES),
  });
};

export const CustomProperties: Story = {
  render: () => theme(customPropertiesContent(), 'light', 'ltr'),
  parameters: vrtParameters,
  play: async (context) => {
    await forceRowStates(context);
    await verifyCoverage();
  },
};
