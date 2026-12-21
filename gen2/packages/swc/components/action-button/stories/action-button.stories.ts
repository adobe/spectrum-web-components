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
import { fn } from 'storybook/test';

import { ACTION_BUTTON_VALID_SIZES } from '@adobe/spectrum-wc-core/components/action-button/ActionButton.types.js';

import '@adobe/spectrum-wc/components/action-button/swc-action-button.js';
import '@adobe/spectrum-wc-icons/swc-icon-edit.js';
import '@adobe/spectrum-wc-icons/swc-icon-settings.js';
import '@adobe/spectrum-wc-icons/swc-icon-upload.js';

import { SIZE_LABELS } from '../../../.storybook/helpers/index.js';

// ────────────────
//    METADATA
// ────────────────

/**
 * A compact action button for toolbars, action groups, and icon-first chrome.
 * Supports sizes `xs`–`xl`; `xs` is an action-button-specific addition not
 * available on `swc-button`. For navigation, [use a link with global action
 * button styles](/docs/guides-customization-global-element-styling--docs) instead.
 */
const meta: Meta = {
  title: 'Action button',
  component: 'swc-action-button',
  args: {
    size: 'm',
    'click-event': fn(),
  },
  argTypes: {
    // These are programmatic attributes set by parent components (action-group,
    // action-menu) — not user-facing controls.
    'aria-disabled': { table: { disable: true } },
    'aria-haspopup': { table: { disable: true } },
    'aria-expanded': { table: { disable: true } },
  },
  parameters: {
    docs: {
      subtitle: 'Compact button for toolbars and action groups',
    },
    stackblitz: {
      url: 'https://stackblitz.com/edit/vitejs-vite-8m9urm6b?file=src%2Fmy-element.ts',
    },
  },
  tags: ['migrated'],
};

export default meta;

// ────────────────────
//    HELPERS
// ────────────────────

const settingsIcon = `<swc-icon-settings></swc-icon-settings>`;

// ──────────────────────────
//    PLAYGROUND STORY
// ──────────────────────────

export const Playground: Story = {
  args: {
    'default-slot': 'Settings',
    'icon-slot': settingsIcon,
  },
  tags: ['dev'],
};

// ──────────────────────────
//    OVERVIEW STORY
// ──────────────────────────

export const Overview: Story = {
  args: {
    'default-slot': 'Settings',
    'icon-slot': settingsIcon,
  },
  tags: ['overview'],
};

// ──────────────────────────
//    ANATOMY STORIES
// ──────────────────────────

export const Anatomy: Story = {
  render: (args) => html`
    <swc-action-button size=${args.size} @click=${args['click-event']}>
      Label only
    </swc-action-button>
    <swc-action-button size=${args.size} @click=${args['click-event']}>
      Icon and label
      <swc-icon-edit slot="icon"></swc-icon-edit>
    </swc-action-button>
    <swc-action-button size=${args.size} accessible-label="Edit">
      <swc-icon-edit slot="icon"></swc-icon-edit>
    </swc-action-button>
  `,
  tags: ['anatomy'],
  parameters: { flexLayout: 'row-wrap' },
};

// ──────────────────────────
//    OPTIONS STORIES
// ──────────────────────────

export const Sizes: Story = {
  render: (args) => html`
    ${ACTION_BUTTON_VALID_SIZES.map(
      (size) => html`
        <swc-action-button size=${size} @click=${args['click-event']}>
          ${SIZE_LABELS[size]}
          <swc-icon-edit slot="icon"></swc-icon-edit>
        </swc-action-button>
      `
    )}
  `,
  tags: ['options'],
  parameters: { flexLayout: 'row-wrap' },
};

export const Quiet: Story = {
  render: (args) => html`
    <swc-action-button size=${args.size} @click=${args['click-event']}>
      Default
      <swc-icon-edit slot="icon"></swc-icon-edit>
    </swc-action-button>
    <swc-action-button size=${args.size} quiet @click=${args['click-event']}>
      Quiet
      <swc-icon-edit slot="icon"></swc-icon-edit>
    </swc-action-button>
  `,
  tags: ['options'],
  parameters: { flexLayout: 'row-wrap' },
};

export const StaticColors: Story = {
  render: (args) => html`
    <div style="display: flex; gap: 16px; flex-wrap: wrap;">
      <swc-action-button
        size=${args.size}
        static-color="white"
        @click=${args['click-event']}
      >
        Default
        <swc-icon-edit slot="icon"></swc-icon-edit>
      </swc-action-button>
      <swc-action-button
        size=${args.size}
        static-color="white"
        quiet
        @click=${args['click-event']}
      >
        Quiet
        <swc-icon-edit slot="icon"></swc-icon-edit>
      </swc-action-button>
    </div>
    <div style="display: flex; gap: 16px; flex-wrap: wrap;">
      <swc-action-button
        size=${args.size}
        static-color="black"
        @click=${args['click-event']}
      >
        Default
        <swc-icon-edit slot="icon"></swc-icon-edit>
      </swc-action-button>
      <swc-action-button
        size=${args.size}
        static-color="black"
        quiet
        @click=${args['click-event']}
      >
        Quiet
        <swc-icon-edit slot="icon"></swc-icon-edit>
      </swc-action-button>
    </div>
  `,
  // test-exempt: docs-only static color showcase; static colors are covered by test/vrt/action-button.vrt.ts
  tags: ['options', '!test'],
  parameters: {
    staticColorsDemo: true,
  },
};
StaticColors.storyName = 'Static colors';

// ──────────────────────────
//    STATES STORIES
// ──────────────────────────

export const States: Story = {
  render: (args) => html`
    <swc-action-button size=${args.size} @click=${args['click-event']}>
      Default
      <swc-icon-edit slot="icon"></swc-icon-edit>
    </swc-action-button>
    <swc-action-button size=${args.size} disabled @click=${args['click-event']}>
      Disabled
      <swc-icon-edit slot="icon"></swc-icon-edit>
    </swc-action-button>
    <swc-action-button size=${args.size} pending @click=${args['click-event']}>
      Pending
      <swc-icon-edit slot="icon"></swc-icon-edit>
    </swc-action-button>
  `,
  tags: ['states'],
  parameters: { flexLayout: 'row-wrap' },
};

export const Pending: Story = {
  render: (args) => {
    let pending = false;

    function handleTogglePending(event: Event) {
      pending = (event.target as HTMLInputElement).checked;
      const host = (event.target as HTMLElement).closest('div')!;
      host.querySelectorAll('swc-action-button').forEach((btn) => {
        btn.toggleAttribute('pending', pending);
      });
    }

    return html`
      <div
        style="display: flex; flex-direction: column; gap: 16px; align-items: flex-start;"
      >
        <label
          style="display: flex; gap: 8px; align-items: center; cursor: pointer;"
        >
          <input type="checkbox" @change=${handleTogglePending} />
          Toggle pending
        </label>
        <div
          style="display: flex; gap: 8px; flex-wrap: wrap; align-items: center;"
        >
          <swc-action-button size=${args.size} @click=${args['click-event']}>
            Upload
            <swc-icon-upload slot="icon"></swc-icon-upload>
          </swc-action-button>
          <swc-action-button
            size=${args.size}
            quiet
            pending-label="Edit in-progress"
            @click=${args['click-event']}
          >
            Edit
            <swc-icon-edit slot="icon"></swc-icon-edit>
          </swc-action-button>
        </div>
      </div>
    `;
  },
  // test-exempt: docs-only states grid; pending behavior is covered by test/action-button.test.ts
  tags: ['states', '!test'],
};

// ──────────────────────────────
//    BEHAVIORS STORIES
// ──────────────────────────────

export const IconOnly: Story = {
  render: (args) => html`
    <swc-action-button size=${args.size} accessible-label="Edit">
      <swc-icon-edit slot="icon"></swc-icon-edit>
    </swc-action-button>
  `,
  tags: ['behaviors'],
};
IconOnly.storyName = 'Icon only';

// ────────────────────────────────
//    ACCESSIBILITY STORIES
// ────────────────────────────────

export const Accessibility: Story = {
  render: (args) => html`
    <swc-action-button size=${args.size} @click=${args['click-event']}>
      Format
    </swc-action-button>
    <swc-action-button size=${args.size} accessible-label="Edit">
      <swc-icon-edit slot="icon"></swc-icon-edit>
    </swc-action-button>
    <swc-action-button
      size=${args.size}
      pending
      pending-label="Upload in-progress"
      @click=${args['click-event']}
    >
      Upload
    </swc-action-button>
  `,
  tags: ['a11y'],
  parameters: { flexLayout: 'row-wrap' },
};
