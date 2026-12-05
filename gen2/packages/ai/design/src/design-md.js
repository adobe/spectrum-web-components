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

import {
  DEFAULT_ROOT_DIR,
  loadDesignSources,
  renderMarkdownTable,
  resolveColorPair,
  resolveDimensionToken,
  resolveTokenPrimitive,
  resolveTypographyScale,
  toFrontMatterKey,
} from './sources.js';

/**
 * Curated semantic Spectrum 2 `--swc-*` color tokens exposed in `DESIGN.md` YAML front matter.
 * Grouped across surfaces/layers, semantic roles, text/content, borders, and focus indicator.
 */
export const CURATED_COLOR_TOKENS = [
  // Backgrounds and layers
  'background-base-color',
  'background-layer-1-color',
  'background-layer-2-color',
  'background-elevated-color',
  'background-pasteboard-color',
  'disabled-background-color',

  // Neutral
  'neutral-background-color-default',
  'neutral-background-color-hover',
  'neutral-background-color-down',
  'neutral-background-color-key-focus',
  'neutral-subdued-background-color-default',
  'neutral-subtle-background-color-default',
  'neutral-visual-color',

  // Accent
  'accent-background-color-default',
  'accent-background-color-hover',
  'accent-background-color-down',
  'accent-background-color-key-focus',
  'accent-subtle-background-color-default',
  'accent-visual-color',

  // Negative
  'negative-background-color-default',
  'negative-background-color-hover',
  'negative-background-color-down',
  'negative-background-color-key-focus',
  'negative-subtle-background-color-default',
  'negative-visual-color',

  // Positive
  'positive-background-color-default',
  'positive-background-color-hover',
  'positive-background-color-down',
  'positive-background-color-key-focus',
  'positive-subtle-background-color-default',
  'positive-visual-color',

  // Notice
  'notice-background-color-default',
  'notice-subtle-background-color-default',
  'notice-visual-color',

  // Informative
  'informative-background-color-default',
  'informative-background-color-hover',
  'informative-background-color-down',
  'informative-background-color-key-focus',
  'informative-subtle-background-color-default',
  'informative-visual-color',

  // Text and content
  'heading-color',
  'title-color',
  'body-color',
  'detail-color',
  'code-color',
  'neutral-content-color-default',
  'neutral-content-color-hover',
  'neutral-content-color-down',
  'neutral-subdued-content-color-default',
  'accent-content-color-default',
  'accent-content-color-hover',
  'accent-content-color-down',
  'negative-content-color-default',
  'negative-content-color-hover',
  'disabled-content-color',

  // Borders and dividers
  'gray-300',
  'gray-400',
  'disabled-border-color',
  'negative-border-color-default',
  'negative-border-color-hover',
  'negative-border-color-down',
  'negative-border-color-key-focus',
  'popover-border-color',
  'select-box-selected-border-color',
  'thumbnail-border-color',

  // Focus indicator
  'focus-indicator-color',
];

/**
 * Curated Spectrum 2 typography scale definitions mapped 1:1 to live token names.
 */
export const CURATED_TYPOGRAPHY_SCALES = [
  {
    sizeToken: 'heading-size-xxl',
    familyToken: 'sans-serif-font',
    weightToken: 'heading-sans-serif-font-weight',
    fallbackLineHeightToken: 'heading-line-height',
  },
  {
    sizeToken: 'heading-size-xl',
    familyToken: 'sans-serif-font',
    weightToken: 'heading-sans-serif-font-weight',
    fallbackLineHeightToken: 'heading-line-height',
  },
  {
    sizeToken: 'heading-size-l',
    familyToken: 'sans-serif-font',
    weightToken: 'heading-sans-serif-font-weight',
    fallbackLineHeightToken: 'heading-line-height',
  },
  {
    sizeToken: 'heading-size-m',
    familyToken: 'sans-serif-font',
    weightToken: 'heading-sans-serif-font-weight',
    fallbackLineHeightToken: 'heading-line-height',
  },
  {
    sizeToken: 'heading-size-s',
    familyToken: 'sans-serif-font',
    weightToken: 'heading-sans-serif-font-weight',
    fallbackLineHeightToken: 'heading-line-height',
  },
  {
    sizeToken: 'heading-size-xs',
    familyToken: 'sans-serif-font',
    weightToken: 'heading-sans-serif-font-weight',
    fallbackLineHeightToken: 'heading-line-height',
  },
  {
    sizeToken: 'title-size-xl',
    familyToken: 'sans-serif-font',
    weightToken: 'title-sans-serif-font-weight',
    fallbackLineHeightToken: 'title-line-height',
  },
  {
    sizeToken: 'title-size-l',
    familyToken: 'sans-serif-font',
    weightToken: 'title-sans-serif-font-weight',
    fallbackLineHeightToken: 'title-line-height',
  },
  {
    sizeToken: 'title-size-m',
    familyToken: 'sans-serif-font',
    weightToken: 'title-sans-serif-font-weight',
    fallbackLineHeightToken: 'title-line-height',
  },
  {
    sizeToken: 'title-size-s',
    familyToken: 'sans-serif-font',
    weightToken: 'title-sans-serif-font-weight',
    fallbackLineHeightToken: 'title-line-height',
  },
  {
    sizeToken: 'body-size-xl',
    familyToken: 'sans-serif-font',
    weightToken: 'body-sans-serif-font-weight',
    fallbackLineHeightToken: 'body-line-height',
  },
  {
    sizeToken: 'body-size-l',
    familyToken: 'sans-serif-font',
    weightToken: 'body-sans-serif-font-weight',
    fallbackLineHeightToken: 'body-line-height',
  },
  {
    sizeToken: 'body-size-m',
    familyToken: 'sans-serif-font',
    weightToken: 'body-sans-serif-font-weight',
    fallbackLineHeightToken: 'body-line-height',
  },
  {
    sizeToken: 'body-size-s',
    familyToken: 'sans-serif-font',
    weightToken: 'body-sans-serif-font-weight',
    fallbackLineHeightToken: 'body-line-height',
  },
  {
    sizeToken: 'body-size-xs',
    familyToken: 'sans-serif-font',
    weightToken: 'body-sans-serif-font-weight',
    fallbackLineHeightToken: 'body-line-height',
  },
  {
    sizeToken: 'detail-size-l',
    familyToken: 'sans-serif-font',
    weightToken: 'detail-sans-serif-font-weight',
    fallbackLineHeightToken: 'detail-line-height',
  },
  {
    sizeToken: 'detail-size-m',
    familyToken: 'sans-serif-font',
    weightToken: 'detail-sans-serif-font-weight',
    fallbackLineHeightToken: 'detail-line-height',
  },
  {
    sizeToken: 'detail-size-s',
    familyToken: 'sans-serif-font',
    weightToken: 'detail-sans-serif-font-weight',
    fallbackLineHeightToken: 'detail-line-height',
  },
  {
    sizeToken: 'detail-size-xs',
    familyToken: 'sans-serif-font',
    weightToken: 'detail-sans-serif-font-weight',
    fallbackLineHeightToken: 'detail-line-height',
  },
  {
    sizeToken: 'code-size-l',
    familyToken: 'code-font',
    weightToken: 'regular-font-weight',
    fallbackLineHeightToken: 'code-line-height',
  },
  {
    sizeToken: 'code-size-m',
    familyToken: 'code-font',
    weightToken: 'regular-font-weight',
    fallbackLineHeightToken: 'code-line-height',
  },
  {
    sizeToken: 'code-size-s',
    familyToken: 'code-font',
    weightToken: 'regular-font-weight',
    fallbackLineHeightToken: 'code-line-height',
  },
  {
    sizeToken: 'code-size-xs',
    familyToken: 'code-font',
    weightToken: 'regular-font-weight',
    fallbackLineHeightToken: 'code-line-height',
  },
];

/**
 * Spectrum 2 corner-radius scale tokens exposed in `DESIGN.md` front matter.
 */
export const CURATED_ROUNDED_TOKENS = [
  'corner-radius-none',
  'corner-radius-75',
  'corner-radius-100',
  'corner-radius-200',
  'corner-radius-300',
  'corner-radius-400',
  'corner-radius-500',
  'corner-radius-600',
  'corner-radius-700',
  'corner-radius-800',
  'corner-radius-small-default',
  'corner-radius-medium-default',
  'corner-radius-large-default',
  'corner-radius-extra-large-default',
  'corner-radius-full',
];

/**
 * Spectrum 2 spacing scale tokens exposed in `DESIGN.md` front matter.
 */
export const CURATED_SPACING_TOKENS = [
  'spacing-25',
  'spacing-50',
  'spacing-75',
  'spacing-85',
  'spacing-100',
  'spacing-200',
  'spacing-300',
  'spacing-350',
  'spacing-400',
  'spacing-500',
  'spacing-600',
  'spacing-700',
  'spacing-800',
  'spacing-900',
  'spacing-1000',
];

/**
 * Build the structured `DESIGN.md` front-matter object directly from live Spectrum 2 tokens.
 *
 * @param {Awaited<ReturnType<typeof loadDesignSources>>} sources - Loaded design sources.
 * @returns {{
 *   version: string,
 *   name: string,
 *   description: string,
 *   colors: Record<string, { light: string, dark: string }>,
 *   typography: Record<string, { fontFamily: string, fontSize: string, fontWeight: number, lineHeight: string }>,
 *   rounded: Record<string, string>,
 *   spacing: Record<string, string>
 * }} Structured YAML front-matter data.
 */
export function buildDesignFrontMatter(sources) {
  const { tokens, renamedTokens } = sources;

  const colors = {};
  for (const tokenKey of CURATED_COLOR_TOKENS) {
    const resolved = resolveColorPair(tokens, tokenKey, renamedTokens);
    colors[resolved.frontMatterKey] = {
      light: resolved.light,
      dark: resolved.dark,
    };
  }

  const typography = {};

  // Include the three foundational Spectrum 2 font family stack tokens first.
  for (const [stackToken, weight] of [
    ['sans-font-family-stack', 400],
    ['serif-font-family-stack', 400],
    ['code-font-family-stack', 400],
  ]) {
    if (!(stackToken in tokens)) {
      throw new Error(`Missing Spectrum 2 font stack token '${stackToken}'.`);
    }
    const resolvedStack = String(
      resolveTokenPrimitive(tokens, tokens[stackToken]) ?? ''
    )
      .replace(/\s+/g, ' ')
      .trim();
    const baseSize = resolveDimensionToken(tokens, 'font-size-200');
    const baseLh = resolveDimensionToken(tokens, 'line-height-font-size-200');
    typography[toFrontMatterKey(stackToken)] = {
      fontFamily: resolvedStack,
      fontSize: baseSize.desktop,
      fontWeight: weight,
      lineHeight: baseLh.desktop,
    };
  }

  for (const scaleConfig of CURATED_TYPOGRAPHY_SCALES) {
    const scale = resolveTypographyScale(tokens, scaleConfig);
    typography[scale.frontMatterKey] = {
      fontFamily: scale.fontFamily,
      fontSize: scale.fontSize,
      fontWeight: scale.fontWeight,
      lineHeight: scale.lineHeight,
    };
  }

  const rounded = {};
  for (const tokenKey of CURATED_ROUNDED_TOKENS) {
    const dim = resolveDimensionToken(tokens, tokenKey, renamedTokens);
    rounded[dim.frontMatterKey] = dim.desktop;
  }

  const spacing = {};
  for (const tokenKey of CURATED_SPACING_TOKENS) {
    const dim = resolveDimensionToken(tokens, tokenKey, renamedTokens);
    spacing[dim.frontMatterKey] = dim.desktop;
  }

  return {
    version: 'alpha',
    name: 'Adobe Spectrum 2 (Spectrum Web Components)',
    description:
      'Official Spectrum 2 design system and UI agent contract for @adobe/spectrum-wc (swc-* web components).',
    colors,
    typography,
    rounded,
    spacing,
  };
}

/**
 * Quote a scalar string for Prettier-compliant YAML output (`singleQuote: true` in `.prettierrc.yaml`).
 *
 * @param {string | number} value - Primitive YAML value.
 * @returns {string} Serialized YAML scalar.
 */
function formatYamlScalar(value) {
  if (typeof value === 'number') {
    return String(value);
  }
  const str = String(value);
  if (str.includes("'")) {
    return JSON.stringify(str);
  }
  return `'${str}'`;
}

/**
 * Deterministically serialize a nested object of scalars into YAML front matter.
 *
 * @param {ReturnType<typeof buildDesignFrontMatter>} frontMatter - Front-matter object.
 * @returns {string} Delimited YAML front-matter block (`---\n...\n---`).
 */
export function serializeYamlFrontMatter(frontMatter) {
  const serializeNode = (node, indent = 0) => {
    const pad = ' '.repeat(indent);
    const lines = [];
    for (const [key, value] of Object.entries(node)) {
      if (value && typeof value === 'object' && !Array.isArray(value)) {
        lines.push(`${pad}${key}:`);
        lines.push(serializeNode(value, indent + 2));
      } else {
        lines.push(`${pad}${key}: ${formatYamlScalar(value)}`);
      }
    }
    return lines.join('\n');
  };

  return `---\n${serializeNode(frontMatter)}\n---`;
}

/**
 * Generate the complete `DESIGN.md` document (YAML front matter + authoritative Markdown prose).
 *
 * @param {{ rootDir?: string, sources?: Awaited<ReturnType<typeof loadDesignSources>> }} [options] - Generation options.
 * @returns {Promise<string>} Complete `DESIGN.md` content ending with a newline.
 */
export async function generateDesignMd(options = {}) {
  const sources =
    options.sources ??
    (await loadDesignSources({ rootDir: options.rootDir ?? DEFAULT_ROOT_DIR }));
  const frontMatter = buildDesignFrontMatter(sources);
  const yamlBlock = serializeYamlFrontMatter(frontMatter);

  const componentElements = sources.elements.filter(
    (element) => element.category === 'component'
  );
  const patternElements = sources.elements.filter(
    (element) => element.category === 'pattern'
  );

  const componentTagsList = componentElements
    .map((element) => `\`<${element.tagName}>\``)
    .join(', ');
  const patternTagsList = patternElements
    .map((element) => `\`<${element.tagName}>\``)
    .join(', ');

  const layerTable = renderMarkdownTable(
    [
      'Surface role',
      'CSS custom property',
      'Light resolved',
      'Dark resolved',
      'Typical usage',
    ],
    [
      [
        'Pasteboard',
        '`--swc-background-pasteboard-color`',
        frontMatter.colors['swc-background-pasteboard-color'].light,
        frontMatter.colors['swc-background-pasteboard-color'].dark,
        'Canvas behind artboards, workspaces, and document stages',
      ],
      [
        'Base',
        '`--swc-background-base-color`',
        frontMatter.colors['swc-background-base-color'].light,
        frontMatter.colors['swc-background-base-color'].dark,
        'Default page and application root surface',
      ],
      [
        'Layer 1',
        '`--swc-background-layer-1-color`',
        frontMatter.colors['swc-background-layer-1-color'].light,
        frontMatter.colors['swc-background-layer-1-color'].dark,
        'Sidebars, navigation rails, and primary structural panels',
      ],
      [
        'Layer 2',
        '`--swc-background-layer-2-color`',
        frontMatter.colors['swc-background-layer-2-color'].light,
        frontMatter.colors['swc-background-layer-2-color'].dark,
        'Nested containers, cards, and grouped sections inside Layer 1',
      ],
      [
        'Elevated',
        '`--swc-background-elevated-color`',
        frontMatter.colors['swc-background-elevated-color'].light,
        frontMatter.colors['swc-background-elevated-color'].dark,
        'Floating menus, popovers, dialogs, and transient top-layer UI',
      ],
    ]
  );

  const typeClassesTable = renderMarkdownTable(
    ['Utility class', 'Default size token', 'Modifiers', 'Intended role'],
    [
      [
        '`swc-Heading`',
        '`--swc-heading-size-m`',
        '`--sizeXS` to `--sizeXXXXL`, `--heavy`, `--serif`, `--margins`',
        'Primary page and major section titles (`<h1>` and hero headings)',
      ],
      [
        '`swc-Title`',
        '`--swc-title-size-m`',
        '`--sizeXS` to `--sizeXXXL`, `--serif`, `--margins`',
        'Wayfinding, panel headers, card titles, and subheadings (`<h2>` to `<h4>`)',
      ],
      [
        '`swc-Body`',
        '`--swc-body-size-m`',
        '`--sizeXXS` to `--sizeXXXL`, `--serif`, `--margins`',
        'Primary interface copy, descriptions, and multi-line prose (`<p>`, `<li>`)',
      ],
      [
        '`swc-Detail`',
        '`--swc-detail-size-m`',
        '`--sizeXS` to `--sizeXL`, `--serif`, `--margins`',
        'Captions, metadata, eyebrow labels, and secondary helper text',
      ],
      [
        '`swc-Code`',
        '`--swc-code-size-m`',
        '`--sizeXS` to `--sizeXL`',
        'Inline code, token names, CLI flags, and structured payloads (`<code>`, `<pre>`)',
      ],
    ]
  );

  const sections = [
    yamlBlock,
    `# Adobe Spectrum 2 (Spectrum Web Components)`,
    `## Overview

This is the official \`DESIGN.md\` specification and UI agent contract for **Adobe Spectrum 2** implemented by \`@adobe/spectrum-wc\` (\`v${sources.swcVersion}\`, \`swc-*\` custom elements) and \`@adobe/spectrum-wc-icons\` (\`v${sources.iconsVersion}\`).

> ⚠️ **Important:** This document defines the **Spectrum 2 product application UI contract** for \`@adobe/spectrum-wc\`. It does **not** describe Adobe marketing websites (\`adobe.com\` landing pages, promotional campaigns, or editorial layouts) and it does **not** describe legacy Spectrum 1 (\`@spectrum-web-components/*\` / \`sp-*\`). Never apply scraped marketing styles or Gen 1 conventions to Spectrum 2 interfaces.

**Spectrum 2 owns the visual system; coding agents own composition.** Query authoritative sources before writing markup:

- **Documentation**: [https://spectrum-web-components.adobe.com](https://spectrum-web-components.adobe.com)
- **LLM indexes**: [llms.txt](https://spectrum-web-components.adobe.com/llms.txt) (compact index) and [llms-full.txt](https://spectrum-web-components.adobe.com/llms-full.txt) (complete API reference)
- **Agent skills**: install via \`npx skills add https://spectrum-web-components.adobe.com\` (\`spectrum-wc\` for Spectrum 2 authoring and \`migrate-swc-gen1-to-gen2\` for Gen 1 upgrades)
- **CLI and MCP server (\`@adobe/swc-cli\`)**: run \`swc api.get <tag>\`, \`swc api.tokens.list\`, \`swc api.imports.get\`, \`swc api.validate\`, or start \`swc mcp\` for Model Context Protocol tools (\`api_get\`, \`api_tokens_list\`, \`api_icons_list\`, \`api_imports_get\`, \`api_validate\`, \`examples_list\`, \`examples_get\`)
- **Static guardrail linter (\`@adobe/swc-lint\`)**: deterministic HTML, CSS, and template validation catching hallucinated tags, invalid attribute/variant combinations, missing accessible labels, and legacy token drift
- **Portable context pages (\`@adobe/swc-design\`)**: distilled references in \`gen2/packages/ai/design/dist/context/\` (\`tokens.md\`, \`icons.md\`, \`patterns.md\`, \`cdn.md\`)`,

    `## Themes, color schemes, and scales

Spectrum 2 replaces the legacy \`<sp-theme>\` wrapper element with zero-runtime CSS classes and native CSS \`light-dark()\` color resolution.

1. Import \`@adobe/spectrum-wc/swc.css\` **once** at your application entry point to register all \`--swc-*\` custom properties, base font defaults, and theme rules.
2. Apply the \`swc-theme\` base class plus one color-scheme modifier class and an optional scale modifier class on \`<html>\` or a root application container (never on individual \`swc-*\` controls):

\`\`\`html
<html lang="en" class="swc-theme swc-theme--light swc-theme--sizeM">
  <body>
    <swc-button variant="accent">Save changes</swc-button>
  </body>
</html>
\`\`\`

- **Color schemes**:
  - \`.swc-theme--light\`: sets \`color-scheme: light\` (also the default on \`:root\` when no class is present).
  - \`.swc-theme--dark\`: sets \`color-scheme: dark\`.
  - \`.swc-theme--adaptive\`: sets \`color-scheme: light dark\` so every \`light-dark()\` token follows the user's OS preference automatically, and supports nested light/dark subtrees.
- **Platform scales**:
  - \`.swc-theme--sizeM\`: medium desktop pointer scale (default; for example \`--swc-font-size-100\` resolves to \`14px\`).
  - \`.swc-theme--sizeL\`: large mobile/touch scale (1.25x touch-friendly sizing; for example \`--swc-font-size-100\` resolves to \`17px\`).
  - Responsive scale switching: set \`--swc-theme-size: var(--swc-theme--sizeL)\` inside a \`@media\` or \`@container\` query on \`:root\` or an ancestor carrying the \`swc-theme\` class. Custom responsive properties use \`var(--swc-theme--sizeM, <desktop>) var(--swc-theme--sizeL, <mobile>)\`.`,

    `## Colors and semantic roles

Every key under \`colors\` in the YAML front matter corresponds 1:1 to a live Spectrum 2 custom property when prefixed with \`--\`: for example, \`swc-accent-background-color-default\` maps to \`var(--swc-accent-background-color-default)\`. Always reference \`var(--swc-*)\` custom properties in CSS so light, dark, adaptive, and forced-colors modes continue to work; never copy resolved \`rgb()\` values from front matter into application stylesheets, never hardcode hex colors, and never use legacy \`--mod-*\` or \`--spectrum-*\` variables.

- **Backgrounds and layers** (\`--swc-background-*\`): establish structural surface hierarchy across \`pasteboard\`, \`base\`, \`layer-1\`, \`layer-2\`, and \`elevated\` containers.
- **Accent** (\`--swc-accent-*\`): high-attention primary CTAs, selected states, and active links (\`background\`, \`subtle-background\`, \`content\`, \`visual\`). Use at most one primary accent CTA per view group.
- **Neutral** (\`--swc-neutral-*\`, \`--swc-neutral-subdued-*\`, \`--swc-neutral-subtle-*\`): default high-contrast and subdued control surfaces, secondary actions, and quiet chrome.
- **Semantic status roles**:
  - **Negative** (\`--swc-negative-*\`): destructive actions, critical errors, and invalid field borders (\`--swc-negative-border-color-default\`).
  - **Positive** (\`--swc-positive-*\`): completed states, valid confirmations, and healthy operational status.
  - **Notice** (\`--swc-notice-*\`): warnings, degraded states, and actions requiring caution.
  - **Informative** (\`--swc-informative-*\`): neutral guidance, active progress, and informational callouts.
- **Text and content** (\`--swc-heading-color\`, \`--swc-title-color\`, \`--swc-body-color\`, \`--swc-detail-color\`, \`--swc-code-color\`, \`--swc-disabled-content-color\`): pre-paired contrast-safe foreground roles.
- **Borders and focus** (\`--swc-gray-300\`, \`--swc-gray-400\`, \`--swc-disabled-border-color\`, \`--swc-popover-border-color\`, \`--swc-focus-indicator-color\`): crisp structural strokes and keyboard focus rings.

Never rely on color alone to communicate status, validation errors, or risk ([WCAG 1.4.1](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html)); always pair semantic colors with explicit text labels or status iconography.`,

    `## Typography

Spectrum 2 uses **Adobe Clean Spectrum VF** (\`var(--swc-sans-font-family-stack)\`), paired with **Adobe Clean Spectrum Serif VF** (\`var(--swc-serif-font-family-stack)\`), **Source Code Pro** (\`var(--swc-code-font-family-stack)\`), and **Adobe Clean Han** for CJK locales (\`:lang(ja)\`, \`:lang(ko)\`, \`:lang(zh)\`). Load Adobe Clean Spectrum VF via Adobe Fonts (Typekit) or self-hosted \`@font-face\` declarations; Gen 2 components are calibrated to Spectrum VF vertical metrics rather than legacy Gen 1 Adobe Clean.

Import \`@adobe/spectrum-wc/typography.css\` when applying Spectrum 2 typography utility classes to semantic HTML elements (\`<h1>\` through \`<h6>\`, \`<p>\`, \`<ul>\`, \`<code>\`):

${typeClassesTable}

Container and inline modifiers:

- \`.swc-Typography--prose\`: applies vertical rhythm margins and maps semantic \`h1\`, \`h2\`, \`h3\`, \`h4\`, \`p\`, \`li\`, and \`a\` tags to Spectrum 2 scales automatically.
- \`.swc-Typography--links\`: styles child \`<a href>\` elements with Spectrum 2 link colors, underline thickness, and focus rings (used in legal footers and navigation lists).
- \`.swc-Typography--emphasized\`: applies italic emphasis outside CJK locales.`,

    `## Elevation, layers, and shapes

Spectrum 2 communicates depth through purposeful surface contrast and restrained multi-part drop shadows rather than ornamental gradients or heavy blur effects:

${layerTable}

- **Drop shadows**: use \`var(--swc-drop-shadow-emphasized)\` for emphasized cards/controls, \`var(--swc-drop-shadow-elevated)\` for popovers, menus, and floating panels, and \`var(--swc-drop-shadow-dragged)\` for active drag previews.
- **Top-layer overlays**: \`<swc-popover>\`, \`<swc-menu>\`, and \`<swc-tooltip>\` render into the browser's native Popover API top layer and anchor to a trigger element's \`id\` via the \`for\` attribute. Do not wrap them in legacy \`<sp-overlay>\` elements or invent custom \`z-index\` stacks.
- **Corner radii and spacing**: use \`var(--swc-corner-radius-*)\` (\`0px\` through \`16px\`, semantic \`small\`/\`medium\`/\`large\`/\`extra-large\` defaults, and \`50%\` pill/circle) and \`var(--swc-spacing-*)\` (\`1px\` through \`96px\`) for layout gaps, padding, and container rounding.`,

    `## Components and composition

\`@adobe/spectrum-wc\` currently ships **${componentElements.length} core custom elements** and **${patternElements.length} AI Toolkit pattern elements** (plus CSS utilities for \`.swc-Link\`, typography, and \`global-elements.css\`), paired with **${sources.workflowIcons.length} workflow icons** in \`@adobe/spectrum-wc-icons\` and **${sources.uiIcons.length} optical UI icons** in \`<swc-ui-icon>\`.

- **Core components**: ${componentTagsList}
- **AI Toolkit patterns**: ${patternTagsList}

### Registration and composition rules

1. **Subpath side-effect imports**: register every \`swc-*\` tag you render by importing its \`swc-<name>.js\` entrypoint:
   - Components: \`import '@adobe/spectrum-wc/components/button/swc-button.js';\`
   - Patterns: \`import '@adobe/spectrum-wc/patterns/ai-toolkit/prompt-field/swc-prompt-field.js';\`
   - Workflow icons: \`import '@adobe/spectrum-wc-icons/swc-icon-add.js';\`
   - UI icons: \`import '@adobe/spectrum-wc/components/ui-icons/swc-ui-icon.js';\`
   - Never import \`index.js\` to register an element; \`index.js\` exports classes and TypeScript types only.
2. **Slots and attributes**: compose through documented attributes and named slots (\`<span slot="label">\`, \`<span slot="description">\`, \`<span slot="error-text">\`, \`slot="icon"\`). Bind events with \`addEventListener\` or framework bindings, never inline \`onclick\` or \`onchange\` attributes.
3. **Scoped \`--swc-*\` customization**: prefer component attributes (\`variant\`, \`size\`, \`fill-style\`, \`quiet\`, \`subtle\`, \`outline\`) before CSS overrides. When overriding documented \`--swc-<component>-*\` custom properties, scope selectors to compound variant/size attributes (for example \`swc-badge[outline][variant='positive']\`) and never reach into \`.shadowRoot\`.`,

    `## Accessibility and do and don't rules

All Spectrum 2 components implement WAI-ARIA Authoring Practices and target **WCAG 2.2 Level AA** contrast ([WCAG 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html)), visible keyboard focus ([WCAG 2.4.7](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html)), and programmatic name, role, and value ([WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value.html)).

- **Accessible names**: every icon-only \`<swc-button>\`, \`<swc-action-button>\`, or \`<swc-close-button>\` requires \`accessible-label\`. Every \`<swc-text-field>\` and \`<swc-radio-group>\` requires \`<span slot="label">\` (or \`accessible-label\` when visually hidden); \`placeholder\` is never a label substitute.
- **Icon semantics**: omit \`accessible-label\` on decorative \`<swc-icon-*>\` and \`<swc-ui-icon>\` instances beside visible text (\`IconBase\` manages \`aria-hidden="true"\` automatically; do not author \`aria-hidden\` on the host). Provide \`accessible-label\` when a standalone icon conveys meaning.
- **Keyboard and forced colors**: preserve native <kbd>Tab</kbd>, <kbd>Shift</kbd> + <kbd>Tab</kbd>, <kbd>Enter</kbd>, <kbd>Space</kbd>, and composite roving-tabindex <kbd>ArrowUp</kbd> / <kbd>ArrowDown</kbd> navigation, and never strip focus outlines or forced-colors adjustments.

### Do

- Use shipped \`swc-*\` custom elements and patterns before authoring custom HTML controls.
- Load \`@adobe/spectrum-wc/swc.css\` once and set \`class="swc-theme swc-theme--light"\` (or \`--dark\` / \`--adaptive\`) on \`<html>\` or the application root.
- Use \`var(--swc-*)\` semantic tokens for colors, spacing, corner radii, typography, and shadows.
- Import exact registering subpaths (\`swc-<name>.js\`) and verify imports and markup with \`swc api.imports.get\` and \`swc api.validate\`.
- Pair native \`<form>\` submission and \`FormData\` with \`fieldStatus="invalid"\` and \`<span slot="error-text">\` for accessible inline validation.

### Don't

- **Don't** recreate \`swc-button\`, \`swc-text-field\`, \`swc-card\`, \`swc-tabs\`, \`swc-menu\`, or AI Toolkit patterns using generic \`<div>\`/\`<button>\`/\`<input>\` markup or Tailwind utility classes.
- **Don't** use Gen 1 \`--mod-*\` or \`--spectrum-*\` CSS custom properties on Gen 2 components, and don't hardcode hex or \`rgb()\` values in application CSS.
- **Don't** mix Gen 1 \`sp-*\` elements, \`<sp-theme>\`, \`<sp-overlay>\`, or Gen 1 attributes (such as \`treatment="outline"\` instead of \`fill-style="outline"\`, or boolean \`negative\` instead of \`variant="negative"\`) onto \`swc-*\` elements.
- **Don't** combine \`fill-style="outline"\` or \`static-color\` with \`variant="accent"\` or \`variant="negative"\` on \`<swc-button>\` (supported only on \`primary\` and \`secondary\`).
- **Don't** use inline DOM event attributes (\`onclick\`, \`onchange\`) or invent undocumented element tags, slots, CSS parts, token names, or icon names.`,
  ];

  return `${sections.join('\n\n')}\n`;
}
