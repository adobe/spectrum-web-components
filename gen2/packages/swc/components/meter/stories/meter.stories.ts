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
  METER_VARIANTS,
  type MeterVariant,
} from '@adobe/spectrum-wc-core/components/meter/Meter.types.js';
import {
  LINEAR_PROGRESS_LABEL_POSITIONS,
  LINEAR_PROGRESS_STATIC_COLORS,
  LINEAR_PROGRESS_VALID_SIZES,
  type LinearProgressLabelPosition,
  type LinearProgressStaticColor,
} from '@adobe/spectrum-wc-core/mixins.js';

import '@adobe/spectrum-wc/components/meter/swc-meter.js';

import { SIZE_LABELS } from '../../../.storybook/helpers/index.js';

// ────────────────
//    METADATA
// ────────────────

/**
 * A `<swc-meter>` is a non-focusable, read-only bar that shows a value inside a
 * fixed range, such as storage used or tasks completed. Its value is driven by
 * user actions rather than system progress. The accessible `meter` role and its
 * `aria-value*` attributes live on the internal bar wrapper; the host carries no
 * ARIA role.
 *
 * To show the progression of a system operation such as downloading or processing,
 * see [Progress Bar](../?path=/docs/components-progress-bar--docs).
 */
const meta: Meta = {
  title: 'Meter',
  component: 'swc-meter',
  parameters: {
    docs: {
      subtitle: `Non-focusable, read-only bar that shows a value inside a fixed range.`,
    },
    stackblitz: {
      url: 'https://stackblitz.com/edit/vitejs-vite-bccezzju?file=src%2Fmy-element.ts',
    },
    styles: { minInlineSize: '250px' },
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

const variantLabels = {
  informative: 'Informative',
  positive: 'Positive',
  notice: 'Notice',
  negative: 'Negative',
} as const satisfies Record<MeterVariant, string>;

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
    variant: 'informative',
    size: 'm',
    value: 60,
    'label-slot': 'Storage used',
  },
};

// ──────────────────────────────
//    OVERVIEW STORIES
// ──────────────────────────────

export const Overview: Story = {
  tags: ['overview'],
  args: {
    variant: 'informative',
    size: 'm',
    value: 80,
    'label-slot': 'Profile completeness',
    'description-slot': 'Add a photo to reach 100%',
  },
};

// ──────────────────────────
//    ANATOMY STORIES
// ──────────────────────────

export const Anatomy: Story = {
  render: (args) => html`
    <swc-meter variant=${args.variant} size=${args.size} value=${args.value}>
      <span slot="label">Label only</span>
    </swc-meter>
    <swc-meter variant=${args.variant} size=${args.size} value=${args.value}>
      <span slot="label">Label and description</span>
      <span slot="description">Additional context below the bar</span>
    </swc-meter>
    <swc-meter
      variant=${args.variant}
      size=${args.size}
      value=${args.value}
      accessible-label="Screen-reader-only label"
    ></swc-meter>
    <swc-meter
      variant=${args.variant}
      size=${args.size}
      value=${args.value}
      value-label="1 of 4"
    >
      <span slot="label">Custom value text</span>
    </swc-meter>
  `,
  tags: ['anatomy'],
  args: {
    variant: 'informative',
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
        <swc-meter value=${args.value} size=${size}>
          <span slot="label">${SIZE_LABELS[size]}</span>
        </swc-meter>
      `
    )}
  `,
  tags: ['options'],
  args: { value: 50 },
};

export const Variants: Story = {
  render: (args) => html`
    ${METER_VARIANTS.map(
      (variant) => html`
        <swc-meter value=${args.value} variant=${variant}>
          <span slot="label">${variantLabels[variant]}</span>
        </swc-meter>
      `
    )}
  `,
  tags: ['options'],
  args: { value: 50 },
};

export const LabelPosition: Story = {
  render: (args) => html`
    ${LINEAR_PROGRESS_LABEL_POSITIONS.map(
      (labelPosition) => html`
        <swc-meter value=${args.value} label-position=${labelPosition}>
          <span slot="label">${labelPositionLabels[labelPosition]}</span>
        </swc-meter>
      `
    )}
  `,
  parameters: {
    flexLayout: 'column-stretch',
    styles: {
      gap: 'var(--swc-spacing-300)',
    },
  },
  tags: ['options'],
  args: { value: 50 },
};
LabelPosition.storyName = 'Label position';

export const StaticColors: Story = {
  render: (args) => html`
    ${LINEAR_PROGRESS_STATIC_COLORS.map(
      (staticColor) => html`
        <swc-meter value=${args.value} static-color=${staticColor}>
          <span slot="label">${staticColorLabels[staticColor]}</span>
        </swc-meter>
      `
    )}
  `,
  parameters: { staticColorsDemo: true },
  // test-exempt: docs-only static color showcase; static colors are covered by test/vrt/meter.vrt.ts
  tags: ['options', '!test'],
  args: { value: 50 },
};
StaticColors.storyName = 'Static colors';

// ──────────────────────────
//    STATES STORIES
// ──────────────────────────

// Meter is read-only and has no interactive states. The values below
// exercise the CSS-visible range edges (0 %, midpoint, 100 %) so the
// fill / track contrast can be verified at the boundaries.
export const Values: Story = {
  render: (args) => html`
    <swc-meter variant=${args.variant} size=${args.size} value="0">
      <span slot="label">0 %</span>
    </swc-meter>
    <swc-meter variant=${args.variant} size=${args.size} value="25">
      <span slot="label">25 %</span>
    </swc-meter>
    <swc-meter variant=${args.variant} size=${args.size} value="50">
      <span slot="label">50 %</span>
    </swc-meter>
    <swc-meter variant=${args.variant} size=${args.size} value="75">
      <span slot="label">75 %</span>
    </swc-meter>
    <swc-meter variant=${args.variant} size=${args.size} value="100">
      <span slot="label">100 %</span>
    </swc-meter>
  `,
  tags: ['states'],
  args: { variant: 'informative', size: 'm' },
};

// ──────────────────────────────
//    BEHAVIORS STORIES
// ──────────────────────────────

// Custom min / max range. Arbitrary numeric ranges are supported; the
// rendered fill and aria-valuetext use the sanitized range.
export const CustomRange: Story = {
  render: (args) => html`
    <swc-meter
      variant=${args.variant}
      size=${args.size}
      min-value="0"
      max-value="10"
      value="3"
      value-label="3 of 10"
    >
      <span slot="label">Inputs filled</span>
    </swc-meter>
  `,
  tags: ['behaviors'],
  args: { variant: 'informative', size: 'm' },
};
CustomRange.storyName = 'Custom range';

// `value-label` overrides the auto-formatted percentage in both the
// rendered value cell and aria-valuetext.
export const ValueLabel: Story = {
  render: (args) => html`
    <swc-meter
      variant=${args.variant}
      size=${args.size}
      value="2.4"
      max-value="5"
      value-label="2.4 GB / 5 GB"
    >
      <span slot="label">Storage used</span>
    </swc-meter>
  `,
  tags: ['behaviors'],
  args: { variant: 'informative', size: 'm' },
};
ValueLabel.storyName = 'Value label';

// `formatOptions` is a JS-only property (no attribute). It accepts any
// `Intl.NumberFormatOptions`; the default style is percent.
export const FormatOptions: Story = {
  render: (args) => html`
    <swc-meter
      variant=${args.variant}
      size=${args.size}
      value="42"
      max-value="100"
      .formatOptions=${{ style: 'currency', currency: 'USD' } as const}
    >
      <span slot="label">Amount due</span>
    </swc-meter>
  `,
  tags: ['behaviors'],
  args: { variant: 'informative', size: 'm' },
};
FormatOptions.storyName = 'Format options';

// ────────────────────────────────
//    ACCESSIBILITY STORIES
// ────────────────────────────────

export const Accessibility: Story = {
  tags: ['a11y'],
  args: {
    variant: 'informative',
    size: 'm',
    value: 2,
    'max-value': 5,
    'label-slot': 'Storage used',
    'description-slot': 'Backed up 2 hours ago',
  },
};
