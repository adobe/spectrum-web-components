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
import { fn } from 'storybook/test';

import {
  BUTTON_FILL_STYLES,
  BUTTON_VALID_SIZES,
  BUTTON_VARIANTS,
  type ButtonFillStyle,
  type ButtonStaticColor,
  type ButtonVariant,
} from '@adobe/spectrum-wc-core/components/button/Button.types.js';

import '@adobe/spectrum-wc/components/button/swc-button.js';
import '@adobe/spectrum-wc-icons/swc-icon-add.js';

import { SIZE_LABELS } from '../../../.storybook/helpers/index.js';
import preview from '../../../.storybook/preview';

// ────────────────
//    METADATA
// ────────────────

/**
 * Buttons trigger actions when activated. Use a button when users need to take an
 * action like saving changes or triggering a workflow step.
 *
 * For navigation, [use a link with global button styles](/docs/guides-customization-global-element-styling--docs) instead.
 */
const meta = preview.meta({
  title: 'Button',
  component: 'swc-button',
  parameters: {
    docs: {
      subtitle: `Buttons trigger actions when activated.`,
    },
    stackblitz: {
      url: 'https://stackblitz.com/edit/vitejs-vite-efws3xzp?file=src%2Fmy-element.ts',
    },
  },
  args: {
    variant: 'primary',
    size: 'm',
    'fill-style': 'fill',
    'default-slot': 'Button',
    'click-event': fn(),
  },
  tags: ['migrated'],
});

export { meta };

// ────────────────────
//    HELPERS
// ────────────────────

const variantLabels = {
  primary: 'Primary',
  secondary: 'Secondary',
  accent: 'Accent',
  negative: 'Negative',
} as const satisfies Record<ButtonVariant, string>;

const fillStyleLabels = {
  fill: 'Fill',
  outline: 'Outline',
} as const satisfies Record<ButtonFillStyle, string>;

const staticColorLabels = {
  white: 'Static white',
  black: 'Static black',
} as const satisfies Record<ButtonStaticColor, string>;

// ────────────────────
//    PLAYGROUND STORY
// ────────────────────

export const Playground = meta.story({
  tags: ['dev'],
  args: {
    variant: 'primary',
    'fill-style': 'fill',
    size: 'm',
    'default-slot': 'Button',
  },
});

// ──────────────────────────────
//    OVERVIEW STORY
// ──────────────────────────────

export const Overview = meta.story({
  tags: ['overview'],
  args: {
    variant: 'primary',
    'fill-style': 'fill',
    size: 'm',
    'default-slot': 'Save',
  },
});

// ──────────────────────────
//    ANATOMY STORIES
// ──────────────────────────

export const Anatomy = meta.story({
  render: (args) => html`
    <swc-button
      variant=${args.variant}
      size=${args.size}
      fill-style=${args['fill-style']}
      @click=${args['click-event']}
    >
      Label only
    </swc-button>
    <swc-button
      variant=${args.variant}
      size=${args.size}
      fill-style=${args['fill-style']}
      @click=${args['click-event']}
    >
      Icon and label
      <swc-icon-add slot="icon"></swc-icon-add>
    </swc-button>
    <swc-button
      variant=${args.variant}
      fill-style=${args['fill-style'] ?? 'fill'}
      size=${args.size}
      accessible-label="Add"
    >
      <swc-icon-add slot="icon"></swc-icon-add>
    </swc-button>
  `,
  tags: ['anatomy'],
  args: {
    variant: 'primary',
    size: 'm',
  },
});

// ──────────────────────────
//    OPTIONS STORIES
// ──────────────────────────

export const Sizes = meta.story({
  render: (args) => html`
    ${BUTTON_VALID_SIZES.map(
      (size) => html`
        <swc-button
          variant=${args.variant}
          size=${size}
          fill-style=${args['fill-style']}
          @click=${args['click-event']}
        >
          ${SIZE_LABELS[size]}
        </swc-button>
      `
    )}
  `,
  parameters: { flexLayout: 'row-wrap' },
  tags: ['options'],
});

export const Variants = meta.story({
  render: (args) => html`
    ${BUTTON_VARIANTS.map(
      (variant: ButtonVariant) => html`
        <swc-button
          variant=${variant}
          size=${args.size}
          fill-style=${args['fill-style']}
          @click=${args['click-event']}
        >
          ${variantLabels[variant]}
        </swc-button>
      `
    )}
  `,
  parameters: { flexLayout: 'row-wrap' },
  tags: ['options'],
});

export const Outline = meta.story({
  render: (args) => html`
    ${['primary', 'secondary'].map(
      (variant) => html`
        <swc-button
          variant=${variant}
          size=${args.size}
          fill-style="outline"
          @click=${args['click-event']}
        >
          ${`${fillStyleLabels['outline']} ${variantLabels[variant as ButtonVariant]}`}
        </swc-button>
      `
    )}
  `,
  parameters: { flexLayout: 'row-wrap' },
  tags: ['options'],
});

export const StaticColors = meta.story({
  name: 'Static colors',
  render: (args) => html`
    <div
      style="display: flex; gap: 16px; flex-wrap: wrap; justify-content: center;"
    >
      ${BUTTON_FILL_STYLES.map(
        (fillStyle) => html`
          <swc-button
            variant=${args.variant}
            size=${args.size}
            fill-style=${fillStyle}
            static-color="white"
            @click=${args['click-event']}
          >
            ${`${staticColorLabels['white']} ${fillStyleLabels[fillStyle]}`}
          </swc-button>
        `
      )}
    </div>
    <div
      style="display: flex; gap: 16px; flex-wrap: wrap; justify-content: center;"
    >
      ${BUTTON_FILL_STYLES.map(
        (fillStyle) => html`
          <swc-button
            variant=${args.variant}
            size=${args.size}
            fill-style=${fillStyle}
            static-color="black"
            @click=${args['click-event']}
          >
            ${`${staticColorLabels['black']} ${fillStyleLabels[fillStyle]}`}
          </swc-button>
        `
      )}
    </div>
  `,
  parameters: {
    staticColorsDemo: true,
  },
  tags: ['options', '!test'],
});

// ──────────────────────────
//    STATES STORIES
// ──────────────────────────

export const States = meta.story({
  render: (args) => html`
    <swc-button
      variant=${args.variant}
      size=${args.size}
      fill-style=${args['fill-style']}
      @click=${args['click-event']}
    >
      Default
    </swc-button>
    <swc-button
      variant=${args.variant}
      size=${args.size}
      fill-style=${args['fill-style']}
      disabled
      @click=${args['click-event']}
    >
      Disabled
    </swc-button>
    <swc-button
      variant=${args.variant}
      size=${args.size}
      fill-style=${args['fill-style']}
      pending
      @click=${args['click-event']}
    >
      Save
    </swc-button>
  `,
  parameters: { flexLayout: 'row-wrap' },
  tags: ['states'],
});

export const Pending = meta.story({
  render: (args) => {
    let pending = false;

    function handleTogglePending(event: Event) {
      pending = (event.target as HTMLInputElement).checked;
      const host = (event.target as HTMLElement).closest('div')!;
      host.querySelectorAll('swc-button').forEach((btn) => {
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
          style="display: flex; flex-wrap: wrap; gap: 16px; align-items: center;"
        >
          <swc-button
            variant=${args.variant}
            size=${args.size}
            fill-style=${args['fill-style']}
            ?pending=${pending}
            @click=${args['click-event']}
          >
            Saving
          </swc-button>
          <swc-button
            variant=${args.variant}
            size=${args.size}
            fill-style=${args['fill-style']}
            ?pending=${pending}
            pending-label="Upload in-progress"
            @click=${args['click-event']}
          >
            Upload
          </swc-button>
        </div>
      </div>
    `;
  },
  tags: ['states', '!test'],
});

// ──────────────────────────────
//    BEHAVIORS STORIES
// ──────────────────────────────

export const TextWrapping = meta.story({
  name: 'Text wrapping',
  render: (args) => html`
    <swc-button
      variant=${args.variant}
      size=${args.size}
      fill-style=${args['fill-style']}
      style="max-inline-size: 180px"
      @click=${args['click-event']}
    >
      Submit and notify all stakeholders
    </swc-button>
    <swc-button
      variant=${args.variant}
      size=${args.size}
      fill-style=${args['fill-style']}
      style="max-inline-size: 180px"
      @click=${args['click-event']}
    >
      Submit and notify all stakeholders
      <swc-icon-add slot="icon"></swc-icon-add>
    </swc-button>
  `,
  tags: ['behaviors'],
  parameters: { flexLayout: 'row-wrap' },
});

export const Truncate = meta.story({
  render: (args) => html`
    <swc-button
      variant=${args.variant}
      size=${args.size}
      fill-style=${args['fill-style']}
      truncate
      style="max-inline-size: 200px"
      @click=${args['click-event']}
    >
      This is a very long button label that will be truncated
    </swc-button>
  `,
  tags: ['behaviors'],
});

export const Justified = meta.story({
  render: (args) => html`
    <div style="inline-size: min(40ch, 100%); margin-inline: auto;">
      <swc-button
        variant=${args.variant}
        size=${args.size}
        fill-style=${args['fill-style']}
        justified
        @click=${args['click-event']}
      >
        This button can fill the container
      </swc-button>
    </div>
  `,
  parameters: { layout: 'padded' },
  tags: ['behaviors'],
});

// ────────────────────────────────
//    ACCESSIBILITY STORIES
// ────────────────────────────────

export const Accessibility = meta.story({
  render: (args) => html`
    <swc-button
      variant=${args.variant}
      size=${args.size}
      fill-style=${args['fill-style']}
      @click=${args['click-event']}
    >
      Save document
    </swc-button>
    <swc-button
      variant=${args.variant ?? 'primary'}
      fill-style=${args['fill-style'] ?? 'fill'}
      size=${args.size ?? 'm'}
      accessible-label="Add item"
    >
      <swc-icon-add slot="icon"></swc-icon-add>
    </swc-button>
    <swc-button
      variant=${args.variant}
      size=${args.size}
      fill-style=${args['fill-style']}
      pending
      pending-label="Upload in-progress"
      @click=${args['click-event']}
    >
      Upload
    </swc-button>
  `,
  tags: ['a11y'],
  parameters: { flexLayout: 'row-wrap' },
});
