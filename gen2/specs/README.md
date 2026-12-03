# Component specs proof of concept

These [Design System Documentation Spec (DSDS)](https://designsystemdocspec.org/) documents explore a spec-first planning workflow for gen2. Status light, tabs, and text field are draft samples, not a complete or verified description of the current implementation.

The goal is to maintain component requirements in DSDS, review implementation-specific details during planning, and eventually generate MDX documentation from the specs. No generator, upstream import, or build integration is included in this proof of concept. Published component documentation remains unchanged; the tabs and text field contributor planning documents have been reconciled with their draft specs.

Start with the [experiment plan](experiment-plan.md) for proposed next steps and review checkpoints. The [exploration log](exploration-log.md) records what changed and why, for use in a later presentation.

## Files

| File                                                            | Purpose                                                                                                                        |
| --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| [System](system.dsds.yaml)                                      | System metadata and placeholder badge and action-button entries needed by status light's alternative references                |
| [Status light](components/status-light.dsds.yaml)               | Status light traits and usage guidelines                                                                                       |
| [Tabs](components/tabs.dsds.yaml)                               | Tabs, tab, and tab-panel entries, including keyboard and event definitions                                                     |
| [Text field](components/text-field.dsds.yaml)                   | Accessibility and migration-plan extraction with usage, current decision precedence, and contributor verification expectations |
| [Decisions log](dsds-decisions.md)                              | Cross-component modeling decisions, proposals, and unresolved questions                                                        |
| [Experiment plan](experiment-plan.md)                           | Scope, content ownership proposals, and phased evaluation                                                                      |
| [Tabs planning inventory](tabs-planning-inventory.md)           | Phase 1 section dispositions, source reconciliation, and comparison with accordion and button plans                            |
| [Tabs supporting assets trial](tabs-supporting-assets-trial.md) | Approved Phase 2 structure, now applied to the tabs planning set                                                               |
| [Exploration log](exploration-log.md)                           | Work completed and reasons for the choices made                                                                                |

Specs live outside the `core` and `swc` packages. Each extraction covers only its requested component or explicitly requested family: text field does not cover text area or combobox. The system document's `metadata.sourceRoot` resolves to the repository root; `sourceFiles` paths are relative to that root.

The [documentation field-ownership map](documentation-field-ownership.md) is the Phase 4 first-item review draft: what belongs in DSDS, declarations, JSDoc, CEM, stories, and MDX before trying generation.

The [parallel MDX drafts](mdx-drafts/README.md) try spec-derived prose for status light and tabs, alongside preserved stories, API blocks, and accessibility guidance. Comparison notes distinguish generated prose, preserved content, missing inputs, and the unresolved tabs registration claim. These drafts are not published Storybook pages.

The [JSDoc and CEM findings](jsdoc-cem-findings.md) record the remaining Phase 4 audits: actual extraction results, duplication and display boundaries, reported user interests, and untested follow-ups. No annotation removals or metadata-enrichment changes are implemented.

## Planning documents

The worked tabs example starts at its [context index](../../CONTRIBUTOR-DOCS/03_project-planning/03_components/tabs/README.md). It links the draft spec, one [component decision record](../../CONTRIBUTOR-DOCS/03_project-planning/03_components/tabs/decisions.md), and a [temporary migration checklist](../../CONTRIBUTOR-DOCS/03_project-planning/03_components/tabs/migration-checklist.md). The old plan and styling-placeholder paths are navigation pointers; the index links the complete historical plan and verification procedures at a fixed revision.

The [Text field accessibility context](../../CONTRIBUTOR-DOCS/03_project-planning/03_components/text-field/component-accessibility-specification.md) retains unique analysis and the unverified legacy Jira inventory. Its [migration plan](../../CONTRIBUTOR-DOCS/03_project-planning/03_components/text-field/migration-plan.md) retains decisions, dependencies, open work, and historical completion marks. Extracted requirements and verification expectations are maintained in DSDS, with immutable references to the original source sections. Text area and combobox documents are unchanged.

The [status light planning directory](../../CONTRIBUTOR-DOCS/03_project-planning/03_components/status-light/) is unchanged. This trial does not establish historical migration completion or verified accessibility compliance.

The [conversion notes](migration-plan-conversion-notes.md) record earlier extraction steps, judgment calls, and checks. The DSDS rule and skill now require the requested component's accessibility and migration inputs plus source reconciliation afterward, unless read-only work or source preservation is explicitly requested.

Spectrum Source may supply shared design requirements later. How to import those requirements and retain SWC-specific details is not decided.

## Validation

Use the validator and documentation linter from a local checkout of the [DSDS repository](https://github.com/somerandomdude/design-system-documentation-schema). The initial samples target schema version `0.23.1`. From the SWC repository root, set `DSDS_ROOT` to that checkout and run:

```sh
node "$DSDS_ROOT/scripts/validate/validate.js" gen2/specs/system.dsds.yaml gen2/specs/components/*.dsds.yaml
node "$DSDS_ROOT/scripts/validate/lint-docs.js" gen2/specs/system.dsds.yaml gen2/specs/components/*.dsds.yaml
```

Validate the system document and component documents together so cross-file references and source paths resolve. The initial expected lint warnings are DSDS-15 (missing when-to-use guidance) on the badge and action-button stubs and the tab and tab-panel entries. Schema validation does not establish that the draft requirements match the implementation or that the referenced tests cover each rule.
