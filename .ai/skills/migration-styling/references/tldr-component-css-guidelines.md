# TL;DR of Component CSS Guidelines

## Reference Documents

- **Working examples:** [badge.css](../../../../gen2/packages/swc/components/badge/badge.css), [status-light.css](../../../../gen2/packages/swc/components/status-light)
- **Main rules:** [01_component-css](../../../../CONTRIBUTOR-DOCS/02_style-guide/01_css/01_component-css.md)
- **Host layout:** [host layout rules](../../../../CONTRIBUTOR-DOCS/02_style-guide/01_css/01_component-css.md#host-layout-rules)
- **Custom property decisions:** [02_custom-properties](../../../../CONTRIBUTOR-DOCS/02_style-guide/01_css/02_custom-properties.md)
- **PR self-check:** [03_component-css-pr-checklist](../../../../CONTRIBUTOR-DOCS/02_style-guide/01_css/03_component-css-pr-checklist.md)

---

## ✅ Correct Pattern

```css
:host {
  display: inline-block;
  inline-size: fit-content;
  block-size: fit-content;
}

* {
  box-sizing: border-box;
}

.swc-Badge {
  --_swc-badge-border-width: token('border-width-200');

  min-block-size: var(--swc-badge-height, token('component-height-100'));
  background: var(
    --swc-badge-background-color,
    token('accent-background-color-default')
  );
}

:host([size='s']) {
  --swc-badge-height: token('component-height-75');
}

:host([variant='positive']) {
  --swc-badge-background-color: token('positive-background-color-default');
}

.swc-Badge--magenta:where(.swc-Badge--subtle) {
  --swc-badge-background-color: token('magenta-background-color-default');
}
```

---

## ❌ Anti-Patterns

```css
/*
- visual styles are incorrectly on :host
- legacy --mod-* indirection is preserved
- hardcoded values instead of token()
- selector specificity is too high
*/
:host {
  padding: 8px;
  background: var(--mod-badge-background, var(--swc-badge-background-color));
}

.swc-Badge.swc-Badge--large.swc-Badge--primary {
  padding: 16px;
}
```

> **[Review all Anti-Patterns](../../../../CONTRIBUTOR-DOCS/02_style-guide/01_css/05_anti-patterns.md)**

---

## Rules Summary

### 1. `:host` vs Component Class

Put layout-participation styles on `:host` (`display`, `inline-size`, `min-*`/`max-*`, `position`, custom property definitions). Put visual styles on `.swc-ComponentName` or an internal part.

**Exception**: three categories of styles may legitimately live on `:host`, each for a distinct reason: UA resets when the browser applies default styles directly to the host element (for example, the native popover stylesheet); transition properties (`opacity`, `transition-*`, `transition-behavior: allow-discrete`) when the host is itself the transition target (for example, when `@starting-style` applies to the host); and positioning surface (`position: absolute`, `inset: auto`, dimension constraints) when an external controller such as a placement controller writes coordinates directly to the host element.

Two non-obvious cases to flag explicitly:

- **`padding` on `:host`** — feels like layout but is visual spacing; move it to the internal class.
- **`cursor: pointer`** — do not set it anywhere; the project relies on browser defaults.

Also check that `display: flex` or `display: grid` on `:host` is actually laying out **direct children of `:host`**, not internal children already wrapped inside a container element. Flex/grid properties (`flex: 1 1 auto`, `align-self`) only activate when their **immediate parent** is the flex/grid container — if the element is inside a wrapper div, the flex context must be on that wrapper, not on `:host`.

**`:has()` depends on what you're checking.** For internal elements, put it on the wrapper (`.swc-Component:has(...)`), since `:host` can't see its own shadow tree. For slotted content, use `:host(:has([slot="name"]))` with an `@scope` fallback for Chromium, as Card does. Conditions always go inside `:host()`. See [01_component-css#state-implementation-patterns](../../../../CONTRIBUTOR-DOCS/02_style-guide/01_css/01_component-css.md#state-implementation-patterns).

→ See [01_component-css#when-to-use-host](../../../../CONTRIBUTOR-DOCS/02_style-guide/01_css/01_component-css.md#when-to-use-host)

### 2. Stylesheet Order

Follow the prescribed stylesheet order to manage specificity and reduce selector conflicts.
→ See [01_component-css#rule-order](../../../../CONTRIBUTOR-DOCS/02_style-guide/01_css/01_component-css.md#rule-order)

### 3. Custom Properties

Use `token()` for design token values. Use `--swc-*` only for intentionally exposed override points, and `--_swc-*` for internal/private properties. Do not keep old `--mod-*` chains.

Key rules:

- **`--_swc-*` on `:host`/`:host()` is not private.** Properties on the host element are part of the external style surface — consumers can set them regardless of the prefix. Declare truly private properties on the internal wrapper (`.swc-ComponentName`), not on `:host`.
- **Expose only when the component itself overrides the property** based on its own variant, state, or size needs. Do not expose for consumer convenience. Exceptions: nested component relationships and shared utility properties.
- **No size-specific custom properties.** When a property changes per size, expose a single property (e.g. `--swc-button-padding-vertical`) and override it per size selector (`:host([size="s"])`). Do not create size-specific properties — they become publicly addressable API.
- **Prefer variant overrides over per-variant redefinition.** For component API attributes (size, variant, fill-style), set a CSS property once on the base using a custom property and override it per `:host([variant])`. Never create variant-specific custom property names.
- **Interactive states need state-specific custom properties.** When a property changes across `:hover`, `:focus-visible`, `:active`, or disabled, expose one property per state (`--swc-button-background-color-default`, `-hover`, `-focus`, `-down`), whether the state selector is on the host or an internal element. Don't switch them with private properties. Override the full set from `:host([variant])` and `:host([static-color])`. Exception: properties that never vary by variant (e.g. `outline` on `:focus-visible`) — define those directly on the state selector.
- **Use full property names** in custom property names: `padding` not `pad`, `background` not `bg`, `color` not `clr`.
- **`:host()` values reach the wrapper by inheritance.** Read an exposed property on the wrapper with `var(--swc-*, token(...))`; don't declare `--_swc-*` defaults on `:host` so size rules can override them. → [Private properties](../../../../CONTRIBUTOR-DOCS/02_style-guide/01_css/02_custom-properties.md#private-properties)
- **Interactive states:** see the worked example in [State implementation patterns](../../../../CONTRIBUTOR-DOCS/02_style-guide/01_css/01_component-css.md#state-implementation-patterns).

Every exposed `--swc-*` property must be documented with a `@cssprop` JSDoc tag on the primary component class export (the SWC layer class, not the core base). Storybook picks these up automatically and surfaces them in the API docs panel.

```ts
/**
 * @cssprop --swc-button-height - Block size of the button. Defaults to the medium component height token.
 * @cssprop --swc-button-border-radius - Corner radius. Defaults to half the component height (pill shape).
 */
export class Button extends ButtonBase { … }
```

→ See [02_custom-properties](../../../../CONTRIBUTOR-DOCS/02_style-guide/01_css/02_custom-properties.md)

### 4. Attribute Selectors vs Modifier Classes

Use `:host([size="..."])` and `:host([variant="..."])` for consumer-settable attributes that should expose a customization surface. Use `.swc-ComponentName--modifier` for:

- Implementation details that should not expose overrides (non-semantic color variants, static color, geometric modifiers)
- **Derived states** — visual modes computed from slot content or internal logic, not set by consumers (e.g. icon-only layout derived from `hasIcon && !hasLabel`). These must never appear as a host attribute; apply them via `classMap` in the template.

```typescript
// ✅ Derived state as a class modifier — not a consumer attribute
class=${classMap({ 'swc-Button': true, 'swc-Button--iconOnly': this.hasIcon && !this.hasLabel })}
```

→ See [01_component-css#when-to-use-classes-vs-attributes](../../../../CONTRIBUTOR-DOCS/02_style-guide/01_css/01_component-css.md#when-to-use-classes-vs-attributes)

### 5. Vertical spacing tokens

When migrating block padding, use `base-padding-vertical-{size}` (S2; formerly `component-padding-vertical-{scale}`). **Do not carry forward** `component-top-to-text-{scale}` or `component-bottom-to-text-{scale}` from S1/Spectrum CSS — those were offset hacks to compensate for glyph positioning in the old typeface. Adobe Clean VF corrected the glyph position, so the offsets no longer produce visually centered text in S2 components.

→ See [01_component-css#vertical-spacing-tokens](../../../../CONTRIBUTOR-DOCS/02_style-guide/01_css/01_component-css.md#vertical-spacing-tokens-base-padding-vertical--vs-component-top-to-text-)

### 6. Selector specificity

Keep selector specificity at or below `(0,1,0)`. If you need a compounded selector, use `:where()` on the extra class instead of stacking specificity. Don't use higher-specificity selectors to "win."
→ See [01_component-css#managing-specificity](../../../../CONTRIBUTOR-DOCS/02_style-guide/01_css/01_component-css.md#managing-specificity) and [05_anti-patterns](../../../../CONTRIBUTOR-DOCS/02_style-guide/01_css/05_anti-patterns.md)

### 7. Forced colors

Only add `@media (forced-colors: active)` if browser defaults are not conveying correct semantic intent, and always put it at the end of the component stylesheet. Inside it, use internal selectors (`.swc-ComponentName`), not `:host`, and set values directly or through existing custom properties; never add a property for forced colors.

Semantic HTML elements (`<button>`, `<input>`, `<a>`) get correct forced-colors treatment automatically — `ButtonText`, focus `Highlight`, disabled `GrayText` — without any CSS override. Only non-semantic elements (a decorative `<div>` or a `<span>` using `background-color` as a visual indicator) need explicit overrides. Do not carry over forced-colors rules from 1st-gen Spectrum CSS without first verifying the gen2 component uses non-semantic markup that requires them.

→ See [01_component-css#forced-colors-requirements](../../../../CONTRIBUTOR-DOCS/02_style-guide/01_css/01_component-css.md#forced-colors-requirements)

### 8. Browser API selectors

Prefer native CSS pseudo-classes over attribute selectors when one exists for the same state (`:host(:popover-open)` not `:host([open])`; `:host(:disabled)` not `:host([disabled])`). Use attribute selectors for custom attributes and ARIA states with no native pseudo-class.
→ See [01_component-css#state-implementation-patterns](../../../../CONTRIBUTOR-DOCS/02_style-guide/01_css/01_component-css.md#state-implementation-patterns)

### 9. Sub-element inheritance

When a sub-element must always match a variant-driven property on the parent, use `inherit` rather than repeating the `var()` reference in each variant rule.
→ See [01_component-css#variant-implementation-patterns](../../../../CONTRIBUTOR-DOCS/02_style-guide/01_css/01_component-css.md#variant-implementation-patterns)

### 10. Compound pseudo-classes on `:host()` via CSS nesting

CSS nesting inside a `:host([...])` rule — e.g. `&:dir(rtl)` — expands to `:host([...]):dir(rtl)`, which chains the pseudo-class **outside** the `:host()` argument. Browsers do not support this; the rule silently fails with no parse error.

```css
/* ❌ Silent failure: :dir(rtl) is outside :host() */
:host([placement='start']:popover-open) {
  &:dir(rtl) {
    transform: translateX(1rem);
  }
}

/* ✅ All conditions inside the :host() argument */
:host(:dir(rtl)[placement='start']:popover-open) {
  transform: translateX(1rem);
}
```

**Exception**: when the parent selector targets a descendant (e.g. `:host([...]) .swc-Child`), nesting `&:dir(rtl)` correctly applies `:dir()` to the inner element — that is valid and fine.

**Migration note**: `:dir()` is a common place this surfaces. Whenever you add `:dir()` to a `:host`-level rule, write a separate `:host(:dir(rtl)[...])` rule instead of nesting.
→ See [05_anti-patterns#9](../../../../CONTRIBUTOR-DOCS/02_style-guide/01_css/05_anti-patterns.md#9-nesting-compound-pseudo-classes-on-host-via-css-nesting)

### 11. `box-sizing` on sized `::slotted()` rules

The component's `* { box-sizing: border-box; }` reset only matches elements inside the shadow tree; it never reaches `::slotted()` content, which lives in the consumer's light DOM. Any `::slotted()` rule that sets `inline-size`, `block-size`, `width`, `height`, `aspect-ratio`, or a `max-*` size cap needs its own explicit `box-sizing: border-box` declaration, or the consumer's element can overflow the intended box if it carries its own `padding`/`border`. Does not apply to `min-*`-only constraints or keyword sizes like `fit-content`.

```css
::slotted([slot='preview']) {
  box-sizing: border-box;
  inline-size: 100%;
  aspect-ratio: 3 / 2;
}
```

→ See [05_anti-patterns#13](../../../../CONTRIBUTOR-DOCS/02_style-guide/01_css/05_anti-patterns.md#13-missing-box-sizing-on-sized-slotted-rules)

### 12. Never style the `slot` element

Style assigned elements with `::slotted()`. When you need a box (a flex or grid container) or text styles for bare text nodes, add a wrapper element around the slot and style that. A styled `slot` either gains a box that takes space when empty, or carries declarations that do nothing while it is `display: contents`.

→ See [05_anti-patterns#14](../../../../CONTRIBUTOR-DOCS/02_style-guide/01_css/05_anti-patterns.md#14-styling-the-slot-element)
