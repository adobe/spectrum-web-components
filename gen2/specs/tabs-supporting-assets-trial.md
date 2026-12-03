# Tabs supporting assets trial

Phase 2 structure approved on 2026-11-30 and applied in Phase 3. This review artifact records the agreed shape, not a second maintained component decision record. Start at the [actual tabs context index](../../CONTRIBUTOR-DOCS/03_project-planning/03_components/tabs/README.md).

## 1. Proposed files and responsibilities

Keep the spec in `gen2/specs/` and supporting documents in the existing tabs contributor-planning directory for this trial.

| File                                                                | Responsibility                                                                                                | Lifecycle                    |
| ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- | ---------------------------- |
| `gen2/specs/components/tabs.dsds.yaml`                              | Current intended contract, with source/API references. No execution status or decision history.               | Maintained after migration   |
| `CONTRIBUTOR-DOCS/03_project-planning/03_components/tabs/README.md` | Small context index linking the whole component family. No repeated decisions or API summary.                 | Maintained after migration   |
| `decisions.md` in that planning directory                           | One home for open design questions, settled rationale, rejected alternatives, and reconsideration conditions. | Maintained after migration   |
| `migration-checklist.md` in that planning directory                 | Execution tasks, evidence, and links to decisions and tracked follow-ups.                                     | Retired after reconciliation |
| Existing `component-accessibility-specification.md`                 | Separate workstream's specification, linked without restructuring.                                            | Unchanged by this trial      |

Do not simply rename `migration-plan.md` to `decisions.md`: too much of it is contract, execution tracking, or legacy comparison rather than rationale. Phase 3 extracted the relevant content and replaced the old plan and styling placeholder with navigation pointers. These preserve existing references, including those in the unchanged accessibility specification, without maintaining another plan.

Do not create a permanent migration-history file by default. Keep useful consumer instructions in the migration guide and rationale in the decision record. Git history can preserve obsolete inventories and scaffolding. If extraction reveals useful history with no other home, keep that material visible until its disposition is reviewed rather than deleting it to fit the proposed layout.

## 2. Trial decision record

Use descriptive, stable IDs so links survive reordering. Keep the question and its eventual answer in the same entry. Status distinguishes `open`, `decided`, and `superseded`; a decision to defer a feature is still a decided scope choice, not proof that its delivery work is complete.

A compact entry contains the decision or question, reason, alternatives, evidence, and conditions for reconsideration. Unknown rationale stays unknown. Other documents link to the entry rather than copying its explanation. An index, if needed, contains only links and statuses.

The three reviewed examples now live in the component decision record. “Decided” means the original plan explicitly records an outcome, not that this experiment recovered independent approval evidence or made a new product decision.

### D-activation-default: Automatic activation by default

[Read D-activation-default](../../CONTRIBUTOR-DOCS/03_project-planning/03_components/tabs/decisions.md#d-activation-default-automatic-activation-by-default).

### D-overflow-scope: Defer overflow instead of porting scroll controls

[Read D-overflow-scope](../../CONTRIBUTOR-DOCS/03_project-planning/03_components/tabs/decisions.md#d-overflow-scope-defer-overflow-instead-of-porting-scroll-controls).

### D-change-event: Confirm the recorded naming outcome

[Read D-change-event](../../CONTRIBUTOR-DOCS/03_project-planning/03_components/tabs/decisions.md#d-change-event-confirm-the-event-naming-outcome).

## 3. Trial migration checklist and retirement rule

The checklist tracks actions, not another account of the design. These examples test that boundary; they do not replace all 73 historical tasks.

| Example action                                              | Evidence or dependency                                                                                                                      | Closure condition                                                                                                                                                                                                    |
| ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Reconcile the event-naming review record                    | Link to D-change-event in the decision record; in this trial, [use the example above](#d-change-event-confirm-the-recorded-naming-outcome). | Record the outcome or explicitly retain the unresolved review; do not check it off from source agreement alone.                                                                                                      |
| Reconcile the old “document `enableTabsScroll` rename” task | Link to D-overflow-scope; in this trial, [use the example above](#d-overflow-scope-defer-overflow-instead-of-porting-scroll-controls).      | Replace the obsolete rename instruction with the agreed deferral disposition and verified follow-up tracking.                                                                                                        |
| Reconcile migration completion evidence                     | Link to existing review/CI records, consumer docs, and the original checklist. Accessibility verification remains with its owner.           | Distinguish work demonstrated complete, obsolete tasks, missing evidence, and genuinely unfinished work. Do not infer completion from an existing file or perform a new component-wide audit just to fill old boxes. |

For active work, a normal checkbox is sufficient when its meaning is explicit: checked means the action and its closure condition are satisfied. Use a short note for a task that is obsolete, awaiting evidence, or transferred to a ticket; do not use a checkmark to mean all three.

Before removing the checklist, account for every remaining item. Preserve useful validation evidence in the existing PR or work tracker, transfer live work to verified tickets, and keep decision rationale in `decisions.md`. If work has no durable destination yet, keep that item visible. After reconciliation, the checklist can be removed or archived without becoming another permanently maintained document.

## 4. Inventory fit and context entry point

The [Phase 1 table](tabs-planning-inventory.md#1-section-by-section-disposition) retains the detailed source mapping. Applying this structure gives each category a home:

| Existing content                                                                | Destination in the trial                                                                                                                                                                                               |
| ------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Implementation status, TL;DR, and routine core/SWC file layout                  | Context links only where useful; contract details go to the spec, consumer explanation to MDX. No replacement status essay.                                                                                            |
| Top blockers, recently resolved items, API rationale, and final decision tables | Consolidate design questions and rationale into `decisions.md`. API facts alone go to the spec/source contract, not the decision record. Delivery blockers remain checklist items linked to any relevant decision.     |
| Dependencies and architecture constraints                                       | Current composition/API links in spec/context; non-obvious choices in decisions; unmet delivery prerequisites in the checklist or tracker. No second package manifest.                                                 |
| Changes overview and legacy API inventory                                       | Current requirements in the spec, upgrade instructions in the existing migration guide, consequential reasons in decisions. Obsolete inventories remain recoverable in Git rather than becoming another live contract. |
| Behavioral requirements and accessibility references                            | In-scope intended behavior in spec; existing accessibility specification stays linked and unchanged. Do not resolve accessibility-specific conflicts here.                                                             |
| Migration checklist and verification questions                                  | Temporary checklist with evidence or follow-up links.                                                                                                                                                                  |
| References and styling placeholder                                              | Attach useful references to their requirement, decision, or context entry. No substantive styling findings exist to extract from the placeholder.                                                                      |

The tabs `README.md` is now the [maintained context index](../../CONTRIBUTOR-DOCS/03_project-planning/03_components/tabs/README.md). The table below records the coverage reviewed in Phase 2:

| Context                                    | Existing destination                                                                                                                                                                                                                                                |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Intended contract and experiment modeling  | [Tabs spec](components/tabs.dsds.yaml), [system](system.dsds.yaml), [DSDS modeling decisions](dsds-decisions.md)                                                                                                                                                    |
| Component decisions and execution tracking | [Decision record](../../CONTRIBUTOR-DOCS/03_project-planning/03_components/tabs/decisions.md) and [temporary checklist](../../CONTRIBUTOR-DOCS/03_project-planning/03_components/tabs/migration-checklist.md)                                                       |
| Core behavior for all three elements       | [TabsBase](../packages/core/components/tabs/Tabs.base.ts), [TabBase](../packages/core/components/tabs/Tab.base.ts), [TabPanelBase](../packages/core/components/tabs/TabPanel.base.ts), [types](../packages/core/components/tabs/Tabs.types.ts)                      |
| SWC rendering and styles                   | [Tabs](../packages/swc/components/tabs/Tabs.ts), [Tab](../packages/swc/components/tabs/Tab.ts), [TabPanel](../packages/swc/components/tabs/TabPanel.ts); [component directory](../packages/swc/components/tabs/) contains their styles and registration entrypoints |
| Behavior assertions and visual fixtures    | [Tests](../packages/swc/components/tabs/test/tabs.test.ts), [visual stories](../packages/swc/components/tabs/test/vrt/)                                                                                                                                             |
| Consumer surfaces                          | [Stories](../packages/swc/components/tabs/stories/tabs.stories.ts), [MDX](../packages/swc/components/tabs/tabs.mdx), [migration guide](../packages/swc/components/tabs/migration-guide.mdx)                                                                         |
| Separate accessibility input               | [Accessibility specification](../../CONTRIBUTOR-DOCS/03_project-planning/03_components/tabs/component-accessibility-specification.md)                                                                                                                               |

The index reaches both layers and the whole component family without requiring filenames from chat. It demonstrates link coverage, not a fresh-reader usability study or full spec/implementation agreement. Phase 3 added reciprocal links and actual supporting files; remaining component reconciliations stay explicit.

## 5. Boundaries still to settle

Splitting the documents does not settle how to represent component information in DSDS YAML, such as whether activation mode is a variant trait. Keep these questions in the [experiment-wide DSDS decisions log](dsds-decisions.md), not in tabs' component decision record:

- Whether behavioral configuration stays a variant trait or uses another supported section.
- How parent/child grouping and child usage guidance should be represented.
- How API metadata, defaults/display order, and a future CEM reference divide ownership without duplicating declarations.
- How verification claims apply to consumer-authored markup. Coordinate accessibility-related claims with the separate workstream rather than auditing them here.
- How future Spectrum Source input combines with SWC-specific requirements. No upstream import or merge behavior is defined by this trial.

**Review outcome:** Reviewed and approved on 2026-11-30, including the filenames, context index, history disposition, and example entry shape. Phase 3 applies that structure without treating it as approval of unresolved historical component decisions.
