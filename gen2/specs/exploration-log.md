# Spec-first planning exploration log

A record of what changed and why. Future work belongs in the [experiment plan](experiment-plan.md); detailed DSDS modeling choices are in the [decisions log](dsds-decisions.md).

## 2026-11-30: Establishing the proof of concept

The starting question: could migration planning focus on reviewing a component spec and its SWC-specific details, rather than writing requirements again in each planning document?

| What changed                                                                                                                                                                                                                         | Why                                                                                                                                                                                                                                                                                |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Added draft DSDS specs for status light and tabs, plus a supporting system document                                                                                                                                                  | Use an existing simple component and a multi-element component to explore how the spec fits SWC                                                                                                                                                                                    |
| Put the specs in `gen2/specs/` and committed the initial files in `60da77ed67`                                                                                                                                                       | Make them accessible in the repository without assigning the component contract to either `core` or `swc`                                                                                                                                                                          |
| Removed `traitGroups` from the status light sample and revalidated it                                                                                                                                                                | A flat variant trait was sufficient; custom grouping was unnecessary                                                                                                                                                                                                               |
| Wrote an experiment plan before restructuring the component plans or changing skills                                                                                                                                                 | Work out what is useful before changing the established migration workflow                                                                                                                                                                                                         |
| Kept accessibility specifications as reference inputs, not restructuring targets                                                                                                                                                     | Accessibility-spec work is being handled separately                                                                                                                                                                                                                                |
| Narrowed the migration-planning trial to tabs; retained status light for the later MDX-generation probe                                                                                                                              | Status light did not use the washing machine workflow, so it has no representative migration plan to restructure                                                                                                                                                                   |
| Added a [tabs planning inventory](tabs-planning-inventory.md), checked selected claims against source and docs, and compared accordion and button plans                                                                              | Separate enduring requirements and rationale from stale status and temporary tasks before proposing a restructure                                                                                                                                                                  |
| Drafted a [supporting assets trial](tabs-supporting-assets-trial.md) with example decisions, checklist retirement rules, and a linked tabs context index                                                                             | Check that the proposed split has a home for the inventoried content before moving or removing original documents                                                                                                                                                                  |
| Applied the approved split to tabs: [context index](../../CONTRIBUTOR-DOCS/03_project-planning/03_components/tabs/README.md), one decision record, a temporary checklist, and supported non-accessibility contract additions in DSDS | Separate what, why, and work tracking; retain unknown outcomes and all 73 historical unchecked tasks without declaring them complete                                                                                                                                               |
| Measured the tabs planning folder before/after: **3 to 6 Markdown files; 1,092 to 552 lines (49.5% fewer)**, excluding DSDS and experiment notes                                                                                     | Counts include generated navigation and the unchanged 246-line accessibility spec. Three focused documents replace the old plan, plus two navigation pointers. Historical inventories and test matrices are linked at a fixed revision, so the reduction is not all deduplication. |

Recorded the extraction steps, judgment calls, and checks in [conversion notes](migration-plan-conversion-notes.md) as source material for a possible future skill. No skill was added or changed.

### Observation: Migration checklists outlive their usefulness

All three surveyed migration plans (tabs, accordion, and button) contain unchecked items. Some are stale: button's task to update the workstream status table is unchecked even though its row is fully checked. We have not established whether the remaining unchecked items represent unfinished work or unrecorded completion.

This supports trying a separate, temporary migration checklist rather than mixing execution tracking with enduring requirements and decisions. Before retiring it, reconcile unchecked items and transfer genuine unfinished work to tracked follow-ups.

### Observation: Scattered decisions are hard to reason about

The tabs plan spreads decision-related content across top-level blockers, gen2 API decisions, recently resolved items, and a final decision record. This makes it difficult to review decisions together or ask an agent why a particular approach was chosen.

Changed the trial direction from a combined supporting plan to one component-level decision document. The spec states the current intended contract; the decision record explains why and holds open design questions with clear statuses. When a decision changes a requirement, update the spec and link the rationale rather than maintaining duplicate API tables or decision summaries.

### What has not happened yet

At the end of Phase 3, tabs planning had been restructured; status light's planning documents and existing accessibility specification content were unchanged. MDX generation and JSDoc deduplication had not been tried, and no CEM or workflow-skill changes had been made.

These are already-migrated components. They let us explore the document structure, but do not yet prove that it improves a new migration. Spectrum Source consumption remains future work.

## 2026-12-01: The in-progress workflow remains untested

The tabs context index demonstrates a post-migration reading path, including links to finished consumer docs. During migration, it could instead link to the target spec, open decisions, active checklist, and drafts as they become available. We have demonstrated retrospective information cleanup, not yet that the split supports task sequencing, blockers, and review gates during an active migration.

### Observation: Decision references need human-readable context

Review surfaced a previously unstated pain point: agents cite identifiers such as `Q20` without explaining the topic, leaving the reader to remember the number or look it up. Descriptive IDs such as `D-activation-default` help address this. Recorded the convention in the experiment plan: name the topic in prose, links, and agent responses rather than citing an ID alone; keep legacy numbers only for traceability.

### Phase 4: Map ownership before generating

Drafted a [field-ownership map](documentation-field-ownership.md) after tracing the current analyzer, Storybook blocks, and status light/tabs inputs. Existing pages already combine story metadata, CEM-backed API tables, and MDX prose; a spec-to-MDX probe should preserve those boundaries rather than duplicate the whole page. Recorded missing spec prose and a tabs registration claim that disagrees with source. No MDX or CEM was generated, and no JSDoc or skills were changed.

### Phase 4: Try parallel MDX drafts

Produced [status light and tabs drafts](mdx-drafts/README.md) using DSDS for usage and option prose, plus tabs composition and event guidance. Preserved existing stories, header/footer blocks, and accessibility text; marked missing anatomy/wrapping input and withheld the conflicting tabs registration recipe. The trial still needs manually supplied section/story mapping and preservation decisions, so it does not demonstrate deterministic regeneration. Maintained docs, specs, source, JSDoc, and skills are unchanged; no CEM was generated or Storybook route added.

Correction: I first read the drafts' new Usage sections as information the spec added, but the specs were AI-generated from existing documentation, so that claim didn't hold; the section appears because the spec gives the page a different backbone than the skill the maintained MDX follows.

### Phase 4: Record the draft comparison

Recorded the separate-agent review and draft-author answers in the [comparison findings](mdx-drafts/README.md#comparison-findings-and-questions). New Usage sections mainly reorganize existing guidance; copied anatomy and wrapping prose masks incomplete spec inputs. Tabs' omitted direction keys were a deliberate placement choice, not a spec gap. The wrapping story already contains the `max-inline-size` example, and the registration claim traces to an unsupported expansion of historical plan wording. No requirements, drafts, or implementation were changed by this review; grouping, provenance, and a clean spec-driven rebuild remain open.

## 2026-12-02: JSDoc and CEM expose different consumers

Integrated the [JSDoc/CEM audit](jsdoc-cem-findings.md). Most source documentation still serves extraction or editor help; status light's variant tag overrides field wording, and its concrete CEM loses the size default and component-specific size explanation. `@internal` removes members rather than merely labeling them. Corrected the handoff's claim about class descriptions: they exist in CEM but are not rendered by the inspected API table.

The follow-up discussion favored exploring direct spec-read documentation over generated JSDoc, while retaining code/API agreement checks and useful editor descriptions. Questions about examples, release facts, and a public description containing a tentative removal plan exposed separate ownership needs. These are directions to evaluate, not implemented changes; the scoped audits are complete, but rendering and safe-removal experiments remain untested.
