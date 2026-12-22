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

import {
  LINEAR_PROGRESS_LABEL_POSITIONS,
  LINEAR_PROGRESS_STATIC_COLORS,
  LINEAR_PROGRESS_VALID_SIZES,
  type LinearProgressLabelPosition,
  type LinearProgressSize,
  type LinearProgressStaticColor,
} from '@adobe/spectrum-wc-core/mixins.js';

import '@adobe/spectrum-wc/components/progress-bar/swc-progress-bar.js';

// ────────────────
//    METADATA
// ────────────────

/**
 * A `<swc-progress-bar>` shows the progression of a system operation such as
 * downloading, uploading, or processing. Use a determinate bar when progress
 * can be calculated against a known total; set `indeterminate` when the
 * completion time cannot be determined.
 *
 * For circular progress indicators, see
 * [Progress Circle](../?path=/docs/components-progress-circle--docs) and for read-only
 * values use [Meter](../?path=/docs/components-meter--docs).
 */
const meta: Meta = {
  title: 'Progress bar',
  component: 'swc-progress-bar',
  parameters: {
    docs: {
      subtitle: `Shows the progress of a task or an indeterminate loading state.`,
    },
    styles: { 'min-inline-size': '250px' },
  },
  argTypes: {
    'label-position': {
      control: { type: 'inline-radio' },
      options: LINEAR_PROGRESS_LABEL_POSITIONS,
    },
    'static-color': {
      control: { type: 'select' },
      options: [undefined, ...LINEAR_PROGRESS_STATIC_COLORS],
    },
    value: {
      control: { type: 'number', min: 0, max: 100, step: 1 },
    },
  },
  tags: ['migrated'],
};

export default meta;

// ────────────────────
//    HELPERS
// ────────────────────

const sizeLabels = {
  s: 'Small',
  m: 'Medium',
  l: 'Large',
  xl: 'Extra-large',
} as const satisfies Record<LinearProgressSize, string>;

const labelPositionLabels = {
  top: 'Top label',
  side: 'Side label',
} as const satisfies Record<LinearProgressLabelPosition, string>;

const staticColorLabels = {
  white: 'Static white',
  black: 'Static black',
} as const satisfies Record<LinearProgressStaticColor, string>;

// ────────────────────
//    PLAYGROUND STORY
// ────────────────────

export const Playground: Story = {
  tags: ['dev'],
  args: {
    size: 'm',
    value: 60,
    'label-slot': 'Uploading file',
  },
};

// ──────────────────────────────
//    OVERVIEW STORY
// ──────────────────────────────

export const Overview: Story = {
  tags: ['overview'],
  args: {
    size: 'm',
    value: 75,
    'label-slot': 'Uploading file',
    'description-slot': 'Step 3 of 4 complete',
  },
};

// ──────────────────────────
//    ANATOMY STORIES
// ──────────────────────────

export const Anatomy: Story = {
  render: (args) => html`
    <swc-progress-bar size=${args.size} value=${args.value}>
      <span slot="label">Label only</span>
    </swc-progress-bar>
    <swc-progress-bar size=${args.size} value=${args.value}>
      <span slot="label">Label and description</span>
      <span slot="description">Additional context below the bar</span>
    </swc-progress-bar>
    <swc-progress-bar
      size=${args.size}
      value=${args.value}
      accessible-label="Screen-reader-only label"
    ></swc-progress-bar>
    <swc-progress-bar
      size=${args.size}
      value=${args.value}
      value-label="3 of 4 steps"
    >
      <span slot="label">Custom value text</span>
    </swc-progress-bar>
  `,
  tags: ['anatomy'],
  parameters: {
    styles: {
      display: 'flex',
      'flex-direction': 'column',
      gap: 'var(--swc-spacing-200)',
      margin: '0 auto',
    },
  },
  args: {
    size: 'm',
    value: 40,
  },
};

// ──────────────────────────
//    OPTIONS STORIES
// ──────────────────────────

export const Sizes: Story = {
  render: (args) => html`
    ${LINEAR_PROGRESS_VALID_SIZES.map(
      (size) => html`
        <swc-progress-bar value=${args.value} size=${size}>
          <span slot="label">${sizeLabels[size]}</span>
        </swc-progress-bar>
      `
    )}
  `,
  tags: ['options'],
  parameters: {
    styles: {
      display: 'flex',
      'flex-direction': 'column',
      gap: 'var(--swc-spacing-200)',
      margin: '0 auto',
    },
  },
  args: { value: 50 },
};

export const LabelPosition: Story = {
  render: (args) => html`
    ${LINEAR_PROGRESS_LABEL_POSITIONS.map(
      (labelPosition) => html`
        <swc-progress-bar value=${args.value} label-position=${labelPosition}>
          <span slot="label">${labelPositionLabels[labelPosition]}</span>
        </swc-progress-bar>
      `
    )}
  `,
  parameters: {
    styles: {
      display: 'flex',
      'flex-direction': 'column',
      gap: '20px',
      margin: '0 auto',
    },
  },
  tags: ['options'],
  args: { value: 50 },
};

export const StaticColors: Story = {
  render: (args) => html`
    ${LINEAR_PROGRESS_STATIC_COLORS.map(
      (staticColor) => html`
        <swc-progress-bar value=${args.value} static-color=${staticColor}>
          <span slot="label">${staticColorLabels[staticColor]}</span>
        </swc-progress-bar>
      `
    )}
  `,
  parameters: { staticColorsDemo: true },
  // test-exempt: docs-only static color showcase; static colors have no test or VRT coverage yet
  tags: ['options', '!test'],
  args: { value: 50 },
};

// ──────────────────────────
//    STATES STORIES
// ──────────────────────────

// The value stories exercise the CSS-visible range edges (0 %, midpoint, 100 %)
// so the fill / track contrast can be verified at the boundaries (WCAG 1.4.11).
export const Values: Story = {
  render: (args) => html`
    <swc-progress-bar size=${args.size} value="0">
      <span slot="label">0 %</span>
    </swc-progress-bar>
    <swc-progress-bar size=${args.size} value="25">
      <span slot="label">25 %</span>
    </swc-progress-bar>
    <swc-progress-bar size=${args.size} value="50">
      <span slot="label">50 %</span>
    </swc-progress-bar>
    <swc-progress-bar size=${args.size} value="75">
      <span slot="label">75 %</span>
    </swc-progress-bar>
    <swc-progress-bar size=${args.size} value="100">
      <span slot="label">100 %</span>
    </swc-progress-bar>
  `,
  tags: ['states'],
  parameters: {
    styles: {
      display: 'flex',
      'flex-direction': 'column',
      gap: 'var(--swc-spacing-200)',
      margin: '0 auto',
    },
  },
  args: { size: 'm' },
};

// Indeterminate suppresses all aria-value* attributes and the visible
// value text, and runs the sliding fill animation.
export const Indeterminate: Story = {
  tags: ['states'],
  args: {
    indeterminate: true,
    'accessible-label': 'Loading content',
  },
};

// ──────────────────────────────
//    BEHAVIORS STORIES
// ──────────────────────────────

// Custom min / max range. Arbitrary numeric ranges are supported; the
// rendered fill and aria-valuetext use the sanitized range.
export const CustomRange: Story = {
  render: (args) => html`
    <swc-progress-bar
      size=${args.size}
      min-value="0"
      max-value="10"
      value="3"
      value-label="3 of 10"
    >
      <span slot="label">Steps completed</span>
    </swc-progress-bar>
  `,
  tags: ['behaviors'],
  args: { size: 'm' },
};
CustomRange.storyName = 'Custom range';

// `value-label` overrides the auto-formatted percentage in both the
// rendered value cell and aria-valuetext.
export const ValueLabel: Story = {
  render: (args) => html`
    <swc-progress-bar
      size=${args.size}
      value="2"
      max-value="5"
      value-label="2 of 5"
    >
      <span slot="label">Files uploaded</span>
    </swc-progress-bar>
  `,
  tags: ['behaviors'],
  args: { size: 'm' },
};
ValueLabel.storyName = 'Value label';

// `formatOptions` is a JS-only property (no attribute). It accepts any
// `Intl.NumberFormatOptions`; the default style is percent.
export const FormatOptions: Story = {
  render: (args) => html`
    <swc-progress-bar
      size=${args.size}
      value="42"
      max-value="100"
      .formatOptions=${{ style: 'decimal', maximumFractionDigits: 0 } as const}
    >
      <span slot="label">Amount processed</span>
    </swc-progress-bar>
  `,
  tags: ['behaviors'],
  args: { size: 'm' },
};
FormatOptions.storyName = 'Format options';

// ────────────────────────────────
//    ACCESSIBILITY STORIES
// ────────────────────────────────

// TODO (Phase 7): add accessibility prose to progress-bar.mdx § Accessibility
export const Accessibility: Story = {
  tags: ['a11y'],
  args: {
    size: 'm',
    value: 2,
    'max-value': 5,
    'label-slot': 'Files uploaded',
    'description-slot': 'Upload will complete shortly',
  },
};
