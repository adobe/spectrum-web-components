---
name: migration-styling
description: Phase 5 of 1st-gen to gen2 component migration. Use to migrate CSS to the gen2 structure, apply Spectrum 2 tokens, and ensure stylelint passes.
---

# Migration styling ([Phase 5](../../../CONTRIBUTOR-DOCS/03_project-planning/02_workstreams/02_gen2-component-migration/README.md))

[Phase 5](../../../CONTRIBUTOR-DOCS/03_project-planning/02_workstreams/02_gen2-component-migration/README.md) of the 1st-gen → gen2 component migration. The goal is to migrate CSS to the gen2 structure, replace hard-coded values with tokens, and ensure the component's CSS passes stylelint with no errors.

## Mindset

Translate Spectrum CSS **values**, not its **structure**. Token choices, sizes, colors, and per-state values come from the source. Selectors, `--mod-*` chains, property placement, and rule order do not: rebuild them to the gen2 guidelines. A stylesheet that looks like the Spectrum CSS file with renamed tokens is not done. Don't invent new visual decisions either; when the source doesn't answer a question, ask.

**Before writing any CSS**, read the migration plan at `CONTRIBUTOR-DOCS/03_project-planning/03_components/[component]/migration-plan.md`. It is the scope authority for this phase. For Phase 5, extract:

- **Visual scope** — what visual changes are approved vs. out of scope
- **Custom-property decisions** — which custom properties to keep, rename, or remove
- **Intentional divergences** — places where gen2 deliberately differs from 1st-gen
- **Planned surface-area reductions or splits** — variants, sizes, or features that are being dropped or deferred

If the plan is missing, stale, or intentionally incomplete, derive the needed context from source material, call out the missing plan as a risk, and proceed only for the fields you can resolve confidently. See [`migration-plan-contract`](../migration-prep/references/migration-plan-contract.md) for the full drift rule and when to pause.

With that context established, read [`references/tldr-component-css-guidelines.md`](references/tldr-component-css-guidelines.md) — a TL;DR of the most critical rules from `CONTRIBUTOR-DOCS/02_style-guide/` with correct/incorrect code examples and links to the full docs for each rule. This is the CSS rules authority for this phase; follow it in preference to any conflicting guidance in the rendering analysis doc. The guidelines also decide custom property exposure: if the plan says "no public custom properties" or "a small set", but a size, variant, or state needs an exposed property under the guidelines, follow the guidelines and record the difference in the plan's decision log.

Then use the `rendering-and-styling-migration-analysis.md` file for the component-specific technical detail of what to migrate. When a token you need does not exist, use the `ask-questions-if-underspecified` skill to flag it with the user.

## When to use this skill

- Phase 4 (migration-a11y) is complete
- The user asks to "migrate styles" or "migrate CSS" for a component
- The user asks to apply Spectrum 2 tokens or fix stylelint errors
- The user refers to "Phase 5" of the gen2 component migration workstream

## When NOT to use

- Phase 4 is not complete — accessibility behavior should be implemented before styling so a11y constraints can inform CSS decisions
- You are working on `render()` or template structure — check the workflow doc for rendering context

## How to invoke

- "Migrate styles for [component]"
- "Phase 5 for [component] migration"
- "Apply Spectrum 2 tokens for [component]"

---

## Workflow

**Step 0 — Read the migration plan first.** Before touching any CSS, open `CONTRIBUTOR-DOCS/03_project-planning/03_components/[component]/migration-plan.md` and extract the four Phase 5 fields listed in the Mindset section above. Note any open questions or intentional divergences so you can surface them proactively rather than discovering drift mid-work.

**Step 0.5 — Confirm the design references.** Follow [Gather the design references](../../../CONTRIBUTOR-DOCS/03_project-planning/02_workstreams/02_gen2-component-migration/02_step-by-step/01_washing-machine-workflow.md#phase-5-styling) in the Phase 5 workflow. If the spectrum-css checkout is missing or not on `spectrum-two`, stop and ask the user to set it up. If there's no Figma or React Spectrum link, ask for one, and continue without it only if the user says to. If the plan narrows scope below what the references show, ask before following it.

**Step 1 — Check for drift before committing to an approach.** If your planned CSS changes would exceed the migration plan's approved visual scope or contradict its custom-property decisions, call out the drift explicitly and follow [`migration-plan-contract`](../migration-prep/references/migration-plan-contract.md) before writing any code. Do not silently resolve open questions in CSS.

**Step 2 — Verify or create the stories file.** The Phase 5 quality gate requires visual verification in Storybook, which needs a stories file. Check whether `gen2/packages/swc/components/[component]/stories/[component].stories.ts` exists.

- **If it exists**, confirm it renders the component in Storybook with no console errors before touching CSS.
- **If it does not exist**, create it now using [`assets/stories-template.md`](assets/stories-template.md) before starting CSS work. Follow the template's "Decisions to make" section and its checklist.

**Phase 5 stories scope** — the stories file at this phase should contain: Playground, Overview, Anatomy, Options (one story per constant array in the types file), States, and any Behaviors that exercise CSS-visible properties. Do **not** add story-level JSDoc and do **not** write the Accessibility story body — these are deferred to Phase 7, which authors the per-component MDX file (`<component>.mdx`) as the docs surface. Leave a `// TODO` comment referencing Phase 7.

**Step 3 — Align render template class names with CSS selectors.** Before writing CSS, read the component's `render()` method and note every class name emitted. The CSS you write must use those exact names. Mismatches cause styles to silently not apply — there is no error.

Common case: confirming that subcomponent class names follow the single-hyphen separator convention (e.g. `.swc-Button-label`, `.swc-Badge-label`) — not BEM double-underscore. If any class name in `render()` uses `__`, rename it to `-` in both the template and the CSS at the same time. Check both directions:

- CSS selector → does `render()` emit this class?
- `render()` class name → does the CSS have a matching selector?

If a rename is needed, make the template change first, confirm the component still renders correctly in Storybook, then write the CSS.

**Step 3.5 — Check for shared CSS.** If the component shares structural CSS with one or more other components (for example, a shared bar/track layout), check `gen2/packages/swc/stylesheets/_lit-styles/` for an existing shared fragment before duplicating rules. Files in `_lit-styles/` are Lit CSS fragments composed into component `static styles` arrays; they reach inside shadow roots and are never emitted as standalone CSS. To use one, import it as a JS module in the component's TypeScript file — do **not** use a CSS `@import` statement:

```ts
import sharedStyles from '../../stylesheets/_lit-styles/[name].css';
import styles from './[component].css';

public static override get styles(): CSSResultArray {
  return [sharedStyles, styles];
}
```

If no fragment exists yet but the shared pattern is real, create a new file in `_lit-styles/` and wire it up in all consuming components. Do not put `_lit-styles/` files in `core/` — they depend on `--swc-*` design tokens, which live in the `swc/` layer. See [Non-component stylesheets](../../../CONTRIBUTOR-DOCS/02_style-guide/01_css/07_stylesheets.md#adding-a-shared-lit-css-fragment) for full guidance.

**Step 4 — Execute the phase.** Follow **[Phase 5: Styling](../../../CONTRIBUTOR-DOCS/03_project-planning/02_workstreams/02_gen2-component-migration/02_step-by-step/01_washing-machine-workflow.md#phase-5-styling)** in the washing machine workflow doc — it covers what to do, what to check, common problems, and the quality gate for this phase.

The [migration steps](../../../CONTRIBUTOR-DOCS/02_style-guide/01_css/04_spectrum-swc-migration.md) start from a copied Spectrum CSS baseline; keep its values and rework its structure. Classify each value with [Internal vs. Exposed vs. Static](../../../CONTRIBUTOR-DOCS/02_style-guide/01_css/02_custom-properties.md#internal-vs-exposed-vs-static) and the decision tree that follows it. Most fall clearly into one group. For any where you are unsure whether exposure is right, list just those, each with a one-line reason, and ask the user before writing them. Don't ask about the clear cases.

Check [anti-pattern 12](../../../CONTRIBUTOR-DOCS/02_style-guide/01_css/05_anti-patterns.md#12-block-padding-on-text-based-components) (no block padding on text-based components); it isn't visible from token diffs. For token names that don't resolve, follow [Fixing renamed and deleted tokens](../../../CONTRIBUTOR-DOCS/02_style-guide/01_css/02_custom-properties.md#fixing-renamed-and-deleted-tokens).

**Step 5 — Document exposed custom properties.** Add `@cssprop` tags as described in [Documenting exposed properties](../../../CONTRIBUTOR-DOCS/02_style-guide/01_css/02_custom-properties.md#documenting-exposed-properties).

**Step 6 — Check the host layout.** Apply the [host layout rules](../../../CONTRIBUTOR-DOCS/02_style-guide/01_css/01_component-css.md#host-layout-rules) to `:host` (display, `fit-content`, no `place-self`), then add a `LayoutContexts` VRT as described in the [`vrt-authoring`](../vrt-authoring/SKILL.md) skill.

**Step 7 — Lint.** Run Stylelint as in the Phase 5 workflow and fix every error and warning. If a warning is a deliberate guideline exception (for example, a host that is itself the transition target), keep the code and note the reason in a comment.

**Step 8 — Self-review against the checklist.** Without the Spectrum CSS source open, reread the component CSS against the [Component CSS PR checklist](../../../CONTRIBUTOR-DOCS/02_style-guide/01_css/03_component-css-pr-checklist.md) and the [anti-patterns](../../../CONTRIBUTOR-DOCS/02_style-guide/01_css/05_anti-patterns.md), item by item. Reading it fresh catches structure carried over from the source. Do this silently: fix what you find, and don't report each item to the user. Also compare the Storybook render with the design references from Step 0.5, not only for console errors.

**Step 9 — Report.** Summarize briefly: what was styled, anything deferred, and what the self-review fixed. Raise only items that need the user: decisions, uncertain exposure, scope questions, or blockers.
