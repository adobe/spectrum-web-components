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
import type { Meta, StoryObj as Story } from '@storybook/web-components';

import { ProgressCircle } from '@adobe/spectrum-wc/components/progress-circle.js';
import {
  PROGRESS_CIRCLE_STATIC_COLORS,
  PROGRESS_CIRCLE_VALID_SIZES,
  type ProgressCircleSize,
} from '@adobe/spectrum-wc-core/components/progress-circle/ProgressCircle.types.js';

import '@adobe/spectrum-wc/components/progress-circle/swc-progress-circle.js';

import { renderFromArgs } from '../../../.storybook/helpers/index.js';

// ────────────────
//    METADATA
// ────────────────

/**
 * They can represent determinate or indeterminate progress.
 */
const meta: Meta = {
  title: 'Progress circle',
  component: 'swc-progress-circle',
  parameters: {
    docs: {
      subtitle: `Progress circles show the progression of a system operation such as downloading, uploading, processing, etc. in a visual way.`,
    },
    stackblitz: {
      url: 'https://stackblitz.com/edit/vitejs-vite-xmvjuhyk?file=src%2Fmy-element.ts',
    },
    flexLayout: 'row-wrap',
  },
  argTypes: {
    'static-color': {
      control: { type: 'select' },
      options: [undefined, ...ProgressCircle.STATIC_COLORS],
    },
  },
  // Storybook's built-in render sets `label` as a property, which progress
  // circle doesn't reflect, so the element is rendered here to keep it as an
  // attribute. Playground and Overview use the built-in render so every
  // control applies.
  render: (args) => html`
    <swc-progress-circle
      size=${args.size ?? nothing}
      label=${args.label ?? nothing}
      progress=${args.progress ?? nothing}
      static-color=${args['static-color'] ?? nothing}
    ></swc-progress-circle>
  `,
  tags: ['migrated'],
};

export default meta;

// ────────────────────
//    HELPERS
// ────────────────────

const sizeLabels = {
  s: 'Processing small item',
  m: 'Processing medium item',
  l: 'Processing large item',
} as const satisfies Record<ProgressCircleSize, string>;

// ────────────────────
//    PLAYGROUND STORY
// ────────────────────

export const Playground: Story = {
  tags: ['dev'],
  args: {
    size: 'm',
    label: 'Processing request',
  },
  render: renderFromArgs,
};

// ──────────────────────────
//    OVERVIEW STORIES
// ──────────────────────────

export const Overview: Story = {
  tags: ['overview'],
  args: {
    label: 'Processing request',
  },
  render: renderFromArgs,
};

// ──────────────────────────
//    ANATOMY STORIES
// ──────────────────────────

export const Anatomy: Story = {
  render: () => html`
    <swc-progress-circle
      progress="0"
      label="Starting upload"
    ></swc-progress-circle>
    <swc-progress-circle
      progress="50"
      label="Uploading document"
    ></swc-progress-circle>
    <swc-progress-circle
      progress="100"
      label="Upload complete"
    ></swc-progress-circle>
  `,
  tags: ['anatomy'],
  args: {
    size: 'l',
  },
};

// ──────────────────────────
//    OPTIONS STORIES
// ──────────────────────────

export const Sizes: Story = {
  render: () => html`
    ${PROGRESS_CIRCLE_VALID_SIZES.map(
      (size) => html`
        <swc-progress-circle
          size=${size}
          label=${sizeLabels[size]}
        ></swc-progress-circle>
      `
    )}
  `,
  tags: ['options'],
};

export const StaticColors: Story = {
  render: (args) => html`
    ${PROGRESS_CIRCLE_STATIC_COLORS.map(
      (color) => html`
        <div>
          ${PROGRESS_CIRCLE_VALID_SIZES.map(
            (size) => html`
              <swc-progress-circle
                label=${args.label}
                size=${size}
                static-color=${color}
              ></swc-progress-circle>
            `
          )}
        </div>
      `
    )}
  `,
  args: {
    label: 'Processing media',
  },
  tags: ['options'],
  parameters: {
    staticColorsDemo: true,
    styles: {
      'align-items': 'flex-start',
    },
  },
};
StaticColors.storyName = 'Static colors';

// ──────────────────────────
//    STATES STORIES
// ──────────────────────────

export const ProgressValues: Story = {
  render: (args) => html`
    <swc-progress-circle
      size=${args.size}
      progress="0"
      label="Starting download"
    ></swc-progress-circle>
    <swc-progress-circle
      size=${args.size}
      progress="25"
      label="Downloading (25%)"
    ></swc-progress-circle>
    <swc-progress-circle
      size=${args.size}
      progress="50"
      label="Downloading (50%)"
    ></swc-progress-circle>
    <swc-progress-circle
      size=${args.size}
      progress="75"
      label="Downloading (75%)"
    ></swc-progress-circle>
    <swc-progress-circle
      size=${args.size}
      progress="100"
      label="Download complete"
    ></swc-progress-circle>
  `,
  tags: ['states'],
  args: {
    size: 'm',
  },
};
ProgressValues.storyName = 'Progress values';

export const Indeterminate: Story = {
  tags: ['states'],
  args: {
    label: 'Processing request',
  },
};

// ────────────────────────────────
//    ACCESSIBILITY STORIES
// ────────────────────────────────

export const Accessibility: Story = {
  tags: ['a11y'],
  args: {
    size: 'l',
    label: 'Syncing files',
  },
};
