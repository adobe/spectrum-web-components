<!-- Generated breadcrumbs - DO NOT EDIT -->

[CONTRIBUTOR-DOCS](../../README.md) / [Style guide](../README.md) / [gen2 CSS](README.md) / Custom Properties

<!-- Document title (editable) -->

# Custom Properties

<!-- Generated TOC - DO NOT EDIT -->

<details open>
<summary><strong>In this doc</strong></summary>

- [Naming Conventions](#naming-conventions)
- [Private Properties](#private-properties)
    - [Reusing private properties](#reusing-private-properties)
    - [Sharing context with slotted children](#sharing-context-with-slotted-children)
- [Component Custom Property Exposure](#component-custom-property-exposure)
    - [Internal vs. Exposed vs. Static](#internal-vs-exposed-vs-static)
    - [Deciding What to Expose](#deciding-what-to-expose)
    - [Exclusions for Custom Property Overrides](#exclusions-for-custom-property-overrides)
- [Selector Conventions](#selector-conventions)
    - [Variant Selectors and Inheritance](#variant-selectors-and-inheritance)
- [Using `token()`](#using-token)
    - [Troubleshooting `token()`](#troubleshooting-token)
    - [Fixing renamed and deleted tokens](#fixing-renamed-and-deleted-tokens)
- [Documenting Exposed Properties](#documenting-exposed-properties)
- [Adding Global Tokens](#adding-global-tokens)

</details>

<!-- Document content (editable) -->

This guide explains how to manage **private, internal, and exposed custom properties** in SWC components, and how to use `token()` to reference design tokens safely.

## Naming Conventions

| Prefix           | Purpose                                  |
| ---------------- | ---------------------------------------- |
| `--_swc-*`       | Private, internal custom property        |
| `--swc-*`        | Exposed property available for overrides |
| `token("name")`  | Reference to a design token (no prefix)  |

> Private properties are “pseudo-private”: defined on nested shadow elements rather than `:host` to prevent accidental overrides.

**Use full property names** when naming custom properties: write `padding` not `pad`, `background` not `bg`, `color` not `clr`. Abbreviations obscure intent and make property names inconsistent across components.

## Private Properties

_Partly enforced by [`swc/no-private-property-on-host`](../03_linting-tools.md#stylelint-rules-for-gen2-css) and [`swc/no-single-use-private-property`](../03_linting-tools.md#stylelint-rules-for-gen2-css)._

- Used for **repeated**, **multi-value**, or **contextually updated** properties (themes and internal states that aren't part of the customization surface)
- Not for passing along one value that's read once. Use the value where it's read: `color: var(--swc-tab-text-color, token("neutral-subdued-content-color-default"))`, not a `--_swc-tab-text-color` that holds it. The exception is a value read inside `calc()`, `min()`, `max()`, or `clamp()`, where a name keeps the expression readable.
- A property that changes across states a consumer might need to restyle, such as hover or pressed colors, is exposed per state instead. See [Selector Conventions](#selector-conventions).
- Always prepended with `_` to signal internal use
- Not directly overrideable by consumers

```css
.swc-Button {
    --_swc-button-background-color: /* value */;
}
```

CSS custom properties *normally* can't actually be "private". However, due to shadow DOM encapsulation, we can (partially*) enforce them as private by defining them on a nested wrapper within the component instead of on :host.

> **Declaring `--_swc-*` properties on `:host` or `:host()` does not protect them.** Properties set on the host element are part of the component's external style surface — consumers can set them from outside the shadow root. The `--_swc-*` prefix signals internal intent only. For genuine encapsulation, declare private properties on the internal wrapper (`.swc-ComponentName`), not on `:host`.

A value that changes by size, variant, or state does not need a private default on `:host` to be overridable. Custom properties set by `:host()` rules inherit into the shadow tree, so the wrapper reads the exposed property with a token fallback, and the fallback applies only when nothing has set it:

```css
.swc-StatusLight {
  padding-block: var(--swc-status-light-padding-block, token("base-padding-vertical-medium"));
}

:host([size="s"]) {
  --swc-status-light-padding-block: token("base-padding-vertical-small");
}
```

A wrapper only blocks the inherited value if it *declares* that same property. Reading it with `var()` does not.

**Example from [Badge](../../../gen2/packages/swc/components/badge/badge.css)** — private properties for internal calculations, with exposed properties consumed inline via `var()`:

```css
.swc-Badge {
  --_swc-badge-border-width: token("border-width-200");
  --_swc-badge-padding-inline-start: var(--swc-badge-padding-inline-start, var(--swc-badge-padding-inline, token("base-padding-horizontal-medium")));
  --_swc-badge-padding-block: var(--swc-badge-padding-block, token("base-padding-vertical-medium"));

  padding-inline-start: calc(var(--_swc-badge-padding-inline-start) - var(--_swc-badge-border-width));
  padding-block: calc(var(--_swc-badge-padding-block) - var(--_swc-badge-border-width));
  background: var(--swc-badge-background-color, token("neutral-subdued-background-color-default"));
}
```

_*"partially" due to possible eventual exposure when we introduce parts_

### Reusing private properties

When a private property captures a token value, reference the private property in all subsequent expressions. Do not call `token()` again for the same value.

```css
.swc-Button {
  --_swc-button-border-width: token("border-width-200");

  /* ✅ References the private var — all derived values update together */
  padding-inline: calc(var(--swc-button-edge-to-text, ...) - var(--_swc-button-border-width));
  border-width: var(--_swc-button-border-width);
}
```

```css
.swc-Button {
  --_swc-button-border-width: token("border-width-200");

  /* ❌ Repeating token() breaks the single-source relationship */
  padding-inline: calc(var(--swc-button-edge-to-text, ...) - token("border-width-200"));
}
```

This keeps all overrides and derived calculations linked to the private property. If the definition ever changes, every downstream call updates automatically.

### Sharing context with slotted children

Sometimes a child component needs to adjust to its parent's state, such as a radio that drops its press effect when its group is read-only. Setting an attribute on each child from the parent works, but it adds the attribute to the child's public API for a purely visual effect. A container style query lets the child read the parent's state through a private custom property instead.

The parent sets a flag on the internal wrapper that contains the slot, not on `:host`, and names that wrapper as a container. The child reads the flag with a named style query:

```css
/* Parent: swc-radio-group */
.swc-RadioGroup-items {
  container-name: swc-radio-group;
}

:host([field-status="readonly"]) .swc-RadioGroup-items {
  --_swc-radio-group-is-readonly: true;
}

/* Child: swc-radio */
:host(:active) .swc-Radio-button {
  @container swc-radio-group not style(--_swc-radio-group-is-readonly: true) {
    transform: perspective(token("component-size-minimum-perspective-down")) translateZ(token("component-size-difference-down"));
  }
}
```

This works across the shadow boundary because custom properties inherit through the flattened tree: the slotted child inherits from the slot, and the slot from the wrapper. Container lookup follows the same tree.

- **Set the flag on the wrapper, not `:host`.** On the host, the flag becomes part of the parent's public style surface, which the [private properties](#private-properties) rule avoids. The wrapper reaches the slotted children just as well.
- **Name the container.** A style query without a name checks the nearest ancestor, which may be an element inside the child. The name makes it clear where the flag comes from.
- **Treat the flag as a contract between the two components.** It isn't public API, but the child depends on its name and value. Document it in both stylesheets.
- **Treat what's inside the query as the enhancement.** Browsers without style-query support skip the whole block, and a named query also matches nothing when the child isn't inside that container. Either way the child gets only the styles outside the query, so those must be an acceptable fallback.
- **Choose which state is the fallback.** A `not style(…)` query is fine when its contents are the optional part, as in the example above: browsers without support get no press effect, which is an acceptable fallback. When the flagged state must apply everywhere, use a positive query instead: keep the common styles outside it and change them inside `style(--_swc-radio-group-is-readonly: true)`.

## Component Custom Property Exposure

**Selector choice encodes API intent**: exposed properties are modified via `:host()`, while internal-only behavior is implemented with internal class selectors.

- Expose only when the component itself overrides the property based on its own variant, state, or size needs. Do not expose properties for consumer convenience alone. Exceptions: properties required for nested component relationships (e.g. a Picker passing a property down to its Menu), shared utility properties, and host-level sizes whose default a plain override would drop (see [host layout rules](01_component-css.md#host-layout-rules)).
- When a property changes across size variants, expose a **single** property (e.g. `--swc-button-padding-vertical`) and override it per size selector (`:host([size="s"])`). Do not create size-specific custom properties (e.g. `--_swc-button-padding-vertical-s`) — they become part of the external style surface and cannot be made genuinely private.
- Exposed singularly based on CSS *property type*, and no longer based on states or variants
    - This distinction directly affects which selector type is used (`:host()` vs internal class selectors). See [Variant Selectors and Inheritance](01_component-css.md#shadow-dom-specificity-and-custom-property-inheritance).
- May be exposed via inclusion in private property, or inline with CSS property
    - Include in private property if value has repeated usage throughout base (non-variant) component styles
- In migrated components, legacy `--mod-*` properties should not be preserved; instead, collapse the chain into a single component-level property.

### Internal vs. Exposed vs. Static

| Type     | Definition                | Example                       |
| -------- | ------------------------- | ----------------------------- |
| Internal | Only via `_` or `token()` | `--_swc-button-padding-block` |
| Exposed  | Allows consumer overrides | `--swc-button-font-size`      |
| Static   | Non-tokenized, fixed CSS  | `display: inline-flex`        |

Static properties are not part of the customization surface and are not expected to change across variants, states, or contexts.

```css
.swc-Button {
    /* Changes per size variant = exposed */
    font-size: var(--swc-button-font-size, token("font-size-200"));
    
    /* Changes per size variant = exposed */
    padding-block: var(--swc-button-padding-block, 
                        token("base-padding-vertical-medium"));
    
    /* Does not change = internal
       Future parts will offer ability to modify */
    min-inline-size: calc(token("aspect-ratio-600") * token("base-height-medium"));
    
    /* Non-tokenized CSS properties = static */
    display: inline-flex;
}

/* Library style for component "large" variant via :host() selector to maintain consumer override capability */
:host([size="l"]) {
    --swc-button-font-size: token("font-size-400");
    --swc-button-padding-block: token("base-padding-vertical-large");
}

/* Consumer override */
sp-button[size="l"] {
    --swc-button-font-size: var(--swc-font-size-500);
}
```

### Deciding What to Expose

Expose a property when the component itself changes it for a variant, attribute, or state. Otherwise keep it internal: write it inline with `token()`, or use a private property if the value is reused. CJK and forced-colors adjustments don't add exposure (see below and [Exclusions](#exclusions-for-custom-property-overrides)).

> For **nested component relationships**, expose only if dependent on the base library and _not_ legacy consumer customization.

**CJK adjustments don't add exposure.** When a value changes for Chinese, Japanese, or Korean text (usually `line-height`), add a `:lang(ja)`, `:lang(zh)`, `:lang(ko)` rule, but don't create a property for it.

If the property is already exposed for sizes or variants, set that exposed property in a `:host(:lang())` rule, next to the size rules. A consumer's override then still wins, the same as for sizes. Don't set it on an internal element: there it either blocks the consumer's override, or has no effect if a private property already resolved it on a parent.

```css
/* Already exposed for sizes: set it on the host, like the size rules */
:host(:lang(ja)),
:host(:lang(zh)),
:host(:lang(ko)) {
  --swc-badge-line-height: token("cjk-line-height-100");
}
```

If the property isn't exposed, set the value directly on the element that uses it:

```css
.swc-Tab-label {
  line-height: token("line-height-100");

  &:lang(ja),
  &:lang(zh),
  &:lang(ko) {
    line-height: token("cjk-line-height-100");
  }
}
```

Typography utilities (for example, `--swc-heading-cjk-font-size`) are the exception: they expose CJK-specific properties as [shared utility properties](#component-custom-property-exposure).

For examples of exposed vs internal properties applied via selectors, see:
- [Selector Conventions](#selector-conventions)
- [Variant Selectors and Inheritance](01_component-css.md#shadow-dom-specificity-and-custom-property-inheritance)

### Exclusions for Custom Property Overrides

There are some exclusions as to what should be exposed for overrides:

- color properties for static white and static black variants
    - ensures intent of color contrast
- color properties when tied to non-semantic color palette variants
    - *example*: the `magenta` variant of Badge
    - consumers will be encouraged to instead add a global override to re-assign those color values instead
- certain geometric variants (e.g. fixed-edge Badge) intentionally override exposed properties, such as corner radius
- properties modified for forced-colors mode
    - ensures forced-colors related overrides take precedence over consumer overrides for base component
    - don't create a property for forced colors. Either set the value directly, or set an existing exposed property, and in both cases use an internal selector (`.swc-ComponentName`), never `:host`, so a consumer's override can't win
    - forced-colors overrides are applied at the end of the component stylesheet. See [Forced colors requirements](01_component-css.md#forced-colors-requirements).

Use internal selectors (ex. `.swc-Badge--magenta` ) to pass library overrides for these exclusions.

## Selector Conventions

_Partly enforced by [`swc/size-variant-sets-custom-properties`](../03_linting-tools.md#stylelint-rules-for-gen2-css) and [`swc/exposed-property-on-host`](../03_linting-tools.md#stylelint-rules-for-gen2-css)._

**Prefer overriding a custom property per variant rather than redefining the CSS property.** When a CSS property changes across component API attributes (size, variant, fill-style, etc.), define it once on the base using a custom property and override that custom property in `:host([variant])` selectors. Redefining the underlying CSS property in each variant rule creates duplication and obscures which values are intentionally exposed.

**Properties that change across interactive states require state-specific custom properties.** When a property changes across states such as `:hover`, `:focus-visible`, `:active`, or disabled, expose a separate custom property for each state — for example, `--swc-button-background-color-default`, `--swc-button-background-color-hover`, `--swc-button-background-color-focus`, `--swc-button-background-color-down`. This applies whether the state selector is on an internal element (`.swc-Button:hover`) or on the host (`:host(:hover) .swc-MenuItem`). Read each one in its state rule, then override the complete set from `:host([variant])` and `:host([static-color])`. Switching values with private properties instead leaves consumers no way to restyle a single state, and can't support compound overrides from `:host`.

This pattern does not apply to component API attributes — those use a single property overridden per selector, never variant-specific properties.

Exception: properties that change in a native state but never need per-variant variation (e.g. `outline` and `outline-offset` on `:focus-visible`). Define these directly on the state selector without a custom property.

Exposed properties **require** `:host()` to maintain override capability:

```css
:host([size="s"]) {
    --swc-badge-height: token("base-height-small");
}
```

Consumers can then override exposed properties based on attributes and states:

```css
swc-button[size="s"]
```

### Variant Selectors and Inheritance

Refer to the [Component CSS Style Guide](01_component-css.md#shadow-dom-specificity-and-custom-property-inheritance) for more details about variant selectors and how they are impacted by custom property inheritance.

## Using `token()`

_Partly enforced by [`swc/valid-token`](../03_linting-tools.md#stylelint-rules-for-gen2-css)._

- Provides dynamic resolution from design tokens
- Can be used as full or partial values in CSS
- Require a token name without the prefix

Use of `token()`  in CSS values such as the following:

```css
.swc-Button {
    background-color: token("accent-background-color-default");
}
```

Will be transformed at build time into valid CSS values:

```css
.swc-Button {
    background-color: var(--swc-accent-background-color-default);
}
```

More examples and further information on how `token()` retrieves and processes token data can be found in the README for `@adobe/postcss-token` (`swc/tools/postcss-token`).

### Troubleshooting `token()`

| Error | Cause | Action |
| --- | --- | --- |
| `token() not found` | Typo, prefix, deprecated, or a token with no value | Remove prefix, check spelling, consult `debug-tokens.txt` |
| `token() cannot resolve` | A light/dark token whose values aren't colors (e.g. `overlay-opacity`), or a composite token (e.g. `component-m-bold`) | Follow the error: use the `-light`/`-dark` custom properties, or the composite's parts (typography tokens have a `type-<name>` VS Code snippet) |

- Debug log: `yarn debug:tokens` (from `@adobe/swc-tokens`)
- Deprecated tokens are logged with `[DEPRECATED]`
- Stylelint's `swc/valid-token` rule reports unknown token names in component CSS, and names the replacement when a token was renamed.

### Fixing renamed and deleted tokens

Run `yarn tokens:fix` (add `--dry-run` to preview) before correcting token names by hand. It reads the `renamed` and `deleted` maps from the installed token data:

- **Renamed**: `token("old")` → `token("new")` (authoritative, no review needed)
- **Deleted with a `"0"` replacement**: `token("zero-val")` → `0` (zero-pixel spacing; don't write `token("0")`)
- **Deleted with a named replacement**: `token("old")` → `token("suggestion")` (curated; verify the meaning)
- **Deleted with no replacement**: adds a `/* TODO */` comment

Only the `/* TODO */` cases need a manual decision: drop the property, restructure, or use a specific value.

## Documenting Exposed Properties

Document every exposed `--swc-*` property with a `@cssprop` JSDoc tag on the primary SWC component class (not the core base class). Name the property and give a one-line description of what it controls, including its default token where relevant. Storybook surfaces these in the API docs panel. Don't document private `--_swc-*` properties.

```ts
/**
 * @cssprop --swc-badge-height - Block size of the badge. Defaults to the medium component height token.
 * @cssprop --swc-badge-background-color - Background fill. Defaults to the neutral subdued background token.
 */
export class Badge extends BadgeBase { … }
```

## Adding Global Tokens

Additional global tokens or token overrides may be necessary if values are unique to SWC, and not available - currently or planned - in the design token source package, `@adobe/spectrum-tokens`.

Examples of current custom global tokens include global animation transition timings and web-friendly font stacks.

Adding global tokens means that they can be accessed via `token()` and included correctly within the unified stylesheet for downstream consumer use as well.

For instructions on adding global tokens, refer to "Custom Tokens and Overrides" in the README for `@adobe/swc-tokens` (`swc/tools/swc-tokens`).
