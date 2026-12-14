<!-- Generated breadcrumbs - DO NOT EDIT -->

[CONTRIBUTOR-DOCS](../../README.md) / [Style guide](../README.md) / [gen2 CSS](README.md) / Component CSS PR Checklist

<!-- Document title (editable) -->

# Component CSS PR Checklist

<!-- Generated TOC - DO NOT EDIT -->

<details open>
<summary><strong>In this doc</strong></summary>

- [Structure & Order](#structure--order)
- [Layout & Tokens](#layout--tokens)
- [Host layout](#host-layout)
- [Specificity](#specificity)
- [Variants & States](#variants--states)
- [Cascade Layers (if used)](#cascade-layers-if-used)
- [Custom properties](#custom-properties)
- [High-Contrast](#high-contrast)

</details>

<!-- Document content (editable) -->

Use this checklist when opening or reviewing a PR.

## Structure & Order

- [ ]  Styles follow the documented rule order
- [ ]  `:host` is used only for layout participation and defensive styles
- [ ]  Visual styling lives on `.swc-ComponentName` or internal elements
- [ ]  `@media (forced-colors: active)` (if present) is last in the file
- [ ]  Components that transition or animate have a `prefers-reduced-motion` block (see [Reduced motion](01_component-css.md#reduced-motion))
- [ ]  Section banners use the single-line form, or the multi-line form only when a rationale is needed

## Layout & Tokens

- [ ]  Visual values come from design tokens and are applied via `token()`
- [ ]  Non-tokenized values are limited to allowed properties (layout, alignment)
- [ ]  Layout primitives (`gap`, alignment, min/max sizes) are preferred over margins/padding hacks
- [ ]  Padding values are defensive, not layout-driven, where possible
- [ ]  `::slotted()` rules that set `inline-size`, `block-size`, `width`, `height`, `aspect-ratio`, or a `max-*` size cap also declare `box-sizing: border-box` explicitly (the component's `* { box-sizing: border-box; }` reset does not reach light DOM slotted content)
- [ ]  No rule targets a `slot` element; styles use `::slotted()` or a wrapper element (see [anti-pattern 14](05_anti-patterns.md#14-styling-the-slot-element))

## Host layout

- [ ]  `:host` display, sizing, and alignment follow the [host layout rules](01_component-css.md#host-layout-rules)
- [ ]  A `LayoutContexts` VRT covers the component, or the component is documented as out of scope (see [layout contexts](../04_testing/04_visual-regresssion-testing.md#layout-contexts))

## Specificity

- [ ]  Selector specificity is ≤ `(0,1,0)` in normal cases
- [ ]  Compounded selectors use `:where()`
- [ ]  Any necessary specificity bump is minimal and justified
- [ ]  Overrides rely on rule order or layers before increasing specificity
- [ ]  `!important` is used only for resets on slotted content (see [`!important` on slotted content](01_component-css.md#important-on-slotted-content))

## Variants & States

- [ ]  Variants that should expose custom properties use `:host([variant="..."])`
- [ ]  Variants that should *not* expose custom properties use class modifiers
- [ ]  States are attached to `:host` unless the state is internal by design

## Cascade Layers (if used)

- [ ]  All styles are inside layers (no unlayered rules)
- [ ]  Standard layer order is used exactly
- [ ]  Unused layers are still declared
- [ ]  Nested layers are rare and justified

## Custom properties

- [ ]  Private `--_swc-*` properties are declared on the internal wrapper (`.swc-ComponentName`), not on `:host` or `:host()`
- [ ]  Private properties are reused, combined, or read in `calc()`; a single value read once is used directly
- [ ]  Exposed `--swc-*` properties are only those the component itself overrides per variant, state, or size — not added for consumer convenience (exceptions: nested component relationships and shared utility properties)
- [ ]  Size variants use a single exposed property overridden per size selector — no size-specific custom properties
- [ ]  Component API attribute rules (size, variant, fill-style) override a custom property rather than redefining the CSS property directly
- [ ]  Properties that change across interactive states (`:hover`, `:focus-visible`, `:active`, disabled), on the host or an internal element, use state-specific custom properties (`-default`, `-hover`, `-focus`, `-down`), overridden as a set from `:host([variant])` and `:host([static-color])`
- [ ]  Custom property names use full property words: `padding` not `pad`, `background` not `bg`

## High-Contrast

- [ ]  Forced-colors styles are only added when necessary
- [ ]  Forced-colors rules use internal selectors, not `:host`, and set values directly or through existing custom properties (no new properties for forced colors)
- [ ]  Critical component parts and states remain visible in high-contrast mode
