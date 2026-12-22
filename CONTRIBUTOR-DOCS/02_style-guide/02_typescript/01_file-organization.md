<!-- Generated breadcrumbs - DO NOT EDIT -->

[CONTRIBUTOR-DOCS](../../README.md) / [Style guide](../README.md) / [gen2 TypeScript](README.md) / File organization

<!-- Document title (editable) -->

# File organization

<!-- Generated TOC - DO NOT EDIT -->

<details open>
<summary><strong>In this doc</strong></summary>

- [Copyright header](#copyright-header)
- [Import grouping and order](#import-grouping-and-order)
    - [Group 1: Lit and external packages](#group-1-lit-and-external-packages)
    - [Group 2: Internal packages](#group-2-internal-packages)
    - [Group 3: Side-effect imports](#group-3-side-effect-imports)
    - [Group 4: Relative imports](#group-4-relative-imports)
    - [Group 5: Style imports](#group-5-style-imports)
    - [Import extensions](#import-extensions)
- [Core utilities](#core-utilities)
- [File set per component](#file-set-per-component)
- [Where types files live](#where-types-files-live)
- [Export patterns](#export-patterns)
    - [Core component files](#core-component-files)
    - [SWC barrel](#swc-barrel)
- [Element registration](#element-registration)
    - [Tag name and dependencies](#tag-name-and-dependencies)
    - [SWC registration file](#swc-registration-file)

</details>

<!-- Document content (editable) -->

This guide explains how to organize files in gen2 components. It covers the copyright header, how to order imports, what files each component needs, and how to set up exports.

## Copyright header

Every TypeScript file starts with the Apache 2.0 copyright header. The template lives at [`linters/HEADER.js`](../../../linters/HEADER.js) and the `<%= YEAR %>` placeholder is replaced with the current year. The linter automatically adds this header to new files, so you do not need to copy it manually. Do not change the wording.

## Import grouping and order

Imports are sorted into five groups, separated by blank lines. This order is enforced by ESLint (`simple-import-sort/imports`), so the linter will fix the order for you. But it helps to know the groups so you can write them correctly the first time.

### Group 1: Lit and external packages

Imports from `lit`, `@lit`, and any external package that is **not** `@adobe/spectrum-wc` or `@spectrum-web-components`.

```ts
import { CSSResultArray, html, TemplateResult } from 'lit';
import { property } from 'lit/decorators.js';
import { classMap } from 'lit/directives/class-map.js';
import { when } from 'lit/directives/when.js';
```

### Group 2: Internal packages

Imports from `@adobe/spectrum-wc` or `@spectrum-web-components`.

```ts
import { SlotPresenceController } from '@adobe/spectrum-wc-core/controllers/slot-presence-controller.js';
import { SpectrumElement } from '@adobe/spectrum-wc-core/element.js';
import { SizedMixin } from '@adobe/spectrum-wc-core/mixins.js';
```

### Group 3: Side-effect imports

Imports that run code but don't export a binding (e.g. polyfills or registration). These are less common in component files.

```ts
import './some-polyfill.js';
```

Component modules never import another component's `swc-*.js` registration file. Import the class and list it in `static dependencies` instead. See [Element registration](#element-registration).

### Group 4: Relative imports

Imports from the same package using relative paths (starting with `./` or `../`).

```ts
import {
  BADGE_VARIANTS_SEMANTIC,
  type BadgeVariant,
  FIXED_VALUES,
  type FixedValues,
} from './Badge.types.js';
```

### Group 5: Style imports

CSS imports. These always come last. Always use `styles` as the import name for consistency:

```ts
// ✅ Good
import styles from './badge.css';

// ❌ Bad — component-specific name
import progressCircleStyles from './progress-circle.css';
import badgeStyles from './badge.css';
```

### Import extensions

Use `.js` extensions for relative imports, including imports of `.ts` and `.tsx` files. Never use `.ts` in import paths. The linter (`import/extensions`) enforces this for relative imports, including in gen2 Storybook config. It skips package imports, because each package's `exports` map defines its valid paths, so follow that package's documented paths (for example, `lit/decorators.js`). For `@adobe/spectrum-wc*` packages, a second rule (`swc/gen2-package-imports`) checks that each import, including dynamic imports and `import()` types, uses a published `.js` entry point.

Import gen2 packages through their published entry points: the sibling barrel (`@adobe/spectrum-wc/components/badge.js`, `@adobe/spectrum-wc-core/mixins.js`), not an `index.js` path or a file inside a core folder. For example, import `ElementSize` from `@adobe/spectrum-wc-core/mixins.js`, not from `@adobe/spectrum-wc-core/mixins/sized-mixin.js`. Core components are the exception: they have no barrel, so import each component file directly (`@adobe/spectrum-wc-core/components/badge/Badge.base.js`).

```ts
// ✅ Good
import { BadgeBase } from './Badge.base.js';

// ❌ Bad
import { BadgeBase } from './Badge.base.ts';
import { BadgeBase } from './Badge.base';
```

**Complete example from Badge.base.ts:**

```ts
// Group 1: Lit and external
import { PropertyValues } from 'lit';
import { property } from 'lit/decorators.js';

// Group 2: Internal packages
import { SlotPresenceController } from '@adobe/spectrum-wc-core/controllers/slot-presence-controller.js';
import { SlotTextController } from '@adobe/spectrum-wc-core/controllers/slot-text-controller.js';
import { SpectrumElement } from '@adobe/spectrum-wc-core/element.js';
import { SizedMixin } from '@adobe/spectrum-wc-core/mixins.js';
import { validateEnum, warnIf } from '@adobe/spectrum-wc-core/utils.js';

// Group 4: Relative imports
import {
  BADGE_VALID_SIZES,
  BADGE_VARIANTS_SEMANTIC,
  type BadgeSize,
  type BadgeVariant,
  FIXED_VALUES,
  type FixedValues,
} from './Badge.types.js';
```

**Complete example from Badge.ts (concrete class):**

```ts
// Group 1: Lit and external
import { CSSResultArray, html, TemplateResult } from 'lit';
import { property } from 'lit/decorators.js';
import { classMap } from 'lit/directives/class-map.js';
import { when } from 'lit/directives/when.js';

// Group 2: Internal packages
import { BadgeBase } from '@adobe/spectrum-wc-core/components/badge/Badge.base.js';
import {
  BADGE_VALID_SIZES,
  BADGE_VARIANTS,
  BADGE_VARIANTS_COLOR,
  type BadgeVariant,
} from '@adobe/spectrum-wc-core/components/badge/Badge.types.js';

// Group 5: Style imports
import styles from './badge.css';
```

## Core utilities

The core package provides utility functions that concrete classes may import for rendering:

| Utility | Import path | Purpose |
|---------|------------|---------|
| `capitalize` | `@adobe/spectrum-wc-core/utils.js` | Capitalize a string for CSS class generation |

**Example from Divider.ts:**

```ts
import { capitalize } from '@adobe/spectrum-wc-core/utils.js';

// Used in render
[`swc-Divider--static${capitalize(this.staticColor)}`]: this.staticColor != null,
```

When you need additional utilities (e.g., string formatting, value clamping), check if one already exists in `core/utils/` before creating your own.

## File set per component

Each component has files in two packages: **core** and **swc**.

| Package | File | Purpose |
|---------|------|---------|
| core | `Component.base.ts` | Abstract base class with behavior and API |
| core | `Component.types.ts` | Constant arrays and TypeScript types |
| swc | `Component.ts` | Concrete class with styles and rendering |
| swc | `component.css` | Component stylesheet |
| swc | `<name>.ts` (barrel) | Re-exports the concrete class |
| swc | `swc-<tag>.ts` | Registers the custom element and its dependencies |

The component files live in `gen2/packages/core/components/<name>/` and `gen2/packages/swc/components/<name>/`. The swc barrel is a sibling `<name>.ts` file next to its folder, not an `index.ts` inside it, so every public import path ends in `.js`. Core components have no barrel; the swc class imports the core files directly.

**Example for Badge:**

| File | Location |
|------|----------|
| `Badge.base.ts` | `core/components/badge/Badge.base.ts` |
| `Badge.types.ts` | `core/components/badge/Badge.types.ts` |
| `Badge.ts` | `swc/components/badge/Badge.ts` |
| `badge.css` | `swc/components/badge/badge.css` |
| `badge.ts` | `swc/components/badge.ts` |
| `swc-badge.ts` | `swc/components/badge/swc-badge.ts` |

## Where types files live

Types files always live in the **core** package, not in swc. This keeps the behavior layer (core) and the rendering layer (swc) cleanly separated.

```text
gen2/packages/core/components/badge/Badge.types.ts     ✅ Correct
gen2/packages/swc/components/badge/Badge.types.ts      ❌ Wrong location
```

The concrete class in swc imports types from core through the package path:

```ts
import type { BadgeVariant } from '@adobe/spectrum-wc-core/components/badge/Badge.types.js';
```

## Export patterns

### Core component files

Core components have no barrel. The `./components/*.js` wildcard export publishes every file in a component folder, so the swc class imports the base class and the types file directly:

```ts
import { BadgeBase } from '@adobe/spectrum-wc-core/components/badge/Badge.base.js';
import { BADGE_VARIANTS } from '@adobe/spectrum-wc-core/components/badge/Badge.types.js';
```

### SWC barrel

The SWC barrel, `swc/components/badge.ts`, re-exports the concrete class. It doesn't register anything, so importing the class has no side effects. Consumers import it as `@adobe/spectrum-wc/components/badge.js`.

```ts
export * from './badge/Badge.js';
```

For more on type file patterns (naming, structure, derived types), see [Component types](08_component-types.md).

## Element registration

The concrete class declares its tag and the elements it needs as static fields, and its `swc-<tag>.ts` file registers it. With this pattern, the same class can register in the global registry or in a scoped registry. Apps use scoped registries when one page loads more than one version of Spectrum Web Components.

### Tag name and dependencies

Declare `tagName` as the first class member. If the component renders other SWC elements in its shadow root, or needs child elements to work, import their classes and list them in `dependencies`:

```ts
import { UiIcon } from '../ui-icons/UiIcon.js';

export class CloseButton extends ButtonBase {
  public static override readonly tagName = 'swc-close-button';
  public static override readonly dependencies = [UiIcon];

  // ...
}
```

`define()` registers the `dependencies` first, then the class. Leave out `dependencies` when the component renders only native elements and slots, like Badge.

- List an element in `dependencies` when the component renders it in its shadow root, like `UiIcon` in Close Button, or can't work without it as a child, like `Tab` and `TabPanel` in Tabs.
- Don't list children the consumer chooses, like the buttons in a button group.
- Never import another component's `swc-*.js` file from a component module. It registers that element globally as a side effect. ESLint's `no-restricted-imports` rule reports it.
- Render workflow icons with their `Icon_*` SVG function inside `<swc-icon>`, and list `Icon` in `dependencies`. Workflow icon element modules (`swc-icon-*.js`) register globally when imported.

### SWC registration file

The `swc-<tag>.ts` file imports the class, declares the element in `HTMLElementTagNameMap`, and calls `define()`. Keep other code out of it:

```ts
import { Badge } from './Badge.js';

declare global {
  interface HTMLElementTagNameMap {
    'swc-badge': Badge;
  }
}

Badge.define();
```

Without an argument, `define()` uses the global registry. Apps that use scoped registries call `Badge.define(registry)` instead; see the "Scoped registries" guide in Storybook.
