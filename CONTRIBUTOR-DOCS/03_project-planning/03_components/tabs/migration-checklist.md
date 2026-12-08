<!-- Generated breadcrumbs - DO NOT EDIT -->

[CONTRIBUTOR-DOCS](../../../README.md) / [Project planning](../../README.md) / [Components](../README.md) / [Tabs](README.md) / Tabs migration checklist

<!-- Document title (editable) -->

# Tabs migration checklist

<!-- Generated TOC - DO NOT EDIT -->

<details open>
<summary><strong>In this doc</strong></summary>

- [Active reconciliation](#active-reconciliation)
- [Historical task accounting](#historical-task-accounting)
- [Retirement](#retirement)

</details>

<!-- Document content (editable) -->

Temporary execution tracking, separate from the [spec](../../../../gen2/specs/components/tabs.dsds.yaml) and [decision record](decisions.md). This is a reconciliation of historical tasks, not a claim that the already-migrated component must be migrated again.

## Active reconciliation

- [ ] Confirm outcomes for the open entries in the [decision record](decisions.md); keep each question and rationale there, not in this checklist.
- [ ] Locate verified follow-up tracking for [deferred overflow](decisions.md#d-overflow-scope-defer-overflow-instead-of-porting-scroll-controls). The original plan references the [migration epic](https://jira.corp.adobe.com/browse/SWC-1898), but current ticket status and child-ticket identity have not been checked.
- [ ] Reconcile the historical task groups below against existing implementation, PR, CI, and review evidence. Record missing evidence explicitly; do not check off historical gates from file existence or rerun a component-wide audit solely to fill old boxes.
- [ ] Coordinate the historical accessibility tasks and verification material with the [separate specification owner](component-accessibility-specification.md), without changing requirements or claiming coverage.
- [ ] Confirm consumer guidance covers finalized removals, including module exports and stylesheet deep imports, and distinguishes deferred scope from renamed APIs.
- [ ] Transfer genuine remaining work to durable tracking and record the disposition of every historical task before retiring this file.

## Historical task accounting

The [original checklist][original-checklist] contains 73 unchecked entries, counting parent and nested checkboxes separately. The ranges below number those entries in their original order and preserve all of them for reconciliation. No historical checkbox has been marked complete by this extraction.

| Original items | Group and retained action                                                                                                         | Evidence or reconciliation destination                                                                                                                                                                                                                                                             |
| -------------- | --------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 01–05          | Preparation: review plan and breaking changes, agree layout, evaluate dependencies, assign question owners and dates              | [Decisions](decisions.md) and existing peer-review records. The old “four elements” scope includes deferred overflow, not a requirement to create a fourth element now.                                                                                                                            |
| 06–17          | Setup: core and SWC directories/classes/types/indexes/styles/stories/tests, package exports, stub build                           | [Implementation index](README.md#implementation-and-evidence) and original build/review evidence. Presence is not proof of the build gate.                                                                                                                                                         |
| 18–30          | API: types/constants, parent and child APIs, internal helpers/controller visibility, scroll/focus methods, slot assignment, JSDoc | [Spec](../../../../gen2/specs/components/tabs.dsds.yaml), source declarations, and [API-name reconciliation](decisions.md#d-api-names-reconcile-old-tables-with-the-documented-api). Legacy `label`/`value` rows are not current implementation instructions.                                      |
| 31–38          | Styling: S2 tokens, custom properties, indicator animation, density, direction, label wrapper, language selectors, stylelint      | Component styles and original styling evidence. [Styling boundary](decisions.md#d-styling-surface-replace-the-legacy-customization-surface) owns rationale.                                                                                                                                        |
| 39–53          | Accessibility: naming/roles/relationships, disabled states, composition, activation/navigation/focus, snapshots                   | [Accessibility input](component-accessibility-specification.md), its owner, and existing evidence. Retain the original expectations for review rather than rewriting them here. The original controller description and inactive-panel `hidden` wording require coordination, not silent adoption. |
| 54–59          | Testing: legacy coverage disposition, ARIA snapshots, direction/density VRT, indicator animation, high contrast, focus-visible    | [Tests and visual fixtures](README.md#implementation-and-evidence) plus run/review records. Whether each expectation was demonstrated remains unverified.                                                                                                                                          |
| 60–68          | Documentation: JSDoc, stories, migration guide, right-side/scroll/export/disabled/CSS changes, status table                       | [Consumer documentation](README.md#requirements-decisions-and-work). The old scroll-rename task is superseded by the recorded deferral; old size/visual-variant story requests need reconciliation with the supported scope.                                                                       |
| 69–73          | Review: lint, tests, visual verification, status table, implementation/docs/plan comparison                                       | Existing CI and peer-review evidence. No historical pass or sign-off is asserted here.                                                                                                                                                                                                             |

The [unit and Playwright test tables][original-tests] and [manual verification matrices][original-manual] remain explicitly accessible at the pre-extraction revision. They include reusable procedures, not just completed migration work, so they are not discarded with this checklist. Their content is historical, not automatically authoritative: for example, the old naming example uses `label`, and the overflow-scroll cases do not describe the current scope. Coordinate any accessibility-related updates with the separate workstream.

Q12 ([forced colors](../../../02_style-guide/01_css/01_component-css.md#forced-colors-requirements)) and Q13 (test gaps) from the old open-question table are verification tasks within these groups, not new design decisions. Legacy dependency evaluations that lack a recorded outcome also remain under preparation reconciliation; no missing mixin or observer is automatically a new prerequisite.

## Retirement

A checked active item means its action and evidence/disposition are recorded. An obsolete task, a missing record, and a transferred follow-up are different outcomes; use an explicit note rather than treating all three as “done.”

Before removing or archiving this file, account for every original item, retain useful evidence in existing PR/work records, and move live work to verified tracking. Keep rationale in the decision record and reusable verification guidance discoverable through the context index or its existing owner. If a task or procedure has no durable destination, keep it visible instead of retiring the checklist prematurely.

[original-checklist]: https://github.com/adobe/spectrum-web-components/blob/db8b019de769fa1c4b0d511e748732404f38ce7c/CONTRIBUTOR-DOCS/03_project-planning/03_components/tabs/migration-plan.md#migration-checklist
[original-tests]: https://github.com/adobe/spectrum-web-components/blob/db8b019de769fa1c4b0d511e748732404f38ce7c/CONTRIBUTOR-DOCS/03_project-planning/03_components/tabs/migration-plan.md#unit-tests-redgreen-tdd
[original-manual]: https://github.com/adobe/spectrum-web-components/blob/db8b019de769fa1c4b0d511e748732404f38ce7c/CONTRIBUTOR-DOCS/03_project-planning/03_components/tabs/migration-plan.md#manual-verification
