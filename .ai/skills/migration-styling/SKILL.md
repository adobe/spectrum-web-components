---
name: migration-styling
description: Phase 5 of 1st-gen to gen2 component migration. Use to migrate CSS to the gen2 structure, apply Spectrum 2 tokens, and ensure stylelint passes.
---

# Migration styling ([Phase 5](../../../CONTRIBUTOR-DOCS/03_project-planning/02_workstreams/02_gen2-component-migration/README.md))

[Phase 5](../../../CONTRIBUTOR-DOCS/03_project-planning/02_workstreams/02_gen2-component-migration/README.md) of the 1st-gen → gen2 component migration. The goal is to migrate CSS to the gen2 structure, replace hard-coded values with tokens, and ensure the component's CSS passes stylelint with no errors.

## Mindset

Translate Spectrum CSS **values**, not its **structure**. Token choices, sizes, colors, and per-state values come from the source. Selectors, `--mod-*` chains, property placement, and rule order are rebuilt to the gen2 guidelines. Don't invent visual decisions; when the sources don't answer a question, ask.

## When to use this skill

- Phase 4 (migration-a11y) is complete
- The user asks to "migrate styles" or "migrate CSS" for a component, or refers to "Phase 5"
- The user asks to apply Spectrum 2 tokens or fix Stylelint errors

## When NOT to use

- Phase 4 is not complete — a11y behavior should inform the CSS
- You are working on `render()` or template structure

---

## Required reading

Read these in order before writing CSS. Read large files by section; a truncated read is not a read.

1. **Component sources** — `CONTRIBUTOR-DOCS/03_project-planning/03_components/[component]/migration-plan.md` (scope authority: visual scope, custom-property decisions, divergences, deferrals) and `rendering-and-styling-migration-analysis.md` in the same folder (component detail).
2. **[Phase 5 workflow](../../../CONTRIBUTOR-DOCS/03_project-planning/02_workstreams/02_gen2-component-migration/02_step-by-step/01_washing-machine-workflow.md#phase-5-styling)** — the steps, common problems, and quality gate.
3. **[TL;DR](references/tldr-component-css-guidelines.md)** — the rules at a glance, with links into the full guides.
4. **[Spectrum CSS to SWC migration](../../../CONTRIBUTOR-DOCS/02_style-guide/01_css/04_spectrum-swc-migration.md)** — the conversion steps.
5. **[Custom properties](../../../CONTRIBUTOR-DOCS/02_style-guide/01_css/02_custom-properties.md)** — read fully. Exposure decisions come from here.
6. **[Component CSS](../../../CONTRIBUTOR-DOCS/02_style-guide/01_css/01_component-css.md)** — at least Rule Order, Comment conventions, Selector patterns, Variant/State/Size patterns, Animation and transition patterns, Forced colors, and Managing Specificity.
7. **[Anti-patterns](../../../CONTRIBUTOR-DOCS/02_style-guide/01_css/05_anti-patterns.md)** and the **[PR checklist](../../../CONTRIBUTOR-DOCS/02_style-guide/01_css/03_component-css-pr-checklist.md)** — before the self-review in step 6.

The style guides decide custom property exposure. If the plan says "no public custom properties" or "a small set" but the guides call for exposed properties, follow the guides and record the difference in the plan's decision log. Otherwise, if your CSS would exceed the plan's visual scope, follow [`migration-plan-contract`](../migration-prep/references/migration-plan-contract.md) rather than resolving it silently. If the plan is missing or stale, call that out and proceed only where the sources are clear.

## Workflow

**Step 1 — Confirm the design references.** Follow "Gather the design references" in the Phase 5 workflow. If the spectrum-css checkout is missing or not on `spectrum-two`, stop and ask the user to set it up. If there's no Figma or React Spectrum link, ask for one, and continue without it only if the user says to. If the plan narrows scope below what the references show, ask before following it.

**Step 2 — Prepare the component.** Complete the workflow's stories and class-name steps. If there is no stories file, create it from [`assets/stories-template.md`](assets/stories-template.md); at this phase it has Playground, Overview, Anatomy, Options, States, and CSS-visible Behaviors, with no story JSDoc and the Accessibility story left as a `// TODO` for Phase 7. If the component shares structural CSS with another, use or create a fragment as described in [Adding a shared Lit CSS fragment](../../../CONTRIBUTOR-DOCS/02_style-guide/01_css/07_stylesheets.md#adding-a-shared-lit-css-fragment).

**Step 3 — Write the CSS.** Start from the Spectrum CSS values and rebuild the structure per the migration steps. Classify each value with [Internal vs. Exposed vs. Static](../../../CONTRIBUTOR-DOCS/02_style-guide/01_css/02_custom-properties.md#internal-vs-exposed-vs-static) and [Deciding What to Expose](../../../CONTRIBUTOR-DOCS/02_style-guide/01_css/02_custom-properties.md#deciding-what-to-expose). Most fall clearly into one group. Scope color or visual custom properties that vary across interactive states per state (`-default`, `-hover`, `-focus`, `-down`, `-disabled`) rather than exposing one shared property that gets overridden per state. For any where you are unsure whether exposure is right, list just those, each with a one-line reason, and ask the user before writing them. Don't ask about the clear cases.

**Step 4 — Document and check layout.** Add `@cssprop` tags per [Documenting exposed properties](../../../CONTRIBUTOR-DOCS/02_style-guide/01_css/02_custom-properties.md#documenting-exposed-properties). Apply the [host layout rules](../../../CONTRIBUTOR-DOCS/02_style-guide/01_css/01_component-css.md#host-layout-rules), then add a `LayoutContexts` VRT as described in the [`vrt-authoring`](../vrt-authoring/SKILL.md) skill.

**Step 5 — Lint.** Run Stylelint as in the Phase 5 workflow and fix every error and warning. Run `yarn format:styles` first, since it fixes some rules automatically. For each remaining `swc/*` error, apply the fix the message describes, using the guidance it links to. For unresolved token names, follow [Fixing renamed and deleted tokens](../../../CONTRIBUTOR-DOCS/02_style-guide/01_css/02_custom-properties.md#fixing-renamed-and-deleted-tokens). If an error is a deliberate guideline exception (for example, a host that is itself the transition target), disable the rule for that line with a reason and list it in the report as a decision for the user.

**Step 6 — Self-review.** Without the Spectrum CSS source open, reread the component CSS against the PR checklist and anti-patterns, item by item. Reading it fresh catches structure carried over from the source. Run `yarn css:exposure gen2/packages/swc/components/[component]` and resolve each flag, or confirm it's intentional; anything you're unsure of goes in the report as a decision for the user. Compare the Storybook render with the design references, not only for console errors. Do this silently: fix what you find, and don't report each item.

**Step 7 — Report.** Summarize briefly: what was styled, anything deferred, and what the self-review fixed. Raise only items that need the user: decisions, uncertain exposure, scope questions, or blockers.
