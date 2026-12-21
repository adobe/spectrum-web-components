<!-- Generated breadcrumbs - DO NOT EDIT -->

[CONTRIBUTOR-DOCS](../../README.md) / [Style guide](../README.md) / [gen2 TypeScript](README.md) / Component types

<!-- Document title (editable) -->

# Component types

<!-- Generated TOC - DO NOT EDIT -->

<details open>
<summary><strong>In this doc</strong></summary>

- [Purpose](#purpose)
- [File location and naming](#file-location-and-naming)
- [Naming conventions](#naming-conventions)
    - [Constant prefixes](#constant-prefixes)
    - [Type names](#type-names)
    - [Naming rule](#naming-rule)
- [File structure](#file-structure)
    - [Section order](#section-order)
    - [Section separators](#section-separators)
- [Constant patterns](#constant-patterns)
    - [Sizes](#sizes)
    - [Composed variants](#composed-variants)
    - [Simple variant arrays](#simple-variant-arrays)
    - [Static colors](#static-colors)
    - [Non-variant constants](#non-variant-constants)
- [Type derivation patterns](#type-derivation-patterns)
- [Reference template](#reference-template)
- [Anti-patterns](#anti-patterns)
    - [Generation suffixes](#generation-suffixes)
    - [Widening with explicit type annotations](#widening-with-explicit-type-annotations)
    - [Merged multi-word prefixes](#merged-multi-word-prefixes)
- [Checklist](#checklist)

</details>

<!-- Document content (editable) -->

This guide defines patterns for the `*.types.ts` files in `core/components/*/`. These files contain the constants and types that gen2 component classes consume.

## Purpose

Types files serve three goals:

1. **Define valid values** — sizes, variants, static colors, and other enumerable properties as `as const` arrays
2. **Derive TypeScript types** — narrow union types extracted from those arrays for compile-time safety
3. **Define the canonical value sets:** core is gen2-only, so the Spectrum 2 values are the only set

## File location and naming

| Item | Convention | Example |
| ---- | ---------- | ------- |
| Location | `core/components/{component}/` | `core/components/badge/` |
| File name | `{Component}.types.ts` | `Badge.types.ts` |
| Export | Barrel-exported from `core/components/{component}.ts` | `export * from './badge/Badge.types.js';` |

## Naming conventions

> **See also:** [Naming conventions](10_naming-conventions.md) for the full naming rules, including CSS class names and the rationale for underscore-separated prefixes.

### Constant prefixes

Use the component name in `UPPER_SNAKE_CASE` with underscores separating words:

| Component | Prefix |
| --------- | ------ |
| Badge | `BADGE_` |
| Status Light | `STATUS_LIGHT_` |
| Progress Circle | `PROGRESS_CIRCLE_` |
| Action Button | `ACTION_BUTTON_` |

Do not merge multi-word names (e.g., `STATUSLIGHT_`). Consistent underscore separators make constants greppable and predictable.

**Renaming existing merged prefixes:** If a component's types file in core already uses a merged prefix (e.g., `STATUSLIGHT_`), rename the constants to the underscore-separated form (`STATUS_LIGHT_`) in core. gen1 doesn't import from core, so the rename doesn't affect gen1.

### Type names

Use the component name in `PascalCase` matching the class name:

| Component | Type prefix | Example |
| --------- | ----------- | ------- |
| Badge | `Badge` | `BadgeVariant`, `BadgeSize` |
| Status Light | `StatusLight` | `StatusLightVariant` |
| Progress Circle | `ProgressCircle` | `ProgressCircleStaticColor` |

### Naming rule

Names in core types files are the Spectrum 2 values and carry no generation suffix. Don't add `_S1` or `_S2` suffixes, and don't add Spectrum 1-only constants or types; gen1 keeps its own values in its own files.

## File structure

### Section order

Organize the file in this order:

1. **Copyright header**
2. **Imports** (typically only `ElementSize` from core mixins)
3. **Shared constants:** sizes (e.g., `BADGE_VALID_SIZES`), variant arrays (e.g., `BADGE_VARIANTS_COLOR`, `BADGE_VARIANTS_SEMANTIC`), non-variant constants (e.g., `FIXED_VALUES`)
4. **Canonical constants:** composed arrays that spread from the shared arrays (e.g., `BADGE_VARIANTS`)
5. **Types** — types derived from the const arrays (e.g., `BadgeSize`, `BadgeColorVariant`, `BadgeVariant`)

### Section separators

Use the same ASCII separator pattern as base and SWC classes:

```typescript
// ──────────────────
//     SHARED
// ──────────────────

// ──────────────────
//     CANONICAL
// ──────────────────

// ──────────────────
//     TYPES
// ──────────────────
```

## Constant patterns

Constants use `as const` to preserve literal types. When a shared constraint type exists, add `satisfies` to get compile-time validation of each value. The two patterns serve different purposes:

| Pattern | Purpose | When to use |
| ------- | ------- | ----------- |
| `as const` | Preserves literal types for type derivation | All constant arrays |
| `as const satisfies readonly T[]` | Adds compile-time validation against a shared type | When a constraint type exists (sizes, static colors) |

> **When to introduce `satisfies` for a new category:** If a shared constraint type is added to core (e.g., a `StaticColor` type for `'white' | 'black'`), update the guidance here and add `satisfies` to the corresponding constant pattern. The rule is: `satisfies` is warranted when a cross-component type already exists to validate against.

### Sizes

Sizes validate against the shared `ElementSize` union defined in `SizedMixin`. Use `as const satisfies readonly ElementSize[]` to catch typos at compile time:

```typescript
import type { ElementSize } from '@adobe/spectrum-wc-core/mixins.js';

export const BADGE_VALID_SIZES = ['s', 'm', 'l', 'xl'] as const satisfies readonly ElementSize[];
```

This gives you:

- **Narrow literal tuple type** — TypeScript infers `readonly ['s', 'm', 'l', 'xl']`
- **Compile-time validation** — a typo like `'small'` fails because it doesn't satisfy `ElementSize`

The `readonly` in `satisfies readonly T[]` is required because `as const` produces a readonly tuple, which cannot be assigned to a mutable array type.

Do not add an explicit type annotation (e.g., `: ElementSize[]`) — it widens the type back to a mutable array, negating the benefit of `as const`.

### Composed variants

When a component has more than one group of variants (e.g., semantic and color), define each group separately and compose them into a canonical array:

```typescript
// ──────────────────
//     SHARED
// ──────────────────

export const BADGE_VARIANTS_SEMANTIC = [
    'accent',
    'informative',
    'neutral',
    'positive',
    'notice',
    'negative',
] as const;

export const BADGE_VARIANTS_COLOR = [
    'fuchsia',
    'indigo',
    'magenta',
    'purple',
    'seafoam',
    'yellow',
    'gray',
    'red',
    // ...
] as const;

// ──────────────────
//     CANONICAL
// ──────────────────

export const BADGE_VARIANTS = [
    ...BADGE_VARIANTS_SEMANTIC,
    ...BADGE_VARIANTS_COLOR,
] as const;
```

**Key rules:**

- **Group arrays go in SHARED:** each group is self-contained.
- **CANONICAL holds only composed arrays:** arrays that spread from shared groups (e.g., `BADGE_VARIANTS` combines semantic and color).
- **The base class uses the canonical arrays and types:** `static readonly VARIANTS: readonly BadgeVariant[] = BADGE_VARIANTS`.

### Simple variant arrays

When a component has a single set of values, a single constant is sufficient.

```typescript
export const ASSET_VARIANTS = ['file', 'folder'] as const;
```

### Static colors

```typescript
export const PROGRESS_CIRCLE_STATIC_COLORS = ['white', 'black'] as const;
```

Static colors also have a small, known set of valid values (`'white'` and `'black'`). If the project defines a shared `StaticColor` constraint type, use `satisfies` to validate. Otherwise, `as const` is sufficient since the values are self-evident.

### Non-variant constants

Constants that are not variants (e.g., `FIXED_VALUES` for Badge) belong in the shared section:

```typescript
export const FIXED_VALUES = [
    'block-start',
    'block-end',
    'inline-start',
    'inline-end',
] as const;
```

## Type derivation patterns

All types are derived from constants using indexed access:

```typescript
export type BadgeVariant = (typeof BADGE_VARIANTS)[number];
```

Group types at the bottom of the file in this order:

1. **Shared types:** derived from shared constants

    ```typescript
    export type FixedValues = (typeof FIXED_VALUES)[number];
    export type BadgeSize = (typeof BADGE_VALID_SIZES)[number];
    export type BadgeSemanticVariant = (typeof BADGE_VARIANTS_SEMANTIC)[number];
    export type BadgeColorVariant = (typeof BADGE_VARIANTS_COLOR)[number];
    ```

2. **Canonical types:** derived from the composed arrays

    ```typescript
    export type BadgeVariant = (typeof BADGE_VARIANTS)[number];
    ```

## Reference template

A complete types file for a component with sizes and composed variants:

```typescript
/**
 * Copyright 2026 Adobe. All rights reserved.
 * ...license header...
 */

import type { ElementSize } from '@adobe/spectrum-wc-core/mixins.js';

// ──────────────────
//     SHARED
// ──────────────────

export const COMPONENT_VALID_SIZES = [
    's',
    'm',
    'l',
    'xl',
] as const satisfies readonly ElementSize[];

export const COMPONENT_VARIANTS_SEMANTIC = [
    'accent',
    'informative',
    'neutral',
    'positive',
    'notice',
    'negative',
] as const;

export const COMPONENT_VARIANTS_COLOR = [
    'fuchsia',
    'indigo',
    'magenta',
    'pink',
    'turquoise',
] as const;

// ──────────────────
//     CANONICAL
// ──────────────────

export const COMPONENT_VARIANTS = [
    ...COMPONENT_VARIANTS_SEMANTIC,
    ...COMPONENT_VARIANTS_COLOR,
] as const;

// ──────────────────
//     TYPES
// ──────────────────

// Shared
export type ComponentSize = (typeof COMPONENT_VALID_SIZES)[number];
export type ComponentSemanticVariant = (typeof COMPONENT_VARIANTS_SEMANTIC)[number];
export type ComponentColorVariant = (typeof COMPONENT_VARIANTS_COLOR)[number];

// Canonical
export type ComponentVariant = (typeof COMPONENT_VARIANTS)[number];
```

## Anti-patterns

### Generation suffixes

```typescript
// ❌ Core is gen2-only; generation suffixes add a future rename and nothing else
export const BADGE_VARIANTS_S2 = [...] as const;
export const BADGE_VARIANTS_COLOR_S1 = [...] as const;
export type BadgeVariantS2 = ...;

// ✅ Unsuffixed names hold the Spectrum 2 values
export const BADGE_VARIANTS = [...] as const;
export type BadgeVariant = ...;
```

### Widening with explicit type annotations

```typescript
// ❌ : ElementSize[] widens the type, negating as const
export const SIZES: ElementSize[] = ['s', 'm'] as const satisfies readonly ElementSize[];

// ✅ Let the type be inferred from as const
export const SIZES = ['s', 'm'] as const satisfies readonly ElementSize[];
```

### Merged multi-word prefixes

```typescript
// ❌ Inconsistent, hard to grep
export const STATUSLIGHT_VARIANTS = [...] as const;

// ✅ Underscore-separated, consistent
export const STATUS_LIGHT_VARIANTS = [...] as const;
```

## Checklist

Use this when creating or reviewing a types file:

- [ ] File is in `core/components/{component}/` and named `{Component}.types.ts`
- [ ] Imported directly (core components have no barrel): `@adobe/spectrum-wc-core/components/{component}/{Component}.types.js`
- [ ] Constants use `UPPER_SNAKE_CASE` with underscored component prefix
- [ ] Types use `PascalCase` matching the component class name
- [ ] No `_S1` or `_S2` suffix on any constant or type
- [ ] Sizes use `as const satisfies readonly ElementSize[]` without explicit type annotation
- [ ] Variant arrays use `as const`
- [ ] Group arrays are in the SHARED section; composed arrays are in CANONICAL
- [ ] Sections are separated with ASCII separators (shared, canonical, types)
- [ ] Types are derived via `(typeof CONSTANT)[number]` indexed access
