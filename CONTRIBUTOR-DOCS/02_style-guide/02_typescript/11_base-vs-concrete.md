<!-- Generated breadcrumbs - DO NOT EDIT -->

[CONTRIBUTOR-DOCS](../../README.md) / [Style guide](../README.md) / [gen2 TypeScript](README.md) / Base class vs concrete class

<!-- Document title (editable) -->

# Base class vs concrete class

<!-- Generated TOC - DO NOT EDIT -->

<details open>
<summary><strong>In this doc</strong></summary>

- [Why two classes](#why-two-classes)
- [Core (base class) responsibilities](#core-base-class-responsibilities)
- [SWC (concrete class) responsibilities](#swc-concrete-class-responsibilities)
- [Decision guide](#decision-guide)
- [Common mistakes](#common-mistakes)

</details>

<!-- Document content (editable) -->

This guide explains the split between the **base class** (in the core package) and the **concrete class** (in the SWC package). Understanding this split is key to putting code in the right place. The [`gen2-placement`](../../../.ai/rules/gen2-placement.md) rule is the short version that agents load automatically.

## Why two classes

gen2 components are built in two layers: a **base class** in core and a **concrete class** in SWC. The base class holds behavior and the public API: properties, validation, state management, and accessibility logic. The concrete class adds the visual parts: styles and rendering.

This split means:

- Behavior logic is reusable and testable independently of rendering
- Changing styles or templates does not risk breaking component logic
- Several concrete classes can extend the same base (for example Button and Close Button extend `ButtonBase`)

Core is gen2-only; gen1 doesn't import it. A property that is new in Spectrum 2 belongs in the base class like any other property.

## Core (base class) responsibilities

The base class lives in `core/components/<name>/Component.base.ts`. It handles:

| Responsibility | Example |
|----------------|---------|
| **Public properties** | `variant`, `fixed`, `subtle`, `outline`, `indeterminate`, `label`, `progress` |
| **Statics of valid values** | `VARIANTS`, `VALID_SIZES`, `STATIC_COLORS`, initialized with the Spectrum 2 value set |
| **Validation logic** | Checking `variant` against valid values in `update()` |
| **Accessibility setup** | Setting `role="separator"` in `firstUpdated()` |
| **ARIA management** | Adding/removing `aria-orientation` in `updated()` |
| **Mixin composition** | Extending `SizedMixin(SpectrumElement, ...)` |
| **Controllers** | Attaching `SlotPresenceController` or `LanguageResolutionController` |

The base class does **not**:

- Import or define styles (no CSS)
- Call `render()` (no template)
- Declare `tagName` or `dependencies`, or register the custom element
- Import Lit directives like `classMap` or `when`

Shared render helpers that several components use live in `core/directives/`, the only place in core that renders templates.

**Example — Badge.base.ts responsibilities:**

```ts
export abstract class BadgeBase extends SizedMixin(SpectrumElement, {
  validSizes: BADGE_VALID_SIZES,
  defaultSize: 's',
}) {
  // API TO OVERRIDE: VARIANTS_COLOR, VARIANTS, variant
  // SHARED API: FIXED_VALUES, VARIANTS_SEMANTIC, fixed, subtle, outline
  // CONTROLLERS: slotPresence, slotText
  // IMPLEMENTATION: hasIcon getter, update() validation
}
```

## SWC (concrete class) responsibilities

The concrete class lives in `swc/components/<name>/Component.ts`. It handles:

| Responsibility | Example |
|----------------|---------|
| **Element registration** | Declaring `tagName`, and `dependencies` such as `UiIcon` in Close Button |
| **Styles** | Returning `[styles]` from `get styles()` |
| **Rendering** | The `render()` method with the HTML template |
| **Lit directives** | `classMap`, `when`, `ifDefined` in templates |
| **Styling API docs** | `@cssprop` tags for every exposed `--swc-*` property |
| **Narrowed statics** (rare) | Overriding `VARIANTS` with a subset |
| **Visual properties on a shared base** (rare) | `variant` and `fill-style` on Button, because `ButtonBase` is shared |

**Example — Badge.ts responsibilities:**

```ts
export class Badge extends BadgeBase {
  public static override readonly tagName = 'swc-badge';
  // RENDERING & STYLING: get styles(), render()
}
```

## Decision guide

When you are not sure where to put code, use this table:

| Question | Answer → Location |
|----------|-------------------|
| Does it use `html` or `css` from Lit? | **SWC** (concrete), or `core/directives/` for a render helper shared by several components |
| Does it validate property values? | **Core** (base) |
| Does it set ARIA attributes? | **Core** (base) |
| Is it a `render()` method? | **SWC** (concrete) |
| Is it a public property? | **Core** (base), even if it is new in Spectrum 2 |
| Is it a visual property of one component whose base other components share? | **SWC** (concrete), in `API ADDITIONS` |
| Does it import a directive (`classMap`, `when`)? | **SWC** (concrete) |
| Does it attach a controller? | **Core** (base) |
| Does it use a mixin? | **Core** (base), in the `extends` clause |
| Is it a static array of valid values? | **Core** (base), in `API TO OVERRIDE` |
| Is it the element's tag name, or an element it renders or requires? | **SWC** (concrete), as `tagName` or in `dependencies` |

**Rule of thumb:** If it has nothing to do with how the component looks, it belongs in core. If it touches styles or templates, it belongs in SWC.

## Common mistakes

**Putting styles in the base class:**

```ts
// ❌ Bad — styles belong in the concrete class
export abstract class BadgeBase extends SpectrumElement {
  public static override get styles() {
    return [styles];
  }
}

// ✅ Good — styles are in the concrete class
export class Badge extends BadgeBase {
  public static override get styles() {
    return [styles];
  }
}
```

**Putting validation in the concrete class:**

```ts
// ❌ Bad — validation belongs in the base class
export class Badge extends BadgeBase {
  protected override update(changedProperties: PropertyValues): void {
    validateEnum(this, {
      prop: 'variant',
      value: this.variant,
      valid: BadgeBase.VARIANTS,
      url: '…',
    });
    super.update(changedProperties);
  }
}

// ✅ Good — validation is in the base class
export abstract class BadgeBase extends SizedMixin(...) {
  protected override update(changedProperties: PropertyValues): void {
    validateEnum(this, {
      prop: 'variant',
      value: this.variant,
      valid: (this.constructor as typeof BadgeBase).VARIANTS,
      url: '…',
    });
    super.update(changedProperties);
  }
}
```

**Keeping a Spectrum 2 property out of the base class:**

```ts
// ❌ Bad: subtle is part of Badge's API; a "move it later" @todo is not needed
export class Badge extends BadgeBase {
  /**
   * @todo Move to the base class once 1st-gen is removed.
   */
  @property({ type: Boolean, reflect: true })
  public subtle: boolean = false;
}

// ✅ Good: the base class holds the whole public API
export abstract class BadgeBase extends SizedMixin(...) {
  @property({ type: Boolean, reflect: true })
  public subtle: boolean = false;
}
```

**Leaving a static uninitialized:**

```ts
// ❌ Bad: untyped and uninitialized; validation breaks without a subclass
static readonly VARIANTS: readonly string[];

// ✅ Good: typed and initialized with the Spectrum 2 value set
static readonly VARIANTS: readonly BadgeVariant[] = BADGE_VARIANTS;
```
