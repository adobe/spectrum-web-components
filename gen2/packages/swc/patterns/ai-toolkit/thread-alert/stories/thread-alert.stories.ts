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

import { html, nothing, render } from 'lit';
import type { Meta, StoryObj as Story } from '@storybook/web-components';

import '../swc-thread-alert.js';
import '@adobe/spectrum-wc/components/button/swc-button.js';
import '@adobe/spectrum-wc/components/close-button/swc-close-button.js';

import { renderFromArgs } from '../../../../.storybook/helpers/index.js';
import type { ThreadAlertVariant } from '../ThreadAlert.js';

// ────────────────
//    METADATA
// ────────────────

/**
 * A thread alert places a status message, required close button, and optional action in a conversation.
 * Compose actions with [Button](../?path=/docs/components-button--docs) and
 * [Close button](../?path=/docs/components-close-button--docs).
 * Applications own announcements, retry, dismissal, and focus restoration.
 */
const meta: Meta = {
  title: 'AI Toolkit/Thread alert',
  component: 'swc-thread-alert',
  args: {
    'default-slot': '<span>Message text</span>',
    'actions-slot': '<swc-button size="s">Try again</swc-button>',
    'dismiss-slot':
      '<swc-close-button size="s" accessible-label="Dismiss message"></swc-close-button>',
  },
  parameters: {
    docs: {
      packagePath: 'patterns/ai-toolkit/thread-alert',
      subtitle: 'A compact message with a close button and optional action.',
    },
    design: {
      type: 'figma',
      url: 'https://www.figma.com/design/dNpCfRKCSd14Qq2x01g0ys/?node-id=353-13756',
    },
    layout: 'padded',
    styles: { 'inline-size': '100%', 'max-inline-size': '451px' },
  },
  excludeStories: ['meta'],
  tags: ['migrated'],
};

export { meta };
export default meta;

// ────────────────────
//    HELPERS
// ────────────────────

const statusMessages = {
  informative: 'Your request is ready to send.',
  positive: 'Your response was saved.',
  notice: 'Review your request before continuing.',
  negative: 'Your response could not be completed.',
  neutral: 'This conversation is archived.',
};

const actionButton = html`
  <swc-button size="s" slot="actions">Try again</swc-button>
`;

const dismissButton = html`
  <swc-close-button
    size="s"
    accessible-label="Dismiss message"
    slot="dismiss"
  ></swc-close-button>
`;

const insertMessage = async (event: Event): Promise<void> => {
  const trigger = event.currentTarget;
  if (!(trigger instanceof HTMLElement)) {
    throw new Error('Expected the application message trigger');
  }
  const app = trigger.closest('[data-announcements]');
  const container = app?.querySelector('[data-message]');
  const announcer = app?.querySelector('[role="status"]');
  if (!(container instanceof HTMLElement) || !announcer) {
    throw new Error(
      'Expected the application message container and live region'
    );
  }
  const dismissMessage = (): void => {
    trigger.focus();
    render(nothing, container);
    announcer.textContent = '';
  };
  announcer.textContent = '';
  render(
    html`
      <swc-thread-alert>
        <span>Your request is ready.</span>
        <swc-close-button
          slot="dismiss"
          size="s"
          accessible-label="Dismiss message"
          @click=${dismissMessage}
        ></swc-close-button>
      </swc-thread-alert>
    `,
    container
  );
  const alert = container.querySelector('swc-thread-alert');
  if (!alert) {
    throw new Error('Expected the inserted thread alert');
  }
  await alert.updateComplete;
  announcer.textContent = 'Your request is ready.';
};

// ────────────────────
//    PLAYGROUND STORY
// ────────────────────

export const Playground: Story = {
  args: { variant: 'notice', showButton: false, 'actions-slot': '' },
  argTypes: {
    showButton: {
      name: 'Show button',
      control: 'boolean',
      description: 'Show the optional action button in this example.',
      table: { category: 'Demo' },
    },
  },
  // `showButton` is a demo arg, not an element API, so it is not passed to
  // the element. It adds the default action when `actions-slot` is empty.
  render: ({ showButton, ...args }, context) =>
    renderFromArgs(
      {
        ...args,
        'actions-slot':
          args['actions-slot'] ||
          (showButton ? meta.args?.['actions-slot'] : ''),
      },
      context
    ),
  tags: ['dev'],
};

// ──────────────────────────
//    OVERVIEW STORY
// ──────────────────────────

export const Overview: Story = {
  args: { variant: 'notice' },
  tags: ['overview'],
};

// ──────────────────────────
//    ANATOMY STORIES
// ──────────────────────────

export const Anatomy: Story = {
  args: {
    variant: 'negative',
    'default-slot': '<span>Your response could not be completed.</span>',
  },
  tags: ['anatomy'],
};

// ──────────────────────────
//    OPTIONS STORIES
// ──────────────────────────

export const SemanticVariants: Story = {
  render: () => html`
    ${Object.entries(statusMessages).map(
      ([variant, message]) => html`
        <swc-thread-alert variant=${variant as ThreadAlertVariant}>
          <span>${message}</span>
          ${actionButton} ${dismissButton}
        </swc-thread-alert>
      `
    )}
  `,
  parameters: {
    flexLayout: 'row-wrap',
    styles: { 'flex-direction': 'column', 'align-items': 'stretch' },
  },
  tags: ['options'],
};
SemanticVariants.storyName = 'Semantic variants';

export const OptionalControls: Story = {
  render: () => html`
    <swc-thread-alert variant="positive">
      <span>Your response was saved.</span>
      ${dismissButton}
    </swc-thread-alert>
    <swc-thread-alert variant="negative">
      <span>Your response could not be completed.</span>
      ${actionButton} ${dismissButton}
    </swc-thread-alert>
  `,
  parameters: {
    flexLayout: 'row-wrap',
    styles: { 'flex-direction': 'column', 'align-items': 'stretch' },
  },
  tags: ['options'],
};
OptionalControls.storyName = 'Optional action';

// ──────────────────────────────
//    BEHAVIORS STORIES
// ──────────────────────────────

export const TextWrapping: Story = {
  args: {
    variant: 'negative',
    'default-slot':
      '<span>Your response could not be completed. Check your connection, then try again. Request: request_0123456789abcdefghijklmnopqrstuvwxyz0123456789.</span>',
  },
  tags: ['behaviors'],
};
TextWrapping.storyName = 'Text wrapping';

// ────────────────────────────────
//    ACCESSIBILITY STORIES
// ────────────────────────────────

export const Accessibility: Story = {
  ...Anatomy,
  tags: ['a11y'],
};

export const DarkTheme: Story = {
  ...SemanticVariants,
  globals: { theme: 'dark' },
  tags: ['a11y'],
};
DarkTheme.storyName = 'Dark theme';

export const RightToLeft: Story = {
  ...Anatomy,
  globals: { textDirection: 'rtl' },
  tags: ['a11y'],
};
RightToLeft.storyName = 'Right to left';

export const DynamicInsertion: Story = {
  render: () => html`
    <div data-announcements>
      <swc-button size="s" @click=${insertMessage}>Announce message</swc-button>
      <p role="status"></p>
      <div data-message></div>
    </div>
  `,
  tags: ['a11y'],
};
DynamicInsertion.storyName = 'Dynamic insertion';
