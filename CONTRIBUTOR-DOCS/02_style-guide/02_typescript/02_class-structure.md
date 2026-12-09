<!-- Generated breadcrumbs - DO NOT EDIT -->

[CONTRIBUTOR-DOCS](../../README.md) / [Style guide](../README.md) / [gen2 TypeScript](README.md) / Class structure

<!-- Document title (editable) -->

# Class structure

<!-- Generated TOC - DO NOT EDIT -->

<details open>
<summary><strong>In this doc</strong></summary>

- [Overview](#overview)
- [Two classes per component](#two-classes-per-component)
- [Base class (core)](#base-class-core)
    - [Section: API TO OVERRIDE](#section-api-to-override)
    - [Section: SHARED API](#section-shared-api)
    - [Section: CONTROLLERS](#section-controllers)
    - [Section: IMPLEMENTATION](#section-implementation)
- [Concrete class (SWC)](#concrete-class-swc)
    - [Section: API OVERRIDES](#section-api-overrides)
    - [Section: API ADDITIONS](#section-api-additions)
    - [Section: RENDERING and STYLING](#section-rendering-and-styling)
- [Section comment format](#section-comment-format)
- [When to omit sections](#when-to-omit-sections)

</details>

<!-- Document content (editable) -->

This guide explains how to organize a component class in gen2. Every component has two classes: a **base class** in core and a **concrete class** in SWC. Each class uses section comments to group related code.

## Overview

The base class holds behavior and the public API. The concrete class holds styles and rendering. This separation keeps logic testable and reusable independently of rendering.

> **Reference implementation:** [Badge.base.ts](../../../gen2/packages/core/components/badge/Badge.base.ts) (base) and [Badge.ts](../../../gen2/packages/swc/components/badge/Badge.ts) (concrete).

## Two classes per component

| Class | Package | Location | Purpose |
|-------|---------|----------|---------|
| Base (abstract) | core | `core/components/<name>/Component.base.ts` | Behavior, validation, and API |
| Concrete | swc | `swc/components/<name>/Component.ts` | Styles and rendering |

The base class is `abstract`. You cannot create an instance of it directly. The concrete class extends the base and provides everything needed to render the component.

## Base class (core)

The base class holds the component's whole public API, including properties that are new in Spectrum 2. Core is gen2-only, so there is no 1st-gen or Spectrum 1 value set to keep out of it. The base class is organized into up to four sections:

```text
API TO OVERRIDE    → Statics and properties that a subclass may narrow
SHARED API         → Public properties and constants
CONTROLLERS        → Reactive controllers the base attaches
IMPLEMENTATION     → Lifecycle methods, validation, and internal logic
```

### Section: API TO OVERRIDE

This section holds static members and properties that a concrete class may narrow. The base class initializes each one with the full Spectrum 2 value set and a precise type, so validation works even when no subclass overrides it. Never leave a static uninitialized or typed as `readonly string[]`.

**What goes here:**

- Static readonly arrays of valid values (for example `VARIANTS`, `VARIANTS_COLOR`, `STATIC_COLORS`)
- Properties whose type a subclass may narrow (for example `variant`)

**Example from Badge.base.ts:**

```ts
// ─────────────────────────
//     API TO OVERRIDE
// ─────────────────────────

/**
 * @internal
 */
static readonly VARIANTS_COLOR: readonly BadgeColorVariant[] =
  BADGE_VARIANTS_COLOR;

/**
 * @internal
 */
static readonly VARIANTS: readonly BadgeVariant[] = BADGE_VARIANTS;

/**
 * The variant of the badge.
 */
@property({ type: String, reflect: true })
public variant: BadgeVariant = 'neutral';
```

**Example from Asset.base.ts:**

```ts
// ─────────────────────────
//     API TO OVERRIDE
// ─────────────────────────

/**
 * @internal
 */
static readonly VARIANTS: readonly AssetVariant[] = ASSET_VARIANTS;
```

### Section: SHARED API

This section holds the public properties, constants, and getters that no subclass needs to change.

**What goes here:**

- Static constants (for example `FIXED_VALUES`, `VARIANTS_SEMANTIC`)
- Public properties, including properties that are new in Spectrum 2 (for example `fixed`, `subtle`, `outline`, `indeterminate`, `label`, `progress`)
- Getters with backing fields

**Example from Badge.base.ts:**

```ts
// ──────────────────
//     SHARED API
// ──────────────────

/**
 * @internal
 */
static readonly FIXED_VALUES: readonly FixedValues[] = FIXED_VALUES;

/**
 * @internal
 */
static readonly VARIANTS_SEMANTIC: readonly BadgeSemanticVariant[] =
  BADGE_VARIANTS_SEMANTIC;

/**
 * The fixed position of the badge.
 */
@property({ type: String, reflect: true })
public fixed?: FixedValues;

/**
 * Whether the badge is subtle.
 */
@property({ type: Boolean, reflect: true })
public subtle: boolean = false;

/**
 * Whether the badge is outlined. Can only be used with semantic variants.
 */
@property({ type: Boolean, reflect: true })
public outline: boolean = false;
```

**Example from ProgressCircle.base.ts:**

```ts
// ──────────────────
//     SHARED API
// ──────────────────

@property({ type: Boolean, reflect: true })
public indeterminate = false;

@property({ type: String })
public label = '';

@property({ type: Number })
public progress = 0;
```

### Section: CONTROLLERS

This section holds the reactive controllers the base class attaches, as `protected` instance fields.

**Example from Badge.base.ts:**

```ts
// ──────────────────────
//     CONTROLLERS
// ──────────────────────

/**
 * @internal
 */
protected slotPresence = new SlotPresenceController(this, '[slot="icon"]');

/**
 * @internal
 */
protected slotText = new SlotTextController(this);
```

### Section: IMPLEMENTATION

This section holds lifecycle methods, validation logic, internal getters, and private helpers. Nothing in this section is part of the public API.

**What goes here:**

- Protected getters used by rendering (for example `hasIcon`)
- Lifecycle overrides (for example `update`, `firstUpdated`, `updated`)
- Validation logic (for example checking `variant` against `VARIANTS`)
- Private helper methods
- `@query` decorated properties

**Example from Badge.base.ts:**

```ts
// ──────────────────────
//     IMPLEMENTATION
// ──────────────────────

/**
 * @internal Used for rendering gap when the badge has an icon.
 */
protected get hasIcon(): boolean {
  return this.slotPresence.isPresent;
}

protected override update(changedProperties: PropertyValues): void {
  const constructor = this.constructor as typeof BadgeBase;
  validateEnum(this, {
    prop: 'variant',
    value: this.variant,
    valid: constructor.VARIANTS,
    url: '…',
  });
  warnIf(
    this,
    this.outline && !constructor.VARIANTS_SEMANTIC.includes(this.variant),
    `<${this.localName}> element only supports the outline styling if the variant is a semantic color variant.`,
    '…'
  );
  super.update(changedProperties);
}
```

## Concrete class (SWC)

The concrete class is organized into up to three sections:

```text
API OVERRIDES         → Narrowed values for statics or properties declared in the base
API ADDITIONS         → Visual properties only this class has, when its base is shared
RENDERING & STYLING   → Styles and the render method
```

The static `tagName` comes first, above the first section separator, followed by `dependencies` if the component has any. See [Element registration](01_file-organization.md#element-registration).

### Section: API OVERRIDES

This section narrows values that the base class declared in `API TO OVERRIDE`. It uses the `override` keyword. Most concrete classes don't need it, because the base already initializes the full value set.

**What goes here:**

- Static overrides that narrow a variant array or the valid sizes
- Property overrides with narrowed types

```ts
public static override readonly tagName = 'swc-example';

// ────────────────────
//     API OVERRIDES
// ────────────────────

/**
 * @internal
 */
static override readonly VARIANTS = EXAMPLE_VARIANTS_SUBSET;
```

### Section: API ADDITIONS

This section holds visual properties that only this concrete class has, when other components extend the same base class. For example, `ButtonBase` is shared by Button, Close Button, and other button-like components, so `Button` adds `variant`, `fill-style`, and `static-color` here instead of putting them on the shared base.

Being new in Spectrum 2 is not a reason to put a property here. If the base class belongs to this component only, put the property in the base class. Don't add a `@todo` to move a property to the base class "once gen1 is removed"; core doesn't depend on gen1.

**Example from Button.ts:**

```ts
// ───────────────────
//     API ADDITIONS
// ───────────────────

/**
 * The visual variant of the button.
 */
@property({ type: String, reflect: true })
public variant: ButtonVariant = 'primary';
```

Most concrete classes don't have this section. Badge, Status Light, and Progress Circle don't.

### Section: RENDERING and STYLING

This section holds the component's styles and `render()` method. Every concrete class has this section.

**What goes here:**

- The static `styles` getter
- The `render()` method

**Styles declaration:**

Always use the getter pattern for styles. This provides consistency with Lit conventions and allows for easier extension:

```ts
// ✅ Good — getter pattern
public static override get styles(): CSSResultArray {
  return [styles];
}

// ❌ Bad — property pattern (inconsistent)
public static override styles: CSSResultArray = [styles];
```

**Example from Badge.ts:**

```ts
// ──────────────────────────────
//     RENDERING & STYLING
// ──────────────────────────────

public static override get styles(): CSSResultArray {
  return [styles];
}

protected override render(): TemplateResult {
  return html`
    <div class=${classMap({ ['swc-Badge']: true })}>
      <!-- ...template content... -->
    </div>
  `;
}
```

For `classMap` object keys (bracketed string keys vs plain quoted keys, mixing with template literal keys, and what to avoid), see [classMap patterns](09_rendering-patterns.md#classmap-patterns).

## Section comment format

Section comments use ASCII box-drawing characters. The format has three lines:

```ts
// ─────────────────────────
//     SECTION NAME
// ─────────────────────────
```

Rules:

- The top and bottom lines use the `─` character (U+2500, "box drawings light horizontal").
- The section name is indented with 5 spaces after `//`.
- The line width should match the section name length consistently.
- There is a blank line before each section separator.

**Standard section separator widths:**

| Section | Line width (chars) |
|---------|-------------------|
| `API TO OVERRIDE` | 25 |
| `SHARED API` | 18 |
| `CONTROLLERS` | 22 |
| `IMPLEMENTATION` | 22 |
| `API OVERRIDES` | 20 |
| `API ADDITIONS` | 19 |
| `RENDERING & STYLING` | 30 |

**Standard formats:**

```ts
// ─────────────────────────
//     API TO OVERRIDE
// ─────────────────────────

// ──────────────────
//     SHARED API
// ──────────────────

// ──────────────────────
//     IMPLEMENTATION
// ──────────────────────

// ────────────────────
//     API OVERRIDES
// ────────────────────

// ───────────────────
//     API ADDITIONS
// ───────────────────

// ──────────────────────────────
//     RENDERING & STYLING
// ──────────────────────────────
```

```ts
// ✅ Good
// ─────────────────────────
//     API TO OVERRIDE
// ─────────────────────────

// ❌ Bad: uses dashes instead of box-drawing characters
// -------------------------
//     API TO OVERRIDE
// -------------------------

// ❌ Bad: uses a different comment style
/* ======================== */
/*     API TO OVERRIDE      */
/* ======================== */
```

## When to omit sections

Not every component needs all sections. Omit a section if it would be empty.

| Section | When to include |
|---------|----------------|
| `API TO OVERRIDE` | The base has statics or properties that a subclass may narrow |
| `SHARED API` | The base has public properties beyond what mixins provide |
| `CONTROLLERS` | The base attaches reactive controllers |
| `IMPLEMENTATION` | The base has lifecycle methods, validation, or helpers |
| `API OVERRIDES` | The concrete class narrows something from the base |
| `API ADDITIONS` | The concrete class adds visual properties on top of a shared base |
| `RENDERING & STYLING` | Always (every concrete class renders) |

For example, the Divider base class is simple enough that it does not use section separators. The Asset concrete class only has `RENDERING & STYLING` because it has no API overrides or additions.

When a component is simple, section comments are still recommended for consistency, but they are not strictly required if the class has only a few members and no logical grouping.

**Guidance for simple concrete classes:**

For concrete classes with only a `render()` method and styles (no overrides or additions), section separators are optional but recommended for consistency. If omitted, the class should still follow the property/method ordering rules.

**Example — simple component without separators (acceptable):**

```ts
export class Divider extends DividerBase {
  public static override get styles(): CSSResultArray {
    return [styles];
  }

  protected override render(): TemplateResult {
    return html`...`;
  }
}
```
