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

import '../swc-permission-request.js';

import type { PermissionRequest } from '../PermissionRequest.js';

// ────────────────
//    METADATA
// ────────────────

const { args, argTypes, events, template } = getStorybookHelpers(
  'swc-permission-request'
);

/**
 * Name the resource, explain the action, and collect a decision for one request.
 * Permission enforcement and request identity belong to the application, not this card.
 * Use [Tool call](../?path=/docs/patterns-ai-toolkit-tool-call--docs) to inspect execution input and output.
 */
const meta: Meta = {
  title: 'AI Toolkit/Permission request',
  component: 'swc-permission-request',
  args: {
    ...args,
    resource: 'fs.write: src/app.ts',
    'default-slot': '<p>Update the application theme setting in this file.</p>',
  },
  argTypes,
  render: (args) => template(args),
  parameters: {
    actions: { handles: events },
    docs: { subtitle: 'A human decision scoped to one resource and action.' },
    layout: 'padded',
    styles: { 'max-inline-size': '48rem' },
  },
  tags: ['migrated'],
};

export default meta;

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
  tags: ['overview'],
};

// ──────────────────────────
//    ANATOMY STORIES
// ──────────────────────────

export const Anatomy: Story = {
  args: {
    heading: 'Allow this file update?',
    'details-slot':
      '<p>Only the theme configuration changes; no other files are modified.</p>',
    'actions-slot': '<button type="button">Inspect diff</button>',
  },
  tags: ['anatomy'],
};

// ──────────────────────────
//    OPTIONS STORIES
// ──────────────────────────

export const RiskLevels: Story = {
  render: (args) => html`
    ${(['low', 'medium', 'high'] satisfies PermissionRequest['risk'][]).map(
      (risk) => template({ ...args, risk })
    )}
  `,
  parameters: { flexLayout: 'row-wrap' },
  tags: ['options'],
};
RiskLevels.storyName = 'Risk levels';

// ──────────────────────────
//    STATES STORIES
// ──────────────────────────

export const States: Story = {
  render: (args) => html`
    ${(
      ['pending', 'allowed', 'denied'] satisfies PermissionRequest['decision'][]
    ).map((decision) => template({ ...args, decision }))}
  `,
  parameters: { flexLayout: 'row-wrap' },
  tags: ['states'],
};

// ──────────────────────────────
//    BEHAVIORS STORIES
// ──────────────────────────────

export const ScopedDecision: Story = {
  args: {
    heading: 'Create this pull request?',
    resource: 'mcp: github/create_pull_request',
    'default-slot':
      '<p>Publish the current branch as a draft pull request in the selected repository.</p>',
    'allow-label': 'Allow this request',
    'deny-label': 'Keep local',
  },
  tags: ['behaviors'],
};
ScopedDecision.storyName = 'Scoped decision';

// ────────────────────────────────
//    ACCESSIBILITY STORIES
// ────────────────────────────────

export const Accessibility: Story = {
  args: {
    heading: 'Allow updating src/app.ts?',
    'details-slot':
      '<p>Review the named file and the proposed change before deciding.</p>',
  },
  tags: ['a11y'],
};
