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

import { MENU_VALID_SIZES } from '@adobe/spectrum-wc-core/components/menu/Menu.types.js';

import '@adobe/spectrum-wc/components/button/swc-button.js';
import '@adobe/spectrum-wc/components/menu/swc-menu.js';
import '@adobe/spectrum-wc/components/menu-item/swc-menu-item.js';
import '@adobe/spectrum-wc/components/menu-section/swc-menu-section.js';
import '@adobe/spectrum-wc/components/menu-separator/swc-menu-separator.js';

import { SIZE_LABELS } from '../../../.storybook/helpers/index.js';

// ────────────────
//    METADATA
// ────────────────

/**
 * A `<swc-menu-section>` groups related items inside a
 * [`<swc-menu>`](?path=/docs/components-menu--docs) with `role="group"`, an
 * optional `label` and `description` header, and support for combining
 * different item selection kinds across separate sections.
 */
const meta: Meta = {
  title: 'Menu/Menu section',
  component: 'swc-menu-section',
  parameters: {
    designGuidanceSlug: 'menu',
    docs: {
      subtitle: `A labeled or aria-label-named section of items inside a menu.`,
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
  content: TemplateResult,
  {
    open = false,
    size = 'm',
    triggerLabel = 'Publish',
  }: { open?: boolean; size?: string; triggerLabel?: string } = {}
): TemplateResult => html`
  <swc-button id="${id}-trigger">${triggerLabel}</swc-button>
  <swc-menu ?open=${open} size=${size} for="${id}-trigger">${content}</swc-menu>
`;

const defaultSections = html`
  <swc-menu-section>
    <span slot="label">Export</span>
    <span slot="description">Save to your device</span>
    <swc-menu-item><span slot="label">Image</span></swc-menu-item>
    <swc-menu-item><span slot="label">Video</span></swc-menu-item>
  </swc-menu-section>
  <swc-menu-separator></swc-menu-separator>
  <swc-menu-section>
    <span slot="label">Share</span>
    <swc-menu-item><span slot="label">Copy link</span></swc-menu-item>
    <swc-menu-item><span slot="label">Email</span></swc-menu-item>
  </swc-menu-section>
`;

const isolatedOpenDocs = {
  docs: { story: { inline: false, height: '360px' } },
};

// ──────────────────────────
//    PLAYGROUND / OVERVIEW
// ──────────────────────────

export const Playground: Story = {
  args: {
    size: 'm',
  },
  render: (args) =>
    renderInMenu('section-playground', defaultSections, {
      size: args.size,
    }),
  tags: ['dev'],
};

export const Overview: Story = {
  render: () =>
    renderInMenu('section-overview', defaultSections, { open: true }),
  parameters: isolatedOpenDocs,
  tags: ['overview'],
};

// ──────────────────────────
//    ANATOMY STORIES
// ──────────────────────────

export const Anatomy: Story = {
  render: () =>
    renderInMenu(
      'section-anatomy',
      html`
        <swc-menu-section>
          <span slot="label">Export</span>
          <span slot="description">Save to your device</span>
          <swc-menu-item><span slot="label">Image</span></swc-menu-item>
          <swc-menu-item><span slot="label">Video</span></swc-menu-item>
        </swc-menu-section>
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
      ${MENU_VALID_SIZES.map((size) =>
        renderInMenu(
          `section-size-${size}`,
          html`
            <swc-menu-section>
              <span slot="label">Export</span>
              <span slot="description">Save to your device</span>
              <swc-menu-item><span slot="label">Image</span></swc-menu-item>
              <swc-menu-item><span slot="label">Video</span></swc-menu-item>
            </swc-menu-section>
          `,
          { size, triggerLabel: SIZE_LABELS[size] }
        )
      )}
    </div>
  `,
  tags: ['options'],
};

export const MultipleSections: Story = {
  render: () => renderInMenu('section-multiple', defaultSections),
  tags: ['options'],
};
MultipleSections.storyName = 'Multiple sections';

// ──────────────────────────
//    ACCESSIBILITY STORIES
// ──────────────────────────

export const Accessibility: Story = {
  render: () =>
    renderInMenu(
      'section-a11y',
      html`
        <swc-menu-section>
          <span slot="label">Export</span>
          <span slot="description">Save to your device</span>
          <swc-menu-item><span slot="label">Image</span></swc-menu-item>
          <swc-menu-item><span slot="label">Video</span></swc-menu-item>
        </swc-menu-section>
        <swc-menu-separator></swc-menu-separator>
        <swc-menu-section aria-label="Account actions">
          <swc-menu-item><span slot="label">Settings</span></swc-menu-item>
          <swc-menu-item><span slot="label">Sign out</span></swc-menu-item>
        </swc-menu-section>
      `
    ),
  tags: ['a11y'],
};
