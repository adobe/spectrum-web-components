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
import '@adobe/spectrum-wc/components/menu-item-checkbox/swc-menu-item-checkbox.js';
import '@adobe/spectrum-wc/components/thumbnail/swc-thumbnail.js';

import { SIZE_LABELS } from '../../../.storybook/helpers/index.js';

// ────────────────
//    METADATA
// ────────────────

/**
 * A `<swc-menu-item-checkbox>` is an independently checked setting inside a
 * [`<swc-menu>`](?path=/docs/components-menu--docs). It carries a fixed
 * `role="menuitemcheckbox"` and reflects `checked` to `aria-checked`.
 */
const meta: Meta = {
  title: 'Menu/Menu item checkbox',
  component: 'swc-menu-item-checkbox',
  argTypes: {
    // The owning menu toggles this internal attribute for pointer focus.
    // Exclude it so controls cannot reapply a stale value.
    'pointer-focus': {
      table: { disable: true },
      control: false,
    },
  },
  parameters: {
    designGuidanceSlug: 'menu',
    docs: {
      subtitle: `An independently toggled multi-select row inside a menu.`,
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
    triggerLabel = 'View',
  }: { open?: boolean; size?: string; triggerLabel?: string } = {}
): TemplateResult => html`
  <swc-button id="${id}-trigger">${triggerLabel}</swc-button>
  <swc-menu ?open=${open} size=${size ?? 'm'} for="${id}-trigger">
    ${rows}
  </swc-menu>
`;

const defaultRows = html`
  <swc-menu-item-checkbox checked>
    <span slot="label">Show rulers</span>
  </swc-menu-item-checkbox>
  <swc-menu-item-checkbox>
    <span slot="label">Show grid</span>
  </swc-menu-item-checkbox>
  <swc-menu-item-checkbox>
    <span slot="label">Show guides</span>
  </swc-menu-item-checkbox>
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
        <swc-menu-item-checkbox checked>
          <swc-icon-copy slot="visual"></swc-icon-copy>
          <span slot="label">Show rulers</span>
          <span slot="description">
            Displays horizontal and vertical rulers
          </span>
          <span slot="secondary">⌘R</span>
        </swc-menu-item-checkbox>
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
    <div style="display: flex; flex-wrap: wrap; gap: var(--swc-spacing-200);">
      ${MENU_ITEM_VALID_SIZES.map((size) =>
        renderInMenu(`size-${size}`, defaultRows, {
          size,
          triggerLabel: SIZE_LABELS[size],
        })
      )}
    </div>
  `,
  tags: ['options'],
};

export const Selection: Story = {
  render: () => {
    const syncSelectionOutput = (menu: HTMLElement | null) => {
      const output = menu?.parentElement?.querySelector(
        '[data-selection-output]'
      );
      if (!menu || !output) {
        return;
      }
      const selected = Array.from(
        menu.querySelectorAll<
          HTMLElement & { checked?: boolean; labelText?: string }
        >('swc-menu-item-checkbox')
      )
        .filter((item) => item.checked)
        .map((item) => item.labelText || item.textContent?.trim() || '')
        .filter(Boolean);
      output.textContent = `Current selection: ${selected.length > 0 ? selected.join(', ') : 'none'}`;
    };

    const handleSelectionChange = (event: Event) => {
      syncSelectionOutput(event.currentTarget as HTMLElement);
    };

    return html`
      <div
        style="display: flex; flex-direction: column; align-items: flex-start; gap: var(--swc-spacing-100);"
      >
        <swc-button id="checkbox-selection-trigger">View</swc-button>
        <swc-menu
          for="checkbox-selection-trigger"
          @change=${handleSelectionChange}
        >
          <swc-menu-item-checkbox checked>
            <span slot="label">Show rulers</span>
          </swc-menu-item-checkbox>
          <swc-menu-item-checkbox>
            <span slot="label">Show grid</span>
            <span slot="description">Displays a 16px alignment grid</span>
          </swc-menu-item-checkbox>
          <swc-menu-item-checkbox disabled>
            <span slot="label">Show guides</span>
          </swc-menu-item-checkbox>
        </swc-menu>
        <p class="swc-Body swc-Body--sizeS" data-selection-output>
          Current selection: Show rulers
        </p>
      </div>
    `;
  },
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
        <swc-menu-item-checkbox>
          <span slot="label">Unchecked</span>
        </swc-menu-item-checkbox>
        <swc-menu-item-checkbox checked>
          <span slot="label">Checked</span>
        </swc-menu-item-checkbox>
        <swc-menu-item-checkbox disabled>
          <span slot="label">Disabled unchecked</span>
        </swc-menu-item-checkbox>
        <swc-menu-item-checkbox checked disabled>
          <span slot="label">Disabled checked</span>
        </swc-menu-item-checkbox>
      `,
      { open: true }
    ),
  parameters: isolatedOpenDocs,
  tags: ['states'],
};

// ────────────────────────────────
//    ACCESSIBILITY STORIES
// ────────────────────────────────

export const Accessibility: Story = {
  render: () =>
    renderInMenu(
      'a11y',
      html`
        <swc-menu-item-checkbox checked>
          <span slot="label">Show rulers</span>
        </swc-menu-item-checkbox>
        <swc-menu-item-checkbox>
          <span slot="label">Show grid</span>
          <span slot="description">Displays a 16px alignment grid</span>
        </swc-menu-item-checkbox>
        <swc-menu-item-checkbox disabled>
          <span slot="label">Show guides</span>
        </swc-menu-item-checkbox>
      `,
      { open: true }
    ),
  parameters: isolatedOpenDocs,
  tags: ['a11y'],
};
