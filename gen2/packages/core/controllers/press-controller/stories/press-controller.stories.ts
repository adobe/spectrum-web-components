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
import type { Meta, StoryObj } from '@storybook/web-components';

import './demo-hosts.js';

// ────────────────
//    METADATA
// ────────────────

/**
 * `PressController` is a Lit `ReactiveController` that tracks keyboard pressed
 * state on host-focused custom elements and reflects it to
 * `ElementInternals.states` as `'pressed'`, enabling `:host(:state(pressed))`
 * styling alongside native pointer `:host(:active)`.
 */
const meta: Meta = {
  title: 'Controllers/Press controller',
  component: 'demo-press-host',
  render: () => html`
    <demo-press-host></demo-press-host>
  `,
  parameters: {
    docs: {
      subtitle:
        'Keyboard pressed state (`:state(pressed)`) for host-focused custom elements.',
    },
  },
  tags: ['migrated', 'controller'],
};

export default meta;

type Story = StoryObj;

// ────────────────────
//    PLAYGROUND STORY
// ────────────────────

export const Playground: Story = {
  render: () => html`
    <demo-press-host></demo-press-host>
  `,
  tags: ['dev'],
};

// ──────────────────────────
//    OVERVIEW STORY
// ──────────────────────────

export const Overview: Story = {
  tags: ['overview'],
};

// ──────────────────────────
//    STATES STORIES
// ──────────────────────────

export const Disabled: Story = {
  render: () => html`
    <demo-press-host
      disabled
      label="Disabled (ignores keyboard presses)"
    ></demo-press-host>
  `,
  tags: ['states'],
};

// ──────────────────────────────
//    BEHAVIORS STORIES
// ──────────────────────────────

export const DefaultKeys: Story = {
  tags: ['behaviors'],
};
DefaultKeys.storyName = 'Default keys';

export const CustomKeys: Story = {
  render: () => html`
    <demo-space-only-press-host></demo-space-only-press-host>
  `,
  tags: ['behaviors'],
};
CustomKeys.storyName = 'Custom keys';

// ──────────────────────────────
//    ACCESSIBILITY STORIES
// ──────────────────────────────

export const Accessibility: Story = {
  tags: ['a11y'],
};
