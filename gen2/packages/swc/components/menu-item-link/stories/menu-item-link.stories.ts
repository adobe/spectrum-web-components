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

import { html, type TemplateResult } from 'lit';
import type { Meta, StoryObj as Story } from '@storybook/web-components';

import { MENU_ITEM_VALID_SIZES } from '@adobe/spectrum-wc-core/components/menu-item/MenuItem.types.js';

import '@adobe/spectrum-wc-icons/swc-icon-copy.js';
import '@adobe/spectrum-wc/components/button/swc-button.js';
import '@adobe/spectrum-wc/components/menu/swc-menu.js';
import '@adobe/spectrum-wc/components/menu-item-link/swc-menu-item-link.js';
import '@adobe/spectrum-wc/components/thumbnail/swc-thumbnail.js';

import { SIZE_LABELS } from '../../../.storybook/helpers/index.js';

// ────────────────
//    METADATA
// ────────────────

/**
 * A `<swc-menu-item-link>` is a navigation destination row inside a
 * [`<swc-menu>`](?path=/docs/components-menu--docs). It renders a real
 * `<a role="menuitem">` inside shadow DOM so browser link behavior is
 * preserved while participating in the menu's roving tabindex.
 */
const meta: Meta = {
  title: 'Menu/Menu item link',
  component: 'swc-menu-item-link',
  argTypes: {
    'pointer-focus': {
      table: { disable: true },
      control: false,
    },
  },
  parameters: {
    designGuidanceSlug: 'menu',
    docs: {
      subtitle: `A navigation link inside a menu.`,
    },
    flexLayout: 'column-stretch',
  },
  tags: ['migrated'],
};

export default meta;

// ────────────────────
//    HELPERS
// ────────────────────

const renderInMenu = (
  id: string,
  rows: TemplateResult,
  {
    open = false,
    size,
    triggerLabel = 'Help',
  }: { open?: boolean; size?: string; triggerLabel?: string } = {}
): TemplateResult => html`
  <swc-button id="${id}-trigger">${triggerLabel}</swc-button>
  <swc-menu ?open=${open} size=${size ?? 'm'} for="${id}-trigger">
    ${rows}
  </swc-menu>
`;

const defaultRows = html`
  <swc-menu-item-link href="#documentation" current>
    <span slot="label">Documentation</span>
  </swc-menu-item-link>
  <swc-menu-item-link
    href="https://adobe.com"
    target="_blank"
    rel="noopener noreferrer"
  >
    <span slot="label">Adobe</span>
    <span slot="description">Opens in a new tab</span>
  </swc-menu-item-link>
  <swc-menu-item-link
    href="https://spectrum.adobe.com"
    target="_blank"
    rel="noopener noreferrer"
    hide-link-out-icon
  >
    <span slot="label">Spectrum</span>
  </swc-menu-item-link>
  <swc-menu-item-link href="#release-notes" disabled>
    <span slot="label">Release notes</span>
  </swc-menu-item-link>
`;

const isolatedOpenDocs = {
  docs: { story: { inline: false, height: '340px' } },
};

// ──────────────────────────
//    OVERVIEW STORY
// ──────────────────────────

export const Overview: Story = {
  render: () => renderInMenu('overview', defaultRows, { open: true }),
  parameters: isolatedOpenDocs,
  tags: ['overview'],
};

// ──────────────────────────
//    ANATOMY STORIES
// ──────────────────────────

export const Anatomy: Story = {
  render: () =>
    renderInMenu(
      'anatomy',
      html`
        <swc-menu-item-link
          href="https://adobe.com"
          target="_blank"
          rel="noopener noreferrer"
        >
          <swc-icon-copy slot="visual"></swc-icon-copy>
          <span slot="label">Documentation</span>
          <span slot="description">Read the Spectrum 2 guide</span>
          <span slot="secondary">Docs</span>
        </swc-menu-item-link>
      `,
      { open: true }
    ),
  parameters: isolatedOpenDocs,
  tags: ['anatomy'],
};

// ──────────────────────────
//    OPTIONS STORIES
// ──────────────────────────

export const Sizes: Story = {
  render: () => html`
    ${MENU_ITEM_VALID_SIZES.map((size) =>
      renderInMenu(`sizes-${size}`, defaultRows, {
        size,
        triggerLabel: SIZE_LABELS[size],
      })
    )}
  `,
  parameters: { flexLayout: 'row-wrap' },
  tags: ['options'],
};

export const Content: Story = {
  render: () =>
    renderInMenu(
      'content',
      html`
        <swc-menu-item-link href="#docs">
          <swc-icon-copy slot="visual"></swc-icon-copy>
          <span slot="label">Documentation</span>
          <span slot="secondary">Docs</span>
        </swc-menu-item-link>
        <swc-menu-item-link
          href="https://adobe.com"
          target="_blank"
          rel="noopener noreferrer"
        >
          <span slot="label">Adobe</span>
          <span slot="description">External destination</span>
        </swc-menu-item-link>
        <swc-menu-item-link
          href="https://spectrum.adobe.com"
          target="_blank"
          rel="noopener noreferrer"
          hide-link-out-icon
        >
          <swc-thumbnail slot="visual">
            <img src="./images/avatar-preview.png" alt="" />
          </swc-thumbnail>
          <span slot="label">Spectrum</span>
        </swc-menu-item-link>
      `,
      { open: true }
    ),
  parameters: isolatedOpenDocs,
  tags: ['options'],
};

// ──────────────────────────
//    STATES STORIES
// ──────────────────────────

export const States: Story = {
  render: () =>
    renderInMenu(
      'states',
      html`
        <swc-menu-item-link href="#documentation" current>
          <span slot="label">Current page</span>
        </swc-menu-item-link>
        <swc-menu-item-link href="#support">
          <span slot="label">Default</span>
        </swc-menu-item-link>
        <swc-menu-item-link href="#release-notes" disabled>
          <span slot="label">Disabled</span>
        </swc-menu-item-link>
      `,
      { open: true }
    ),
  parameters: isolatedOpenDocs,
  tags: ['states'],
};

// ──────────────────────────
//    ACCESSIBILITY STORIES
// ──────────────────────────

export const Accessibility: Story = {
  render: () => renderInMenu('accessibility', defaultRows, { open: false }),
  tags: ['a11y'],
};
