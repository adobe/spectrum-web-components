<!-- Generated breadcrumbs - DO NOT EDIT -->

[CONTRIBUTOR-DOCS](../../README.md) / [Style guide](../README.md) / [gen2 CSS](README.md) / Styling Anti-Patterns (What to Avoid)

<!-- Document title (editable) -->

# Styling Anti-Patterns (What to Avoid)

<!-- Generated TOC - DO NOT EDIT -->

<details open>
<summary><strong>In this doc</strong></summary>

- [1. Leaving Visual Styles on `:host`](#1-leaving-visual-styles-on-host)
    - [❌ Anti-Pattern](#-anti-pattern)
    - [Why This Happens](#why-this-happens)
    - [Why This Is a Problem](#why-this-is-a-problem)
    - [✅ Correct Approach](#-correct-approach)
    - [Exception: styles that must target the host element directly](#exception-styles-that-must-target-the-host-element-directly)
- [2. Preserving `--mod-*` as an Extra Indirection Layer](#2-preserving---mod--as-an-extra-indirection-layer)
    - [❌ Anti-Pattern](#-anti-pattern)
    - [Why This Happens](#why-this-happens)
    - [Why This Is a Problem](#why-this-is-a-problem)
    - [✅ Correct Approach](#-correct-approach)
- [3. Excess Variant Classes in `render()`](#3-excess-variant-classes-in-render)
    - [❌ Anti-Pattern](#-anti-pattern)
    - [Why This Happens](#why-this-happens)
    - [Why This Is a Problem](#why-this-is-a-problem)
    - [✅ Correct Approach](#-correct-approach)
- [4. Increasing Selector Specificity to Force Overrides](#4-increasing-selector-specificity-to-force-overrides)
    - [❌ Anti-Pattern](#-anti-pattern)
    - [Why This Happens](#why-this-happens)
    - [Why This Is a Problem](#why-this-is-a-problem)
    - [✅ Correct Approach](#-correct-approach)
- [5. Using `:where()` Inside `:host()` for Custom Property Updates](#5-using-where-inside-host-for-custom-property-updates)
    - [❌ Anti-Pattern](#-anti-pattern)
    - [Why This Happens](#why-this-happens)
    - [Why This Is a Problem](#why-this-is-a-problem)
    - [✅ Correct Approach](#-correct-approach)
    - [Exception: two `:host()` rules set the same property](#exception-two-host-rules-set-the-same-property)
- [6. Exposing Too Many Custom Properties “Just in Case”](#6-exposing-too-many-custom-properties-just-in-case)
    - [❌ Anti-Pattern](#-anti-pattern)
    - [Why This Happens](#why-this-happens)
    - [Why This Is a Problem](#why-this-is-a-problem)
    - [✅ Correct Approach](#-correct-approach)
- [7. Treating Forced-Colors as a Variant](#7-treating-forced-colors-as-a-variant)
    - [❌ Anti-Pattern](#-anti-pattern)
    - [Why This Happens](#why-this-happens)
    - [Why This Is a Problem](#why-this-is-a-problem)
    - [✅ Correct Approach](#-correct-approach)
- [8. Leaving Spectrum-Era Classes After Migration](#8-leaving-spectrum-era-classes-after-migration)
    - [❌ Anti-Pattern](#-anti-pattern)
    - [Why This Happens](#why-this-happens)
    - [Why This Is a Problem](#why-this-is-a-problem)
    - [✅ Correct Approach](#-correct-approach)
- [Before/after refactoring examples](#beforeafter-refactoring-examples)
    - [Visual styles on `:host` → base class](#visual-styles-on-host--base-class)
    - [Specificity escalation → `:where()`](#specificity-escalation--where)
    - [Size classes in render → `:host([size])`](#size-classes-in-render--hostsize)
    - [`--mod-*` chain → single property](#--mod--chain--single-property)
- [9. Nesting compound pseudo-classes on `:host()` via CSS nesting](#9-nesting-compound-pseudo-classes-on-host-via-css-nesting)
    - [❌ Anti-Pattern](#-anti-pattern)
    - [Why This Happens](#why-this-happens)
    - [Why This Is a Problem](#why-this-is-a-problem)
    - [✅ Correct Approach](#-correct-approach)
- [10. Size-Specific Custom Properties](#10-size-specific-custom-properties)
    - [❌ Anti-Pattern](#-anti-pattern)
    - [Why This Happens](#why-this-happens)
    - [Why This Is a Problem](#why-this-is-a-problem)
    - [✅ Correct Approach](#-correct-approach)
- [11. Suppressing focus outlines with `:focus { outline: none }`](#11-suppressing-focus-outlines-with-focus--outline-none-)
    - [❌ Anti-Pattern](#-anti-pattern)
    - [Why This Happens](#why-this-happens)
    - [Why This Is a Problem](#why-this-is-a-problem)
    - [✅ Correct Approach](#-correct-approach)
    - [Exception: the host is focused but the ring is drawn inside](#exception-the-host-is-focused-but-the-ring-is-drawn-inside)
- [12. Block padding on text-based components](#12-block-padding-on-text-based-components)
    - [❌ Anti-Pattern](#-anti-pattern)
    - [Why This Happens](#why-this-happens)
    - [Why This Is a Problem](#why-this-is-a-problem)
    - [✅ Correct Approach](#-correct-approach)
- [13. Missing `box-sizing` on Sized `::slotted()` Rules](#13-missing-box-sizing-on-sized-slotted-rules)
    - [❌ Anti-Pattern](#-anti-pattern)
    - [Why This Happens](#why-this-happens)
    - [Why This Is a Problem](#why-this-is-a-problem)
    - [✅ Correct Approach](#-correct-approach)
- [14. Styling the `slot` Element](#14-styling-the-slot-element)
    - [❌ Anti-Pattern](#-anti-pattern)
    - [Why This Happens](#why-this-happens)
    - [Why This Is a Problem](#why-this-is-a-problem)
    - [✅ Correct Approach](#-correct-approach)
- [Final Reminder](#final-reminder)

</details>

<!-- Document content (editable) -->

This appendix lists **common mistakes encountered when adopting the gen2 SWC styling model**, why they happen, and what to do instead.

Each anti-pattern is grounded in real Spectrum source patterns. **Badge** and **Status Light** are reference implementations for correct patterns.

📖 **Reference implementations**: [Badge](../../../gen2/packages/swc/components/badge/badge.css) · [Status Light](../../../gen2/packages/swc/components/status-light/status-light.css) · [Reference Migration: Badge](04_spectrum-swc-migration.md#reference-migration-badge)

## 1. Leaving Visual Styles on `:host`

### ❌ Anti-Pattern

```css
:host {
  padding: 8px;
  background-color: var(--spectrum-badge-background-color-default);
}
```

### Why This Happens

- Spectrum CSS often treated the custom element root as the primary styling surface
- Incremental migrations make it tempting to keep existing rules in place

### Why This Is a Problem

- `:host` is part of the **public styling API**
- Visual styles here are harder to override predictably
- This breaks the SWC model where `:host` defines **layout participation only**

### ✅ Correct Approach

```css
:host {
  display: inline-flex;
}

.swc-Badge {
  background: var(
    --swc-badge-background-color,
    token("neutral-subdued-background-color-default")
  );
}
```

🔎 **Badge reference:**  
See the migrated Badge where `:host` is limited to layout (`display` and sizing, see [host layout rules](01_component-css.md#host-layout-rules)) and all visual styling lives on `.swc-Badge`.

📖 See: *Component CSS Style Guide → [Rule order](01_component-css.md#rule-order)*

### Exception: styles that must target the host element directly

Three categories of styles may legitimately live on `:host`, each for a distinct reason:

1. **UA style resets** — the browser applies default styles directly to the host element (for example, the native popover stylesheet). Those cannot be overridden from an inner class and must be reset on `:host`.
2. **Entry/exit transitions** — `opacity`, `transition-*`, and `transition-behavior: allow-discrete` must be on `:host` when the host element is itself the transition target (for instance, when `@starting-style` or `overlay` applies to the host rather than a descendant).
3. **Positioning surface** — `position: absolute`, `inset: auto`, and dimension constraints belong on `:host` when an external controller (such as a placement controller) writes coordinates directly to the host element.

📖 See: *Component CSS Style Guide → [When to use `:host`](01_component-css.md#when-to-use-host)*


## 2. Preserving `--mod-*` as an Extra Indirection Layer

_Enforced by [`swc/no-spectrum-css-artifacts`](../03_linting-tools.md#stylelint-rules-for-gen2-css)._

This anti-pattern reflects one of the most common and subtle migration mistakes.

### ❌ Anti-Pattern

Preserving Spectrum-era `--mod-*` fallback chains, or introducing an SWC equivalent:

```css
min-block-size: var(--mod-badge-height, var(--swc-badge-height));
border-radius: var(--mod-badge-corner-radius, var(--swc-badge-corner-radius));
background: var(--mod-badge-background-color-default, var(--swc-badge-background-color-default));
```

or:

```css
min-block-size: var(--swc-mod-badge-height, token("component-height-100"));
```

### Why This Happens

- `--mod-*` functioned as a lightweight override hook in Spectrum CSS
- It allowed customization without modifying base rules
- Preserving the pattern can feel safer during migration

### Why This Is a Problem

- `--mod-*` adds an unnecessary **layer of indirection**
- Long fallback chains are harder to reason about and override
- It obscures which values are **intentionally exposed** by the component
- It conflicts with SWC’s model of **explicit component-level customization**

### ✅ Correct Approach

- Remove `--mod-*` entirely
- Collapse the fallback chain into a single component custom property
- Decide whether the property should be:
  - **exposed** (`--swc-*`)
  - or **internal** (`--_swc-*`)
- Reference design tokens directly via `token()`

```css
.swc-Badge {
  min-block-size: var(--swc-badge-height, token("component-height-100"));
  border-radius: var(
    --swc-badge-corner-radius,
    token("corner-radius-medium-size-medium")
  );
  background: var(
    --swc-badge-background-color,
    token("neutral-subdued-background-color-default")
  );
}
```

🔎 **Badge reference:**  
See the Badge migration where all `--mod-* → spectrum → property` chains are collapsed into intentional `--swc-badge-*` properties.

📖 See: *Custom Properties Style Guide → [Component custom property exposure](02_custom-properties.md#component-custom-property-exposure)*


## 3. Excess Variant Classes in `render()`

### ❌ Anti-Pattern

This is an anti-pattern when the class is _not_ being used in the actual component stylesheet.

```js
classMap({
  [`spectrum-Badge--size${this.size?.toUpperCase()}`]:
    typeof this.size !== 'undefined',
})
```

### Why This Happens

- Legacy Spectrum class-based patterns
- Uncertainty about expressing variants via attributes

### Why This Is a Problem

- Duplicates logic already expressed by attributes
- Extranneous when class not actually being used as a style hook

### ✅ Correct Approach

```css
:host([size="l"]) {
  --swc-badge-height: token("component-height-200");
}
```

🔎 **Badge reference:**  
Badge size, variant, subtle, and outline states are all expressed via `:host()` selectors and custom property updates.

📖 See: *Component CSS Style Guide → [Variant implementation patterns](01_component-css.md#variant-implementation-patterns)*

## 4. Increasing Selector Specificity to Force Overrides

### ❌ Anti-Pattern

```css
/* Multiple compounded classes = (0,3,0) */
.swc-Badge.swc-Badge--large.swc-Badge--primary {
  padding: 16px;
}

/* Or stacking to "win" a conflict */
.swc-StatusLight.swc-StatusLight--yellow.swc-StatusLight--sizeL {
  font-size: 20px;
}
```

### Why This Happens

- Conflicting migrated rules
- Attempting to preserve visual parity through selector escalation
- Copying patterns from other codebases that use high specificity

### Why This Is a Problem

- Breaks the `(0,1,0)` specificity target
- Makes overrides brittle (e.g. disabled state needs even higher specificity)
- Hides ordering or layering issues that should be fixed instead

### ✅ Correct Approach

- Fix rule order first
- Use `:where()` for compounding selectors
- Introduce cascade layers only when necessary

```css
/* Before: (0,2,0) */
.swc-Divider--staticWhite.swc-Divider--sizeL {
  --swc-divider-background-color: token("transparent-static-white-900");
}

/* After: (0,1,0) - rule order determines winner */
.swc-Divider--staticWhite:where(.swc-Divider--sizeL) {
  --swc-divider-background-color: token("transparent-static-white-900");
}
```

🔎 **Badge reference:**  
[badge.css](../../../gen2/packages/swc/components/badge/badge.css) uses `.swc-Badge--subtle:where(.swc-Badge--gray)` for compounded variants. [Divider](../../../gen2/packages/swc/components/divider/divider.css) uses the same pattern for static color + size.

📖 See: *Component CSS Style Guide → [Managing Specificity](01_component-css.md#managing-specificity)*

## 5. Using `:where()` Inside `:host()` for Custom Property Updates

### ❌ Anti-Pattern

```css
:host(:where([size="l"][variant="primary"])) {
  --swc-badge-height: 40px;
}
```

### Why This Happens

- Over-application of `:where()` as a universal fix
- Assuming specificity decides which custom property value wins

### Why This Is a Problem

- A `:host()` rule usually competes with rules on internal elements, and there the nearer element wins by inheritance, whatever the specificity
- `:where()` adds complexity without changing that result

### ✅ Correct Approach

```css
:host([size="l"][variant="primary"]) {
  --swc-badge-height: token("component-height-200");
}
```

🔎 **Badge reference:**  
Badge safely compounds attributes within `:host()` when updating custom properties only.

### Exception: two `:host()` rules set the same property

When two `:host()` rules set the same property, specificity decides between them, as for any two rules on the same element. Use `:where()` there to keep a later state rule winning by order. In Menu Item, the `:where()` keeps the pressed state, which comes later, ahead of keyboard focus:

```css
:host(:focus-visible:not([disabled]):where(:not([pointer-focus]))) {
  --swc-menu-item-label-color: token("neutral-content-color-key-focus");
}

:host(:active:not([disabled])) {
  --swc-menu-item-label-color: token("neutral-content-color-down");
}
```

📖 See: *Component CSS Style Guide → [Shadow DOM specificity and custom property inheritance](01_component-css.md#shadow-dom-specificity-and-custom-property-inheritance)*

## 6. Exposing Too Many Custom Properties “Just in Case”

### ❌ Anti-Pattern

```css
--swc-badge-border-radius
--swc-badge-gap
--swc-badge-icon-offset
```

### Why This Happens

- Desire to future-proof
- Legacy expectations of deep customization

### Why This Is a Problem

- Bloats the public API
- Makes refactors harder
- Encourages unsupported overrides

### ✅ Correct Approach

- Expose only what the component itself needs based on its own variant, state, or size requirements
- Keep mechanical and derived values private
- Exception: expose properties required for nested component relationships or shared utility styling

🔎 **Badge reference:**  
Badge exposes a minimal, intentional surface and uses `_swc-*` properties for derived calculations.

📖 See: *Custom Properties Style Guide → [Private properties](02_custom-properties.md#private-properties)*

## 7. Treating Forced-Colors as a Variant

### ❌ Anti-Pattern

```css
.swc-Badge {
  border-color: 
    var(--high-contrast-badge-border-color, var(--swc-badge-border-color, token("badge-border-color")));
}
```

### Why This Happens

- Treating accessibility as a customization hook

### Why This Is a Problem

- Forced-colors must override consumer styles
- Accessibility takes precedence over customization

### ✅ Correct Approach

- re-use existing component custom property to apply overrides
- properly order forced-colors at the end of the stylesheet
- attach to internal class-based selectors

```css
@media (forced-colors: active) {
  .swc-Badge {
    --swc-badge-border-color: CanvasText;
  }
}
```

🔎 **Status Light reference:**  
[status-light.css](../../../gen2/packages/swc/components/status-light/status-light.css) overrides `--swc-status-light-content-color` and adds a border to the dot pseudo-element so it stays visible in high-contrast mode.

📖 See: *Component CSS Style Guide → [Forced colors requirements](01_component-css.md#forced-colors-requirements)*


## 8. Leaving Spectrum-Era Classes After Migration

_Partly enforced by [`swc/no-spectrum-css-artifacts`](../03_linting-tools.md#stylelint-rules-for-gen2-css)._

### ❌ Anti-Pattern

```html
<div class="swc-Badge spectrum-Badge spectrum-Badge--sizeL">
```

### Why This Happens

- Incremental migration
- Hesitation to remove legacy code

### Why This Is a Problem

- Leaves dead code in `render()`
- Obscures whether migration is complete
- Encourages regression

### ✅ Correct Approach

- Remove Spectrum-era classes once CSS migration is complete
- Treat this as a **validation step**, not cleanup

🔎 **Badge reference:**  
After migration, Badge relies solely on `.swc-Badge` and attributes.

📖 See: *Spectrum CSS to SWC Migration → [Validation step: removing legacy classes](04_spectrum-swc-migration.md#5-validation-step-removing-legacy-classes)*

## Before/after refactoring examples

### Visual styles on `:host` → base class

| Before                                      | After                                                                                |
| ------------------------------------------- | ------------------------------------------------------------------------------------ |
| `:host { padding: 8px; background: blue; }` | `:host { display: inline-block; }` + `.swc-Badge { padding: ...; background: ...; }` |

### Specificity escalation → `:where()`

| Before                                   | After                                            |
| ---------------------------------------- | ------------------------------------------------ |
| `.swc-Badge--subtle.swc-Badge--gray { }` | `.swc-Badge--subtle:where(.swc-Badge--gray) { }` |

### Size classes in render → `:host([size])`

| Before                                    | After                                                                  |
| ----------------------------------------- | ---------------------------------------------------------------------- |
| `class="swc-Badge spectrum-Badge--sizeL"` | `class="swc-Badge"` + `:host([size="l"]) { --swc-badge-height: ...; }` |

### `--mod-*` chain → single property

| Before                                                  | After                                                    |
| ------------------------------------------------------- | -------------------------------------------------------- |
| `var(--mod-badge-height, var(--spectrum-badge-height))` | `var(--swc-badge-height, token("component-height-100"))` |

## 9. Nesting compound pseudo-classes on `:host()` via CSS nesting

_Enforced by [`swc/no-nested-host-pseudo`](../03_linting-tools.md#stylelint-rules-for-gen2-css)._

### ❌ Anti-Pattern

```css
/* Intends to target the host in RTL when placement="start" is open */
:host([placement="start"]:popover-open) {
  transform: translateX(calc(-1 * var(--_swc-component-animation-distance)));

  &:dir(rtl) {
    transform: translateX(var(--_swc-component-animation-distance));
  }
}
```

### Why This Happens

CSS nesting with `&` replaces `&` with the parent selector. Inside a `:host([...])` rule, `&:dir(rtl)` expands to `:host([...]):dir(rtl)` — a pseudo-class chained after the `:host()` function. This looks syntactically correct, but browsers do not support compound selectors appended outside of the `:host()` argument.

### Why This Is a Problem

- The rule silently fails: the `:dir()` override never applies
- No lint or parse error is produced, making it hard to detect
- Properties meant for RTL layout apply in all directions

### ✅ Correct Approach

Move all conditions inside the `:host()` argument as a compound selector:

```css
:host([placement="start"]:popover-open) {
  transform: translateX(calc(-1 * var(--_swc-component-animation-distance)));
}

:host(:dir(rtl)[placement="start"]:popover-open) {
  transform: translateX(var(--_swc-component-animation-distance));
}
```

#### Exception: descendants are fine

This restriction only applies when `:host()` is the outermost element being targeted. When nesting targets a **descendant** of the host, expanding `&:dir(rtl)` applies `:dir()` to the inner element — which is valid:

```css
/* ✅ Fine: :dir(rtl) targets .swc-Component-tip, not :host() */
:host([placement="end"]) .swc-Component-tip {
  transform: rotate(45deg);

  &:dir(rtl) {
    transform: rotate(-135deg);
  }
}
```

#### Migration note: `:dir()` in RTL-aware components

`:dir()` is the most common pseudo-class where this issue surfaces during migrations because RTL overrides are nearly always added after a component's base styles are written. When adding `:dir()` to any `:host`-level rule during migration, always write it as a separate `:host(:dir(rtl)[...])` rule rather than a nested `&:dir(rtl)`.

## 10. Size-Specific Custom Properties

_Enforced by [`swc/no-size-suffixed-property`](../03_linting-tools.md#stylelint-rules-for-gen2-css)._

### ❌ Anti-Pattern

```css
:host([size="compact"]) {
  --_swc-accordion-compact-padding-top: token("spacing-100");
}
```

### Why This Happens

- Attempting to keep size-specific values "private" while still referencing them in variant rules
- Mapping one custom property per size variant for clarity

### Why This Is a Problem

- A custom property defined on `:host([size="compact"])` is part of the component's external style surface — the `--_swc-*` prefix does not make it inaccessible from outside the shadow root
- Every size requires its own named property, bloating the API surface
- Consumers cannot override a single "padding-top" concept; they must know and target every size-specific property name

### ✅ Correct Approach

Expose a single property on the base and override it per size selector:

```css
.swc-Accordion {
  padding-block-start: var(--swc-accordion-padding-top, token("spacing-200"));
}

:host([size="compact"]) {
  --swc-accordion-padding-top: token("spacing-100");
}

:host([size="spacious"]) {
  --swc-accordion-padding-top: token("spacing-300");
}
```

Consumers targeting a specific size can still override via attribute selectors on the host:

```css
swc-accordion[size="compact"] {
  --swc-accordion-padding-top: var(--my-compact-spacing);
}
```

📖 See: *Custom Properties Style Guide → [Component custom property exposure](02_custom-properties.md#component-custom-property-exposure)*

## 11. Suppressing focus outlines with `:focus { outline: none }`

_Enforced by [`swc/no-focus-outline-removal`](../03_linting-tools.md#stylelint-rules-for-gen2-css)._

### ❌ Anti-Pattern

```css
.swc-Component-header:focus {
  outline: none;
}
```

### Why This Happens

- Carried over from 1st-gen Spectrum CSS, which managed focus rings through its own system

### Why This Is a Problem

- Removes the focus indicator for keyboard users — an accessibility violation (WCAG 2.4.7)
- The component already has a `:focus-visible` rule; the `:focus` suppression just interferes with it

### ✅ Correct Approach

- Remove the rule entirely. `:focus-visible` already handles when to show the ring; no explicit suppression is needed.

### Exception: the host is focused but the ring is drawn inside

When the host itself takes focus (for example, it carries the role through `ElementInternals` and a `tabindex`) and the ring is drawn on an internal element, reset the browser's outline on the host. Draw the replacement ring in the same `:focus-visible` state, so there is always exactly one ring:

```css
:host(:focus-visible) {
  outline: none;
}

:host(:focus-visible) .swc-Radio-button {
  outline: token("focus-indicator-thickness") solid token("focus-indicator-color");
  outline-offset: token("focus-ring-gap");
}
```

Menu Item, Radio, and Conversation Turn use this pattern. Never reset an outline without drawing a replacement in the same state.

## 12. Block padding on text-based components

### ❌ Anti-Pattern

```css
.swc-StatusLight {
  min-block-size: var(--swc-status-light-height, token("component-height-100"));
  padding-block: token("base-padding-horizontal-medium");
}
```

### Why This Happens

- Spectrum 1 components used `component-height-*` and related spacing tokens to give components a minimum block size regardless of whether it had a visible box
- Migrating from Spectrum CSS preserves those `padding-block` and `min-block-size` rules by default

### Why This Is a Problem

Spectrum 2 removes block padding from components that have no visible bounding box (no background color, no border). For these components, the block dimension must come entirely from `font-size` and `line-height`. Adding `padding-block` or `min-block-size` makes the component taller than its text metrics, misaligning it relative to adjacent elements and breaking the layout intent of the design spec. Removal also places layout alignment ownership in the hands of consumers or parent components, enabling use of `gap` and/or display alignment properties.

Components in this category include:

- **Status light** — dot + label, no visible box
- **Checkbox** — control + label, no visible box
- **Radio** — control + label, no visible box
- **Field label** — plain label text, no box

### ✅ Correct Approach

Remove `min-block-size` and `padding-block` entirely. Let `font-size` and `line-height` determine the block dimension.

```css
.swc-StatusLight {
  font-size: var(--swc-status-light-font-size, token("font-size-100"));
  line-height: var(--_swc-status-light-line-height, token("line-height-font-size-100"));
  /* no min-block-size, no padding-block */
}
```

The quick test: if the component has no background color and no border on its outer box, its block height must come from line metrics only.

During migration, this removal may affect alignment of accessories (ex. status light dot, checkbox input). A line-height based alignment strategy may be an appropriate replacement, as used for status light.

🔎 **Status light reference:**
[status-light.css](../../../gen2/packages/swc/components/status-light/status-light.css) sets only `font-size` and `line-height` per size; `min-block-size` and `padding-block` are absent.

## 13. Missing `box-sizing` on Sized `::slotted()` Rules

_Enforced by [`swc/slotted-box-sizing`](../03_linting-tools.md#stylelint-rules-for-gen2-css)._

### ❌ Anti-Pattern

```css
* {
  box-sizing: border-box;
}

::slotted([slot="preview"]) {
  inline-size: 100%;
  aspect-ratio: 3 / 2;
}
```

### Why This Happens

The component's own `* { box-sizing: border-box; }` reset (see [Rule Order, item 3](01_component-css.md#rule-order)) looks like it covers every element rendered by the component, including slotted content. It's easy to assume `::slotted()` rules inherit that reset for free.

### Why This Is a Problem

A universal selector written inside a shadow-scoped stylesheet only matches elements inside that shadow tree. Slotted content is authored in the consumer's light DOM; the `*` reset never reaches it. Any `::slotted()` rule that assigns a real dimensional constraint (`inline-size`, `block-size`, `width`, `height`, `aspect-ratio`, or a `max-inline-size`/`max-block-size`/`max-width`/`max-height` cap) is sized against whatever `box-sizing` the consumer's element happens to have, which defaults to `content-box`. If that element also has its own `padding` or `border` (from consumer styles, a UA stylesheet, or another library), the rendered box grows past the constraint the component intended, breaking layout, aspect ratio, or grid placement.

This does not apply to `min-inline-size`/`min-block-size`-only rules (a floor, not a rendered box) or to keyword sizes like `inline-size: fit-content` (self-sizing regardless of box model).

### ✅ Correct Approach

Add `box-sizing: border-box` directly to every `::slotted()` rule that sets one of the dimensional properties above, even though the component already has a `*` reset elsewhere.

```css
::slotted([slot="preview"]) {
  box-sizing: border-box;
  inline-size: 100%;
  aspect-ratio: 3 / 2;
}
```

🔎 **Reference implementations:** [card.css](../../../gen2/packages/swc/components/card/card.css) and [card-template.css](../../../gen2/packages/swc/stylesheets/_lit-styles/card-template.css) both declare `box-sizing: border-box` on their sized `::slotted()` rules.

## 14. Styling the `slot` Element

_Enforced by [`swc/no-slot-styles`](../03_linting-tools.md#stylelint-rules-for-gen2-css)._

### ❌ Anti-Pattern

```css
.swc-MenuItem-content {
  display: grid;
  grid-template-areas: "visual label secondary";
}

slot[name="visual"] {
  display: block;
  grid-area: visual;
}

slot[name="heading"] {
  font-size: token("font-size-300");
}
```

### Why This Happens

The `slot` is the element in the template, so it looks like the natural place for layout or text styles. Spectrum CSS has no slots, so its rules for parts like `.spectrum-Menu-itemIcon` get mapped onto the nearest element in the shadow tree. Text styles on a `slot` also inherit into bare text nodes, which `::slotted()` can't select.

### Why This Is a Problem

A `slot` defaults to `display: contents`: it creates no box, and whatever is assigned to it takes part in the parent's layout directly. Styling it makes its behavior depend on which properties are set:

- A box-producing `display` (`block`, `flex`, `grid`, and so on) makes the slot a real box that exists whether or not anything is assigned. An empty slot then still takes a grid cell, adds a gap, or affects alignment, which is hard to notice in stories that fill every slot.
- Box properties such as `margin`, `padding`, or `grid-area` do nothing while the slot is `display: contents`, so the rule looks like it works until someone changes `display`.
- Inherited properties do apply, so the same rule mixes working and inert declarations.

Readers can't tell which of these a given `slot` rule relies on.

### ✅ Correct Approach

Never style a `slot` directly. Use one of these instead:

- **`::slotted()`** for the assigned elements. With the slot generating no box, the slotted element is the grid or flex item:

  ```css
  ::slotted([slot="visual"]) {
    grid-area: visual;
  }
  ```

  Select by the assigned element's own `slot` attribute, `::slotted([slot="visual"])`, rather than going through the slot, `slot[name="visual"]::slotted(*)`. Only elements with that `slot` value can be assigned to the slot, so both match the same elements, and the shorter form doesn't involve the `slot` element at all.

- **A wrapper element** around the slot when you need a box (a flex or grid container for several slotted items) or text styles that must reach bare text nodes. Render the wrapper only when the slot has content, or make sure an empty wrapper takes no space:

  ```html
  <div class="swc-IllustratedMessage-heading">
    <slot name="heading"></slot>
  </div>
  ```

  ```css
  .swc-IllustratedMessage-heading {
    font-size: token("font-size-300");
  }
  ```

To hide a slot, use the `hidden` attribute in the template; no CSS is needed.

## Final Reminder

If you find yourself:

- adding more classes,
- increasing selector specificity,
- or preserving Spectrum-era indirection—

**pause and re-evaluate using the SWC styling model.**

The Badge migration demonstrates the intended end state:  
explicit customization, reduced indirection, and CSS that works with layout models instead of against them.
