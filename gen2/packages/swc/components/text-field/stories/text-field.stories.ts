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
import type { Args } from '@storybook/web-components';
import { fn } from 'storybook/test';

import { TEXT_FIELD_STATUSES } from '@adobe/spectrum-wc-core/components/text-field/TextField.types.js';

import '@adobe/spectrum-wc/components/text-field/swc-text-field.js';
import '@adobe/spectrum-wc/components/avatar/swc-avatar.js';
import '@adobe/spectrum-wc-icons/swc-icon-mention.js';

import preview from '../../../.storybook/preview';

// ────────────────
//    METADATA
// ────────────────

/**
 * A single-line text field for entering and editing text.
 */
const meta = preview.meta({
  title: 'Text field',
  component: 'swc-text-field',
  args: {
    'change-event': fn(),
    'input-event': fn(),
    'invalid-event': fn(),
  },
  argTypes: {
    'label-position': { control: { type: 'inline-radio' } },
    'necessity-indicator': { control: { type: 'inline-radio' } },
    'field-status': {
      control: { type: 'select' },
      options: [undefined, ...TEXT_FIELD_STATUSES],
    },
    disabled: { table: { disable: true }, control: false },
    readonly: { table: { disable: true }, control: false },
  },
  parameters: {
    docs: {
      subtitle: `Single-line text field for entering and editing text`,
    },
  },
  tags: ['migrated'],
});

export { meta };

// ────────────────────
//    HELPERS
// ────────────────────

function captioned(
  caption: TemplateResult,
  content: TemplateResult
): TemplateResult {
  return html`
    <div
      style="display: flex; flex-direction: column; gap: var(--swc-spacing-100);"
    >
      <p class="swc-Detail swc-Detail--sizeM">${caption}</p>
      ${content}
    </div>
  `;
}

// Storybook's built-in render sets `value` and `placeholder` as properties,
// which text field doesn't reflect, so stories that set them render the
// element here to keep them as attributes.
const optional = (value: unknown) =>
  value == null || value === '' ? nothing : value;

const slotText = (name: string, text: unknown) =>
  optional(text) === nothing
    ? nothing
    : html`
        <span slot=${name}>${text}</span>
      `;

const renderTextField = (args: Args) => html`
  <swc-text-field
    size=${optional(args.size)}
    value=${optional(args.value)}
    name=${optional(args.name)}
    type=${optional(args.type)}
    placeholder=${optional(args.placeholder)}
    pattern=${optional(args.pattern)}
    inputmode=${optional(args.inputmode)}
    autocomplete=${optional(args.autocomplete)}
    maxlength=${optional(args.maxlength)}
    minlength=${optional(args.minlength)}
    ?required=${Boolean(args.required)}
    field-status=${optional(args['field-status'])}
    label-position=${optional(args['label-position'])}
    necessity-indicator=${optional(args['necessity-indicator'])}
    @change=${args['change-event']}
    @input=${args['input-event']}
    @invalid=${args['invalid-event']}
  >
    ${slotText('label', args['label-slot'])}
    ${slotText('description', args['description-slot'])}
    ${slotText('error-text', args['error-text-slot'])}
  </swc-text-field>
`;

// ────────────────────
//    PLAYGROUND STORY
// ────────────────────

export const Playground = meta.story({
  tags: ['dev'],
  args: {
    'label-slot': 'Name',
    placeholder: 'Enter your full name',
  },
});

// ──────────────────────────
//    OVERVIEW STORY
// ──────────────────────────

export const Overview = meta.story({
  tags: ['overview'],
  args: {
    'label-slot': 'Name',
    placeholder: 'Enter your full name',
    style: 'inline-size: 220px;',
  },
  argTypes: {
    // Demo layout only, not part of the component API.
    style: { table: { disable: true }, control: false },
  },
});

// ──────────────────────────
//    ANATOMY STORIES
// ──────────────────────────

export const Anatomy = meta.story({
  render: () => html`
    <swc-text-field autocomplete="email" style="inline-size: 220px;">
      <span slot="label">Email address</span>
      <span slot="description">Used for order updates only.</span>
    </swc-text-field>
    <swc-text-field
      autocomplete="email"
      field-status="invalid"
      style="inline-size: 220px;"
    >
      <span slot="label">Email address</span>
      <span slot="error-text">Enter a valid email address.</span>
    </swc-text-field>
  `,
  tags: ['anatomy'],
  parameters: {
    flexLayout: 'row-wrap',
    styles: {
      'align-items': 'flex-start',
    },
  },
});

// ──────────────────────────
//    OPTIONS STORIES
// ──────────────────────────

export const Labelling = meta.story({
  render: () => html`
    <div
      style="display: flex; flex-direction: column; gap: 24px; inline-size: 100%; max-inline-size: 28rem;"
    >
      <section
        aria-labelledby="labelling-external-heading"
        style="display: grid; gap: 12px; min-inline-size: 0;"
      >
        <div>
          <h4
            id="labelling-external-heading"
            class="swc-Heading swc-Heading--sizeXS"
            style="margin: 0 0 4px;"
          >
            Name from row and column headers
          </h4>
          <code style="font-size: 0.875rem;">accessible-labelledby</code>
        </div>
        <div
          role="region"
          aria-label="Scrollable delivery address table"
          tabindex="0"
          style="min-inline-size: 0; overflow: auto;"
        >
          <table
            aria-label="Delivery addresses"
            style="border-spacing: 8px; text-align: start;"
          >
            <thead>
              <tr>
                <td></td>
                <th
                  id="labelling-col-header"
                  scope="col"
                  style="text-align: start;"
                >
                  Street address
                </th>
                <th
                  id="labelling-city-header"
                  scope="col"
                  style="text-align: start;"
                >
                  City
                </th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th
                  id="labelling-row-header"
                  scope="row"
                  style="text-align: start;"
                >
                  Billing
                </th>
                <td>
                  <swc-text-field
                    id="labelling-labelledby-field"
                    autocomplete="billing street-address"
                    accessible-labelledby="labelling-row-header labelling-col-header"
                    value="12 Oak St"
                    style="inline-size: 132px;"
                  ></swc-text-field>
                </td>
                <td>
                  <swc-text-field
                    id="labelling-billing-city"
                    autocomplete="billing address-level2"
                    accessible-labelledby="labelling-row-header labelling-city-header"
                    value="Oakland"
                    style="inline-size: 112px;"
                  ></swc-text-field>
                </td>
              </tr>
              <tr>
                <th
                  id="labelling-shipping-header"
                  scope="row"
                  style="text-align: start;"
                >
                  Shipping
                </th>
                <td>
                  <swc-text-field
                    id="labelling-shipping-street"
                    autocomplete="shipping street-address"
                    accessible-labelledby="labelling-shipping-header labelling-col-header"
                    value="34 Pine St"
                    style="inline-size: 132px;"
                  ></swc-text-field>
                </td>
                <td>
                  <swc-text-field
                    id="labelling-shipping-city"
                    autocomplete="shipping address-level2"
                    accessible-labelledby="labelling-shipping-header labelling-city-header"
                    value="Berkeley"
                    style="inline-size: 112px;"
                  ></swc-text-field>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
      <section
        aria-labelledby="labelling-string-heading"
        style="display: grid; gap: 12px; min-inline-size: 0;"
      >
        <div>
          <h4
            id="labelling-string-heading"
            class="swc-Heading swc-Heading--sizeXS"
            style="margin: 0 0 4px;"
          >
            Accessible name only
          </h4>
          <code style="font-size: 0.875rem;">
            accessible-label="Email address"
          </code>
        </div>
        <swc-text-field
          autocomplete="email"
          accessible-label="Email address"
          style="inline-size: 180px; max-inline-size: 100%;"
        ></swc-text-field>
      </section>
      <section
        aria-labelledby="labelling-slot-heading"
        style="display: grid; gap: 12px; min-inline-size: 0;"
      >
        <div>
          <h4
            id="labelling-slot-heading"
            class="swc-Heading swc-Heading--sizeXS"
            style="margin: 0 0 4px;"
          >
            Visible field label
          </h4>
          <code style="font-size: 0.875rem;">slot="label"</code>
        </div>
        <swc-text-field
          autocomplete="email"
          style="inline-size: 180px; max-inline-size: 100%;"
        >
          <span slot="label">Email address</span>
        </swc-text-field>
      </section>
    </div>
  `,
  tags: ['options'],
});

export const Sizes = meta.story({
  render: () => html`
    <div
      style="display: flex; flex-direction: column; gap: 20px; max-inline-size: 360px;"
    >
      <swc-text-field size="s" placeholder="Small placeholder">
        <span slot="label">Small</span>
        <span slot="description">Description for the small input.</span>
      </swc-text-field>
      <swc-text-field size="m" placeholder="Medium placeholder">
        <span slot="label">Medium</span>
        <span slot="description">Description for the medium input.</span>
      </swc-text-field>
      <swc-text-field size="l" placeholder="Large placeholder">
        <span slot="label">Large</span>
        <span slot="description">Description for the large input.</span>
      </swc-text-field>
      <swc-text-field size="xl" placeholder="Extra-large placeholder">
        <span slot="label">Extra-large</span>
        <span slot="description">Description for the extra-large input.</span>
      </swc-text-field>
    </div>
  `,
  tags: ['options'],
  parameters: {
    flexLayout: 'column-stretch',
    styles: {
      'inline-size': '220px',
    },
  },
});

export const LabelPositions = meta.story({
  name: 'Label positions',
  render: () => html`
    <swc-text-field label-position="top">
      <span slot="label">Label on top</span>
    </swc-text-field>
    <swc-text-field label-position="side">
      <span slot="label">Label on side</span>
    </swc-text-field>
  `,
  tags: ['options'],
  parameters: {
    flexLayout: 'column-stretch',
    styles: {
      'inline-size': '220px',
    },
  },
});

export const NecessityIndicator = meta.story({
  name: 'Necessity indicator',
  render: () => html`
    <swc-text-field required necessity-indicator="icon">
      <span slot="label">Email address</span>
    </swc-text-field>
    <swc-text-field required necessity-indicator="label">
      <span slot="label">Email address</span>
    </swc-text-field>
    <swc-text-field necessity-indicator="label">
      <span slot="label">Email address</span>
    </swc-text-field>
  `,
  tags: ['options'],
  parameters: {
    flexLayout: 'column-stretch',
    styles: {
      'inline-size': '220px',
    },
  },
});

export const Prefix = meta.story({
  render: () => html`
    <swc-text-field placeholder="example.com">
      <span slot="label">URL</span>
      <span slot="prefix">https://</span>
    </swc-text-field>
    <swc-text-field placeholder="username">
      <span slot="label">Mention</span>
      <swc-icon-mention slot="prefix"></swc-icon-mention>
    </swc-text-field>
    <swc-text-field placeholder="contact@example.com">
      <span slot="label">User Email</span>
      <swc-avatar
        slot="prefix"
        src="./images/avatar-preview.png"
        alt=""
      ></swc-avatar>
    </swc-text-field>
  `,
  tags: ['options'],
  parameters: {
    flexLayout: 'column-stretch',
    styles: {
      'inline-size': '220px',
    },
  },
});

// ──────────────────────────
//    STATES STORIES
// ──────────────────────────

export const Default = meta.story({
  args: {
    'label-slot': 'Full name',
  },
  tags: ['states'],
  parameters: {
    styles: { 'inline-size': '220px' },
  },
});

export const Required = meta.story({
  args: {
    required: true,
    'label-slot': 'Full name',
  },
  tags: ['states'],
  parameters: {
    styles: { 'inline-size': '220px' },
  },
});

export const Disabled = meta.story({
  render: renderTextField,
  args: {
    'field-status': 'disabled',
    value: 'person@example.com',
    'label-slot': 'Email address',
  },
  tags: ['states'],
  parameters: {
    styles: { 'inline-size': '220px' },
  },
});

export const ReadOnly = meta.story({
  name: 'Read-only',
  render: renderTextField,
  args: {
    'field-status': 'readonly',
    value: 'sam.rivera',
    'label-slot': 'Username',
  },
  tags: ['states'],
  parameters: {
    styles: { 'inline-size': '220px' },
  },
});

export const Invalid = meta.story({
  render: (args) => html`
    ${captioned(
      html`
        With
        <code>error-text</code>
      `,
      html`
        <swc-text-field
          field-status=${args['field-status']}
          autocomplete=${args.autocomplete}
          @change=${args['change-event']}
          @input=${args['input-event']}
          @invalid=${args['invalid-event']}
        >
          <span slot="label">${args['label-slot']}</span>
          <span slot="description">${args['description-slot']}</span>
          <span slot="error-text">${args['error-text-slot']}</span>
        </swc-text-field>
      `
    )}
    ${captioned(
      html`
        With
        <code>description</code>
        only
      `,
      html`
        <swc-text-field field-status="invalid">
          <span slot="label">Username</span>
          <span slot="description">Choose a username.</span>
        </swc-text-field>
      `
    )}
  `,
  args: {
    'field-status': 'invalid',
    autocomplete: 'email',
    'label-slot': 'Email address',
    'description-slot': "We'll never share your email.",
    'error-text-slot': 'Enter a valid email address.',
  },
  tags: ['states'],
  parameters: {
    flexLayout: 'column-center',
  },
});

export const Valid = meta.story({
  render: renderTextField,
  args: {
    'field-status': 'valid',
    value: 'person@example.com',
    'label-slot': 'Email address',
  },
  tags: ['states'],
  parameters: {
    styles: { 'inline-size': '220px' },
  },
});

// ──────────────────────────────
//    BEHAVIORS STORIES
// ──────────────────────────────

export const LabelOverflow = meta.story({
  name: 'Label overflow',
  render: () => html`
    ${captioned(
      html`
        Top label in a 180px container
      `,
      html`
        <div style="inline-size: 180px;">
          <swc-text-field placeholder="My favorite book">
            <span slot="label">
              This top label wraps onto multiple lines instead of clipping
            </span>
          </swc-text-field>
        </div>
      `
    )}
    ${captioned(
      html`
        Side label with the default column cap
      `,
      html`
        <swc-text-field
          label-position="side"
          placeholder="My favorite book"
          style="inline-size: 260px;"
        >
          <span slot="label">
            This side label wraps within its column beside the input
          </span>
        </swc-text-field>
      `
    )}
    ${captioned(
      html`
        Side label with an 80px column cap
      `,
      html`
        <swc-text-field
          label-position="side"
          placeholder="My favorite book"
          style="inline-size: 260px; --swc-field-label-max-inline-size: 80px;"
        >
          <span slot="label">Tightly capped label wraps early</span>
        </swc-text-field>
      `
    )}
  `,
  tags: ['behaviors'],
  parameters: {
    flexLayout: 'column-stretch',
    styles: {
      'align-items': 'flex-start',
      gap: 'var(--swc-spacing-200)',
    },
  },
});

// ────────────────────────────────
//    ACCESSIBILITY STORIES
// ────────────────────────────────

export const Accessibility = meta.story({
  render: () => {
    // Muted captions so each external describedby element reads as part of its
    // own example.
    const caption =
      'margin-block-end: 8px; font-size: 0.75rem; color: #6e6e6e;';
    return html`
      <div
        style="display: flex; flex-direction: column; gap: 24px; max-inline-size: 44ch;"
      >
        <div>
          <div style=${caption}>
            Slotted
            <code>description</code>
          </div>
          <swc-text-field accessible-label="Comments">
            <span slot="description">Optional; visible to your team only.</span>
          </swc-text-field>
        </div>

        <div>
          <div style=${caption}>
            <code>accessible-describedby</code>
            : described by another element
          </div>
          <p
            id="accessibility-external-description"
            style="margin-block: 0 8px;"
          >
            Describe the issue in as much detail as possible.
          </p>
          <swc-text-field
            accessible-label="Issue details"
            accessible-describedby="accessibility-external-description"
          ></swc-text-field>
        </div>
      </div>
    `;
  },
  tags: ['a11y'],
});
