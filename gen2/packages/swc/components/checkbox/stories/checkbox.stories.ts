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

import type { Checkbox } from '@adobe/spectrum-wc/components/checkbox.js';
import {
  CHECKBOX_STATUSES,
  CHECKBOX_VALID_SIZES,
} from '@adobe/spectrum-wc-core/components/checkbox/Checkbox.types.js';

import '@adobe/spectrum-wc/components/checkbox/swc-checkbox.js';
import '@adobe/spectrum-wc/components/button-group/swc-button-group.js';

// ────────────────
//    METADATA
// ────────────────

/**
 * A checkbox selects or marks an item, or gives consent. Each checkbox is an
 * independent control.
 */
const meta: Meta = {
  title: 'Checkbox',
  component: 'swc-checkbox',
  args: {
    size: 'm',
    'change-event': fn(),
    'input-event': fn(),
    'invalid-event': fn(),
  },
  argTypes: {
    'field-status': {
      control: { type: 'select' },
      options: [undefined, ...CHECKBOX_STATUSES],
    },
  },
  parameters: {
    docs: {
      subtitle: 'Independent selection or consent control',
    },
  },
  tags: ['migrated'],
};

export default meta;

// ────────────────
//    HELPERS
// ────────────────

const checkboxesOf = (form: HTMLFormElement): Checkbox[] =>
  Array.from(form.elements).filter(
    (element): element is Checkbox => element.localName === 'swc-checkbox'
  );

// Follows forms RFC section 3.6: clear the previous invalid statuses, validate,
// mark each failing field, and focus the first one.
const handleFormSubmit = async (event: SubmitEvent): Promise<void> => {
  event.preventDefault();
  const form = event.currentTarget as HTMLFormElement;
  const fields = checkboxesOf(form);
  const status = form.querySelector('[role="status"]');

  for (const field of fields) {
    if (field.fieldStatus === 'invalid') {
      field.fieldStatus = undefined;
    }
  }
  await Promise.all(fields.map((field) => field.updateComplete));

  if (form.checkValidity()) {
    if (status) {
      const entries = Array.from(
        new FormData(form),
        ([name, value]) => `${name}=${String(value)}`
      );
      status.textContent = `Submitted: ${entries.join('&')}`;
    }
    return;
  }
  for (const field of fields) {
    if (field.willValidate && !field.validity.valid) {
      field.fieldStatus = 'invalid';
    }
  }
  if (status) {
    status.textContent = '';
  }
  fields.find((field) => field.willValidate && !field.validity.valid)?.focus();
};

const handleFormReset = (event: Event): void => {
  const status = (event.currentTarget as HTMLFormElement).querySelector(
    '[role="status"]'
  );
  if (status) {
    status.textContent = '';
  }
};

// Updates the displayed error when the user commits a change.
const handleFormChange = async (event: Event): Promise<void> => {
  const field = event.target as Checkbox;
  if (field.localName !== 'swc-checkbox' || field.fieldStatus !== 'invalid') {
    return;
  }
  field.fieldStatus = undefined;
  await field.updateComplete;
  if (!field.checkValidity()) {
    field.fieldStatus = 'invalid';
  }
};

// ────────────────────
//    PLAYGROUND STORY
// ────────────────────

export const Playground: Story = {
  tags: ['autodocs', 'dev'],
  args: {
    'label-slot': 'Send me product updates',
  },
};

// ──────────────────────────
//    OVERVIEW STORY
// ──────────────────────────

export const Overview: Story = {
  args: {
    checked: true,
    'label-slot': 'Send me product updates',
  },
  tags: ['overview'],
};

// ──────────────────────────
//    ANATOMY STORIES
// ──────────────────────────

export const Anatomy: Story = {
  render: (args) => html`
    <swc-checkbox size=${args.size} checked>
      <span slot="label">Label</span>
    </swc-checkbox>
    <swc-checkbox size=${args.size}>
      <span slot="label">Label</span>
      <span slot="description">Description</span>
    </swc-checkbox>
  `,
  parameters: { flexLayout: 'row-wrap' },
  tags: ['anatomy'],
};

// ──────────────────────────
//    OPTIONS STORIES
// ──────────────────────────

export const Sizes: Story = {
  render: () => html`
    ${CHECKBOX_VALID_SIZES.map(
      (size) => html`
        <swc-checkbox size=${size} checked>
          <span slot="label">Size ${size}</span>
        </swc-checkbox>
      `
    )}
  `,
  parameters: { flexLayout: 'row-wrap' },
  tags: ['options'],
};

export const Emphasized: Story = {
  render: (args) => html`
    <swc-checkbox size=${args.size} emphasized>
      <span slot="label">Unchecked</span>
    </swc-checkbox>
    <swc-checkbox size=${args.size} emphasized checked>
      <span slot="label">Checked</span>
    </swc-checkbox>
    <swc-checkbox size=${args.size} emphasized indeterminate>
      <span slot="label">Indeterminate</span>
    </swc-checkbox>
  `,
  parameters: { flexLayout: 'row-wrap' },
  tags: ['options'],
};

export const WithDescription: Story = {
  args: {
    'label-slot': 'Send me product updates',
    'description-slot': 'We send one email a month.',
  },
  tags: ['options'],
};

export const LabelWrapping: Story = {
  args: {
    'label-slot':
      'Send me product updates, event invitations, and occasional surveys about new features',
  },
  parameters: { styles: { maxInlineSize: '240px' } },
  tags: ['options'],
};

// ──────────────────────────
//    STATES STORIES
// ──────────────────────────

export const Selection: Story = {
  render: (args) => html`
    <swc-checkbox size=${args.size}>
      <span slot="label">Unchecked</span>
    </swc-checkbox>
    <swc-checkbox size=${args.size} checked>
      <span slot="label">Checked</span>
    </swc-checkbox>
    <swc-checkbox size=${args.size} indeterminate>
      <span slot="label">Indeterminate</span>
    </swc-checkbox>
  `,
  parameters: { flexLayout: 'row-wrap' },
  tags: ['states'],
};

export const Disabled: Story = {
  render: (args) => html`
    <swc-checkbox size=${args.size} field-status="disabled">
      <span slot="label">Unchecked</span>
    </swc-checkbox>
    <swc-checkbox size=${args.size} field-status="disabled" checked>
      <span slot="label">Checked</span>
    </swc-checkbox>
    <swc-checkbox size=${args.size} field-status="disabled" indeterminate>
      <span slot="label">Indeterminate</span>
    </swc-checkbox>
    <swc-checkbox size=${args.size} field-status="disabled" emphasized checked>
      <span slot="label">Emphasized checked</span>
    </swc-checkbox>
  `,
  parameters: { flexLayout: 'row-wrap' },
  tags: ['states'],
};

export const ReadOnly: Story = {
  args: {
    'field-status': 'readonly',
    checked: true,
    'label-slot': 'Send me product updates',
  },
  tags: ['states'],
};

export const Invalid: Story = {
  render: (args) => html`
    <swc-checkbox size=${args.size} field-status="invalid" required>
      <span slot="label">I agree to the terms</span>
      <span slot="error-text">Check this box to continue.</span>
    </swc-checkbox>
    <swc-checkbox size=${args.size} field-status="invalid">
      <span slot="label">Share my usage data</span>
      <span slot="description">Required by your organization.</span>
    </swc-checkbox>
    <swc-checkbox size=${args.size} field-status="invalid">
      <span slot="label">Confirm my email address</span>
    </swc-checkbox>
  `,
  parameters: { flexLayout: 'row-wrap' },
  tags: ['states'],
};

// ──────────────────────────────
//    BEHAVIORS STORIES
// ──────────────────────────────

export const FormParticipation: Story = {
  render: () => html`
    <form
      novalidate
      @submit=${handleFormSubmit}
      @change=${handleFormChange}
      @reset=${handleFormReset}
      style="display: grid; gap: var(--swc-spacing-300);"
    >
      <swc-checkbox name="terms" value="accepted" required>
        <span slot="label">I agree to the terms of service</span>
        <span slot="error-text">Agree to the terms to continue.</span>
      </swc-checkbox>
      <swc-checkbox name="updates" value="monthly">
        <span slot="label">Send me product updates</span>
        <span slot="description">We send one email a month.</span>
      </swc-checkbox>
      <swc-checkbox name="plan" value="basic" checked field-status="readonly">
        <span slot="label">Keep my current plan</span>
        <span slot="description">Managed by your administrator.</span>
      </swc-checkbox>
      <swc-button-group>
        <button class="swc-Button" type="submit">Submit</button>
        <button class="swc-Button swc-Button--secondary" type="reset">
          Reset
        </button>
      </swc-button-group>
      <p role="status"></p>
    </form>
  `,
  parameters: {
    styles: { 'inline-size': 'min(320px, 100vw)' },
  },
  tags: ['behaviors'],
};
FormParticipation.storyName = 'Form participation';

// TODO: Phase 7 adds the Accessibility story and the per-unit MDX docs page.
