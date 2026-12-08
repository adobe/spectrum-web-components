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
import { expect, waitFor } from '@storybook/test';
import type { Meta, StoryObj as Story } from '@storybook/web-components';
import { getStorybookHelpers } from '@wc-toolkit/storybook-helpers';

import type { Menu } from '@adobe/spectrum-wc/components/menu/Menu.js';
import { MENU_ITEM_VALID_SIZES } from '@adobe/spectrum-wc-core/components/menu-item';

import '@adobe/spectrum-wc-icons/swc-icon-copy.js';
import '@adobe/spectrum-wc-icons/swc-icon-cut.js';
import '@adobe/spectrum-wc/components/button/swc-button.js';
import '@adobe/spectrum-wc/components/menu/swc-menu.js';
import '@adobe/spectrum-wc/components/menu-item/swc-menu-item.js';
import '@adobe/spectrum-wc/components/thumbnail/swc-thumbnail.js';

// ────────────────
//    METADATA
// ────────────────

const { args, argTypes } = getStorybookHelpers('swc-menu-item');

// Set by the owning menu, which propagates its own resolved size onto every
// row it slots; excluded so the helper's attribute round-trip cannot clobber
// it with a stale value.
argTypes['pointer-focus'] = {
  table: { disable: true },
  control: false,
};

/**
 * A `<swc-menu-item>` is a single row inside a
 * [`<swc-menu>`](?path=/docs/components-menu--docs). It takes its text from a
 * required `label` slot and can carry a leading visual, supporting
 * description, and trailing secondary text.
 */
const meta: Meta = {
  title: 'Menu/Menu item',
  component: 'swc-menu-item',
  args,
  argTypes,
  parameters: {
    docs: {
      subtitle: `A single action or option inside a menu.`,
    },
    flexLayout: 'column-stretch',
  },
  tags: ['migrated'],
};

export default meta;

// ────────────────────
//    HELPERS
// ────────────────────

// A row only has meaning inside a menu, so every story renders it there.
// Menus are `popover="auto"`, so opening several on one docs page would close
// each other. Stories that render open use `docs.story.inline: false` so each
// gets its own iframe.
const renderInMenu = (
  id: string,
  rows: TemplateResult,
  { open = false, size }: { open?: boolean; size?: string } = {}
): TemplateResult => html`
  <swc-button id="${id}-trigger">Edit</swc-button>
  <swc-menu ?open=${open} size=${size ?? 'm'} for="${id}-trigger">
    ${rows}
  </swc-menu>
`;

const defaultRows = html`
  <swc-menu-item><span slot="label">Cut</span></swc-menu-item>
  <swc-menu-item><span slot="label">Copy</span></swc-menu-item>
  <swc-menu-item><span slot="label">Paste</span></swc-menu-item>
`;

const isolatedOpenDocs = {
  docs: { story: { inline: false, height: '340px' } },
};

const openMenu: Story['play'] = async ({ canvasElement }) => {
  const menu = canvasElement.querySelector('swc-menu') as Menu;
  await menu.updateComplete;
  menu.open = true;
  await menu.updateComplete;
  await waitFor(() =>
    expect(
      menu.shadowRoot?.querySelector('.swc-Menu')?.matches(':popover-open'),
      'menu is open'
    ).toBe(true)
  );
};

// ────────────────────────
//    PLAYGROUND STORY
// ────────────────────────

export const Playground: Story = {
  render: () => renderInMenu('playground', defaultRows),
  play: openMenu,
  tags: ['dev'],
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
        <swc-menu-item>
          <swc-icon-copy slot="visual"></swc-icon-copy>
          <span slot="label">Copy</span>
          <span slot="description">Copy the selected text</span>
          <span slot="secondary">⌘C</span>
        </swc-menu-item>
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
      renderInMenu(`sizes-${size}`, defaultRows, { size })
    )}
  `,
  tags: ['options'],
};

export const Content: Story = {
  render: () =>
    renderInMenu(
      'content',
      html`
        <swc-menu-item>
          <swc-icon-copy slot="visual"></swc-icon-copy>
          <span slot="label">Copy</span>
          <span slot="secondary">⌘C</span>
        </swc-menu-item>
        <swc-menu-item>
          <swc-icon-cut slot="visual"></swc-icon-cut>
          <span slot="label">Cut</span>
          <span slot="description">Cut the selected text</span>
          <span slot="secondary">⌘X</span>
        </swc-menu-item>
        <swc-menu-item>
          <swc-thumbnail slot="visual">
            <img src="./images/avatar-preview.png" alt="" />
          </swc-thumbnail>
          <span slot="label">Paste</span>
          <span slot="secondary">⌘V</span>
        </swc-menu-item>
        <swc-menu-item>
          <swc-thumbnail slot="visual">
            <img src="./images/landscape-asset.jpg" alt="" />
          </swc-thumbnail>
          <span slot="label">Paste special</span>
          <span slot="description">Keeps the source formatting</span>
          <span slot="secondary">⌘⇧V</span>
        </swc-menu-item>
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
        <swc-menu-item><span slot="label">Default</span></swc-menu-item>
        <swc-menu-item disabled>
          <span slot="label">Disabled</span>
        </swc-menu-item>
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
  render: () =>
    renderInMenu(
      'accessibility',
      html`
        <swc-menu-item>
          <swc-icon-copy slot="visual"></swc-icon-copy>
          <span slot="label">Copy</span>
          <span slot="secondary">⌘C</span>
        </swc-menu-item>
        <swc-menu-item disabled>
          <span slot="label">Paste</span>
          <span slot="description">Nothing on the clipboard</span>
        </swc-menu-item>
      `,
      { open: true }
    ),
  parameters: isolatedOpenDocs,
  tags: ['a11y'],
};
