<!-- Generated breadcrumbs - DO NOT EDIT -->

[CONTRIBUTOR-DOCS](../../README.md) / [Style guide](../README.md) / [gen2 CSS](README.md) / Component CSS

<!-- Document title (editable) -->

# Component CSS

<!-- Generated TOC - DO NOT EDIT -->

<details open>
<summary><strong>In this doc</strong></summary>

- [Contributor TL;DR](#contributor-tldr)
- [Rule Order](#rule-order)
- [CSS property ordering](#css-property-ordering)
- [Class naming patterns](#class-naming-patterns)
- [Comment conventions](#comment-conventions)
- [Selector patterns](#selector-patterns)
    - [When to use `:host`](#when-to-use-host)
    - [Host layout rules](#host-layout-rules)
    - [When to use `:host([attribute])`](#when-to-use-hostattribute)
    - [When to use classes vs attributes](#when-to-use-classes-vs-attributes)
    - [Managing specificity with `:where()`](#managing-specificity-with-where)
- [Variant implementation patterns](#variant-implementation-patterns)
- [State implementation patterns](#state-implementation-patterns)
    - [Disabled state selectors](#disabled-state-selectors)
    - [Pressed state depth](#pressed-state-depth)
- [Size variant patterns](#size-variant-patterns)
- [Modifier overrides on inner elements](#modifier-overrides-on-inner-elements)
- [Animation and transition patterns](#animation-and-transition-patterns)
    - [Reduced motion](#reduced-motion)
- [Forced colors requirements](#forced-colors-requirements)
- [Managing Specificity](#managing-specificity)
    - [`!important` on slotted content](#important-on-slotted-content)
    - [Shadow DOM Specificity and Custom Property Inheritance](#shadow-dom-specificity-and-custom-property-inheritance)
    - [Using Cascade Layers (`@layer`)](#using-cascade-layers-layer)
- [Component Specs vs. Component Styles](#component-specs-vs-component-styles)
    - [Vertical spacing tokens: `base-padding-vertical-*` vs `component-top-to-text-*`](#vertical-spacing-tokens-base-padding-vertical--vs-component-top-to-text-)
- [Color Themes](#color-themes)
    - [Modifying Non-Color Properties](#modifying-non-color-properties)
- [Closing Note for Contributors](#closing-note-for-contributors)

</details>

<!-- Document content (editable) -->

The following are high-level guidelines for the CSS creation for components.

> **Scope:** This guide covers CSS authored inside web component packages — styles composed into `static styles` arrays and rendered inside shadow DOM. For CSS that lives outside components (app-level setup, global element styles, component replacements such as `typography.css`, and shared Lit CSS fragments) see [Non-component stylesheets](07_stylesheets.md).

## Contributor TL;DR

> For examples of all of these rules in practice, review [Badge](../../../gen2/packages/swc/components/badge/badge.css) and [Status Light](../../../gen2/packages/swc/components/status-light/status-light.css) as reference implementations, the [reference migration for Badge](04_spectrum-swc-migration.md#reference-migration-badge), and the [anti-patterns guide](05_anti-patterns.md).

- `:host` is for defining how the container participates in the global layout, not the core component styles
- Keep the host box equal to the rendered component in flex and grid parents, following the [host layout rules](#host-layout-rules)
- Follow the prescribed rule order
- Strive to keep selector specificity ≤ `\(0,1,0\)` with [explicit management](#managing-specificity)
- Use variants and custom property exposure intentionally
- Prefer CSS layout primitives when applying component specs
- Introduce cascade layers if needed as a specificity controller, using the prescribed layer order
- Forced colors styles are only included when browser defaults are not sufficient

## Rule Order

_Partly enforced by [`swc/component-rule-order`](../03_linting-tools.md#stylelint-rules-for-gen2-css)._

Follow this outline for ordering rulesets within component stylesheets. This will provide consistency across component stylesheets, as well as help mitigate common specificity issues.

1. *If applicable*: `@layer` , `@keyframes`
2. `:host`
    - Considered as a "container" for the component, and should not directly manage component styles itself. Its only concern is how the web component participates in the layout.
    - Primarily includes a `display` property to match the layout flow intent, using either `inline-block` or `block`
        - Avoid `inline` which would prevent consumers applying reasonable layout properties such as `margin`
    - May also size the host so it matches the rendered component. See [host layout rules](#host-layout-rules)
3. `* { box-sizing: border-box; }`
    - Unless there is a strong reason not to, this rule should be included in all components. Expand to pseudo-elements if in use.
    - Required if the component or its descendants set  `padding` and/or `border` to avoid the compounding effect against the element's size.
    - This `*` reset does **not** reach `::slotted()` rules: slotted content lives in the consumer's light DOM, outside the shadow tree the universal selector matches. Any `::slotted()` rule that sets `inline-size`, `block-size`, `width`, `height`, `aspect-ratio`, or a `max-*` size cap needs its own explicit `box-sizing: border-box` declaration. See [anti-pattern 13](05_anti-patterns.md#13-missing-box-sizing-on-sized-slotted-rules).
4. `:host([hidden]) { display: none; }`
    - Required when `:host` sets `display`, because an author `display` beats the user agent's `[hidden]` rule. `swc/host-hidden` checks it and adds it with `--fix`.
5. component styles
    - base class: `.swc-ComponentName`
    - subcomponents: `.swc-ComponentName-sub-component`
    - t-shirt sizes: `:host([size="s"])`
        - Uses `:host()` to maintain exposure of size-related custom properties
    - other variants
        - generally ordered from lower-specificity simple selectors to compound selectors as part of specificity management
        - `.swc-ComponentName--variant` - used for variants excluded from custom property exposure
        - `:host([variant="value"])` - used for variants that should maintain custom property exposure
    - states: `:host([aria-expanded])` , `:host(:focus-visible)` , etc.
        - states should be attached to `:host/:host()` unless the WC expresses the state on internal elements
        - include within variant styles if needed for specificity reasons
    - `::slotted()` styles
        - Never style a `slot` element directly. Use `::slotted()`, or a wrapper element when you need a box or text styles for bare text nodes. See [anti-pattern 14](05_anti-patterns.md#14-styling-the-slot-element).
    - other media queries, such as `@media (prefers-reduced-motion: reduce)` (see [Reduced motion](#reduced-motion))
    - `@media (forced-colors: active)`
        - **First ensure that the styles are actually necessary**. Do not include styles if the browser defaults achieve visibility of critical component parts and states.
        - If needed, this media query should *always* be at the end of the stylesheet to take priority over other styles.
        - Use direct internal selectors, not host selectors, to enforce the style and prevent accidental consumer overrides.

Sizes, variants, and states should primarily modify the component via updating component custom property values. Refer to the [custom properties style guide](02_custom-properties.md).

## CSS property ordering

Inside each ruleset, order properties in a consistent way. This makes stylesheets easier to scan and reduces merge conflicts. This order is **enforced by the linter** (`stylelint-order`), so you don't need to memorize it.

<details>
<summary><strong>Expected property order</strong></summary>

1. Display
2. Position
3. Flex/Grid
4. Alignment
5. Dimensions
6. Spacing
7. Typography
8. Decoration
9. Overflow
10. User interface
11. Color adjustment
12. Generated content
13. SVG
14. Effects
15. Transforms
16. Transitions/Animations

</details>

For the full list and annotated examples, see the [property order quick reference](06_property-order-quick-reference.md).

**Example from [Badge](../../../gen2/packages/swc/components/badge/badge.css)**:

```css
.swc-Badge {
  display: inline-flex;
  gap: var(--swc-badge-gap, token("base-gap-medium"));
  align-items: center;
  min-block-size: var(--swc-badge-height, token("base-height-medium"));
  padding-block: calc(/* ... */);
  padding-inline: calc(/* ... */);
  color: var(--swc-badge-label-icon-color, token("transparent-static-white-1000"));
  background: var(--swc-badge-background-color, token("neutral-subdued-background-color-default"));
  border: var(--_swc-badge-border-width) solid var(--swc-badge-border-color, transparent);
  border-radius: var(--swc-badge-corner-radius, token("corner-radius-medium-size-medium"));
  cursor: default;
}
```

## Class naming patterns

Use these patterns so class names are predictable across components.

| Pattern                        | Purpose                        | Example                                              |
| ------------------------------ | ------------------------------ | ---------------------------------------------------- |
| `.swc-ComponentName`           | Base wrapper for the component | `.swc-Badge`, `.swc-StatusLight`                     |
| `.swc-ComponentName-part`      | Subcomponent or internal part  | `.swc-Badge-label`, `.swc-Badge-icon`                |
| `.swc-ComponentName--modifier` | Variant or state modifier      | `.swc-Badge--gray`, `.swc-Badge--fixed-inline-start` |

**Why**: Consistent naming helps contributors find and update styles. The `--` suffix signals a modifier that changes the base appearance.

> **Note**: Classes are not the only way to apply variants and states — attribute selectors (e.g., `:host([variant="positive"])`) are preferred when exposing a customization surface. See [Variant implementation patterns](#variant-implementation-patterns) for guidance on when to use classes vs. attributes.

**Example from [Badge](../../../gen2/packages/swc/components/badge/badge.css)**:

```css
.swc-Badge { /* base */ }
.swc-Badge-label { /* text content */ }
.swc-Badge-icon { /* icon container */ }
.swc-Badge--fixed-inline-start { /* edge modifier */ }
.swc-Badge--gray { /* color variant */ }
```

**Example from [Status Light](../../../gen2/packages/swc/components/status-light/status-light.css)**:

```css
.swc-StatusLight { /* base */ }
.swc-StatusLight--yellow { /* color variant */ }
```

## Comment conventions

Use comments to explain non-obvious choices. Keep them short and use sentence case.

**When to comment**:

- Section banners for long stylesheets (see format below)
- Non-obvious design decisions (e.g. why a token was chosen)
- Notes about spec or behavior (e.g. `/* NOTE: accent is the default color */`)

**Style**:

- Use sentence case for inline and `/* NOTE: */` comments
- Use `/* NOTE: */` for important caveats
- Do not comment what the selector or property value already communicates

**Example from [Badge](../../../gen2/packages/swc/components/badge/badge.css)**:

```css
/* NOTE: `neutral` is the default color */

:host([variant="neutral"]) {
  --swc-badge-background-color: token("neutral-subdued-background-color-default");
}
```

**Section banner format**:

_Enforced by [`swc/section-banner`](../03_linting-tools.md#stylelint-rules-for-gen2-css)._

Use banner comments to label distinct sections in longer stylesheets. There are two forms.

By default, use a single line with a sentence-case label:

```css
/* ── Sizes ─────────────────────────────────────────── */
```

When a section needs a rationale because its purpose or constraints aren't obvious, use the multi-line form. The label is ALL CAPS, followed by at least one rationale line:

```css
/* ─────────────────────────────────────────────────────────────────────────────
   BASE TOOLTIP
   Defaulted to "top" placement (tooltip appears above trigger, tip points down ▽).
   ───────────────────────────────────────────────────────────────────────────── */
```

A multi-line banner with only a label should be the single-line form instead.

## Selector patterns

Choose the right selector based on whether you need custom property exposure and how the component expresses state.

### When to use `:host`

_Partly enforced by [`swc/no-condition-after-host`](../03_linting-tools.md#stylelint-rules-for-gen2-css)._

Use `:host` only for layout participation. Do not put visual styles here.

```css
:host {
  display: inline-block;
  inline-size: fit-content;
  block-size: fit-content;
}
```

**Why**: `:host` is part of the public styling API. Visual styles here are harder to override. See [anti-pattern #1](05_anti-patterns.md#1-leaving-visual-styles-on-host).

#### Exception: styles that must target the host element directly

Three categories of styles may legitimately live on `:host`, each for a distinct reason:

1. **UA style resets** — the browser applies default styles directly to the host element (for example, the native popover stylesheet sets `padding`, `margin`, `background`, `border`, and `color` on any `[popover]` element). Those defaults cannot be overridden from an inner class and must be reset on `:host`.
2. **Entry/exit transitions** — `opacity`, `transition-*`, and `transition-behavior: allow-discrete` must be on `:host` when the host element is itself the transition target — for instance, when `@starting-style` or `overlay` applies to the host rather than a descendant.
3. **Positioning surface** — `position: absolute`, `inset: auto`, and dimension constraints belong on `:host` when an external controller (such as a placement controller) writes coordinates directly to the host element.

```css
:host {
  /* UA reset */
  padding: 0;
  margin: 0;
  color: unset;
  background: transparent;
  border: none;
  overflow: visible;

  /* Positioning surface for placement controller */
  position: absolute;
  inset: auto;
  max-inline-size: min(100%, token("component-maximum-width"));

  /* Entry/exit transition — must be on :host for @starting-style */
  opacity: 0;
  transition-property: transform, opacity, overlay, display;
  transition-timing-function: ease-in-out;
  transition-duration: token("animation-duration-100");
  transition-behavior: allow-discrete;
}
```

All other visual styles still belong on the inner wrapper class (`.swc-ComponentName`).

### Host layout rules

The goal is a host box that matches the rendered component wherever an app places it, so a flex or grid parent can't accidentally change the component's size or position. Verify it with a [layout-context VRT](../04_testing/04_visual-regresssion-testing.md#layout-contexts).

1. **Display follows normal flow.** Use `inline-block` for components that flow with text and hug their content, and `block` for components that take their own line. In flex and grid parents the host is blockified, so this only affects normal flow. A hugging component with no text baseline opens a descender gap below itself in a block parent when it's inline-level, so a component that usually sits on its own, such as avatar, thumbnail, and progress circle, is `block` with `fit-content` on both axes. A standalone `block` also steers consumers to flex or grid when they want to control alignment and spacing, which gives them more control than text flow does. A glyph that flows with text, such as an icon, stays `inline-block`. An inline host whose content is centered on an icon box sets `vertical-align: middle` so it sits centered with the surrounding text, as badge does. A host whose content is text leaves the default baseline, as status light does, so its label lines up with the surrounding text.
2. **Prefer plain `block` or `inline-block`.** Use `flex` only when the host lays out several children, as tabs does for its tab list and panels, or when the wrapper has to shrink with the host, as asset's frame does in a narrow container. Comment the reason.
3. **Keep a block-level box directly inside the host.** An inline-level wrapper can create a line box with a descender gap that `fit-content` can't remove, and a custom property that moves its baseline, such as padding or size, can open one. Make the wrapper `display: block` or `flex`, as progress circle, avatar, badge, close button, and tab do. A block-level `div` wrapper then fills a host that a consumer grows with `flex: 1`, as status light and tab do. That is the consumer's choice (rule 8), and invisible when the wrapper paints nothing, as with status light. A wrapper that paints a box, such as badge's, opts out with `inline-size: fit-content` so a grown host doesn't stretch the box, like button. A `<button>` wrapper or one with an explicit size keeps its size.
4. **Use `fit-content` per axis so the host matches the rendered box.** `block-size` stops stretch in a flex row or grid row, and `inline-size` stops it in a flex column or grid track.

    | The component | Host sizing | Examples |
    | --- | --- | --- |
    | Hugs its content | `inline-size` and `block-size: fit-content` | button, badge, close button, thumbnail |
    | Has no intrinsic width and fills its container | `inline-size: 100%` and `block-size: fit-content`. The `100%` is what keeps a centered flex or grid cell from collapsing it | horizontal divider, progress bar, tabs, drop zone |
    | Takes its inline size from its `display` | `block-size: fit-content` only. A `block` host fills the container, so it can be wider than its content | radio group, text field, accordion, button group, action group |
    | Stretches with its row by design | No size on the stretched axis. An inner surface can fill the host | card (its surface sets `block-size: 100%`) |

    A container that relies on its children stretching opts them out with `inline-size: unset`, as the vertical action group does.
5. **The host owns the outer box and the wrapper owns visual sizing.** Put an overall size, minimum, or maximum on `:host` when a percentage-sized wrapper would otherwise resolve against it, as the progress bar and card do. Against a shrink-to-fit host that percentage is circular, so the host sizes to the content instead of the container. Keep dimensions derived from tokens or variants on the wrapper, such as a button's `min-block-size`. A host with an explicit size also sets `box-sizing: border-box`, so consumer padding or borders don't overflow the container.
6. **Expose a custom property only when a plain override can't reach it.** A consumer sets a host-level size with ordinary CSS, such as `swc-accordion { min-inline-size: 400px }`. Expose a property when the default is a protective expression that a plain override would drop, like the divider's `min(100%, …)` minimum, or when the value lives on the wrapper, like the vertical divider's `min-block-size`. See [custom property exposure](02_custom-properties.md#component-custom-property-exposure).
7. **Don't set `place-self`, `align-self`, or `justify-self` on the host.** They override the consumer's `align-items` and `justify-items`. Alignment that is part of the component's contract is the exception, and a comment should say so: the vertical divider stretches to its row, and `button[justified]` fills its row.
8. **Leave layout pressure to the consumer.** The cutline is parity with the native element the component wraps. Fix side effects of the component's own anatomy, such as a line-box gap, a percentage inside a shrink-to-fit host, or stretch beside a taller sibling. Constraints the consumer applies are theirs: `flex: 1` or `flex-shrink` on the host, narrow or content-sized grid tracks, inline margins on a host that fills its container (use padding), and a fixed container height. A small `min-inline-size` floor on the host is acceptable when the component becomes unusable under that pressure, as with radio group's `10ch`. Note consumer-facing cases in the component docs, as the [divider](../../../gen2/packages/swc/components/divider/divider.mdx) and [asset](../../../gen2/packages/swc/components/asset/asset.mdx) docs do.

### When to use `:host([attribute])`

Use `:host([attribute])` when the variant or state should expose custom properties for consumer overrides. See [variant implementation patterns](#variant-implementation-patterns) and [size variant patterns](#size-variant-patterns) for detailed examples.

**Why**: Consumers can override via `swc-badge[size="s"]` or `swc-badge[variant="negative"]`. Custom properties set on `:host` flow down to internal elements.

### When to use classes vs attributes

See [variant implementation patterns](#variant-implementation-patterns) for the full decision table. In short:

- `:host([attribute])` — consumer-settable attributes that should expose a customization surface (size, variant, disabled, pending)
- `.swc-ComponentName--modifier` — implementation details not meant for consumer override, and any state *derived* from slot content or internal logic rather than set by the consumer

Derived states are a key case to get right. If a visual mode is fully determinable from slot composition (e.g. icon present + no label text → icon-only layout), do not create a consumer-settable attribute for it. Compute it in the component class and apply it as a class modifier via `classMap`. This keeps the attribute API honest: every attribute on the host element is something a consumer intentionally set.

```typescript
// ✅ Derived state applied via classMap — not a consumer attribute
class=${classMap({
  'swc-Button': true,
  'swc-Button--iconOnly': this.hasIcon && !this.hasLabel,
})}
```

### Managing specificity with `:where()`

See [Managing Specificity](#managing-specificity) for full guidance. In short: wrap compounded class selectors in `:where()` to keep specificity at `(0,1,0)`.

## Variant implementation patterns

Variants change how the component looks. Use the right selector based on customization intent of [custom property exposure](02_custom-properties.md#component-custom-property-exposure).

| Variant type       | Selector                                 | Example                                       |
| ------------------ | ---------------------------------------- | --------------------------------------------- |
| Size               | `:host([size="s"])`                      | Exposes `--swc-badge-height`, etc.            |
| Semantic color     | `:host([variant="positive"])`            | Exposes `--swc-badge-background-color`        |
| Non-semantic color | `.swc-ComponentName--magenta`            | No exposure; implementation detail            |
| Static color       | `.swc-ComponentName--staticWhite`        | No exposure; ensures contrast                 |
| Geometric          | `.swc-ComponentName--fixed-inline-start` | No exposure; layout modifier                  |
| Derived state      | `.swc-ComponentName--iconOnly`           | Computed from slots; not consumer-settable    |

**Example from [Badge](../../../gen2/packages/swc/components/badge/badge.css)**:

```css
:host([variant="positive"]) {
  --swc-badge-background-color: token("positive-background-color-default");
}

.swc-Badge--magenta {
  --swc-badge-background-color: token("magenta-background-color-default");
}
```

**Sub-elements that track a variant value**: use `inherit` on the sub-element rather than repeating the override in every variant rule. Since the sub-element is a descendant, `inherit` copies the computed value from the parent.

```css
.swc-Tooltip-tip {
  background-color: inherit; /* always matches .swc-Tooltip's variant color */
}
```

## State implementation patterns

States reflect user interaction or component condition. Attach them to `:host` when the host element carries the state.

| State    | Selector                                  | Example             |
| -------- | ----------------------------------------- | ------------------- |
| Expanded | `:host([aria-expanded])`                  | Accordion, dropdown |
| Disabled | See [Disabled state selectors](#disabled-state-selectors) | Form controls |
| Focus    | `:host(:focus-visible)`                   | Keyboard focus ring |
| Invalid  | `:host([invalid])`                        | Form validation     |

**Why**: States on `:host` let consumers style `swc-badge[disabled]` or `swc-badge:focus-visible`. Conditions always go inside the `:host()` parentheses; `:host:focus-visible` never matches. If the state lives on an internal element, target that element directly.

**Prefer native pseudo-classes**: when the browser exposes a pseudo-class that maps to the same state, use it instead of the attribute selector. `:host(:popover-open)` is correct for a component using `popover="auto"`; `:host(:disabled)` is correct where the host element carries the disabled state natively. The pseudo-class reflects actual browser state rather than a synced property.

### Disabled state selectors

How a component reaches its disabled state decides the selector. Use the one that matches where the state actually lives:

| Where the state lives | Selector | Example |
| --- | --- | --- |
| A `disabled` attribute reflected on the host | `:host([disabled])` | Avatar, Tab |
| The host stays focusable and exposes `aria-disabled` | `:host([aria-disabled="true"])` | Radio |
| A form-associated host, including disabling from an ancestor `fieldset` | `:host(:state(disabled))` | Text Field |
| A native control inside the shadow root | `.swc-Component-control:disabled` | Close Button, Infield Button |

- Match the selector to the state the component sets, not to the attribute a consumer happens to write. A host that reflects `disabled` but is also disabled by a `fieldset` needs `:state(disabled)`, since the attribute isn't added in that case.
- Use one form per component where possible. When a component needs two (for example, a host attribute and its internal native button), keep them on the same rule so they can't drift.
- Disabled rules come after the other states, so they win by rule order rather than specificity.

**Interactive example from [Radio](../../../gen2/packages/swc/components/radio-group/radio.css)** — when a property changes across native states on an internal element, expose one property per state, read each on its state selector, and override the set from variants. Properties that never vary by variant, such as the focus outline, are set directly on the state selector:

```css
.swc-Radio-button {
  border: token("border-width-200") solid var(--swc-radio-border-color-default, token("neutral-content-color-default"));
}

:host([emphasized][checked]) {
  --swc-radio-border-color-default: token("accent-content-color-default");
  --swc-radio-border-color-hover: token("accent-content-color-hover");
  --swc-radio-border-color-down: token("accent-content-color-down");
  --swc-radio-border-color-focus: token("accent-content-color-key-focus");
}

:host(:hover) .swc-Radio-button {
  border-color: var(--swc-radio-border-color-hover, token("neutral-content-color-hover"));
}

:host(:active) .swc-Radio-button {
  border-color: var(--swc-radio-border-color-down, token("neutral-content-color-down"));
}

:host(:focus-visible) .swc-Radio-button {
  border-color: var(--swc-radio-border-color-focus, token("neutral-content-color-key-focus"));
  outline: token("focus-indicator-thickness") solid token("focus-indicator-color");
  outline-offset: token("focus-ring-gap");
}

:host([aria-disabled="true"]) .swc-Radio-button {
  border-color: var(--swc-radio-border-color-disabled, token("disabled-content-color"));
}
```

See [state-specific custom properties](02_custom-properties.md#selector-conventions) for the rule.

**Derived states are not on `:host`**: If a state is computed from slot content (e.g. icon-only), it is not a consumer-settable attribute and must not appear in the state table above. Express it as a class modifier on the internal element via `classMap`. See [When to use classes vs attributes](#when-to-use-classes-vs-attributes).

**`:has()` and shadow DOM**: `:has()` only sees the elements in the tree it's evaluated in, so where you put it depends on what you're checking.

- **Internal elements:** put `:has()` on the internal wrapper. `:host` can't see into its own shadow tree.

  ```css
  .swc-Component:has(.swc-Component-header:hover) {
    --_swc-component-bg: token("transparent-static-black-150");
  }
  ```

- **Slotted content:** use `:host(:has([slot="name"]))`, which checks the host's light DOM children. Chromium doesn't yet support `:has()` inside `:host()`, so repeat the rule in an `@scope` block, where `:scope` matches the host:

  ```css
  :host(:has([slot="preview"])) .swc-Card {
    --_swc-card-media-contains: preview;
  }

  /* Chromium :host(:has()) support */
  @scope {
    :scope:has([slot="preview"]) .swc-Card {
      --_swc-card-media-contains: preview;
    }
  }
  ```

  Card uses this pattern.

### Pressed state depth

Spectrum 2 controls recede slightly when pressed. Apply the transform on the element that draws the control, in its `:active` state:

```css
:host(:active) .swc-MenuItem {
  transform: perspective(var(--_swc-menu-item-min-block-size)) translateZ(token("component-size-difference-down"));
}
```

- **Perspective:** use the control's block size, so the depth looks the same at every size. For small controls that don't track a component height, such as the radio button or a checkbox box, use `token("component-size-minimum-perspective-down")`, as Spectrum CSS does.
- **Depth:** always `token("component-size-difference-down")`, applied with `translateZ()`.
- **When not to apply it:** skip the transform when the control is disabled or read-only, since it signals that the press will act.
- **Exposure:** set the transform directly in the `:active` rule. Expose it as `--swc-[component]-down-state-transform` only when the component itself overrides it, as Button and Action Button do to remove it while pending. Infield Button also exposes it, kept for compatibility.
- **Reduced motion:** the transform changes instantly, so it needs no reduced-motion override. Only its transition does (see [Reduced motion](#reduced-motion)).

## Size variant patterns

Size variants (s, m, l, xl) use `:host([size="..."])` and update custom properties. Do not add size classes to `render()`.

**Example from [Status Light](../../../gen2/packages/swc/components/status-light/status-light.css)**:

```css
:host([size="s"]) {
  --swc-status-light-padding-block: token("base-padding-vertical-small");
  --swc-status-light-top-to-dot: token("base-padding-vertical-small");
  --swc-status-light-text-to-visual: token("base-gap-small");
  --swc-status-light-height: token("base-height-small");
  --swc-status-light-dot-size: token("ui-icon-extra-small");
  --swc-status-light-font-size: token("font-size-75");
  --swc-status-light-line-height: token("line-height-font-size-75");
}
```

**Why**: Size is part of the customization surface. Consumers can override `swc-badge[size="l"] { --swc-badge-height: 48px; }`.

## Modifier overrides on inner elements

When a structural modifier needs to change inner-element spacing or positioning, set the relevant custom properties in the modifier rule rather than writing a compound selector that re-states individual properties directly.

For **derived state modifiers** (computed in the component class, not consumer-settable), use the class form:

```css
/* ❌ Compound selector re-asserts individual properties */
.swc-Button--iconOnly ::slotted([slot="icon"]) {
  margin-block-start: 0;
  margin-inline-start: 0;
}

/* ✅ Override the custom properties the element already reads */
.swc-Button--iconOnly ::slotted([slot="icon"]) {
  --swc-button-edge-to-visual: 0;
}
```

For **consumer-set state modifiers** expressed as host attributes (e.g. `pending`, `disabled`), the same principle applies using `:host([attr])`:

```css
/* ✅ Use the custom property override pattern on host attribute selectors too */
:host([pending]) .swc-Button-icon {
  --swc-button-icon-opacity: 0;
}
```

The inner element's base `calc()` expressions already consume the custom property through their `var()` chains, so resetting the variable is sufficient — no additional override rules needed.

**Why**: Layout logic stays consolidated in the base rule. Modifier states only update values; they do not restate structure. This avoids compound selectors that would need to grow in step with any future changes to the inner element's base rule.

📖 See: [Custom properties → Selector conventions](02_custom-properties.md#selector-conventions)

## Animation and transition patterns

Use `@keyframes` at the top of the file. Apply animations via custom properties or direct properties on the target element.

**Keyframes**: Define before other rules. Use a prefixed name to avoid clashes.

```css
@keyframes swc-fills-rotate {
  0% { transform: rotate(-90deg); }
  100% { transform: rotate(270deg); }
}
```

**Animation application**: Use on the element that animates. Include `will-change` only when it helps performance.

```css
.swc-ProgressCircle--indeterminate .swc-ProgressCircle-fill {
  transform-origin: center;
  animation:
    swc-fills-rotate 1s cubic-bezier(0.6, 0.1, 0.3, 0.9) infinite,
    swc-dashoffset-animation 1s cubic-bezier(0.25, 0.1, 0.25, 1.3) infinite;
  will-change: transform;
}
```

**Example from [Progress Circle](../../../gen2/packages/swc/components/progress-circle/progress-circle.css)**.

**Transitions**: Prefer design tokens for duration and easing. Use `transition` in the Transitions/Animations category of the property order.

### Reduced motion

_Enforced by [`swc/reduced-motion`](../03_linting-tools.md#stylelint-rules-for-gen2-css)._

A component with motion needs a `@media (prefers-reduced-motion: reduce)` block. Motion means:

- transitioning or animating position, size, or transforms (`transform`, `translate`, `rotate`, `scale`, `inset`, sizes, margins, padding, border widths, or `all`)
- any repeating animation, whatever it changes, since a looping color or opacity change can blink or flash
- smooth scrolling

A one-time color, opacity, shadow, or outline transition, such as a hover state, doesn't need the block. Every element that moves needs its own entry in the block, including pseudo-elements and secondary parts such as a chevron. Target the element's base class: the entry then covers its states and variants too. Place the block after the other rules and before the forced-colors query.

Reduced motion is a user preference and doesn't cover flashing. Content must never flash more than three times in one second ([WCAG 2.3.1](https://www.w3.org/WAI/WCAG22/Understanding/three-flashes-or-below-threshold.html)), whatever the setting. Check any repeating animation, especially loading and progress states, against that limit.

```css
@media (prefers-reduced-motion: reduce) {
  .swc-MenuItem {
    transition-duration: 0ms;
  }
}
```

- **Transitions:** set `transition-duration: 0ms` on each element that moves. The state still changes, just without the motion. It overrides only the timing, so it stays correct if the base rule's `transition-property` changes later.
- **Animations that show progress or activity** (an indeterminate progress bar or circle, a spinner): don't remove them, since they tell the user something is happening. Slow them down instead, for example `animation-duration: 15s` with `animation-timing-function: linear`, as Progress Circle does.
- **Decorative animations** (a glow, a shimmer): remove them with `animation: none`.
- **Smooth scrolling:** set `scroll-behavior: auto`.

## Forced colors requirements

Forced colors mode (Windows High Contrast, etc.) replaces colors with system values. Only add styles when browser defaults are not enough.

**Rules**:

1. **Check first**: Do not add forced-colors styles if the browser already makes the component visible. Semantic HTML elements (`<button>`, `<input>`, `<a>`, etc.) receive correct system colors automatically in forced-colors mode — `ButtonText`, `Highlight` on focus, `GrayText` when disabled — without any CSS override. Only non-semantic elements (e.g. a decorative `<div>` or a `<span>` using `background-color` as a visual indicator) need explicit overrides because the browser cannot infer their role.
    - **Don't restate the defaults.** Forced colors replace author colors with the browser's own system colors, so `color: CanvasText`, `border-color: CanvasText`, or `ButtonBorder` on a native button usually change nothing. Override only to keep meaning the browser can't infer, such as a disabled or pending state the browser doesn't know about, a shape drawn with `background-color`, or a background that needs to be opaque: forced colors keep a background's transparency.
2. **Place last**: Put `@media (forced-colors: active)` at the end of the stylesheet so it overrides other styles.
3. **Use internal selectors**: Target `.swc-ComponentName` or internal elements, not `:host`. This prevents accidental consumer overrides from breaking accessibility.
4. **Reuse custom properties**: Override component custom properties (e.g. `--swc-status-light-content-color`) so the rest of the stylesheet still works.

**Example from [Status Light](../../../gen2/packages/swc/components/status-light/status-light.css)**:

```css
@media (forced-colors: active) {
  .swc-StatusLight {
    --swc-status-light-content-color: CanvasText;
    forced-color-adjust: none;

    &::before {
      border: token("border-width-100") solid;
    }
  }
}
```

**Why**: The dot uses `background-color`, which is replaced in forced-colors mode. Adding a border keeps it visible. `forced-color-adjust: none` lets the component control its appearance.

**Note**: Badge does not need forced-colors overrides because its default styles remain visible. Only add them when needed.

## Managing Specificity

_Partly enforced by [`swc/compound-class-where`](../03_linting-tools.md#stylelint-rules-for-gen2-css)._

Most components are scoped enough that following the prescribed rule order will avoid specificity clashes. However, in some cases such as compounded variants or variants plus states, selectors can still start to bump up specificity.

The issue with bumping up specificity is that it makes valid overrides - such as for a `:disabled` state - more challenging.

Try to keep specificity no greater than `(0,1,0)` which means a maximum of 1 class.

```mermaid
flowchart LR
    subgraph target["Target: (0,1,0)"]
        A[".swc-Badge"]
    end

    subgraph avoid["Avoid: higher specificity"]
        B[".swc-Badge.swc-Badge--gray"]
        C[".swc-Badge .swc-Badge-label"]
    end

    subgraph fix["Fix with :where()"]
        D[".swc-Badge--subtle:where(.swc-Badge--gray)"]
    end

    target --> avoid
    avoid --> fix
```

> - Learn [how specificity is calculated](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Cascade/Specificity#how_is_specificity_calculated)
> - Test with a [specificity calculator](https://polypane.app/css-specificity-calculator/)

To keep specificity low, clauses beyond a single class can be wrapped in `:where()` which nulls the specificity of that clause to zero. Use of `:where()` is encouraged, has ample browser support, and will be expected in PR reviews for compounding class selectors.

```css
/* Before */
.swc-Divider--staticWhite.swc-Divider--sizeL

/* After */
.swc-Divider--staticWhite:where(.swc-Divider--sizeL) 
```

Reducing specificity in this way means the *order* of the rulesets takes precedence.

Occasionally, specificity bumping *is* necessary, but carefully evaluate the order of the rule first. Then, only add the most critical selectors to achieve the necessary specificity bump. Alternatively, consider cascade layers, as described next.

**Exceptions to max-specificity rule**:

- use of pseudo-classes and pseudo-elements (ex. `.spectrum-Button:hover`) are an acceptable bump to specificity, and should be applied outside of `:where()`
- compound attribute selectors in `:host()` are permissable, and most often should not use `:where()` as their computed value will be treated differently, as described next

### `!important` on slotted content

_Enforced by [`swc/important-only-on-slotted`](../03_linting-tools.md#stylelint-rules-for-gen2-css)._

Don't use `!important` to win specificity battles. The main accepted use is resetting slotted elements that the component styles itself, such as a heading slot. The other is `display: none !important` in `:host([hidden])`, when a more specific `:host(...)` rule sets `display`.

Styles from the light DOM beat `::slotted()` for normal declarations, so a consumer's global `h2 { margin: … }` overrides the component's reset. For `!important` declarations the order flips and the shadow root wins:

```css
/* NOTE: !important wins over light DOM styles on the slotted heading. A class opts out. */
::slotted([slot="heading"]:not([class])) {
  margin: 0 !important;
  font: inherit !important;
  color: inherit !important;
}
```

- Limit it to resets and to the typography the component owns for that slot.
- Add `:not([class])`, so a consumer who adds a class to the slotted element can style it themselves.
- Leave a `NOTE:` comment saying why, as Accordion Item, Illustrated Message, Tooltip, and the card template do.

### Shadow DOM Specificity and Custom Property Inheritance

When working in Shadow DOM, selector specificity does not always determine which custom property value wins.

This is because CSS custom properties are inherited, and their resolved value is determined by the nearest override in the inheritance chain, not by selector specificity alone.

As a result:

- An internal class selector that updates a custom property (e.g. `.swc-ComponentName--variant`)
- ...will override a `:host()` selector that updates the same custom property
- ...even if the `:host()` selector appears more specific

```html
<style>
    p {
      color: var(--color, blue);
    }
    
    .red {
      --color: red;
    }
    
    :host([purple]) {
      --color: purple;
    }
</style>

<p class="red">content</p>
```

Even when the host element has the [purple] attribute, the paragraph will render as red.

This happens because:

- `.red` applies the custom property directly on the element that consumes it
- `:host([purple])` applies the custom property higher in the inheritance chain
- the nearer override wins, regardless of selector specificity

In our real-world component styles, we would use a consistent selector application for these variants (based on custom property exposure intent, not visual similarity) which largely avoids clashes between these styles. And rule order should typically resolve variant vs. variant plus state compounded selectors, if applicable.

This is also why the system intentionally uses different selector types for variants:

- Variants expressed via `:host([…])` are part of the component’s **customization surface** and are expected to update custom property values.
- Variants expressed via internal classes (e.g. `.swc-ComponentName--variant`) are **implementation details** and are not intended to expose or preserve custom property overrides.

This distinction allows us to safely rely on custom property inheritance rules while keeping the public styling surface predictable.

Because of this inheritance behavior:

- It is safe to compound attribute selectors within `:host()`
- ...as long as those selectors are only modifying custom property values

In these cases, `:where()` should generally not be used inside `:host()`, since selector specificity is not the determining factor.

However:

- If you need to modify a direct CSS property (not a custom property),
- or there is no corresponding custom property available,

then the change should be made on the base component or subcomponent selector, as described in the [custom properties style guide](02_custom-properties.md).

### Using Cascade Layers (`@layer`)

> *[DRAFT] guidance - formal RFC in the works*

In more complex components that are juggling a lot of variants in coordination with states, you can introduce cascade layers. An indicator this may be the best course is extensive use of `:where()` to try to wrangle competing variant and state selectors.

The initial order layers are defined is the order they will remain, where the first listed layer has the lowest priority, and the last listed layer has the highest priority.

If you require layers, insert this rule at the top of your stylesheet.

```css
@layer swc-host, swc-component, swc-variants, swc-states, swc-slots;
```

> **Note**: Layer names are prefixed because although they are isolated and do not compound with light DOM-based layers, the prefix helps identify the correct layer source in browser dev tools.

This exact layer order should stay consistent anytime layers are introduced to maintain a more predictable implementation. Please keep each layer name as listed even if the layer isn't presently populated by the component.

Then, adjust styles into those layers, such as:

```css
@layer swc-host {
    :host {
        display: block;
    }
    
    * {
        box-sizing: border-box;
    }
}

@layer swc-component {
    .swc-Divider {
        /* ... */
    }
}
```

**Important notes about layers:**

- If you introduce layers, then *all* of the component's styles must be within a layer. This is because unlayered styles have the highest priority, and therefore beat all layered styles, which negates the benefit of introducing layers.
- Simple selectors such as `:disabled` can beat out classically higher-specificity selectors located in earlier layers. This is both useful, but also a potential foot-gun, and is the reason for the recommended layer order.
- Within a layer, specificity still matters, so in some cases you may still employ `:where()` to keep individual selector specificity reduced.
- It's possible to nest layers to further deprioritize a rule set since nested layers have *less* priority then un-nested layers.
  - Nested layers should be rare and require a clear justification; most components will never need them.
- Use of `!important` will invert the priority order to allow those styles to still take precedence, but proper use of layers should largely prevent the need for enforced importance.

## Component Specs vs. Component Styles

Component specs use design tokens to assign values to nearly all visual aspects of components.

Exempt from tokens but relevant to CSS are values for properties such as:
- `display` - intent is expressed via spec visuals, but not tokenized
- grid and flex alignment properties, ex. `align-items`
- `grid-template-` layout conditions

Often, specs will be very prescriptive about what equates to `padding` for an element. That padding may vary for scenarios such as between the top of the component to it's text label vs. from the top to an optional icon.

It is tempting to use those values as prescribed in order to match the specs. However, the `display` choice of `grid` or `flex` should be taken into account first.

For example:

- Prefer `gap` over overly prescriptive selectors that apply or remove margin
  - *Exception*: if using `grid-template-areas`, the `gap` will still exist even if the grid area is not populated, so `margin` may be more appropriate
- Prefer alignment properties in coordination with min/max sizes before overly prescribing `padding` values
  - *Example*: for Badge, there is a `min-block-size` and the specs provide different block padding values for an icon vs. a text label. By using flexbox and `align-items: center`, we only really need to set the *text-relative* block padding, which is more of a defense mechanism in case the badge label needs to wrap to prevent the text touching the component edge.
    - Badge also uses `:has()` to conditionally adjust padding when icons are present; this replaces Spectrum-era spacing rules.

The ultimate intent here is to prioritize working with the grain of CSS layout models.

### Vertical spacing tokens: `base-padding-vertical-*` vs `component-top-to-text-*`

When setting block padding on a component, choose the token family based on the design intent and which generation of Spectrum the component targets.

| Token family | Generation | Intent |
| --- | --- | --- |
| `base-padding-vertical-{size}` | S2 (gen2) | True block padding; produces visually centered text with Adobe Clean VF. Formerly `component-padding-vertical-{scale}` |
| `component-top-to-text-{scale}` / `component-bottom-to-text-{scale}` | S1 / legacy S2 | Offset values that compensated for glyph positioning in the old typeface |

The distinction exists because Adobe Clean VF improved glyph positioning within the text box. In S1 and early S2 Spectrum CSS, `component-top-to-text-*` and `component-bottom-to-text-*` were offset values applied to balance out the extra space above/below glyphs and achieve visual centering. With the improved typeface, that offset is no longer needed — `base-padding-vertical-*` represents the actual design intent.

**Rule**: Use `base-padding-vertical-*` in gen2 components. If you encounter `component-top-to-text-*`, `component-bottom-to-text-*`, or `component-padding-vertical-*` in a source file being migrated, replace them with the `base-padding-vertical-*` token at the same size (`75` → `small`, `100` → `medium`, `200` → `large`, `300` → `extra-large`) — do not carry the offset tokens forward. `yarn tokens:fix` applies this mapping automatically.

## Color Themes

Spectrum supports a light and dark theme. Any tokens that represent colors that change per theme use the CSS function `light-dark()`. Therefore, most component styles only need to reference the appropriate color token and theme changes will be handled.

### Modifying Non-Color Properties

While not currently present in the system, should a need arise to change non-color properties (ex. `border-width`), those changes should be exposed as global tokens. Global tokens that are exclusive to SWC and not foundational token data can be added in the global gen2 stylesheet, `swc.css`.

Non-color tokens that should relate to color themes should be nested within the corresponding theme classes. This example illustrates a mock token addition.

```css
:root,
.swc-theme--light {
    --swc-theme-border-width: 2px;
}

.swc-theme--dark {
    --swc-theme-border-width: 1px;
}

/* Adapts to user preference, so assign per preference query value */
.swc-theme--adaptive {
    @media (prefers-color-scheme: light) {
        --swc-theme-border-width: 2px;
    }

     @media (prefers-color-scheme: dark) {
        --swc-theme-border-width: 1px;
    }
}
```

## Closing Note for Contributors

If you feel like you’re:

- stacking selectors,
- adding `!important`,
- or fighting overrides

**pause and reconsider rule order or layers first**.

The system is designed so you rarely need more power than `(0,1,0)` and proper rule ordering.
