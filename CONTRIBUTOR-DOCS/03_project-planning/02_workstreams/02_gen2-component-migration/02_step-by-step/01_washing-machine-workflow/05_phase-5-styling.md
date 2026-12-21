<!-- Generated breadcrumbs - DO NOT EDIT -->

[CONTRIBUTOR-DOCS](../../../../../README.md) / [Project planning](../../../../README.md) / [Workstreams](../../../README.md) / [gen2 Component Migration](../../README.md) / Step By Step / [Washing machine: migrating an existing 1st-gen component to gen2](README.md) / Phase 5: Styling

<!-- Document title (editable) -->

# Phase 5: Styling

<!-- Generated TOC - DO NOT EDIT -->

<details open>
<summary><strong>In this doc</strong></summary>

- [What to do](#what-to-do)
- [What to check](#what-to-check)
- [Common problems and solutions](#common-problems-and-solutions)
- [Quality gate](#quality-gate)

</details>

<!-- Document content (editable) -->

**Goal:** Migrate CSS to gen2 structure and follow the CSS style guide. Follow the [full migration steps](../../../../../02_style-guide/01_css/04_spectrum-swc-migration.md); see also [Step 6: Migrate rendering & styles from Spectrum CSS](../06_migrate-rendering-and-styles.md) for workstream context. Requires a local **spectrum-css** checkout next to this repo: see [Workspace setup](README.md#workspace-setup).

## What to do

1. **Gather the design references**: Confirm your sibling **spectrum-css** checkout is on the `spectrum-two` branch and has the component's `index.css` (see [Workspace setup](README.md#workspace-setup)). Have the Figma or React Spectrum reference on hand; ask for it if the migration plan doesn't link one. From these, list the component's parts (slots, icons, secondary text, thumbnails), variants, and states. Each must end up styled or listed as deferred in the migration plan. Don't reconstruct styles from gen1 CSS alone.
2. **Verify or create the stories file**: Visual verification requires a stories file. If `stories/[component].stories.ts` does not exist, create it before writing CSS using the `migration-styling` skill’s Phase 5 stories template. The stories file at this phase should have Playground, Overview, Anatomy, Options, States, and CSS-visible Behaviors, with the Accessibility story left as a `// TODO` comment. Confirm the component renders in Storybook with no console errors before touching CSS.
3. **Align render template class names with CSS selectors**: Read the component’s `render()` method and note every class name emitted. The CSS you write must use those exact names; mismatches cause styles to silently not apply. gen2 subcomponent classes use a single hyphen (for example `.swc-Button-label`), not a BEM double underscore. If `render()` emits a `__` class, rename it in the template first, confirm the component still renders, then write the CSS.
4. **Follow the migration steps**: [Step 6](../06_migrate-rendering-and-styles.md) and the [full migration steps](../../../../../02_style-guide/01_css/04_spectrum-swc-migration.md). Use [03_components/](../../../../03_components/) for spectrum-two alignment. Copy S2 styles from your **spectrum-css** clone, **`spectrum-two`** branch, component `index.css` (not `dist`).
5. **Use tokens**: Replace hard-coded values with `token(...)`. Follow [component CSS](../../../../../02_style-guide/01_css/01_component-css.md) and [custom properties](../../../../../02_style-guide/01_css/02_custom-properties.md).
6. **Run stylelint**: After updating CSS, run `LINT_PATH=gen2/packages/swc/components/[component] yarn lint:styles`. Fix all errors. Besides property order and specificity, the gen2 config checks many of the style guide rules; see [Stylelint rules for gen2 CSS](../../../../../02_style-guide/03_linting-tools.md#stylelint-rules-for-gen2-css) for the list.

For templates, `render()`, icons (inline SVG), and detailed examples, see [Step 6](../06_migrate-rendering-and-styles.md) and the [full migration steps](../../../../../02_style-guide/01_css/04_spectrum-swc-migration.md).

## What to check

- [ ] Stories file exists and component renders in Storybook with no console errors.
- [ ] Class names emitted by `render()` match the selectors in the component CSS (no stale gen1 names).
- [ ] No inline styles for theme/size; use CSS and classes.
- [ ] Tokens and custom properties align with Spectrum 2.
- [ ] Follows the [full migration steps](../../../../../02_style-guide/01_css/04_spectrum-swc-migration.md).
- [ ] Adheres to the [component styling guidelines](../../../../../02_style-guide/01_css/01_component-css.md).
- [ ] **gen2 CSS passes stylelint:** No errors or warnings in the component’s `.css` file (run `LINT_PATH=gen2/packages/swc/components/[component] yarn lint:styles`).
- [ ] `yarn validate:cssprops` passes: every `--swc-*` custom property the CSS reads is documented with `@cssprop`, and every private property is set and read.

## Common problems and solutions

For troubleshooting and detailed patterns (e.g. gen1 Constructable Stylesheets vs plain `.css`, variant classes, size/density), see the [full migration steps](../../../../../02_style-guide/01_css/04_spectrum-swc-migration.md) and [component styling guidelines](../../../../../02_style-guide/01_css/01_component-css.md).

| Problem | Solution |
| -------- | ---------- |
| Styles not applied; `adoptedStylesheets` empty | Never override `createRenderRoot()` to set shadow root options; use `static override shadowRootOptions = { ...ParentClass.shadowRootOptions, delegatesFocus: true }` instead. Overriding `createRenderRoot()` without calling `super` bypasses Lit’s `adoptStyles()`, silently dropping all component CSS. |
| CSS selector targets wrong element | Class name in CSS (e.g. `.swc-Button-label`) does not match what `render()` emits. Grep the render template for the old name and update it before blaming the CSS. |
| `order/properties-order` errors | Reorder declarations to match `linters/stylelint-property-order.js` (e.g. display → position → flex → box sizing → margin → font → overflow → pointer-events → content → opacity → transition). |
| `no-descending-specificity` errors | Place lower-specificity selectors before higher-specificity ones (e.g. `:host([disabled])` before `:host([checked][disabled])`; single-attribute or single-pseudo before compound selectors). Split rule blocks if needed so order is consistent. |
| Token / `declaration-strict-value` | Replace hard-coded colors, font-size, etc. with `token("...")`. |
| `swc/valid-token` errors | The token name doesn't exist. Run `yarn tokens:fix` for renamed or deleted tokens; otherwise pick an existing token or ask. |
| `swc/no-private-property-on-host` warnings | Size, variant, and state rules set exposed `--swc-*` properties from `:host()`; the wrapper reads them with `var(--swc-*, token(...))`. Private `--_swc-*` properties belong on the wrapper. See [custom properties](../../../../../02_style-guide/01_css/02_custom-properties.md). |

## Quality gate

- [ ] Stories file exists; component renders correctly in Storybook.
- [ ] Render template class names match CSS selectors (no stale names from gen1).
- [ ] Every exposed `--swc-*` custom property has a `@cssprop` JSDoc tag on the primary SWC component class. See [documenting exposed properties](../../../../../02_style-guide/01_css/02_custom-properties.md#documenting-exposed-properties).
- [ ] Follows the [full migration steps](../../../../../02_style-guide/01_css/04_spectrum-swc-migration.md).
- [ ] Adheres to the [component styling guidelines](../../../../../02_style-guide/01_css/01_component-css.md).
- [ ] Every part, variant, and state in the Spectrum CSS source (and Figma or React Spectrum, when provided) is either styled or listed as deferred in the migration plan.
- [ ] Each item in the [Component CSS PR checklist](../../../../../02_style-guide/01_css/03_component-css-pr-checklist.md) passes.
- [ ] Stylelint passes for the component’s CSS (no gen2 CSS lint errors or warnings).
