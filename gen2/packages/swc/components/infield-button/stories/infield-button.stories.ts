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
import { unsafeHTML } from 'lit/directives/unsafe-html.js';
import { fn } from 'storybook/test';

import {
  INFIELD_BUTTON_VALID_SIZES,
  type InfieldButtonSize,
} from '@adobe/spectrum-wc-core/components/infield-button/InfieldButton.types.js';

import '@adobe/spectrum-wc/components/infield-button/swc-infield-button.js';
import '@adobe/spectrum-wc/components/ui-icons/swc-ui-icon.js';

import preview from '../../../.storybook/preview';

// ────────────────
//    METADATA
// ────────────────

// ────────────────────
//    HELPERS
// ────────────────────

const sizeLabels = {
  s: 'Small',
  m: 'Medium',
  l: 'Large',
  xl: 'Extra-large',
} as const satisfies Record<InfieldButtonSize, string>;

// @TODO - Request down chevron from icons team or some other solution but needs to meet this use case: S2 UI chevron (right-pointing) rotated 90° clockwise to point down for picker disclosure.
const chevronIconSvg = `<swc-ui-icon slot="icon" icon="chevron"></swc-ui-icon>`;
const addIconSvg = `<swc-ui-icon slot="icon" icon="add"></swc-ui-icon>`;
const removeIconSvg = `<swc-ui-icon slot="icon" icon="dash"></swc-ui-icon>`;
const crossIconSvg = `<swc-ui-icon slot="icon" icon="cross"></swc-ui-icon>`;

// ──────────────────────────────────────────────────
//    REUSABLE FIELD TEMPLATE
// ──────────────────────────────────────────────────

// Single function renders the labelled field wrapper for all three field types.
// Stepper: decrement | input | increment (standard stepper layout).
//
// TODO: Replace the native <label> and <input> elements with <swc-text-field>,
// <swc-search>, and <swc-number-field> once those components are migrated to gen2.

type FieldType = 'picker' | 'search' | 'stepper';

interface FieldConfig {
  id: string;
  label: string;
  value: string | number;
  type: FieldType;
  size?: InfieldButtonSize;
  disabled?: boolean;
  // Replaces the picker's built-in trailing button, e.g. with a story's own render.
  trailing?: unknown;
}

const renderField = ({
  id,
  label,
  value,
  type,
  size = 'm',
  disabled = false,
  trailing,
}: FieldConfig) => {
  const inputStyle =
    'flex:1;border:none;outline:none;background:transparent;min-inline-size:0;color:inherit;';

  const trailingButton =
    trailing ??
    (type === 'picker'
      ? html`
          <swc-infield-button
            accessible-label="Open ${label.toLowerCase()} picker"
            size=${size}
            ?disabled=${disabled}
          >
            ${unsafeHTML(chevronIconSvg)}
          </swc-infield-button>
        `
      : type === 'search'
        ? html`
            <swc-infield-button
              accessible-label="Clear ${label.toLowerCase()} search"
            >
              ${unsafeHTML(crossIconSvg)}
            </swc-infield-button>
          `
        : null);

  return html`
    <div
      style="display:flex;flex-direction:column;gap:4px;min-inline-size:${type ===
      'stepper'
        ? '180px'
        : '220px'};"
    >
      <label
        for=${id}
        style="font-size:var(--spectrum-font-size-75,12px);font-weight:var(--spectrum-regular-font-weight,400);color:inherit;"
      >
        ${label}
      </label>
      <div
        style="display:flex;align-items:stretch;padding:6px;border:1px solid var(--spectrum-gray-300,#cacaca);border-radius:var(--spectrum-corner-radius-100,4px);overflow:hidden;"
      >
        ${type === 'stepper'
          ? html`
              <swc-infield-button
                accessible-label="Decrement ${label.toLowerCase()}"
                size=${size}
                ?disabled=${disabled}
              >
                ${unsafeHTML(removeIconSvg)}
              </swc-infield-button>
              <input
                id=${id}
                type="number"
                .value=${String(value)}
                ?disabled=${disabled}
                style=${inputStyle +
                '-moz-appearance:textfield;text-align:center;'}
              />
              <swc-infield-button
                accessible-label="Increment ${label.toLowerCase()}"
                size=${size}
                ?disabled=${disabled}
              >
                ${unsafeHTML(addIconSvg)}
              </swc-infield-button>
            `
          : html`
              <input
                id=${id}
                type=${type === 'search' ? 'search' : 'text'}
                .value=${String(value)}
                ?readonly=${type === 'picker'}
                ?disabled=${disabled}
                style=${inputStyle}
              />
              ${trailingButton}
            `}
      </div>
    </div>
  `;
};

const pickerField = (
  id: string,
  label: string,
  value: string,
  size: InfieldButtonSize = 'm',
  disabled = false
) => renderField({ id, label, value, type: 'picker', size, disabled });

const searchField = (id: string, label: string, value: string) =>
  renderField({ id, label, value, type: 'search' });

const stepperField = (
  id: string,
  label: string,
  value: number,
  size: InfieldButtonSize = 'm',
  disabled = false
) => renderField({ id, label, value, type: 'stepper', size, disabled });

/**
 * A compact icon button embedded inside a form field. Infield buttons are clickable via
 * pointer only; keyboard behavior and the visible focus ring are owned by the parent field.
 * Common affordances include disclosure (picker/combobox), clear (search/text field), and
 * increment/decrement (number field stepper pair).
 */
const meta = preview.meta({
  title: 'Infield button',
  component: 'swc-infield-button',
  args: {
    'click-event': fn(),
  },
  decorators: [
    (story) => html`
      <style>
        /* Hide browser-native spinner controls on story number inputs */
        input[type='number']::-webkit-outer-spin-button,
        input[type='number']::-webkit-inner-spin-button {
          -webkit-appearance: none;
          margin: 0;
        }
        /* Hide browser-native clear button on story search inputs */
        input[type='search']::-webkit-search-cancel-button {
          -webkit-appearance: none;
        }
      </style>
      ${story()}
    `,
  ],
  parameters: {
    docs: {
      subtitle: 'Icon button embedded inside a form field',
    },
    missingDesignDocs: true,
    // TODO: add Figma and Stackblitz links
  },
  tags: ['migrated'],
});

export { meta };

// ────────────────────
//    PLAYGROUND STORY
// ────────────────────

export const Playground = meta.story({
  args: {
    'accessible-label': 'Open picker',
    'icon-slot': chevronIconSvg,
    size: 'm',
  },
  tags: ['dev'],
});

// ──────────────────────────
//    OVERVIEW STORY
// ──────────────────────────

// The story renders the infield button from args; the decorator adds the
// picker field around it.
export const Overview = meta.story({
  args: {
    'accessible-label': 'Open country picker',
    size: 'm',
    'icon-slot': chevronIconSvg,
  },
  decorators: [
    (story) =>
      renderField({
        id: 'overview-country',
        label: 'Country',
        value: 'United States',
        type: 'picker',
        trailing: story(),
      }),
  ],
  tags: ['overview'],
});

// ──────────────────────────
//    ANATOMY STORIES
// ──────────────────────────

export const Anatomy = meta.story({
  render: () => html`
    ${pickerField('anatomy-country', 'Country', 'United States')}
    ${searchField('anatomy-keyword', 'Keyword', 'Spectrum')}
    ${stepperField('anatomy-quantity', 'Quantity', 5)}
  `,
  tags: ['anatomy'],
  parameters: { flexLayout: 'row-wrap' },
});

// ──────────────────────────
//    OPTIONS STORIES
// ──────────────────────────

export const Sizes = meta.story({
  render: (args) => html`
    ${INFIELD_BUTTON_VALID_SIZES.map(
      (size) => html`
        <swc-infield-button
          @click=${args['click-event']}
          size=${size}
          accessible-label="${sizeLabels[size]} open picker"
        >
          ${unsafeHTML(chevronIconSvg)}
        </swc-infield-button>
      `
    )}
  `,
  tags: ['options'],
  parameters: { flexLayout: 'row-wrap' },
});

export const Quiet = meta.story({
  render: (args) => html`
    <swc-infield-button
      @click=${args['click-event']}
      accessible-label="Open picker (default)"
    >
      ${unsafeHTML(chevronIconSvg)}
    </swc-infield-button>
    <swc-infield-button
      @click=${args['click-event']}
      quiet
      accessible-label="Open picker (quiet)"
    >
      ${unsafeHTML(chevronIconSvg)}
    </swc-infield-button>
  `,
  tags: ['options'],
  parameters: { flexLayout: 'row-wrap' },
});

// ──────────────────────────
//    STATES STORIES
// ──────────────────────────

export const States = meta.story({
  render: (args) => html`
    <swc-infield-button
      @click=${args['click-event']}
      accessible-label="Open picker"
    >
      ${unsafeHTML(chevronIconSvg)}
    </swc-infield-button>
    <swc-infield-button
      @click=${args['click-event']}
      disabled
      accessible-label="Open picker (disabled)"
    >
      ${unsafeHTML(chevronIconSvg)}
    </swc-infield-button>
    <swc-infield-button
      @click=${args['click-event']}
      quiet
      accessible-label="Open picker (quiet)"
    >
      ${unsafeHTML(chevronIconSvg)}
    </swc-infield-button>
    <swc-infield-button
      @click=${args['click-event']}
      quiet
      disabled
      accessible-label="Open picker (quiet disabled)"
    >
      ${unsafeHTML(chevronIconSvg)}
    </swc-infield-button>
  `,
  tags: ['states'],
  parameters: { flexLayout: 'row-wrap' },
});

// ────────────────────────────────
//    ACCESSIBILITY STORIES
// ────────────────────────────────

export const Accessibility = meta.story({
  render: () => html`
    ${pickerField('a11y-country', 'Country', 'United States')}
    ${searchField('a11y-keyword', 'Keyword', 'Spectrum')}
    ${stepperField('a11y-quantity', 'Quantity', 5)}
  `,
  tags: ['a11y'],
  parameters: { flexLayout: 'row-wrap' },
});
