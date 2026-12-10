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

import { html, nothing, TemplateResult } from 'lit';
import type { Meta, StoryObj as Story } from '@storybook/web-components';

import { Badge } from '@adobe/spectrum-wc/badge';
import {
  BADGE_VALID_SIZES,
  BADGE_VARIANTS,
  BADGE_VARIANTS_COLOR,
  BADGE_VARIANTS_SEMANTIC,
  type BadgeColorVariant,
  type BadgeSemanticVariant,
  type BadgeSize,
  FIXED_VALUES,
  type FixedValues,
} from '@adobe/spectrum-wc-core/components/badge/index.js';

import '@adobe/spectrum-wc/components/badge/swc-badge.js';
import '@adobe/spectrum-wc-icons/swc-icon-alert-triangle.js';
import '@adobe/spectrum-wc-icons/swc-icon-checkmark.js';
import '@adobe/spectrum-wc-icons/swc-icon-close.js';

import { SIZE_LABELS } from '../../../.storybook/helpers/index.js';

// ────────────────
//    METADATA
// ────────────────

/**
 * Similar to [status lights](/docs/components-status-light--docs), they use color and text to convey status or category information.
 *
 * Badges come in three styles: bold fill (default), subtle fill, and outline.
 * Choose one style consistently within a product. The `outline` and `subtle`
 * attributes draw similar attention levels.
 * Reserve bold fill for high-attention badging only.
 */
const meta: Meta = {
  title: 'Badge',
  component: 'swc-badge',
  args: {
    variant: 'neutral',
    size: 's',
  },
  argTypes: {
    fixed: {
      control: { type: 'select' },
      options: [undefined, ...Badge.FIXED_VALUES],
    },
    'icon-slot': {
      control: { type: 'select' },
      options: [undefined, 'Checkmark', 'Cross', 'Alert'],
      description:
        'Select a named workflow icon to display in the icon slot. Each name maps to a ' +
        'per-icon custom element from the `@adobe/spectrum-wc-icons` package.',
    },
  },
  parameters: {
    docs: {
      subtitle: `Display small amounts of color-categorized metadata to get a user's attention.`,
    },
    stackblitz: {
      url: 'https://stackblitz.com/edit/vitejs-vite-aqp4tpvf?file=src%2Fmy-element.ts',
    },
    flexLayout: 'row-wrap',
  },
  tags: ['migrated'],
};

export default meta;

// ────────────────────
//    HELPERS
// ────────────────────

// Demo workflow icons for the badge icon slot, keyed by the `icon-slot` control.
// Badge content icons are workflow icons, consumed as per-icon custom elements
// from `@adobe/spectrum-wc-icons`; each manages its own decorative semantics.
const badgeSlotIcon = (
  key: string,
  size: BadgeSize
): TemplateResult | typeof nothing => {
  switch (key) {
    case 'Checkmark':
      return html`
        <swc-icon-checkmark size=${size} slot="icon"></swc-icon-checkmark>
      `;
    case 'Cross':
      return html`
        <swc-icon-close size=${size} slot="icon"></swc-icon-close>
      `;
    case 'Alert':
      return html`
        <swc-icon-alert-triangle
          size=${size}
          slot="icon"
        ></swc-icon-alert-triangle>
      `;
    default:
      return nothing;
  }
};

const semanticLabels = {
  accent: 'New',
  informative: 'Active',
  neutral: 'Archived',
  positive: 'Approved',
  notice: 'Pending approval',
  negative: 'Rejected',
} as const satisfies Record<BadgeSemanticVariant, string>;

const nonSemanticLabels = {
  fuchsia: 'Marketing',
  indigo: 'Engineering',
  magenta: 'Design',
  purple: 'Product',
  seafoam: 'Support',
  yellow: 'Busy',
  gray: 'Available',
  red: 'Sales',
  orange: 'Research',
  chartreuse: 'Quality',
  celery: 'Documentation',
  green: 'Legal',
  cyan: 'Analytics',
  blue: 'Security',
  pink: 'Creative',
  turquoise: 'Training',
  brown: 'Facilities',
  cinnamon: 'Compliance',
  silver: 'Version 1.2.10',
} as const satisfies Record<BadgeColorVariant, string>;

const allVariantsLabels = { ...semanticLabels, ...nonSemanticLabels };

const fixedLabels = {
  'block-start': 'Block start',
  'block-end': 'Block end',
  'inline-start': 'Inline start',
  'inline-end': 'Inline end',
} as const satisfies Record<FixedValues, string>;

// ────────────────────
//    PLAYGROUND STORY
// ────────────────────

export const Playground: Story = {
  render: (args) => {
    const iconKey = (args['icon-slot'] as string) || '';
    const size = (
      BADGE_VALID_SIZES.includes(args.size as BadgeSize) ? args.size : 'm'
    ) as BadgeSize;

    return html`
      <swc-badge
        variant=${args.variant ?? 'neutral'}
        size=${size}
        ?subtle=${args.subtle}
        ?outline=${args.outline}
        fixed=${args.fixed ?? nothing}
      >
        ${badgeSlotIcon(iconKey, size)} ${args['default-slot'] ?? ''}
      </swc-badge>
    `;
  },
  args: {
    'default-slot': 'Active',
    'icon-slot': undefined,
  },
  tags: ['dev'],
};

// ──────────────────────────────
//    OVERVIEW STORIES
// ──────────────────────────────

export const Overview: Story = {
  tags: ['overview'],
  args: {
    'default-slot': 'Active',
  },
};

// ──────────────────────────
//    ANATOMY STORIES
// ──────────────────────────

export const Anatomy: Story = {
  render: (args) => {
    const size = args.size as BadgeSize;
    return html`
      <swc-badge variant=${args.variant} size=${size}>Label only</swc-badge>
      <swc-badge
        variant=${args.variant}
        size=${size}
        role="img"
        aria-label="Checkmark"
      >
        <swc-icon-checkmark size=${size} slot="icon"></swc-icon-checkmark>
      </swc-badge>
      <swc-badge variant=${args.variant} size=${size}>
        <swc-icon-checkmark size=${size} slot="icon"></swc-icon-checkmark>
        Icon and label
      </swc-badge>
    `;
  },
  tags: ['anatomy'],
  args: {
    variant: 'neutral',
  },
};

// ──────────────────────────
//    OPTIONS STORIES
// ──────────────────────────

export const Sizes: Story = {
  render: (args) => html`
    <div
      style="display: flex; flex-wrap: wrap; gap: var(--swc-spacing-200); align-items: center;"
    >
      ${BADGE_VALID_SIZES.map(
        (size) => html`
          <swc-badge variant=${args.variant} size=${size}>
            <swc-icon-checkmark size=${size} slot="icon"></swc-icon-checkmark>
            ${SIZE_LABELS[size]}
          </swc-badge>
        `
      )}
    </div>
    <div
      style="display: flex; flex-wrap: wrap; gap: var(--swc-spacing-200); align-items: center; margin-block-start: var(--swc-spacing-300);"
    >
      ${BADGE_VALID_SIZES.map(
        (size) => html`
          <swc-badge variant=${args.variant} size=${size}>
            ${SIZE_LABELS[size]}
          </swc-badge>
        `
      )}
    </div>
    <div
      style="display: flex; flex-wrap: wrap; gap: var(--swc-spacing-200); align-items: center; margin-block-start: var(--swc-spacing-300);"
    >
      ${BADGE_VALID_SIZES.map(
        (size) => html`
          <swc-badge
            variant=${args.variant}
            size=${size}
            role="img"
            aria-label=${SIZE_LABELS[size]}
          >
            <swc-icon-checkmark size=${size} slot="icon"></swc-icon-checkmark>
          </swc-badge>
        `
      )}
    </div>
  `,
  parameters: { flexLayout: 'column-stretch' },
  tags: ['options'],
  args: {
    variant: 'neutral',
  },
};

export const SemanticVariants: Story = {
  render: (args) => html`
    ${BADGE_VARIANTS_SEMANTIC.map(
      (variant) => html`
        <swc-badge variant=${variant} size=${args.size}>
          ${semanticLabels[variant]}
        </swc-badge>
      `
    )}
  `,
  tags: ['options'],
};
SemanticVariants.storyName = 'Semantic variants';

export const NonSemanticVariants: Story = {
  render: (args) => html`
    ${BADGE_VARIANTS_COLOR.map(
      (variant) => html`
        <swc-badge variant=${variant} size=${args.size}>
          ${nonSemanticLabels[variant]}
        </swc-badge>
      `
    )}
  `,
  tags: ['options'],
};
NonSemanticVariants.storyName = 'Non-semantic variants';

export const Outline: Story = {
  render: (args) => html`
    ${BADGE_VARIANTS_SEMANTIC.map(
      (variant) => html`
        <swc-badge variant=${variant} size=${args.size} outline>
          ${semanticLabels[variant]}
        </swc-badge>
      `
    )}
  `,
  tags: ['options'],
};

export const Subtle: Story = {
  render: (args) => html`
    ${BADGE_VARIANTS.map(
      (variant) => html`
        <swc-badge variant=${variant} size=${args.size} subtle>
          ${allVariantsLabels[variant]}
        </swc-badge>
      `
    )}
  `,
  tags: ['options'],
};

export const Fixed: Story = {
  render: (args) => html`
    ${FIXED_VALUES.map(
      (fixed) => html`
        <swc-badge fixed=${fixed} variant="neutral" size=${args.size}>
          ${fixedLabels[fixed]}
        </swc-badge>
      `
    )}
  `,
  tags: ['options'],
};

// ──────────────────────────────
//    BEHAVIORS STORIES
// ──────────────────────────────

export const TextWrapping: Story = {
  render: (args) => html`
    <swc-badge
      variant="notice"
      size=${args.size}
      style="max-inline-size: 120px"
    >
      Document review pending approval from manager
    </swc-badge>
  `,
  tags: ['behaviors'],
};
TextWrapping.storyName = 'Text wrapping';

export const Inline: Story = {
  render: () => html`
    <p>
      Design system components
      <swc-badge variant="accent" size="s">Beta</swc-badge>
    </p>
    <p>
      API documentation
      <swc-badge variant="positive" size="s">Stable</swc-badge>
    </p>
    <p>
      Legacy components
      <swc-badge variant="notice" size="s">Deprecated</swc-badge>
    </p>
  `,
  parameters: {
    flexLayout: 'column-stretch',
  },
  tags: ['behaviors'],
};

// ────────────────────────────────
//    ACCESSIBILITY STORIES
// ────────────────────────────────

export const Accessibility: Story = {
  render: (args) => html`
    <swc-badge variant="positive" size=${args.size}>Approved</swc-badge>
    <swc-badge variant="negative" size=${args.size}>Rejected</swc-badge>
    <swc-badge variant="notice" size=${args.size}>Pending approval</swc-badge>
    <swc-badge variant="informative" size=${args.size}>Active</swc-badge>
    <swc-badge variant="neutral" size=${args.size}>Archived</swc-badge>
    <swc-badge variant="celery" size=${args.size}>Documentation</swc-badge>
    <swc-badge variant="yellow" size=${args.size}>Busy</swc-badge>
    <swc-badge variant="silver" size=${args.size}>Version 1.2.10</swc-badge>

    <!-- Icon + text: icon is decorative, aria-hidden="true" hides it from assistive technology -->
    <swc-badge variant="positive" size=${args.size}>
      <swc-icon-checkmark size=${args.size} slot="icon"></swc-icon-checkmark>
      Approved
    </swc-badge>

    <!-- Icon-only: role and aria-label provides the accessible name and purpose when no visible text is present -->
    <swc-badge
      variant="positive"
      size=${args.size}
      role="img"
      aria-label="Approved"
    >
      <swc-icon-checkmark size=${args.size} slot="icon"></swc-icon-checkmark>
    </swc-badge>
  `,
  tags: ['a11y'],
};
