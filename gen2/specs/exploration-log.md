# Spec-first planning exploration log

A record of what changed and why. Future work belongs in the [experiment plan](experiment-plan.md); detailed DSDS modeling choices are in the [decisions log](dsds-decisions.md).

## 2026-11-30: Establishing the proof of concept

The starting question: could migration planning focus on reviewing a component spec and its SWC-specific details, rather than writing requirements again in each planning document?

| What changed                                                                                            | Why                                                                                                              |
| ------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| Added draft DSDS specs for status light and tabs, plus a supporting system document                     | Use an existing simple component and a multi-element component to explore how the spec fits SWC                  |
| Put the specs in `gen2/specs/` and committed the initial files in `60da77ed67`                          | Make them accessible in the repository without assigning the component contract to either `core` or `swc`        |
| Removed `traitGroups` from the status light sample and revalidated it                                   | A flat variant trait was sufficient; custom grouping was unnecessary                                             |
| Wrote an experiment plan before restructuring the component plans or changing skills                    | Work out what is useful before changing the established migration workflow                                       |
| Kept accessibility specifications as reference inputs, not restructuring targets                        | Accessibility-spec work is being handled separately                                                              |
| Narrowed the migration-planning trial to tabs; retained status light for the later MDX-generation probe | Status light did not use the washing machine workflow, so it has no representative migration plan to restructure |

### What has not happened yet

The existing component plans have not been restructured. MDX generation and JSDoc deduplication have not been tried, and no CEM or workflow-skill changes have been made.

These are already-migrated components. They let us explore the document structure, but do not yet prove that it improves a new migration. Spectrum Source consumption remains future work.
