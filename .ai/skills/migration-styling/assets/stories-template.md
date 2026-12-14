# Phase 5 stories template

A minimal `[component].stories.ts` file for visual verification of gen2 CSS during Phase 5. The per-component MDX file (`[component].mdx`) and the Accessibility story body are deferred to Phase 7 (Documentation). No story-level JSDoc is authored in gen2 — prose lives in the per-component MDX.

## What to replace

| Placeholder       | Meaning                              | Example      |
| ----------------- | ------------------------------------ | ------------ |
| `[Component]`     | PascalCase element name              | `Button`     |
| `[component]`     | kebab-case element name              | `button`     |
| `swc-[component]` | Custom element tag                   | `swc-button` |
| `[COMPONENT]`     | SCREAMING_SNAKE_CASE constant prefix | `BUTTON`     |

## Decisions to make before writing

**From the component's types file** (`[Component].types.ts`), identify which constant arrays exist:

- `[COMPONENT]_VALID_SIZES` → add a `Sizes` story and a `sizeLabels` helper
- `[COMPONENT]_VARIANTS` → add a `Variants` story and a `variantLabels` helper; if variants split into semantic/non-semantic, add two stories
- `[COMPONENT]_FILL_STYLES` or similar → add a fill-style story (e.g. `Outline`) and a `fillStyleLabels` helper
- `[COMPONENT]_STATIC_COLORS` → add a `StaticColors` story with `staticColorsDemo: true` and `'!test'` tag

**Add a `storyName` assignment** for any export whose PascalCase would not render in sentence case (e.g. `StaticColors` → `'Static colors'`, `IconOnly` → `'Icon only'`).

**Anatomy** should show every meaningful slot combination (e.g. label-only, icon + label). Icon-only buttons belong in Behaviors (they depend on a property, not just a slot).

**Behaviors** covers properties that change rendering in a non-obvious way: `icon-only`, `truncate`, text-wrapping constraints, etc.

**Rendering**: `Playground` and `Overview` have no `render`, so `renderFromArgs` (Storybook's built-in render, set as the default in `preview.ts`) draws `meta.component` from args and every control works. Every other story writes its elements in a Lit `html` template and binds the args it needs, such as `size=${args.size}`. If the built-in render drops an attribute (it sets a property whenever the element has one, so a property that doesn't reflect loses its attribute), give `meta` an explicit `html` render instead; see the `stories-format` skill.

**States** covers interactive states the CSS must style: default, disabled, pending (or selected, invalid, etc.) — whatever the component declares.

---

## Template

```typescript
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

import '@adobe/spectrum-wc/components/[component]/swc-[component].js';

import {
  [COMPONENT]_VALID_SIZES,
  [COMPONENT]_VARIANTS,
  // …add other constant arrays that have corresponding stories
  type [Component]Size,
  type [Component]Variant,
  // …add other types used in satisfies constraints below
} from '@adobe/spectrum-wc-core/components/[component]/[Component].types.js';

// ────────────────
//    METADATA
// ────────────────

/**
 * [One or two sentences describing what the component does and when to use it.
 * Keep this brief — detailed usage guidance belongs in Phase 7 docs.]
 */
const meta: Meta = {
  title: '[Component]',
  component: 'swc-[component]',
  parameters: {
    docs: {
      subtitle: `[Plain-text one-liner displayed as the subtitle — no links, no markdown.]`,
    },
    // design: { type: 'figma', url: 'https://www.figma.com/...' },
    // stackblitz: { url: 'https://stackblitz.com/...' },
    // flexLayout: 'row-wrap', // set here to apply to all stories; use 'row-wrap' if items should wrap
  },
  // Starting values the stories read (for example `args.size`). Storybook
  // shows manifest defaults in the Default column but doesn't set them as args.
  args: {
    variant: '[default variant]',
    size: 'm',
    // One fn() per event the component dispatches (`fn` from 'storybook/test'),
    // so the Actions panel logs it: '[event-name]-event': fn(),
  },
  // Storybook generates argTypes from the manifest, including select options
  // for union types. Add an override only for something the type can't
  // express, such as a curated order or a "none" option (use `undefined`,
  // not `''`, as the "none" value).
  tags: ['migrated'],
};

export default meta;

// ────────────────────
//    HELPERS
// ────────────────────

// Add one label map per constant array that has a corresponding story.
// Use `as const satisfies Record<Type, string>` for type safety.
const sizeLabels = {
  s: 'Small',
  m: 'Medium',
  l: 'Large',
  xl: 'Extra-large',
} as const satisfies Record<[Component]Size, string>;

// If variants split into semantic and non-semantic groups, use two maps and combine:
const variantLabels = {
  // [first-variant]: '[Label]',
  // …one entry per variant
} as const satisfies Record<[Component]Variant, string>;

// Example split pattern (delete if not applicable):
// const semanticLabels = {
//   positive: 'Approved', informative: 'Active', neutral: 'Archived',
//   notice: 'Pending', negative: 'Rejected',
// } as const satisfies Record<[Component]SemanticVariant, string>;
//
// const nonSemanticLabels = {
//   indigo: 'Engineering', magenta: 'Design', // …
// } as const satisfies Record<[Component]ColorVariant, string>;
//
// const allVariantLabels = { ...semanticLabels, ...nonSemanticLabels };

// ────────────────────────
//    PLAYGROUND STORY
// ────────────────────────

export const Playground: Story = {
  tags: ['autodocs', 'dev'],
  args: {
    // Most common real-world configuration
    variant: '[first-variant]',
    size: 'm',
    'default-slot': '[Component]',
  },
};

// ──────────────────────────
//    OVERVIEW STORY
// ──────────────────────────

export const Overview: Story = {
  tags: ['overview'],
  args: {
    variant: '[first-variant]',
    size: 'm',
    'default-slot': '[Realistic label]', // Use a real word, not the component name
  },
};

// ──────────────────────────
//    ANATOMY STORIES
// ──────────────────────────

export const Anatomy: Story = {
  render: (args) => html`
    <swc-[component] variant=${args.variant} size=${args.size}>
      Label only
    </swc-[component]>
    <swc-[component] variant=${args.variant} size=${args.size}>
      <swc-icon-checkmark slot="icon"></swc-icon-checkmark>
      Icon and label
    </swc-[component]>
    ${/* Add or remove combinations to match this component's actual slots */}
  `,
  tags: ['anatomy'],
  args: {
    variant: '[first-variant]',
    size: 'm',
  },
};

// ──────────────────────────
//    OPTIONS STORIES
// ──────────────────────────

// One story per distinct constant array in the types file (sizes, variants,
// fill styles, static colors, etc.). Section ordering is hand-authored in the
// per-component MDX file, not via story parameters.

export const Sizes: Story = {
  render: (args) => html`
    ${[COMPONENT]_VALID_SIZES.map(
      (size) => html`
        <swc-[component] variant=${args.variant} size=${size}>
          ${sizeLabels[size]}
        </swc-[component]>
      `
    )}
  `,
  tags: ['options'],
};

export const Variants: Story = {
  render: (args) => html`
    ${[COMPONENT]_VARIANTS.map(
      (variant) => html`
        <swc-[component] variant=${variant} size=${args.size}>
          ${variantLabels[variant]}
        </swc-[component]>
      `
    )}
  `,
  tags: ['options'],
};
Variants.storyName = 'Variants'; // rename if PascalCase doesn't read as sentence case (e.g. 'Semantic variants', 'Non-semantic variants')

// Add additional Options stories here (Outline, StaticColors, etc.)
// For StaticColors, use: tags: ['options', '!test'] and parameters: { staticColorsDemo: true }

// ──────────────────────────
//    STATES STORIES
// ──────────────────────────

export const States: Story = {
  render: (args) => html`
    <swc-[component] variant=${args.variant} size=${args.size}>
      Default
    </swc-[component]>
    <swc-[component] variant=${args.variant} size=${args.size} disabled>
      Disabled
    </swc-[component]>
    ${/* Add pending, selected, invalid, or other states as applicable */}
  `,
  tags: ['states'],
};

// ──────────────────────────────
//    BEHAVIORS STORIES
// ──────────────────────────────

// Add one story per behavior that changes rendering in a non-obvious way
// (text wrapping, truncation, icon-only layout, etc.).

// Example — text wrapping (common for text-bearing components):
// export const TextWrapping: Story = {
//   render: (args) => html`
//     <swc-[component] size=${args.size} style="max-inline-size: 120px">
//       A label long enough to demonstrate wrapping behavior
//     </swc-[component]>
//   `,
//   tags: ['behaviors'],
// };
// TextWrapping.storyName = 'Text wrapping';

// ────────────────────────────────
//    ACCESSIBILITY STORIES
// ────────────────────────────────

// TODO: will complete in separate documentation pass of phase 7
```

## Checklist before moving to CSS work

- [ ] File exists at `gen2/packages/swc/components/[component]/stories/[component].stories.ts`
- [ ] `Playground` renders with correct defaults
- [ ] `Anatomy` shows all meaningful slot combinations
- [ ] Every constant array in the types file has a corresponding Options story
- [ ] `StaticColors` story (if applicable) has `staticColorsDemo: true` and `'!test'` tag
- [ ] `storyName` added for any PascalCase export that doesn't read as sentence case
- [ ] Component renders in Storybook with no console errors before touching CSS
