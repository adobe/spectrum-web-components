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
import { getStorybookHelpers } from '@wc-toolkit/storybook-helpers';

import '../swc-tool-call.js';

import type { ToolCall } from '../ToolCall.js';

// ────────────────
//    METADATA
// ────────────────

const { args, argTypes, events, template } =
  getStorybookHelpers('swc-tool-call');

/**
 * Inspect one agent tool execution without leaving the workflow.
 * Keep input, output, errors, and approval requests attached to the named tool.
 * For a resource-scoped decision, use [Permission request](../?path=/docs/patterns-ai-toolkit-permission-request--docs).
 */
const meta: Meta = {
  title: 'AI Toolkit/Tool call',
  component: 'swc-tool-call',
  args: {
    ...args,
    'tool-name': 'api_validate',
    'parameters-slot': '<code>{"schema": "calibration"}</code>',
  },
  argTypes,
  render: (args) => template(args),
  parameters: {
    actions: { handles: events },
    docs: { subtitle: 'Inspectable, collapsible agent tool execution.' },
    layout: 'padded',
    styles: { 'max-inline-size': '48rem' },
  },
  tags: ['migrated'],
};

export default meta;

// ────────────────────
//    HELPERS
// ────────────────────

function handleApprove(event: Event): void {
  (event.currentTarget as ToolCall).status = 'running';
}

function handleDeny(event: Event): void {
  (event.currentTarget as ToolCall).status = 'denied';
}

// ────────────────────
//    PLAYGROUND STORY
// ────────────────────

export const Playground: Story = {
  tags: ['dev'],
};

// ──────────────────────────
//    OVERVIEW STORY
// ──────────────────────────

export const Overview: Story = {
  args: {
    status: 'complete',
    summary: 'The calibration profile is valid.',
    duration: '140ms',
  },
  tags: ['overview'],
};

// ──────────────────────────
//    ANATOMY STORIES
// ──────────────────────────

export const Anatomy: Story = {
  args: {
    expanded: true,
    status: 'error',
    summary: 'Validation failed.',
    duration: '140ms',
    'result-slot': '<p>Checked 12 settings.</p>',
    'error-slot': '<p>The brightness value must be between 0 and 100.</p>',
    'actions-slot': '<button type="button">View validation log</button>',
  },
  tags: ['anatomy'],
};

// ──────────────────────────
//    STATES STORIES
// ──────────────────────────

export const States: Story = {
  render: (args) => html`
    ${(
      [
        'pending',
        'running',
        'complete',
        'error',
        'awaiting-approval',
        'denied',
      ] satisfies ToolCall['status'][]
    ).map((status) =>
      template({
        ...args,
        status,
        'tool-name': 'apply_calibration',
        summary: '',
      })
    )}
  `,
  parameters: { flexLayout: 'row-wrap' },
  tags: ['states'],
};

// ──────────────────────────────
//    BEHAVIORS STORIES
// ──────────────────────────────

export const Approval: Story = {
  render: () => html`
    <swc-tool-call
      tool-name="apply_calibration"
      status="awaiting-approval"
      summary="Apply this profile to display 1?"
      expanded
      @swc-tool-call-approve=${handleApprove}
      @swc-tool-call-deny=${handleDeny}
    >
      <code slot="parameters">{"profile": "display-1"}</code>
    </swc-tool-call>
  `,
  tags: ['behaviors'],
};

// ────────────────────────────────
//    ACCESSIBILITY STORIES
// ────────────────────────────────

export const Accessibility: Story = {
  args: {
    status: 'awaiting-approval',
    summary: 'Review the input before approving.',
    'parameters-slot': '<p>Apply the approved profile to display 1 only.</p>',
  },
  tags: ['a11y'],
};
