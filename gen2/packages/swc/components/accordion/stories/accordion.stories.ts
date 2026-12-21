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

import { html, nothing, type TemplateResult } from 'lit';
import type { Args, Meta, StoryObj as Story } from '@storybook/web-components';
import { fn } from 'storybook/test';

import {
  ACCORDION_DENSITIES,
  ACCORDION_VALID_SIZES,
  SWC_ACCORDION_ITEM_AFTER_CLOSE_EVENT,
  SWC_ACCORDION_ITEM_AFTER_OPEN_EVENT,
  SWC_ACCORDION_ITEM_CLOSE_EVENT,
  SWC_ACCORDION_ITEM_OPEN_EVENT,
  SWC_ACCORDION_ITEM_TOGGLE_EVENT,
} from '@adobe/spectrum-wc-core/components/accordion/Accordion.types.js';

import '@adobe/spectrum-wc/components/accordion/swc-accordion.js';
import '@adobe/spectrum-wc/components/accordion/swc-accordion-item.js';
import '@adobe/spectrum-wc/components/button/swc-button.js';

import {
  cssPropertyArgTypes,
  renderFromArgs,
} from '../../../.storybook/helpers/index.js';

// ────────────────
//    METADATA
// ────────────────

// swc-accordion-item exposes its styling hooks as CSS custom properties. They
// inherit, so setting them on an ancestor of the items cascades to every item.
// The item's CSS custom properties, read from the manifest, get controls under
// their own category. They are attached to the Playground story, which sets
// them on `<swc-accordion>`, so they inherit into every item uniformly.
const itemCssArgTypes = cssPropertyArgTypes(
  'swc-accordion-item',
  'css properties (item)'
);

// Seed each item CSS custom property with an empty string so Storybook renders
// an editable field immediately instead of a "Set string" placeholder button.
// Empty values are left out of the DOM by the built-in render.
const itemCssArgs = Object.fromEntries(
  Object.keys(itemCssArgTypes).map((name) => [name, ''])
);

const content = {
  personal: html`
    <p>Manage your name, email address, and contact details.</p>
  `,
  billing: html`
    <p>
      Your billing address is used to verify your payment method and calculate
      taxes.
    </p>
  `,
  shipping: html`
    <p>Physical products and documents are sent to this address.</p>
  `,
  payment: html`
    <p>Contact your administrator to update payment information.</p>
  `,
};

const renderAccordion = (args: Args, items: TemplateResult) => html`
  <swc-accordion
    size=${args.size ?? nothing}
    level=${args.level ?? nothing}
    density=${args.density || nothing}
    ?quiet=${args.quiet}
    ?disabled=${args.disabled}
    ?allow-multiple=${args['allow-multiple']}
    @swc-accordion-item-toggle=${args[
      `${SWC_ACCORDION_ITEM_TOGGLE_EVENT}-event`
    ]}
    @swc-open=${args[`${SWC_ACCORDION_ITEM_OPEN_EVENT}-event`]}
    @swc-close=${args[`${SWC_ACCORDION_ITEM_CLOSE_EVENT}-event`]}
    @swc-after-open=${args[`${SWC_ACCORDION_ITEM_AFTER_OPEN_EVENT}-event`]}
    @swc-after-close=${args[`${SWC_ACCORDION_ITEM_AFTER_CLOSE_EVENT}-event`]}
  >
    ${items}
  </swc-accordion>
`;

// The same items as markup, for the `default-slot` arg of stories that use the
// built-in render.
const defaultItemsMarkup = [
  '<swc-accordion-item><span slot="label">Personal information</span><p>Manage your name, email address, and contact details.</p></swc-accordion-item>',
  '<swc-accordion-item open><span slot="label">Billing address</span><p>Your billing address is used to verify your payment method and calculate taxes.</p></swc-accordion-item>',
  '<swc-accordion-item><span slot="label">Shipping address</span><p>Physical products and documents are sent to this address.</p></swc-accordion-item>',
].join('');

const defaultItems = html`
  <swc-accordion-item>
    <span slot="label">Personal information</span>
    ${content.personal}
  </swc-accordion-item>
  <swc-accordion-item open>
    <span slot="label">Billing address</span>
    ${content.billing}
  </swc-accordion-item>
  <swc-accordion-item>
    <span slot="label">Shipping address</span>
    ${content.shipping}
  </swc-accordion-item>
`;

/**
 * An accordion groups related content sections, each behind a header that can
 * be expanded or collapsed. Only one section is open at a time by default;
 * set `allow-multiple` to let any number of sections be open simultaneously.
 *
 * Items support an **`actions` slot** for placing interactive controls (such
 * as an edit button) directly in the header row, outside the toggle button so
 * they remain independently clickable.
 */
const meta: Meta = {
  title: 'Accordion',
  component: 'swc-accordion',
  args: {
    level: 3,
    density: 'regular',
    [`${SWC_ACCORDION_ITEM_TOGGLE_EVENT}-event`]: fn(),
    [`${SWC_ACCORDION_ITEM_OPEN_EVENT}-event`]: fn(),
    [`${SWC_ACCORDION_ITEM_CLOSE_EVENT}-event`]: fn(),
    [`${SWC_ACCORDION_ITEM_AFTER_OPEN_EVENT}-event`]: fn(),
    [`${SWC_ACCORDION_ITEM_AFTER_CLOSE_EVENT}-event`]: fn(),
  },
  argTypes: {
    size: {
      control: { type: 'select' },
      options: [undefined, ...ACCORDION_VALID_SIZES],
      table: {
        category: 'attributes',
      },
    },
    level: {
      control: { type: 'number', min: 2, max: 6 },
      table: {
        category: 'attributes',
      },
    },
  },
  render: (args) => renderAccordion(args, defaultItems),
  parameters: {
    layout: 'padded',
    docs: {
      subtitle: 'Groups related content sections behind expandable headers.',
    },
    stackblitz: {
      url: 'https://stackblitz.com/edit/vitejs-vite-9abfrlbm?file=src%2Fmy-element.ts',
    },
    // swc-accordion-item is a second element of this component; surface its API
    // table alongside swc-accordion's on the docs page.
    additionalApiTables: ['swc-accordion-item'],
  },
  tags: ['migrated'],
};

export default meta;

// ────────────────────
//    AUTODOCS STORY
// ────────────────────

export const Playground: Story = {
  args: {
    density: 'regular',
    'default-slot': defaultItemsMarkup,
    ...itemCssArgs,
  },
  argTypes: itemCssArgTypes,
  // Item-level CSS custom properties (the `--*` args) are set on the
  // accordion's inline style, so they inherit into every slotted item.
  render: renderFromArgs,
  tags: ['dev'],
};

// ──────────────────────────
//    OVERVIEW STORY
// ──────────────────────────

export const Overview: Story = {
  args: {
    density: 'regular',
    'default-slot': defaultItemsMarkup,
  },
  render: renderFromArgs,
  tags: ['overview'],
};

// ──────────────────────────
//    ANATOMY STORIES
// ──────────────────────────

const anatomyItems = html`
  <swc-accordion-item open>
    <span slot="label">Personal information</span>
    ${content.personal}
  </swc-accordion-item>
  <swc-accordion-item>
    <span slot="label">Billing address</span>
    <swc-button
      slot="actions"
      variant="secondary"
      fill-style="outline"
      size="s"
    >
      Edit
    </swc-button>
    ${content.billing}
  </swc-accordion-item>
`;

export const Anatomy: Story = {
  render: (args) => renderAccordion(args, anatomyItems),
  tags: ['anatomy'],
};

// ──────────────────────────
//    OPTIONS STORIES
// ──────────────────────────

export const Sizes: Story = {
  render: (args) => html`
    <div style="display: flex; flex-direction: column; gap: 16px;">
      ${ACCORDION_VALID_SIZES.map(
        (size) => html`
          ${renderAccordion(
            { ...args, size },
            html`
              <swc-accordion-item>
                <span slot="label">Personal information (size=${size})</span>
                ${content.personal}
              </swc-accordion-item>
            `
          )}
        `
      )}
    </div>
  `,
  args: { density: 'regular' },
  tags: ['options'],
};

export const Density: Story = {
  render: (args) => html`
    <div style="display: flex; flex-direction: column; gap: 16px;">
      ${ACCORDION_DENSITIES.map(
        (density) => html`
          ${renderAccordion(
            { ...args, density },
            html`
              <swc-accordion-item>
                <span slot="label">
                  Personal information (density=${density})
                </span>
                ${content.personal}
              </swc-accordion-item>
            `
          )}
        `
      )}
    </div>
  `,
  args: { density: 'regular' },
  tags: ['options'],
};

export const Quiet: Story = {
  render: (args) => renderAccordion({ ...args, quiet: true }, defaultItems),
  args: { density: 'regular' },
  tags: ['options'],
};

export const HeadingLevel: Story = {
  render: (args) => renderAccordion({ ...args, level: 2 }, defaultItems),
  args: { density: 'regular' },
  tags: ['options'],
};
HeadingLevel.storyName = 'Heading level';

// ──────────────────────────
//    STATES STORIES
// ──────────────────────────

const stateItems = html`
  <swc-accordion-item>
    <span slot="label">Personal information</span>
    ${content.personal}
  </swc-accordion-item>
  <swc-accordion-item open>
    <span slot="label">Billing address</span>
    ${content.billing}
  </swc-accordion-item>
  <swc-accordion-item disabled>
    <span slot="label">Payment method</span>
    ${content.payment}
  </swc-accordion-item>
`;

export const ItemStates: Story = {
  render: (args) =>
    renderAccordion({ ...args, 'allow-multiple': true }, stateItems),
  args: { density: 'regular' },
  tags: ['states'],
};
ItemStates.storyName = 'Item states';

export const DisabledAccordion: Story = {
  render: (args) => renderAccordion({ ...args, disabled: true }, defaultItems),
  args: { density: 'regular' },
  tags: ['states'],
};
DisabledAccordion.storyName = 'Disabled accordion';

export const MixedDisabledStates: Story = {
  render: (args) =>
    renderAccordion(
      { ...args, disabled: true, 'allow-multiple': true },
      html`
        <swc-accordion-item open>
          <span slot="label">Personal information</span>
          ${content.personal}
        </swc-accordion-item>
        <swc-accordion-item>
          <span slot="label">Billing address</span>
          ${content.billing}
        </swc-accordion-item>
        <swc-accordion-item disabled>
          <span slot="label">Payment method</span>
          ${content.payment}
        </swc-accordion-item>
      `
    ),
  args: { density: 'regular' },
  tags: ['states'],
};
MixedDisabledStates.storyName = 'Mixed disabled states';

// ──────────────────────────────
//    BEHAVIORS STORIES
// ──────────────────────────────

const directActionsItems = html`
  <swc-accordion-item open>
    <span slot="label">Personal information</span>
    <swc-button
      slot="actions"
      variant="secondary"
      fill-style="outline"
      size="s"
      accessible-label="Edit personal information"
    >
      Edit
    </swc-button>
    ${content.personal}
  </swc-accordion-item>
  <swc-accordion-item>
    <span slot="label">Billing address</span>
    <swc-button
      slot="actions"
      variant="secondary"
      fill-style="outline"
      size="s"
      accessible-label="Edit billing address"
    >
      Edit
    </swc-button>
    ${content.billing}
  </swc-accordion-item>
  <swc-accordion-item>
    <span slot="label">Shipping address</span>
    <swc-button
      slot="actions"
      variant="secondary"
      fill-style="outline"
      size="s"
      accessible-label="Edit shipping address"
    >
      Edit
    </swc-button>
    ${content.shipping}
  </swc-accordion-item>
`;

export const DirectActions: Story = {
  render: (args) => renderAccordion(args, directActionsItems),
  args: { density: 'regular' },
  tags: ['behaviors'],
};
DirectActions.storyName = 'Direct actions';

const allowMultipleItems = html`
  <swc-accordion-item open>
    <span slot="label">Personal information</span>
    ${content.personal}
  </swc-accordion-item>
  <swc-accordion-item open>
    <span slot="label">Billing address</span>
    ${content.billing}
  </swc-accordion-item>
  <swc-accordion-item>
    <span slot="label">Shipping address</span>
    ${content.shipping}
  </swc-accordion-item>
`;

export const AllowMultiple: Story = {
  render: (args) =>
    renderAccordion({ ...args, 'allow-multiple': true }, allowMultipleItems),
  args: { density: 'regular' },
  tags: ['behaviors'],
};
AllowMultiple.storyName = 'Allow multiple';

export const ToggleEvent: Story = {
  render: (args) => renderAccordion(args, defaultItems),
  args: { density: 'regular' },
  tags: ['behaviors'],
};
ToggleEvent.storyName = 'Events';

// ────────────────────────────────
//    ACCESSIBILITY STORIES
// ────────────────────────────────

const a11yItems = html`
  <swc-accordion-item open>
    <span slot="label">Personal information</span>
    <swc-button
      slot="actions"
      variant="secondary"
      fill-style="outline"
      size="s"
      accessible-label="Edit personal information"
    >
      Edit
    </swc-button>
    ${content.personal}
  </swc-accordion-item>
  <swc-accordion-item>
    <span slot="label">Billing address</span>
    ${content.billing}
  </swc-accordion-item>
  <swc-accordion-item disabled>
    <span slot="label">Payment method</span>
    ${content.payment}
  </swc-accordion-item>
`;

export const Accessibility: Story = {
  render: (args) => renderAccordion(args, a11yItems),
  args: { density: 'regular', level: 3 },
  tags: ['a11y'],
};
