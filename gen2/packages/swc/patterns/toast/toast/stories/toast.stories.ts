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
import { ifDefined } from 'lit/directives/if-defined.js';
import type { Meta, StoryObj as Story } from '@storybook/web-components';
import { getStorybookHelpers } from '@wc-toolkit/storybook-helpers';

import {
  TOAST_VARIANTS,
  type ToastVariant,
} from '@adobe/spectrum-wc-core/components/toast/index.js';

import '../../../../components/toast/swc-toast.js';

import { uniqueId } from '../../../../utils/id.js';

// ────────────────
//    METADATA
// ────────────────

type ToastArgs = {
  message: string;
  variant?: ToastVariant;
  iconLabel?: string;
  closeLabel?: string;
  actionLabel?: string;
  open?: boolean;
};

const { argTypes } = getStorybookHelpers('swc-toast');
const hiddenControl = { table: { disable: true }, control: false } as const;
const controls = {
  ...argTypes,
  'icon-label': hiddenControl,
  'close-label': hiddenControl,
  'action-label': hiddenControl,
  'default-slot': hiddenControl,
  timeout: hiddenControl,
  iconLabel: { ...argTypes['icon-label'] },
  closeLabel: { ...argTypes['close-label'] },
  actionLabel: { ...argTypes['action-label'] },
  message: { ...argTypes['default-slot'], control: 'text' as const },
};

/**
 * A toast is the individual notification surface: a message, an optional
 * variant icon and action, and a close button. These examples show its parts.
 * Use the [Toast region pattern](../?path=/docs/components-toast-region--docs)
 * to deliver notifications with queueing, placement, timing, and focus management.
 */
const meta: Meta<ToastArgs> = {
  title: 'Toast/Toast',
  id: 'components-toast',
  component: 'swc-toast',
  tags: ['migrated'],
  args: {
    message: 'File saved',
    variant: 'neutral',
    open: true,
  },
  argTypes: controls,
  parameters: {
    flexLayout: 'column-stretch',
    docs: {
      subtitle: 'The message surface within a toast region.',
      story: { inline: true },
    },
    design: {
      type: 'figma',
      url: 'https://www.figma.com/design/xHBWBBIe2eo5vwoCeNrC4Q/S2---Web?node-id=9908-3216&m=dev',
    },
  },
  render: (args) => toast(args),
};

export default meta;

// ───────────────
//    HELPERS
// ───────────────

const messages = {
  neutral: 'Draft moved to archive',
  info: 'A new version is available',
  positive: 'File saved',
  negative: 'File could not be saved',
} as const satisfies Record<ToastVariant, string>;

const toast = ({
  message,
  variant,
  iconLabel,
  closeLabel,
  actionLabel,
  open = true,
}: ToastArgs) => html`
  <swc-toast
    ?open=${open}
    variant=${ifDefined(variant)}
    icon-label=${ifDefined(iconLabel)}
    close-label=${ifDefined(closeLabel)}
    action-label=${ifDefined(actionLabel || undefined)}
  >
    <span id=${uniqueId('toast-message')}>${message}</span>
  </swc-toast>
`;

// ────────────────────
//    PLAYGROUND STORY
// ────────────────────

export const Playground: Story<ToastArgs> = {
  tags: ['dev'],
};

// ──────────────────
//    OVERVIEW STORY
// ──────────────────

export const Overview: Story<ToastArgs> = {
  tags: ['overview'],
};

// ──────────────────
//    ANATOMY STORY
// ──────────────────

export const Anatomy: Story<ToastArgs> = {
  args: { variant: 'info', message: 'Report archived', actionLabel: 'Undo' },
  tags: ['anatomy'],
};

// ──────────────────
//    OPTIONS STORIES
// ──────────────────

export const Variants: Story<ToastArgs> = {
  render: (args) => html`
    ${TOAST_VARIANTS.map((variant) =>
      toast({ ...args, message: messages[variant], variant })
    )}
  `,
  tags: ['options'],
};

// ──────────────────
//    STATES STORIES
// ──────────────────

export const States: Story<ToastArgs> = {
  render: (args) => html`
    ${toast({ ...args, message: 'File saved', open: true })}
    ${toast({ ...args, message: 'Closed notification', open: false })}
  `,
  tags: ['states'],
};

// ──────────────────
//    BEHAVIORS STORIES
// ──────────────────

export const Actions: Story<ToastArgs> = {
  render: (args) => html`
    ${toast({ ...args, message: 'Report archived', actionLabel: 'Undo' })}
    ${toast({
      ...args,
      message: 'Your changes have been saved.',
      variant: 'positive',
      actionLabel: 'Undo',
    })}
  `,
  tags: ['behaviors'],
};

export const TextWrapping: Story<ToastArgs> = {
  render: (args) => html`
    ${toast({
      ...args,
      message:
        'Your changes to the project have been saved and shared with everyone who has access to it.',
      actionLabel: 'Undo',
    })}
    ${toast({
      ...args,
      message: 'project-report-with-a-long-unbroken-filename'.repeat(4),
    })}
  `,
  tags: ['behaviors'],
};
TextWrapping.storyName = 'Text wrapping';

// ──────────────────────────
//    ACCESSIBILITY STORY
// ──────────────────────────

export const Accessibility: Story<ToastArgs> = {
  args: {
    variant: 'negative',
    message: 'File could not be saved',
    iconLabel: 'Error',
    actionLabel: 'Retry saving',
    closeLabel: 'Dismiss notification',
  },
  tags: ['a11y'],
};
