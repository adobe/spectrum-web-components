# Migration-plan conversion notes

A record of the tabs conversion in Phase 3 of the [spec-first planning experiment](experiment-plan.md). This is source material for a possible future skill, not a skill, an adopted workflow, or proof that the same procedure fits every component.

## Inputs and agreed boundaries

The [Phase 1 inventory](tabs-planning-inventory.md) classified the original plan and checked selected claims against source, test definitions, stories, and MDX. Accordion and button provided document comparisons, not additional conversions. The [Phase 2 trial](tabs-supporting-assets-trial.md) was reviewed before extraction.

The source snapshot is revision `db8b019de769fa1c4b0d511e748732404f38ce7c`: [tabs migration plan][original] and [rendering/styling placeholder][placeholder]. The live files at those paths are now navigation pointers, so use the snapshot when inspecting what was moved.

This conversion did not change runtime code, published MDX, JSDoc, generated API metadata, migration skills, or Spectrum Source. Existing accessibility specifications and the sample's accessibility guidelines and keyboard definitions were preserved, not restructured or audited. Status light was not a migration-planning candidate because it lacked a comparable washing-machine plan.

## What I did

### 1. Classified sections before creating replacement files

Used four information buckets, not four mandatory documents:

| Information                                                  | Destination                                                                                    |
| ------------------------------------------------------------ | ---------------------------------------------------------------------------------------------- |
| Intended current requirements                                | DSDS, using supported structures; source/API references for declaration details                |
| Reasons, rejected alternatives, and open design questions    | One component decision record, with explicit statuses                                          |
| Execution tasks, delivery dependencies, and missing evidence | Temporary migration checklist or verified work tracking                                        |
| Superseded inventories, procedures, and migration history    | Existing consumer guidance where appropriate, plus direct links to the fixed historical source |

Split mixed sections instead of moving them wholesale. For example, the old dependencies table mixed current infrastructure, obsolete mixins, and future overflow prerequisites. The changes table mixed consumer instructions, requirements, implementation mechanics, and deferred work.

### 2. Distinguished recorded outcomes from implementation observations

Kept missing approval and missing rationale visible. Source agreement did not turn an old open question into a newly approved decision, and a test definition did not establish a passing result.

| Tabs example                                                                                       | Treatment                                                                                        |
| -------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| Activation default and overflow deferral explicitly recorded as resolved                           | Retained the recorded outcome and rationale, without claiming independently recovered sign-off   |
| Q7 still asks about event naming, while implementation and docs use `change`                       | Open reconciliation in the decision record                                                       |
| Q1 describes shared-controller adoption as optional, but the controller is already used            | Recorded the disagreement and missing adoption rationale, not a silent rewrite of design history |
| API tables use `label` and `value`, while source and the guide use `accessible-label` and `tab-id` | Did not copy the stale table; retained an explicit naming-reconciliation entry                   |
| Q20 means activation in one section and documentation structure in another                         | Gave them distinct descriptive decision IDs                                                      |
| Q12 and Q13 ask for verification, rather than a design choice                                      | Kept them with checklist reconciliation                                                          |

### 3. Extracted one rationale document and separate work tracking

Created [tabs decisions](../../CONTRIBUTOR-DOCS/03_project-planning/03_components/tabs/decisions.md) rather than renaming the whole plan. Each entry identifies its legacy reference and status, preserves known reasons and alternatives, and links evidence. Unknown reasons remain unknown. The Phase 2 example entries now link to these actual entries rather than maintaining another account.

Created a [temporary checklist](../../CONTRIBUTOR-DOCS/03_project-planning/03_components/tabs/migration-checklist.md) with active reconciliation actions and a group-by-group accounting of all 73 original unchecked entries. The ranges count nested and parent checkboxes separately. No historical item was marked complete.

Kept deferred overflow visible without inventing a follow-up ticket or a delivery commitment. The checklist cannot retire until live work has a verified destination and each original item has an explicit disposition. Useful test procedures are not disposable tasks.

### 4. Added only representable, in-scope contract content

Updated the [tabs DSDS sample](components/tabs.dsds.yaml) with composition, selection identity, shared registration, child slots, customization boundaries, current scope limits, and selection cancellation. Used `definitions` for contract concepts rather than treating every API property as a variant.

Kept declaration details in source and the future CEM boundary intact. Did not add a link to a nonexistent generated manifest. Behavioral-trait modeling, child usage guidance, upstream merging, and verification-claim ownership remain unresolved in the [modeling log](dsds-decisions.md).

Two validation findings affected the edit:

- The validator rejects multiple `sourceFiles` entries for the same platform. Removed the attempted core-file additions and kept the existing SWC class entry; the context index links the core bases.
- The documentation linter expects guidelines before definitions. Moved the added definitions after existing guidelines without changing those guidelines.

### 5. Replaced the old reading path without losing discoverability

Created a [context index](../../CONTRIBUTOR-DOCS/03_project-planning/03_components/tabs/README.md) linking the spec, decisions, checklist, all three elements in both layers, tests, stories, MDX, migration guide, and separate accessibility input. Linked the spec back to the index.

Replaced the old plan and styling placeholder with small navigation pointers. The accessibility specification links the old styling path and mentions legacy question IDs, so deleting those paths would have weakened navigation or required an out-of-scope edit.

Pinned historical inventory links to the original revision. The index directly links the original unit/Playwright procedures and manual matrices, so they remain discoverable even if the checklist is later retired. Flagged their stale naming and overflow assumptions rather than presenting them as current verified guidance. No new permanent archive was created.

### 6. Checked navigation, preservation, and document size

Ran contributor navigation once before restructuring to establish the existing link-error baseline, then regenerated it after adding the files. The full-tree check retained 27 pre-existing broken links and introduced none. Restored the generator's breadcrumb-only edit to the protected accessibility document so that document remained byte-for-byte unchanged.

Checked the changed Markdown and YAML paths separately, including reference-style links and historical anchors, because the contributor checker does not cover every experiment artifact or external Git permalink.

| Check                                                              | Result for this conversion                                                                               |
| ------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------- |
| DSDS schema validation, system and both component samples together | Passed                                                                                                   |
| DSDS documentation lint                                            | Four existing DSDS-15 warnings; no added warning                                                         |
| Changed-file local links and pinned historical targets/anchors     | Passed                                                                                                   |
| Historical checklist accounting                                    | All 73 original entries represented by contiguous group ranges; completion still unverified              |
| Protected inputs                                                   | Runtime, status light, accessibility document, and existing accessibility/keyboard YAML blocks unchanged |
| Formatting and whitespace                                          | Check the exact changed files, including untracked files; do not rely on `git diff --check` alone        |

Commands used for schema and navigation checks, with `DSDS_ROOT` set to the existing local DSDS checkout:

```sh
node "$DSDS_ROOT/scripts/validate/validate.js" gen2/specs/system.dsds.yaml gen2/specs/components/*.dsds.yaml
node "$DSDS_ROOT/scripts/validate/lint-docs.js" gen2/specs/system.dsds.yaml gen2/specs/components/*.dsds.yaml
node CONTRIBUTOR-DOCS/01_contributor-guides/07_authoring-contributor-docs/update-nav.js
git diff --check
```

Used pinned Prettier `3.8.1` on explicit paths. `CONTRIBUTOR-DOCS` is ignored by the normal formatting invocation, so checked the five new/replaced tabs documents with `--ignore-path /dev/null` rather than claiming the ignored paths were formatted.

Measured the tabs planning directory, including generated navigation and its unchanged 246-line accessibility specification: 3 Markdown files / 1,092 lines before, 6 files / 552 lines after. The spec and experiment notes are outside that count. More files now have distinct purposes; fewer local lines partly reflect linked history, not just deduplication.

## Judgment to preserve before making a skill

Do not automate away the review points exposed here: intended requirements versus source drift, consequential rationale versus routine implementation detail, current constraints versus obsolete scaffolding, and unrecorded completion versus genuinely unfinished work.

The tabs conversion has not established how to handle every migration plan. It also leaves human review of the new reading experience, unresolved component outcomes, historical task dispositions, and the long-term home of reusable procedures open. Evaluate those results and repeat only by explicit choice before turning these notes into an executable skill or changing migration guidance.

[original]: https://github.com/adobe/spectrum-web-components/blob/db8b019de769fa1c4b0d511e748732404f38ce7c/CONTRIBUTOR-DOCS/03_project-planning/03_components/tabs/migration-plan.md
[placeholder]: https://github.com/adobe/spectrum-web-components/blob/db8b019de769fa1c4b0d511e748732404f38ce7c/CONTRIBUTOR-DOCS/03_project-planning/03_components/tabs/rendering-and-styling-migration-analysis.md
