<!-- Generated breadcrumbs - DO NOT EDIT -->

[CONTRIBUTOR-DOCS](../../../../../README.md) / [Project planning](../../../../README.md) / [Workstreams](../../../README.md) / [gen2 Component Migration](../../README.md) / Step By Step / Washing machine: migrating an existing 1st-gen component to gen2

<!-- Document title (editable) -->

# Washing machine: migrating an existing 1st-gen component to gen2

<!-- Generated TOC - DO NOT EDIT -->

<details open>
<summary><strong>In this doc</strong></summary>

- [Phases](#phases)
- [Workspace setup](#workspace-setup)
- [Quick Migration Checklist](#quick-migration-checklist)
- [Relationship to this workstream](#relationship-to-this-workstream)
- [Workflow overview](#workflow-overview)
- [Starting from 1st-gen (reference, not dependency)](#starting-from-1st-gen-reference-not-dependency)
- [Core vs SWC: where does code go?](#core-vs-swc-where-does-code-go)
- [Decision trees](#decision-trees)
    - [Should this component be split into multiple components?](#should-this-component-be-split-into-multiple-components)
    - [Should this component be combined with another?](#should-this-component-be-combined-with-another)
    - [What shared utilities can be extracted?](#what-shared-utilities-can-be-extracted)
    - [How should variants be implemented?](#how-should-variants-be-implemented)
    - [What accessibility pattern applies?](#what-accessibility-pattern-applies)
- [Reference: Badge migration](#reference-badge-migration)
- [Style guides and resources](#style-guides-and-resources)

</details>

<details open>
<summary><strong>Beneath this doc</strong></summary>

- [Phase 1: Preparation](01_phase-1-preparation.md)
- [Phase 2: Setup](02_phase-2-setup.md)
- [Phase 3: API migration](03_phase-3-api-migration.md)
- [Phase 4: Accessibility](04_phase-4-accessibility.md)
- [Phase 5: Styling](05_phase-5-styling.md)
- [Phase 6: Testing](06_phase-6-testing.md)
- [Phase 7: Documentation](07_phase-7-documentation.md)
- [Phase 8: Review](08_phase-8-review.md)

</details>

<!-- Document content (editable) -->

**Scope:** This guide applies only when a gen1 Spectrum Web Component already exists. You study gen1 as a reference, then build the gen2 base class in core and the gen2 concrete class in SWC. Greenfield gen2 work (no gen1 counterpart) is out of scope; see [TODO: Greenfield gen2 contributor guide](../../03_migration-project-planning.md#todo-greenfield-gen2-contributor-guide) in [Migration project planning](../../03_migration-project-planning.md).

The guide orchestrates the migration: eight phases with checklists and quality gates, plus links to the style guides for implementation detail. Each phase has its own page, so an agent or contributor working on one phase reads only that page. These are the contributor phases for migrating one component; they aren't the phases of the consumer "Migrate from Gen1" guide in Storybook.

## Phases

| Phase | Page | Skill |
| --- | --- | --- |
| 1 | [Preparation](01_phase-1-preparation.md) | `migration-prep` |
| 2 | [Setup](02_phase-2-setup.md) | `migration-setup` |
| 3 | [API migration](03_phase-3-api-migration.md) | `migration-api` |
| 4 | [Accessibility](04_phase-4-accessibility.md) | `migration-a11y` |
| 5 | [Styling](05_phase-5-styling.md) | `migration-styling` |
| 6 | [Testing](06_phase-6-testing.md) | `migration-testing`, then the `conformance` skill |
| 7 | [Documentation](07_phase-7-documentation.md) | `migration-documentation` |
| 8 | [Review](08_phase-8-review.md) | `migration-review` |

## Workspace setup

Keep spectrum-web-components (this repo) and [spectrum-css](https://github.com/adobe/spectrum-css) in the same workspace, typically as sibling folders under one parent directory (for example `~/dev/spectrum-web-components` and `~/dev/spectrum-css`). Step 1 analysis, Phase 5 styling (Spectrum 2 source from the spectrum-css `spectrum-two` branch), and AI-assisted migration prompts all work best when both trees are available locally.

## Quick Migration Checklist

Before starting a migration:

- [ ] spectrum-css is in the same workspace as this repo (sibling checkout; use `spectrum-two` for Spectrum 2 CSS) → [Workspace setup](#workspace-setup)
- [ ] Component analysis exists → [Phase 1: Preparation](01_phase-1-preparation.md)
- [ ] Breaking changes documented → [Phase 1: Preparation](01_phase-1-preparation.md)

Migration steps:

- [ ] Create the core base class and the SWC component → [Phase 2: Setup](02_phase-2-setup.md)
- [ ] Migrate public API → [Phase 3: API migration](03_phase-3-api-migration.md)
- [ ] Implement accessibility → [Phase 4: Accessibility](04_phase-4-accessibility.md)
- [ ] Migrate CSS and pass stylelint → [Phase 5: Styling](05_phase-5-styling.md)
- [ ] Add tests (test stories, a11y spec, VRT) → [Phase 6: Testing](06_phase-6-testing.md)
- [ ] Write the docs page and finalize stories → [Phase 7: Documentation](07_phase-7-documentation.md)
- [ ] Verify and open the PR → [Phase 8: Review](08_phase-8-review.md)

## Relationship to this workstream

Use these pages for what order to do things and what to check; use the linked style guides for how to do each phase.

- **Workstream:** [gen2 Component Migration](../../README.md): README, status table, and the older step-by-step docs.
- **Status table:** [01_status.md](../../01_status.md) shows which components have completed which steps. Don't edit it by hand; run `yarn validate:status --write`, which generates it from the filesystem.
- **Jira and epics:** [Migration project planning: epics and tickets](../../03_migration-project-planning.md) has epic templates, phase-aligned tickets, and tracking.

How the 8 phases map to the older step-by-step docs:

| Washing machine phase | Step-by-step doc(s) |
| --- | --- |
| 1. Preparation | Uses the output of [Step 1: Analyze rendering and styling](../01_analyze-rendering-and-styling/README.md). Plan breaking changes and scope. |
| 2. Setup | [Step 2](../02_factor-rendering-out-of-1st-gen-component.md) (study the gen1 structure) and [Step 3](../03_move-base-class-to-gen2-core.md) (create the base class in core). |
| 3. API migration | [Step 4: Formalize Spectrum data model](../04_formalize-spectrum-data-model.md) and [Step 5: Implement gen2 component](../05_implement-gen2-component.md). |
| 4. Accessibility | The component accessibility specification (`03_components/<component>/component-accessibility-specification.md`). |
| 5. Styling | [Step 6: Migrate rendering and styles](../06_migrate-rendering-and-styles.md). |
| 6. Testing | No dedicated step; this guide makes it a full phase. |
| 7. Documentation | [Step 7: Add stories for gen2 component](../07_add-stories-for-gen2-component.md), plus the per-component MDX docs page and public-API JSDoc on `Component.ts`. |
| 8. Review | No dedicated step; this guide adds the checklist and PR. |

## Workflow overview

```mermaid
flowchart LR
    subgraph Input
        A[Existing gen1 component]
    end
    subgraph Phases
        B[1. Preparation]
        C[2. Setup]
        D[3. API]
        E[4. A11y]
        F[5. Styling]
        G[6. Testing]
        H[7. Docs]
        I[8. Review]
    end
    subgraph Output
        J[gen2 component]
    end
    A --> B --> C --> D --> E --> F --> G --> H --> I --> J
```

## Starting from 1st-gen (reference, not dependency)

This workflow assumes a gen1 package (`1st-gen/packages/<component>/`) exists and serves as the reference implementation. You use it to understand the component's API, behavior, and edge cases, but neither generation imports from or depends on the other at runtime.

The approach:

1. **Study the gen1 implementation** — understand the public API, mixins, controllers, and rendering.
2. **Create the gen2 base class in core:** start from the gen1 logic and apply improvements incrementally. Don't rewrite speculatively; base changes on existing bugs, accessibility considerations, or feature disparity.
3. **Create the gen2 concrete class in SWC** — add rendering, styles, and element registration.

gen1 stays self-contained. It is not updated to import from gen2 core.

## Core vs SWC: where does code go?

Before you start, know the split. The [`gen2-placement`](../../../../../../.ai/rules/gen2-placement.md) rule is the full list.

| Layer | Location | Contains |
| --- | --- | --- |
| Core | `gen2/packages/core/components/<name>/` | Behavior, API, validation. Base class, types, mixins. No rendering. |
| SWC | `gen2/packages/swc/components/<name>/` | Rendering, styling, element registration. Extends the core base; adds `render()`, CSS, stories. |

- **Base class (core):** all public properties (including properties that are new in Spectrum 2), getters and setters, lifecycle, and validation. Use `@internal` for non-public API.
- **Concrete class (SWC):** `extends` the base; adds `tagName`, `styles`, `render()`, and `@cssprop` JSDoc.
- **Types:** in core (for example `Badge.types.ts`) for use by the base class, the concrete class, and stories.

Core is gen2-only, so being Spectrum 2-only is not a reason to keep a property out of the base class. Shared render helpers that more than one component uses go in `core/directives/`, the only place in core that renders templates.

<details>
<summary>File layout</summary>

- Core: `Component.base.ts` and `Component.types.ts`, with no barrel
- SWC: `Component.ts`, `component.css`, `swc-<tag>.ts`, `<component>.mdx`, `stories/`, `test/`, plus the sibling barrel `components/<name>.ts`

</details>

## Decision trees

Use these when you are not sure how to structure the migration.

### Should this component be split into multiple components?

- Does it have **two or more distinct patterns** in one (e.g. "button" vs "link" that share markup but different behavior)?  
  → **Consider splitting** (e.g. base + Button + Link).
- Is it **one clear concept** with variants (e.g. Badge with sizes and colors)?  
  → **Keep as one component** with variant props.
- **Stop and ask** if the team has already decided (e.g. from component analysis).

### Should this component be combined with another?

- Are two gen1 components **always used together** or **almost the same API**?  
  → Consider one gen2 component with a prop (e.g. "mode") or a single unified API.
- Are they **separate in Spectrum design** and used in different contexts?  
  → Keep separate.

### What shared utilities can be extracted?

- Is the same logic used in **multiple gen2 components** (e.g. focus trap, keyboard nav)?  
  → Put it in core or a shared module.
- Is it **only for this component**?  
  → Keep it in the component (base or SWC as appropriate).

### How should variants be implemented?

- **Small, fixed set** (e.g. size: S/M/L): Use a **string attribute** and reflect it; use a const array for type and Storybook options.
- **Boolean toggles** (e.g. pending, emphasized): Use **boolean attributes** and reflect.
- **Form-field status** (`disabled`, `invalid`, `valid`, `readonly`): Use one mutually exclusive `field-status` attribute instead of separate booleans, per [forms strategy RFC §3.7](../../../../05_strategies/forms-strategy-rfc.md#37-field-status-and-validation-sources).
- **Stop and ask** when the gen1 uses a different pattern (e.g. only classes) and you want to change to attributes.

### What accessibility pattern applies?

- Match the **primary role** of the component (button, listbox, combobox, dialog, etc.) to native HTML or an existing accessible [pattern](https://www.w3.org/WAI/ARIA/apg/patterns/).
- If it composes several roles (e.g. combobox + listbox), follow the **composite** pattern and its keyboard and ARIA requirements.

---

## Reference: Badge migration

Use Badge as the reference implementation:

| Area | gen1 (reference) | gen2 core | gen2 SWC |
| ------ | --------------------- | -------------- | ------------- |
| **Base class** | `src/Badge.ts` (study as reference) | `Badge.base.ts` (behavior, validation) | — |
| **Concrete class** | — | — | `Badge.ts` (extends BadgeBase, render, styles) |
| **Types** | Own types | `Badge.types.ts` (VARIANTS_*, FixedValues, BadgeVariant) | Imports from core |
| **CSS** | `badge.css.ts` (Constructable) | — | `badge.css` (plain CSS module) |
| **Stories** | `stories/badge.stories.ts` | — | `stories/badge.stories.ts` (built-in render for Playground and Overview, `html` templates elsewhere; argTypes generated by Storybook) |
| **Tests** | `test/badge.test.ts`, `badge.a11y.spec.ts` | — | `test/badge.test.ts`, `test/badge.a11y.spec.ts` |

**Paths:**

- gen1: `1st-gen/packages/badge/`
- gen2 core: `gen2/packages/core/components/badge/`
- gen2 SWC: `gen2/packages/swc/components/badge/`

**Other reference components (by concern):**

- **Link** — Variant and static-color attributes; test stories and a11y spec structure.
- **Radio** — Size from `SizedMixin`: declare `size` on SWC for CEM; custom control with `role="radio"`, no native input.
- **Checkbox** — Native `<input type="checkbox">`: base with abstract `inputElement`, `handleChange` with revert on preventDefault; SWC with `delegatesFocus`, inline SVG for checkmark/dash; size from mixin (declare on SWC); indeterminate state.

---

## Style guides and resources

- **Forms strategy:** [gen2 forms strategy](../../../../05_strategies/forms-strategy-rfc.md): ElementInternals/FACE decision, label/help/error pattern, IDREF and cross-root rules, and axe policy for form fields.
- **Workspace:** [spectrum-css](https://github.com/adobe/spectrum-css) cloned **next to** this repo—see [Workspace setup](#workspace-setup).
- **TypeScript:** [TypeScript style guide](../../../../../02_style-guide/02_typescript/README.md); for gen2 API patterns (static `readonly`, `window.__swc.warn`), see Phase 3 [API patterns](03_phase-3-api-migration.md#api-patterns-statics-and-warnings) and gen2 Badge (`core` + `swc`).
- **CSS:** [gen2 CSS style guide (CONTRIBUTOR-DOCS)](../../../../../02_style-guide/01_css/README.md): component CSS, custom properties, Spectrum→SWC migration, anti-patterns, property order
- **Testing:** [gen2 testing conventions](../../../../../01_contributor-guides/11_gen2_testing.md)
- **WCAG APG:** [https://www.w3.org/WAI/ARIA/apg/patterns/](https://www.w3.org/WAI/ARIA/apg/patterns/)
- **Component analysis:** [03_components/](../../../../03_components/): Step 1 [prompt](../01_analyze-rendering-and-styling/README.md); the `component-migration-analysis` skill runs that flow.
- **gen2 Storybook guides:** [gen2/packages/swc/.storybook/guides/](../../../../../../gen2/packages/swc/.storybook/guides/)
- **Accessibility:** [gen2/packages/swc/.storybook/guides/accessibility-guides/](../../../../../../gen2/packages/swc/.storybook/guides/accessibility-guides/)
