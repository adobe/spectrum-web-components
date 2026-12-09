<!-- Generated breadcrumbs - DO NOT EDIT -->

[CONTRIBUTOR-DOCS](../../../../../README.md) / [Project planning](../../../../README.md) / [Workstreams](../../../README.md) / [gen2 Component Migration](../../README.md) / Step By Step / [Washing machine: migrating an existing 1st-gen component to gen2](README.md) / Phase 4: Accessibility

<!-- Document title (editable) -->

# Phase 4: Accessibility

<!-- Generated TOC - DO NOT EDIT -->

<details open>
<summary><strong>In this doc</strong></summary>

- [What to do](#what-to-do)
- [What to check](#what-to-check)
- [Common problems and solutions](#common-problems-and-solutions)
- [Quality gate](#quality-gate)

</details>

<!-- Document content (editable) -->

**Goal:** Implement the accessibility requirements defined in the **component accessibility specification** (`CONTRIBUTOR-DOCS/03_project-planning/03_components/<component>/component-accessibility-specification.md`). That document is the source of truth for this phase — implement exactly what it specifies, cross-referencing the repo’s [Accessibility testing](https://github.com/adobe/spectrum-web-components/blob/main/CONTRIBUTOR-DOCS/01_contributor-guides/09_accessibility-testing.md) guide and the PR template’s accessibility checklist.

## What to do

1. **Read the component accessibility specification** — `CONTRIBUTOR-DOCS/03_project-planning/03_components/<component>/component-accessibility-specification.md`. The analysis defines the APG pattern (if any), required ARIA roles/states/properties, shadow DOM considerations, accessibility tree shape, keyboard and focus behavior, and the testing checklist. **Everything you implement in this phase flows from that document.**
2. **Follow the [Accessibility testing](https://github.com/adobe/spectrum-web-components/blob/main/CONTRIBUTOR-DOCS/01_contributor-guides/09_accessibility-testing.md) guide** and the PR template checklist.
3. **Use gen2 Storybook accessibility guides:** `gen2/packages/swc/.storybook/guides/accessibility-guides/` — codebase-specific a11y patterns and docs surfaced in Storybook (complement the contributor guide and APG).
4. **Identify the APG pattern** for your component type (e.g. button, combobox) — [WCAG ARIA Authoring Practices Guide (APG)](https://www.w3.org/WAI/ARIA/apg/patterns/).
5. **Implement:** Semantics (prefer native HTML), ARIA where needed, keyboard support, focus management (trap in overlays), screen reader exposure. Test with assistive tech; document in JSDoc.
6. **Native vs custom controls:** Native form control (e.g. Checkbox) → `delegatesFocus: true`. Custom control (e.g. Radio) → `role` and `aria-*` on host, manage focus/keyboard. See Checkbox and Radio as references.
7. **Focus delegation on internal control:** When a component wraps a native form control inside its shadow DOM, set `delegatesFocus: true` via `static override shadowRootOptions = { ...ParentClass.shadowRootOptions, delegatesFocus: true }` so that focus lands on the internal control, not the host. This belongs in the base class if all subclasses share the same host-wraps-native-control structure. **Do not** override `createRenderRoot()` to set this option: doing so bypasses Lit’s `adoptStyles()`, silently preventing all component CSS from being injected into the shadow DOM. See [Rendering patterns: Shadow root customization](../../../../../02_style-guide/02_typescript/09_rendering-patterns.md#shadow-root-customization).
8. **Accessible name forwarding:** Attributes like `aria-label` on the host do not automatically apply to the internal control — either bind them explicitly in the render template (e.g. `aria-label=${this.getAttribute(‘aria-label’)}`) or derive the accessible name in a protected helper and forward it. See `ButtonBase.getResolvedAccessibleName()` as a reference. Note that implementing these patterns may require adding methods or modifying the render template, so Phase 4 often touches component class files, not only Storybook or docs.
9. **Form field label, help text, and errors (form fields only):** Wire the accessible name, help text, and error text per the approved [forms strategy](../../../../05_strategies/forms-strategy-rfc.md#33-idref-strategy-label-help-text-and-errors), which covers the labelling surface, `aria-describedby` / `aria-errormessage`, and the cross-root IDREF pattern. See also [semantic HTML and ARIA](../../../../../../gen2/packages/swc/.storybook/guides/accessibility-guides/semantic_html_aria.mdx).

## What to check

- [ ] The component accessibility specification doc exists and has been read in full.
- [ ] All requirements in the analysis are implemented.
- [ ] ARIA and semantics match the chosen APG pattern that the analysis identified.
- [ ] Component behaves as expected with screen reader.
- [ ] Keyboard and focus behavior are implemented and tested.
- [ ] No accessibility regressions vs gen1.
- [ ] Accessible-name validation (required or conditionally required `accessibleLabel`/label slot, required label/heading slots, allowed slot children) uses the shared `core/utils` helpers with `{ type: 'accessibility' }`. See [Reusable validation helpers](../../../../../02_style-guide/02_typescript/17_debug-validation.md#reusable-validation-helpers) and [Slot validation](../../../../../02_style-guide/02_typescript/17_debug-validation.md#slot-validation).

## Common problems and solutions

| Problem | Solution |
| -------- | ---------- |
| Unclear which pattern applies | Start from the component’s primary role (e.g. "combobox" → Combobox pattern). Consider splitting into more than one component (e.g. "sp-menu" into menu and listbox components). |
| Focus trap in overlays | Use a shared focus-trap utility if the repo provides one; follow APG for modal/dialog. |
| Custom controls | Ensure they have roles, names, and keyboard support; avoid div/span without semantics. |
| Help text or error not announced | The describing text lives in a different shadow root; a bare `aria-describedby` IDREF does not cross the boundary. Use the cross-root pattern from the [forms strategy](../../../../05_strategies/forms-strategy-rfc.md#33-idref-strategy-label-help-text-and-errors). |

<details>
<summary>**Stop and ask:** Custom events vs native events</summary>

Prefer native events when they give the right semantics (e.g. `click`). Add custom events only when you need to expose extra data or lifecycle (e.g. `sp-close`). Document both in JSDoc.
</details>

## Quality gate

- [ ] The component accessibility specification doc exists and all its requirements are implemented.
- [ ] Keyboard and ARIA implemented per the specification.
- [ ] APG pattern identified and linked.
- [ ] a11y tests added.
- [ ] Screen reader testing performed by a person. An agent can't do this step: it writes the manual keyboard and screen reader steps into the PR description instead.
- [ ] **Form fields:** axe-core passes in CI. Any known false positive (e.g. a role exposed through `ElementInternals` that axe cannot yet see) is handled per the forms strategy [axe policy](../../../../05_strategies/forms-strategy-rfc.md#34-axe-core-policy): a story-level exclusion with a written rationale and an upstream tracking link, not a silent disable.
