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
import { unsafeHTML } from 'lit/directives/unsafe-html.js';
import type { Meta, StoryObj as Story } from '@storybook/web-components';
import { fn } from 'storybook/test';

import { RADIO_GROUP_STATUSES } from '@adobe/spectrum-wc-core/components/radio-group/index.js';

import '@adobe/spectrum-wc/components/radio-group/swc-radio-group.js';
import '@adobe/spectrum-wc/components/radio-group/swc-radio.js';

// ────────────────
//    METADATA
// ────────────────

/**
 * Groups `swc-radio` items into a single selection that submits to forms under
 * one name. `swc-radio` is only supported inside a radio group.
 */
const meta: Meta = {
  title: 'Radio group',
  component: 'swc-radio-group',
  args: {
    'change-event': fn(),
  },
  argTypes: {
    'field-status': {
      control: { type: 'select' },
      options: [undefined, ...RADIO_GROUP_STATUSES],
    },
  },
  render: (args) => html`
    <swc-radio-group selected="standard" @change=${args['change-event']}>
      <span slot="label">Shipping options</span>
      <span slot="description">Choose how fast your order arrives.</span>
      ${ITEMS_HTML}
    </swc-radio-group>
  `,
  parameters: {
    docs: {
      subtitle: 'A set of options where only one can be selected',
    },
    additionalApiTables: ['swc-radio'],
  },
  tags: ['migrated'],
};

export default meta;

// ────────────────
//    HELPERS
// ────────────────

/** Adds the item's `description` slot when `description` is set. */
const radio = (
  value: string,
  label: string,
  attributes = '',
  description: string | null = null
): string => `
  <swc-radio value="${value}" ${attributes}>
    <span slot="label">${label}</span>
    ${description === null ? '' : `<span slot="description">${description}</span>`}
  </swc-radio>
`;

const SHIPPING_OPTIONS = [
  ['standard', 'Standard Shipping (Free)', 'Delivers in 5–7 business days'],
  ['expedited', 'Expedited Shipping ($9.99)', 'Delivers in 2–3 business days'],
  ['overnight', 'Overnight Shipping ($19.99)', 'Next-day delivery'],
] as const;

const ITEMS = [
  ...SHIPPING_OPTIONS.map(([value, label, description]) =>
    radio(value, label, '', description)
  ),
].join('');

const SPORTS = [
  ['soccer', 'Soccer'],
  ['baseball', 'Baseball'],
  ['basketball', 'Basketball'],
] as const;

const SIZES = ['s', 'm', 'l', 'xl'] as const;

const SPORT_ITEMS_HTML = html`
  ${SPORTS.map(
    ([value, label]) => html`
      <swc-radio value=${value}><span slot="label">${label}</span></swc-radio>
    `
  )}
`;

const ITEMS_HTML = html`
  ${SHIPPING_OPTIONS.map(
    ([value, label, description]) => html`
      <swc-radio value=${value}>
        <span slot="label">${label}</span>
        <span slot="description">${description}</span>
      </swc-radio>
    `
  )}
`;

// The meta render shows a fixed group, so the playground renders the element
// from its args here.
const optional = (value: unknown) =>
  value == null || value === '' ? nothing : value;

const slotText = (name: string, text: unknown) =>
  optional(text) === nothing
    ? nothing
    : html`
        <span slot=${name}>${text}</span>
      `;

// ────────────────────
//    PLAYGROUND STORY
// ────────────────────

export const Playground: Story = {
  args: {
    selected: 'standard',
    'label-slot': 'Shipping options',
    'description-slot': 'Choose how fast your order arrives.',
    'error-text-slot': 'Overnight shipping is not available for this address.',
    'default-slot': ITEMS,
  },
  render: (args) => html`
    <swc-radio-group
      size=${optional(args.size)}
      selected=${optional(args.selected)}
      name=${optional(args.name)}
      field-status=${optional(args['field-status'])}
      ?required=${Boolean(args.required)}
      ?emphasized=${Boolean(args.emphasized)}
      label-position=${optional(args['label-position'])}
      orientation=${optional(args.orientation)}
      necessity-indicator=${optional(args['necessity-indicator'])}
      @change=${args['change-event']}
    >
      ${slotText('label', args['label-slot'])}
      ${slotText('description', args['description-slot'])}
      ${slotText('error-text', args['error-text-slot'])}
      ${unsafeHTML(args['default-slot'])}
    </swc-radio-group>
  `,
  parameters: {
    styles: { maxInlineSize: '240px' },
  },
  tags: ['dev'],
};

// ──────────────────────────
//    OVERVIEW STORY
// ──────────────────────────

export const Overview: Story = {
  tags: ['overview'],
};

// ──────────────────────────
//    ANATOMY STORIES
// ──────────────────────────

export const Anatomy: Story = {
  render: (args) => html`
    <swc-radio-group selected="standard" @change=${args['change-event']}>
      <span slot="label">Shipping options</span>
      <span slot="description">Choose how fast your order arrives.</span>
      <swc-radio value="standard">
        <span slot="label">Standard Shipping (Free)</span>
        <span slot="description">Delivers in 5–7 business days</span>
      </swc-radio>
      <swc-radio value="expedited">
        <span slot="label">Expedited Shipping ($9.99)</span>
      </swc-radio>
    </swc-radio-group>
  `,
  tags: ['anatomy'],
};

// ──────────────────────────
//    OPTIONS STORIES
// ──────────────────────────

export const Labelling: Story = {
  render: () => html`
    <section style="display: grid; gap: var(--swc-spacing-100);">
      <h4 id="labelling-heading" class="swc-Heading swc-Heading--sizeXS">
        accessible-labelledby attribute
      </h4>
      <swc-radio-group
        accessible-labelledby="labelling-heading"
        selected="soccer"
      >
        ${SPORT_ITEMS_HTML}
      </swc-radio-group>
    </section>
    <swc-radio-group
      accessible-label="accessible-label attribute"
      selected="soccer"
    >
      ${SPORT_ITEMS_HTML}
    </swc-radio-group>
    <swc-radio-group selected="soccer">
      <span slot="label">Slotted label</span>
      ${SPORT_ITEMS_HTML}
    </swc-radio-group>
  `,
  parameters: {
    flexLayout: 'row-wrap',
    styles: { gap: 'var(--swc-spacing-500)', alignItems: 'start' },
  },
  tags: ['options'],
};

export const Sizes: Story = {
  render: (args) => html`
    ${SIZES.map(
      (size) => html`
        <swc-radio-group
          size=${size}
          selected="baseball"
          @change=${args['change-event']}
        >
          <span slot="label">${`Size ${size}`}</span>
          ${SPORT_ITEMS_HTML}
        </swc-radio-group>
      `
    )}
  `,
  parameters: {
    flexLayout: 'row-wrap',
    styles: { gap: 'var(--swc-spacing-500)', alignItems: 'start' },
  },
  tags: ['options'],
};

export const LabelPosition: Story = {
  render: (args) => html`
    <swc-radio-group
      label-position="top"
      selected="soccer"
      @change=${args['change-event']}
    >
      <span slot="label">Top label</span>
      ${SPORT_ITEMS_HTML}
    </swc-radio-group>
    <swc-radio-group
      label-position="side"
      selected="soccer"
      @change=${args['change-event']}
    >
      <span slot="label">Side label</span>
      ${SPORT_ITEMS_HTML}
    </swc-radio-group>
  `,
  parameters: {
    flexLayout: 'column-stretch',
    styles: { gap: 'var(--swc-spacing-500)', minInlineSize: '25ch' },
  },
  tags: ['options'],
};
LabelPosition.storyName = 'Label position';

export const NecessityIndicator: Story = {
  render: (args) => html`
    <swc-radio-group
      required
      necessity-indicator="icon"
      @change=${args['change-event']}
    >
      <span slot="label">Icon</span>
      ${SPORT_ITEMS_HTML}
    </swc-radio-group>
    <swc-radio-group
      required
      necessity-indicator="label"
      @change=${args['change-event']}
    >
      <span slot="label">Label</span>
      ${SPORT_ITEMS_HTML}
    </swc-radio-group>
    <swc-radio-group
      necessity-indicator="label"
      @change=${args['change-event']}
    >
      <span slot="label">Label</span>
      ${SPORT_ITEMS_HTML}
    </swc-radio-group>
  `,
  parameters: {
    flexLayout: 'row-wrap',
    styles: { gap: 'var(--swc-spacing-500)' },
  },
  tags: ['options'],
};
NecessityIndicator.storyName = 'Necessity indicator';

export const Orientation: Story = {
  render: (args) => html`
    <swc-radio-group
      orientation="vertical"
      selected="soccer"
      @change=${args['change-event']}
    >
      <span slot="label">Vertical</span>
      ${SPORT_ITEMS_HTML}
    </swc-radio-group>
    <swc-radio-group
      orientation="horizontal"
      selected="soccer"
      @change=${args['change-event']}
    >
      <span slot="label">Horizontal</span>
      ${SPORT_ITEMS_HTML}
    </swc-radio-group>
  `,
  parameters: {
    flexLayout: 'column-stretch',
    styles: { gap: 'var(--swc-spacing-500)' },
  },
  tags: ['options'],
};

export const Emphasized: Story = {
  render: (args) => html`
    <swc-radio-group selected="soccer" @change=${args['change-event']}>
      <span slot="label">Default</span>
      ${SPORT_ITEMS_HTML}
    </swc-radio-group>
    <swc-radio-group
      emphasized
      selected="soccer"
      @change=${args['change-event']}
    >
      <span slot="label">Emphasized</span>
      ${SPORT_ITEMS_HTML}
    </swc-radio-group>
  `,
  parameters: {
    flexLayout: 'row-wrap',
    styles: { gap: 'var(--swc-spacing-500)' },
  },
  tags: ['options'],
};

// ──────────────────────────
//    STATES STORIES
// ──────────────────────────

export const Selection: Story = {
  render: (args) => html`
    <swc-radio-group @change=${args['change-event']}>
      <span slot="label">Nothing selected</span>
      ${SPORT_ITEMS_HTML}
    </swc-radio-group>
    <swc-radio-group selected="baseball" @change=${args['change-event']}>
      <span slot="label">Baseball selected</span>
      ${SPORT_ITEMS_HTML}
    </swc-radio-group>
  `,
  parameters: {
    flexLayout: 'row-wrap',
    styles: { gap: 'var(--swc-spacing-500)' },
  },
  tags: ['states'],
};

export const Disabled: Story = {
  render: (args) => html`
    <swc-radio-group
      field-status="disabled"
      selected="baseball"
      @change=${args['change-event']}
    >
      <span slot="label">Disabled group</span>
      ${SPORT_ITEMS_HTML}
    </swc-radio-group>
    <swc-radio-group selected="soccer" @change=${args['change-event']}>
      <span slot="label">Disabled item</span>
      <swc-radio value="soccer"><span slot="label">Soccer</span></swc-radio>
      <swc-radio value="baseball" disabled>
        <span slot="label">Baseball</span>
      </swc-radio>
      <swc-radio value="basketball">
        <span slot="label">Basketball</span>
      </swc-radio>
    </swc-radio-group>
  `,
  // Skipped: axe flags disabled text contrast, which WCAG 1.4.3 exempts.
  parameters: {
    flexLayout: 'row-wrap',
    styles: { gap: 'var(--swc-spacing-500)', alignItems: 'start' },
  },
  tags: ['states', '!test'],
};

export const Invalid: Story = {
  render: (args) => html`
    <swc-radio-group
      field-status="invalid"
      selected="overnight"
      @change=${args['change-event']}
    >
      <span slot="label">Shipping options</span>
      <span slot="description">Choose how fast your order arrives.</span>
      ${ITEMS_HTML}
      <span slot="error-text">
        Overnight shipping is not available for this address.
      </span>
    </swc-radio-group>
  `,
  tags: ['states'],
};

export const ReadOnly: Story = {
  render: (args) => html`
    <swc-radio-group
      field-status="readonly"
      selected="baseball"
      @change=${args['change-event']}
    >
      <span slot="label">Favorite sport</span>
      ${SPORT_ITEMS_HTML}
    </swc-radio-group>
  `,
  tags: ['states'],
};
ReadOnly.storyName = 'Read-only';

// ────────────────────────────────
//    ACCESSIBILITY STORIES
// ────────────────────────────────

export const Accessibility: Story = {
  render: () => html`
    <div style="display: grid; gap: var(--swc-spacing-100);">
      <p id="accessibility-delivery-note" style="margin: 0;">
        Delivery times exclude weekends and holidays.
      </p>
      <swc-radio-group
        accessible-describedby="accessibility-delivery-note"
        selected="standard"
      >
        <span slot="label">Shipping options</span>
        <span slot="description">
          You can change this until the order ships.
        </span>
        <swc-radio value="standard">
          <span slot="label">Standard Shipping</span>
          <span slot="description">Delivers in 5–7 business days</span>
        </swc-radio>
        <swc-radio value="expedited">
          <span slot="label">Expedited Shipping</span>
          <span slot="description">Delivers in 2–3 business days</span>
        </swc-radio>
        <swc-radio value="overnight">
          <span slot="label">Overnight Shipping</span>
          <span slot="description">Next-day delivery</span>
        </swc-radio>
      </swc-radio-group>
    </div>
  `,
  parameters: {
    styles: { 'max-inline-size': '40ch' },
  },
  tags: ['a11y'],
};
