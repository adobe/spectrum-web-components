<!-- Generated breadcrumbs - DO NOT EDIT -->

[CONTRIBUTOR-DOCS](../../../README.md) / [Project planning](../../README.md) / [Components](../README.md) / Tabs

<!-- Document title (editable) -->

# Tabs

<!-- Generated TOC - DO NOT EDIT -->

<details open>
<summary><strong>In this doc</strong></summary>

- [Requirements, decisions, and work](#requirements-decisions-and-work)
- [Implementation and evidence](#implementation-and-evidence)
- [Experiment and historical sources](#experiment-and-historical-sources)

</details>

<details open>
<summary><strong>Beneath this doc</strong></summary>

- [Tabs component accessibility specification](component-accessibility-specification.md)
- [Tabs decisions](decisions.md)
- [Tabs migration checklist](migration-checklist.md)
- [Tabs planning (moved)](migration-plan.md)
- [Tabs styling context (moved)](rendering-and-styling-migration-analysis.md)

</details>

<!-- Document content (editable) -->

Start here for the `swc-tabs`, `swc-tab`, and `swc-tab-panel` family. This is the tabs example in the [spec-first planning experiment](../../../../gen2/specs/experiment-plan.md), not an adopted repository-wide workflow.

## Requirements, decisions, and work

| Question                                                           | Read                                                                                                                                                   |
| ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| What is the intended contract?                                     | [Draft DSDS spec](../../../../gen2/specs/components/tabs.dsds.yaml) and [system metadata](../../../../gen2/specs/system.dsds.yaml)                     |
| Why was an approach chosen, or what design question is still open? | [Component decisions](decisions.md)                                                                                                                    |
| What migration work or evidence still needs reconciliation?        | [Temporary migration checklist](migration-checklist.md)                                                                                                |
| Where are accessibility requirements maintained?                   | [DSDS requirements and contributor test plan](../../../../gen2/specs/components/tabs.dsds.yaml); [accessibility context and history](component-accessibility-specification.md) |
| How do consumers use or upgrade the component?                     | [MDX](../../../../gen2/packages/swc/components/tabs/tabs.mdx) and [migration guide](../../../../gen2/packages/swc/components/tabs/migration-guide.mdx) |

## Implementation and evidence

| Layer or surface              | Links                                                                                                                                                                                                                                                                                                  |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Core behavior                 | [TabsBase](../../../../gen2/packages/core/components/tabs/Tabs.base.ts), [TabBase](../../../../gen2/packages/core/components/tabs/Tab.base.ts), [TabPanelBase](../../../../gen2/packages/core/components/tabs/TabPanel.base.ts), [types](../../../../gen2/packages/core/components/tabs/Tabs.types.ts) |
| SWC rendering                 | [Tabs](../../../../gen2/packages/swc/components/tabs/Tabs.ts), [Tab](../../../../gen2/packages/swc/components/tabs/Tab.ts), [TabPanel](../../../../gen2/packages/swc/components/tabs/TabPanel.ts)                                                                                                      |
| Styling and registration      | [Component directory](../../../../gen2/packages/swc/components/tabs/)                                                                                                                                                                                                                                  |
| Examples and assertions       | [Stories](../../../../gen2/packages/swc/components/tabs/stories/tabs.stories.ts), [behavior tests](../../../../gen2/packages/swc/components/tabs/test/tabs.test.ts), [visual fixtures](../../../../gen2/packages/swc/components/tabs/test/vrt/)                                                        |
| Existing accessibility checks | [Snapshot tests](../../../../gen2/packages/swc/components/tabs/test/tabs.a11y.spec.ts); presence is not evidence that checks passed                                                                                                                                                                    |
| Shared architecture           | [Core/SWC convention](../../02_workstreams/02_gen2-component-migration/02_step-by-step/01_washing-machine-workflow.md#core-vs-swc-where-does-code-go)                                                                                                                                                  |

## Experiment and historical sources

The [inventory](../../../../gen2/specs/tabs-planning-inventory.md) records the source-to-destination assessment. [Experiment modeling decisions](../../../../gen2/specs/dsds-decisions.md) are separate from component decisions.

The [original migration plan](https://github.com/adobe/spectrum-web-components/blob/db8b019de769fa1c4b0d511e748732404f38ce7c/CONTRIBUTOR-DOCS/03_project-planning/03_components/tabs/migration-plan.md) remains available at the pre-extraction revision, including the legacy API, test matrices, and original unchecked tasks. It is historical evidence, not the current contract or work status.

The [historical unit/Playwright procedures](https://github.com/adobe/spectrum-web-components/blob/db8b019de769fa1c4b0d511e748732404f38ce7c/CONTRIBUTOR-DOCS/03_project-planning/03_components/tabs/migration-plan.md#unit-tests-redgreen-tdd) and [manual verification matrices](https://github.com/adobe/spectrum-web-components/blob/db8b019de769fa1c4b0d511e748732404f38ce7c/CONTRIBUTOR-DOCS/03_project-planning/03_components/tabs/migration-plan.md#manual-verification) stay directly discoverable here even if the temporary checklist is retired. They need reconciliation before reuse, particularly obsolete API names and deferred overflow expectations.

For legacy investigation, see [1st-gen source](../../../../1st-gen/packages/tabs/src/) and [tests](../../../../1st-gen/packages/tabs/test/). Existing accessibility references remain in the separate specification and the historical source list.
