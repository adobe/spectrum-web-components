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
import { ifDefined } from 'lit/directives/if-defined.js';
import type { Meta, StoryObj as Story } from '@storybook/web-components';

import {
  STATUS_LIGHT_VALID_SIZES,
  STATUS_LIGHT_VARIANTS_COLOR,
  STATUS_LIGHT_VARIANTS_SEMANTIC,
  StatusLightColorVariant,
  StatusLightSemanticVariant,
} from '@adobe/spectrum-wc-core/components/status-light/StatusLight.types.js';

import '@adobe/spectrum-wc/components/status-light/swc-status-light.js';

import { getTranslationKey } from '../../../.storybook/helpers/get-translation-key.js';
import {
  renderFromArgs,
  SIZE_LABELS,
} from '../../../.storybook/helpers/index.js';
import translations from '../../../.storybook/intl/translations.json';
type TranslationKey = keyof typeof translations;

// ────────────────
//    METADATA
// ────────────────

/**
 * Status lights describe the condition of an entity. Much like [badges](../?path=/docs/components-badge--docs), they can be used to convey semantic meaning, such as statuses and categories.
 */
const meta: Meta = {
  title: 'Status light',
  component: 'swc-status-light',
  parameters: {
    docs: {
      subtitle: `Status lights convey semantic meaning through colored dots accompanied by descriptive text.`,
    },
    stackblitz: {
      url: 'https://stackblitz.com/edit/vitejs-vite-rdaytnkj?file=src%2Fmy-element.ts',
    },
    flexLayout: 'row-wrap',
  },
  argTypes: {
    size: {
      table: {
        category: 'attributes',
        defaultValue: {
          summary: 'm',
        },
      },
    },
  },
  // Rendered explicitly, rather than by Storybook's built-in render, because
  // status-light.test.ts composes `meta.render` into a larger template.
  // Playground and Overview use the built-in render so every control applies.
  render: (args) => html`
    <swc-status-light
      variant=${args.variant ?? nothing}
      size=${args.size ?? nothing}
    >
      ${args['default-slot']}
    </swc-status-light>
  `,
  tags: ['migrated'],
};

export default meta;

// ────────────────────
//    HELPERS
// ────────────────────

const semanticLabels = {
  info: 'Active',
  neutral: 'Archived',
  positive: 'Approved',
  notice: 'Pending approval',
  negative: 'Rejected',
} as const satisfies Record<StatusLightSemanticVariant, string>;

const nonSemanticLabels = {
  yellow: 'Operations',
  chartreuse: 'Quality',
  celery: 'Documentation',
  seafoam: 'Support',
  cyan: 'Analytics',
  indigo: 'Engineering',
  purple: 'Product',
  fuchsia: 'Marketing',
  magenta: 'Design',
  pink: 'Creative',
  turquoise: 'Training',
  brown: 'Facilities',
  cinnamon: 'Compliance',
  silver: 'Version 1.2.10',
} as const satisfies Record<StatusLightColorVariant, string>;

// ────────────────────
//    PLAYGROUND STORY
// ────────────────────

export const Playground: Story = {
  tags: ['dev'],
  args: {
    'default-slot': semanticLabels.neutral,
  },
  render: renderFromArgs,
};

// ────────────────────
//    OVERVIEW STORIES
// ────────────────────

export const Overview: Story = {
  tags: ['overview'],
  args: {
    'default-slot': semanticLabels.neutral,
  },
  render: renderFromArgs,
};

// ──────────────────────────
//    ANATOMY STORIES
// ──────────────────────────

export const Anatomy: Story = {
  render: () => html`
    <swc-status-light variant="positive">Approved</swc-status-light>
  `,
  tags: ['anatomy'],
};

// ──────────────────────────
//    OPTIONS STORIES
// ──────────────────────────

export const Sizes: Story = {
  render: () => html`
    ${STATUS_LIGHT_VALID_SIZES.map(
      (size) => html`
        <swc-status-light size=${size}>${SIZE_LABELS[size]}</swc-status-light>
      `
    )}
  `,
  tags: ['options'],
};

export const SemanticVariants: Story = {
  render: () => html`
    ${STATUS_LIGHT_VARIANTS_SEMANTIC.map(
      (variant: StatusLightSemanticVariant) => html`
        <swc-status-light variant=${variant}>
          ${semanticLabels[variant]}
        </swc-status-light>
      `
    )}
  `,
  tags: ['options'],
};
SemanticVariants.storyName = 'Semantic variants';

export const NonSemanticVariants: Story = {
  render: () => html`
    ${STATUS_LIGHT_VARIANTS_COLOR.map(
      (variant: StatusLightColorVariant) => html`
        <swc-status-light variant=${variant}>
          ${nonSemanticLabels[variant]}
        </swc-status-light>
      `
    )}
  `,
  tags: ['options'],
};
NonSemanticVariants.storyName = 'Non-semantic variants';

// ──────────────────────────────
//    BEHAVIORS STORIES
// ──────────────────────────────

export const TextWrapping: Story = {
  render: () => html`
    <swc-status-light variant="positive" style="max-inline-size: 200px">
      Document processing in progress - please wait while we validate your
      submission
    </swc-status-light>
  `,
  tags: ['behaviors'],
};
TextWrapping.storyName = 'Text wrapping';

// ────────────────────────────────
//    ACCESSIBILITY STORIES
// ────────────────────────────────

export const Accessibility: Story = {
  render: () => html`
    <swc-status-light variant="positive">
      ${semanticLabels['positive']}
    </swc-status-light>
    <swc-status-light variant="negative">
      ${semanticLabels['negative']}
    </swc-status-light>
    <swc-status-light variant="notice">
      ${semanticLabels['notice']}
    </swc-status-light>
    <swc-status-light variant="info">
      ${semanticLabels['info']}
    </swc-status-light>
    <swc-status-light variant="neutral">
      ${semanticLabels['neutral']}
    </swc-status-light>
    <swc-status-light variant="celery">
      ${nonSemanticLabels['celery']}
    </swc-status-light>
    <swc-status-light variant="yellow">
      ${nonSemanticLabels['yellow']}
    </swc-status-light>
    <swc-status-light variant="silver">
      ${nonSemanticLabels['silver']}
    </swc-status-light>
  `,
  tags: ['a11y'],
};

// ───────────────────────────────────
//    INTERNATIONALIZATION STORIES
// ───────────────────────────────────

/**
 * Wraps content in a div with the optional lang attribute and injects translated
 * textfield.value from translations.json based on context.globals.lang.
 * Used by the Fonts guide and for locale/font demos. This story is "docs-only."
 */
// @todo: a withLocaleWrapper could be pulled up into a global decorator/helper to be implemented by more components. SWC-1872
function withLocaleWrapperRender(
  args: Record<string, unknown> & { lang?: string; 'default-slot'?: string },
  context: { globals: { lang?: string } }
): ReturnType<typeof html> {
  const contextLang = context.globals?.lang;
  const lang = args.lang ?? contextLang;
  const key = getTranslationKey(lang) as TranslationKey;
  const langTranslations = translations[key] ?? translations.en;
  // Always use translated label so Language toolbar drives the visible text
  const labelText = langTranslations['fieldlabel.label'];

  return html`
    <div lang=${ifDefined(lang ?? undefined)}>
      <swc-status-light>${labelText}</swc-status-light>
    </div>
  `;
}

// Status light with a label driven by the Language toolbar and
// translations.json. The Fonts guide (guides/customization/fonts.mdx) embeds
// it to demonstrate font loading and translated copy.
// @todo: this story is docs-only, but we should start capturing Chromatic baselines for internationalized content in components. SWC-1871
export const WithLocaleWrapper: Story = {
  render: withLocaleWrapperRender,
  parameters: {
    docs: {
      canvas: { sourceState: 'none' },
      source: { code: null },
    },
  },
  // test-exempt: docs-only font-loading demo for the Fonts guide; it depends on the Language toolbar
  tags: ['!test'],
};
