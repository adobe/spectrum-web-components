<!-- Generated breadcrumbs - DO NOT EDIT -->

[CONTRIBUTOR-DOCS](../../../../../README.md) / [Project planning](../../../../README.md) / [Workstreams](../../../README.md) / [gen2 Component Migration](../../README.md) / Step By Step / [Washing machine: migrating an existing 1st-gen component to gen2](README.md) / Phase 1: Preparation

<!-- Document title (editable) -->

# Phase 1: Preparation

<!-- Generated TOC - DO NOT EDIT -->

<details open>
<summary><strong>In this doc</strong></summary>

- [What to do](#what-to-do)
- [What to check](#what-to-check)
- [Common problems and solutions](#common-problems-and-solutions)
- [Quality gate](#quality-gate)

</details>

<!-- Document content (editable) -->

**Goal:** Understand the component and plan the migration, including **API and naming** choices that should be agreed before heavy refactors.

## What to do

1. **Read or generate the component analysis**: See [Step 1: Analyze rendering and styling](../01_analyze-rendering-and-styling/README.md). Analysis docs live under [03_components/](../../../../03_components/) (e.g. `badge/rendering-and-styling-migration-analysis.md`). Have **spectrum-css** in the [same workspace](README.md#workspace-setup) so comparisons to Spectrum 2 source are practical. **Optional (AI-assisted):** the `component-migration-analysis` skill uses Step 1's [prompt](../01_analyze-rendering-and-styling/README.md#using-the-cursor-prompt) to produce or update the analysis; still follow Step 1 QA before treating the doc as final.
2. **Read the gen1 code** and dependencies (mixins, shared modules).
3. **List breaking changes** and existing bug tickets for the gen1 implementation; consider severity and whether fixes require breaking changes.
4. **Write a short migration plan**: scope, risks, order of work. A reusable template is available at [`.ai/skills/migration-prep/assets/migration-prep-template.md`](../../../../../../.ai/skills/migration-prep/assets/migration-prep-template.md); copy it to `CONTRIBUTOR-DOCS/03_project-planning/03_components/[component]/migration-plan.md` before editing so the relative links resolve correctly.
5. **Capture API washing / naming cleanup in the plan** — Note alignment with **React Spectrum** where relevant, **Figma** option names, possible **splits** (e.g. menu vs listbox), and **overlay / event** conventions (`sp-opened`, `sp-closed`, which components may emit them); **get team review on the plan before large refactors** so downstream phases stay aligned.

## What to check

- [ ] I know the full public API (attributes, properties, slots, events).
- [ ] I know all the bugs that exist for this component in JIRA and am familiar with their severity and potential for breaking changes.
- [ ] I know which gen1 API is kept, renamed, or removed, and which API is new in Spectrum 2.
- [ ] I have a list of files to create in core and SWC.

## Common problems and solutions

| Problem | Solution |
| -------- | ---------- |
| No component analysis doc | Use Badge as reference; run the Analyze step Cursor prompt to generate one, or compare gen1 vs gen2 structure. |
| Existing gen1 bugs | Consider severity, whether fixes require breaking changes, etc., before deciding how to proceed. |
| Many variants or modes | Use the [decision trees](README.md#decision-trees): one component vs several. |

<details>
<summary>**Stop and ask:** Should this be one component or several?</summary>

Use the [decision trees](README.md#decision-trees). If the answer is "split," agree with the team on the new component names and APIs before Phase 2.
</details>

## Quality gate

- [ ] Migration plan is written and covers: API surface, breaking changes, file layout (core vs SWC), and (where applicable) naming/split/overlay-event decisions—with **team review** before major refactors.
