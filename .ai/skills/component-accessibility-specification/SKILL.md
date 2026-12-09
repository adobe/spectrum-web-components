---
name: component-accessibility-specification
description: Author component accessibility requirements in DSDS and retain four-section Markdown context for migrated or new gen2 components. Use when specifying or analyzing accessibility, including the analyze accessibility migration step.
---

# Component accessibility specification

Accessibility work produces component requirements and verification expectations in DSDS, plus a Markdown context document containing only historical analysis, open questions, evidence limits, and legacy Jira inventories. A 1st-gen predecessor is not required. This replaces the former standalone Markdown recommendations/testing/checklist template; do not recreate it for a new analysis.

Load the [DSDS specification skill](../dsds-specification/SKILL.md) before authoring requirements. This workflow does not authorize runtime implementation, a component-wide audit, migration completion, documentation generation, or changes to unrelated components.

## Scope and inputs

- Start from the requested component's existing context, DSDS, migration plan, available rendering/styling analysis, decisions, source, and relevant verification assets. Inspect a 1st-gen predecessor only when one exists. Report missing inputs rather than inventing a migration plan or implementation.
- Read controlling gen2 source before stating implemented behavior. Distinguish observed behavior, draft requirements, approved decisions, and unresolved questions. Designs, example markup, Jira status, and test filenames do not prove implementation or coverage.
- Use approved design evidence, APG patterns, WCAG 2.2, and related specifications for proposed components, preserving their proposed status. Shared primitives and family references do not expand the requested component scope.
- For a supplied React Spectrum URL, read its LLM-friendly `.md` counterpart for research, but cite the user-facing component URL. Treat documentation as documentation, not inspected implementation source.
- Leave public API design, event contracts, state-management architecture, dependency sequencing, delivery actions, and migration decision tables in the component plan or decision record. Do not create a new tracker or choose an unreviewed API as a side effect of accessibility analysis.

## Approved DSDS-owned context documents

This is the default output format, not an optional exception. Keep one Markdown file at `CONTRIBUTOR-DOCS/03_project-planning/03_components/<component>/component-accessibility-specification.md`. Preserve its title and generated navigation. Use exactly these four H2 sections, in this order, with no additional body section headings:

1. `## Historical analysis`
2. `## Open questions`
3. `## Evidence limits`
4. `## Legacy Jira inventories`

Put one link to the component's DSDS in the first paragraph of Historical analysis, identifying it as the editing home for requirements and verification expectations. Do not add an Overview, Also read, References, ARIA/WCAG context, Recommendations, Testing, or Summary checklist section. Attach context-specific links to the passage they support. Use a short explicit statement when a category has no retained material; absence of a recorded issue is not proof that no issue exists.

### Historical analysis

Retain unique legacy behavior, architectural rationale, rejected or superseded approaches, and original-source history. Link to existing plans or decision records rather than repeating their current-contract tables. Preserve historical code excerpts or completion evidence when useful, explicitly labeling them historical. Do not present an old implementation recipe as a current requirement.

### Open questions

Retain unresolved accessibility decisions, source disagreements, missing design input, and pending verification. Link to the owning decision or plan and preserve question IDs where available. Do not silently resolve ambiguities or turn pending work into a passing test result. Delivery tracking remains in the existing plan or tracker, not a new task list here.

### Evidence limits

State what was inspected, what was not inspected or executed, source availability, implementation gaps, and limits of design or example evidence. Preserve failed access attempts without bypassing certificate validation or inventing evidence. This section does not replace DSDS's provenance: requirement evidence and verification-step source references remain in DSDS.

### Legacy Jira inventories

Preserve existing issue keys, URLs, summaries, recorded status/resolution snapshots, and applicability caveats. Use the existing table where available; recommended columns are Jira, Type, Status (snapshot), Resolution (snapshot), and Summary. Do not refresh status, remove rows, or derive regressions from issue titles as part of a structural cleanup. An unread or closed issue is not proof of a gen2 requirement, implemented coverage, or compliance.

For new components without a predecessor, state that no predecessor inventory applies. For an existing component without a recorded inventory, say that none was recorded, not that no issues exist. A link to an existing family inventory is sufficient when there is no component-specific inventory.

When explicitly triaging a new inventory, use Jira as the status authority and exclude gen2 program-only tickets, audit epics titled "Audit and improve", and dated gen2 migration-consultation stories. Keep those exclusions distinct from preserving an existing historical snapshot. Read issue descriptions and acceptance criteria and establish component applicability before adding DSDS regression expectations.

## DSDS ownership and reconciliation

Before removing or moving source content, assign it to its owning DSDS guideline, step, reference, or retained context category. Preserve original evidence through an immutable source revision or a direct supporting standard. Do not cite a deleted heading or a rewritten DSDS pointer as evidence for its own requirement.

| Source content                                                                                 | Destination                                                                                                                      |
| ---------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| What it is; intended purpose                                                                   | Public `kind: guidelines`, `for: all`, `framing: when-to-use`, with stable IDs and evidence                                      |
| When to use; alternatives; what it is not                                                      | The same public guideline structure; reuse existing items and preserve qualifiers and obligation strength                        |
| Roles, names, states, relationships, interaction, focus, form boundaries, visual accessibility | Supported DSDS guidelines on the owning entry; separate consumer responsibilities from internal contributor requirements         |
| Unit, axe, ARIA snapshot, visual, keyboard, and manual assistive-technology expectations       | Internal DSDS `kind: steps`, `ordered: false`, with stable IDs and source `refs`; guideline `checks` point to the relevant steps |
| Foundational patterns, standards, research, and testing guides supporting the contract         | DSDS `refs`, guideline `evidence`, or verification-step `refs`                                                                   |
| Historical analysis, open questions, evidence limits, unread issue snapshots                   | The corresponding one of the four Markdown sections                                                                              |

An entry `description` is only a discovery summary; it does not replace purpose guidelines. Do not hide consumer purpose/usage guidance in internal contributor sections or definitions. Keep intended requirements distinct from source declarations and generated API metadata.

Before removing source content, complete the DSDS skill's [lossless accessibility migration gate](../dsds-specification/SKILL.md#lossless-accessibility-migration-gate). Inventory atomic source claims and their destinations, preserve obligation strength, conditions, exceptions, and pass criteria, then check both for missing source content and unsupported DSDS additions. Do not weaken mandatory outcomes into review activities or combine required and optional guidance under a single weaker level. Unreadable evidence, unmapped content, and unapproved semantic differences block deletion of the affected passages; retain them and report the discrepancy rather than guessing.

Preserve historical check marks and execution evidence in their original records. A planned test step is not an executed test, and `checkedBy` is not a pass/fail result. Follow the declared schema version; do not invent executable checks or change verification methods merely to silence lint. The DSDS skill defines version-specific validation and internal-section metadata.

## Accessibility research checklist

The following are research and coverage topics for DSDS, not headings to add to the Markdown context document. Do not invent an outcome where a design decision or evidence is missing.

- **Roles and identity:** Target one fixed semantic role per component, or no host role when semantics live on a child. If source/design suggests multiple roles or a role-switching property, ask for a product decision before specifying the contract; prefer separate components or an appropriate outer wrapper. Record rationale/questions in context and the agreed outcome in DSDS. Do not recommend author-overridable prescribed roles or use role changes to imitate another widget.
- **Names and descriptions:** Check visible and accessible names, label-in-name, states, supporting descriptions, error messaging, and consumer naming responsibilities. Distinguish labels from descriptions and decorative visuals.
- **Shadow boundaries:** Check whether every relationship resolves in the supported tree. An IDREF string does not cross unrelated shadow roots. Verify any ElementInternals, element-reference, shared-rendering, or delegation claim against source; otherwise record the strategy as unresolved rather than claiming support.
- **Accessibility tree:** Capture expected role, name, state, hierarchy, hidden/inactive content, and meaningful variant differences as observable DSDS outcomes, not an unreviewed DOM/API recipe.
- **Keyboard and focus:** Cover Tab order, activation, arrow/Home/End navigation where applicable, focus modality, disabled policy, traps, dismissal, and focus return. For non-focusable components, require navigation to skip them and verify their reading-order exposure; do not impose an unrelated keyboard-widget pattern.
- **Live regions:** Avoid assertive announcements for loading or routine progress. Polite regions also queue speech; prefer native semantics and a single primary message where possible rather than several competing announcements.
- **Progress and motion:** When relevant, consult Adobe's [Loading animation discovery](https://www.figma.com/design/42VzvpW262EAUbYsadO4e8/Loading-animation-discovery) and retain it in DSDS evidence or references. Preserve applicable motion, reduced-motion, contrast, forced-colors, and zoom/reflow requirements without importing unrelated loading behavior.
- **Form participation:** Establish whether the component is form-associated rather than inferring it from a visual control or ElementInternals use. For form-associated components, include native-form stories and expected FormData submission, validation, reset, and value retrieval, using the [forms strategy RFC testing section](../../../CONTRIBUTOR-DOCS/03_project-planning/05_strategies/forms-strategy-rfc.md#35-testing-form-participation). Include additional source-supported lifecycle expectations without claiming execution.
- **Manual assistive technology:** Keep manual review distinct from automation and preserve specified tool/browser scenarios. For non-focusable components, include browse/document/scan-mode checks in reading order; focus/forms navigation alone cannot reach them. Cite the [screen-reader testing guide](../../../gen2/packages/swc/.storybook/guides/accessibility-guides/screen_reader_testing.mdx) in DSDS verification references when used.
- **Regression evidence:** Read issue descriptions and acceptance criteria before deriving tests; preserve trigger, state, interaction, and expected outcome, and reject obsolete predecessor assumptions. Failed issue access leaves an inventory and evidence limitation, not title-derived acceptance criteria.

## Validation and delivery

- Compare the source inventory with DSDS destinations before removing covered content. Ensure all four Markdown headings are present and no current requirement, test matrix, checklist, or standalone bibliography remains there.
- Validate related DSDS documents together with the declared-version tooling; check guideline/step IDs, evidence anchors, local files, and cross-entry check addresses. Report schema results, advisories, expected coverage, and actual test execution separately.
- Update incoming links to removed headings and regenerate contributor navigation with `node update-nav.js` from `CONTRIBUTOR-DOCS/01_contributor-guides/07_authoring-contributor-docs`. Register a newly requested component folder in the component index when necessary. Do not use compatibility HTML anchors as a substitute for maintaining references.
- Follow documentation and text-formatting rules: sentence-case headings, one line per prose paragraph, restrained emphasis, and contextual source links. Do not add empty or pointer-only extra sections.
- After AI customization changes, run `yarn ai:sync` and `yarn lint:ai`; edit only canonical `.ai/` sources, not generated instruction copies.
- Do not create a branch, commit, or PR unless requested. Use the branch-naming and github-description skills for those requests, and the current PR template rather than a copied accessibility-specific template. Describe the DSDS requirements and four-section context separately, and do not claim unexecuted keyboard, screen-reader, or browser tests.

## Related rules and skills

- [DSDS specification](../dsds-specification/SKILL.md): schema, provenance, coverage, verification plans, and source reconciliation.
- [Contributor navigation](../contributor-docs-nav/SKILL.md): navigation generation and link verification.
- [Ask questions if underspecified](../ask-questions-if-underspecified/SKILL.md): unresolved semantic decisions.
- [Component migration analysis](../component-migration-analysis/SKILL.md): rendering/styling analysis, separate from accessibility context.
