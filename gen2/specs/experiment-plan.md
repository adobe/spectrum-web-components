# Spec-first component planning experiment

Status: retrospective trial through Phase 3, not an adopted migration workflow.

The [exploration log](exploration-log.md) records work completed and choices made so far. The [Phase 1 tabs inventory](tabs-planning-inventory.md) and approved [Phase 2 supporting assets trial](tabs-supporting-assets-trial.md) explain the classification and structure. The [Phase 3 tabs context index](../../CONTRIBUTOR-DOCS/03_project-planning/03_components/tabs/README.md) links the worked example.

## Purpose and scope

Use tabs to investigate whether a component specification can replace repeated requirements in migration planning, while preserving the rationale and implementation context that maintainers need later. Planning would focus on reviewing the desired contract, checking SWC-specific details, and identifying the work needed to meet it rather than rewriting the contract in several documents.

Tabs is the migration-planning trial because it has a plan produced through the washing machine workflow. Status light did not use that workflow and has no migration plan to restructure. Retain its spec as a simpler input for the later MDX-generation probe, not as evidence for the migration-planning trial.

This is a retrospective proof of concept using already-migrated components. It can expose duplication, missing information, and generation constraints. It cannot establish how well the proposed workflow supports a new migration or an upstream specification that we do not yet consume.

The experiment covers five questions:

1. Which existing planning content belongs in DSDS, and which content needs a separate home?
2. How should durable decisions, temporary checklists, and Jira references be maintained?
3. Can humans and a future migration skill find the complete component context without relying on chat history?
4. Which MDX and JSDoc content can be generated or deduplicated without weakening documentation or tooling?
5. How should the spec relate to the Custom Elements Manifest (CEM) and eventually to Spectrum Source?

Do not change migration skills, authoring rules, the CEM pipeline, or published component documentation as part of this planning artifact. Each later probe needs an explicit scope and a review checkpoint. Do not edit Spectrum Source from this experiment.

### Accessibility-spec workstream boundary

Accessibility specifications are the focus of a separate workstream. This experiment focuses on migration planning structure, durable decisions, and the DSDS/MDX/JSDoc/CEM relationship. Treat existing accessibility specifications as reference inputs, not restructuring or audit targets.

Do not redesign their format, move their content into DSDS, rename or consolidate those documents, or undertake an accessibility requirements or test-coverage audit in this experiment. Keep accessibility guidance discoverable and preserve existing content when probing documentation generation. Flag overlap, conflicting guidance, or required changes as coordination dependencies rather than resolving them here.

## Starting point

The [status light](components/status-light.dsds.yaml) and [tabs](components/tabs.dsds.yaml) DSDS documents and [supporting system document](system.dsds.yaml) are committed as draft samples. [Modeling decisions](dsds-decisions.md) records unresolved schema and representation questions.

The primary inventory is the tabs migration plan, with its rendering and styling placeholder accounted for alongside it. Status light documents are background for the later documentation probe, not Phase 1 inventory targets:

| Component    | Existing document                                                                                                                                                                                                                             | Role in this experiment                                                                                             |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| Status light | [Rendering and styling analysis](../../CONTRIBUTOR-DOCS/03_project-planning/03_components/status-light/rendering-and-styling-migration-analysis.md)                                                                                           | Background for the later documentation probe; excluded from the migration-planning inventory                        |
| Tabs         | [Original migration plan](https://github.com/adobe/spectrum-web-components/blob/db8b019de769fa1c4b0d511e748732404f38ce7c/CONTRIBUTOR-DOCS/03_project-planning/03_components/tabs/migration-plan.md)                                           | Primary inventory: API, decisions, deferred scope, and migration tasks; historical source before Phase 3 extraction |
| Tabs         | [Original rendering and styling analysis](https://github.com/adobe/spectrum-web-components/blob/db8b019de769fa1c4b0d511e748732404f38ce7c/CONTRIBUTOR-DOCS/03_project-planning/03_components/tabs/rendering-and-styling-migration-analysis.md) | Primary inventory: placeholder, not a completed analysis                                                            |
| Status light | [Accessibility specification](../../CONTRIBUTOR-DOCS/03_project-planning/03_components/status-light/component-accessibility-specification.md)                                                                                                 | Reference input; maintained by the separate accessibility-spec workstream                                           |
| Tabs         | [Accessibility specification](../../CONTRIBUTOR-DOCS/03_project-planning/03_components/tabs/component-accessibility-specification.md)                                                                                                         | Reference input; maintained by the separate accessibility-spec workstream                                           |

Do not create a retrospective migration plan for status light to make it fit the trial. A second migration-planning candidate is not required for this first pass.

## Proposed content ownership

This classification is being tested in the approved tabs trial, not adopted as a repository-wide workflow.

Accessibility-specific specification structure and DSDS mapping remain with the separate workstream. The ownership proposals below do not authorize extracting or replacing its documents.

| Content                                                                                             | Proposed owner                                                        | Maintenance rule                                                                                                 |
| --------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| Current intended variants, behavior, semantics, usage restrictions, and consumer guidance           | Component DSDS                                                        | Keep requirements in one authored place; use supported DSDS structures, not arbitrary fields                     |
| Implemented names, types, attribute mappings, defaults, inheritance, and callable API               | TypeScript and Lit declarations; generated CEM for tool consumption   | Compare against intended requirements; do not make unsupported API appear implemented by adding it to a manifest |
| API descriptions and metadata not reliably inferred from code                                       | JSDoc initially                                                       | Preserve analyzer inputs and in-editor documentation until a replacement is demonstrated                         |
| Open design questions, reasons for constraints, rejected approaches, and reconsideration conditions | Single component decision record                                      | Distinguish open and settled entries by status; link requirements and evidence; keep after migration             |
| Execution tasks, delivery dependencies, implementation blockers, review outcomes, and Jira tracking | Temporary migration checklist or ongoing work tracker                 | Link design questions to the decision record; Jira remains authoritative for ticket status                       |
| Legacy API inventories, breaking-change analysis, and completed migration checklists                | Migration history and consumer migration guide, according to audience | Remove from the active work surface only after preserving useful history and live deferred work                  |
| Story imports, runnable examples, and Storybook-specific wiring                                     | Stories and MDX composition initially                                 | Link from generated guidance where possible; do not duplicate API tables already generated from CEM              |

Separate a requirement from its justification. For example, the spec can state the supported activation modes and default. The decision record can explain why automatic activation was chosen and which panel-loading assumptions should be revisited before changing that choice. When a decision changes the intended contract, update the spec and record the reason in the decision record; do not maintain a second API contract in a section called "API decisions."

### Supporting document shape and lifecycle

Use one component-level `decisions.md` as the home for tabs design questions and decision rationale, rather than scattering them across top-level blockers, API tables, and a final decision log. Keep open questions and settled decisions distinguishable by status within that document. A decision entry needs a stable identifier, status, decision or question, rationale, rejected alternatives where relevant, evidence, and reconsideration conditions. Other documents link to the entry rather than maintaining another account of the decision. This is the chosen direction for the trial, not an adopted repository-wide template.

Use descriptive identifiers such as `D-activation-default`, where `D-` means decision, rather than opaque numbers such as `Q20`. In prose, links, and agent responses, name the topic rather than citing an identifier alone: “the automatic activation default” or “D-activation-default (automatic activation default).” Readers should not have to memorize identifiers or follow a link just to learn what is being discussed. Retain legacy question numbers only for traceability. The prefix does not create a stable Markdown anchor; heading changes still require updating incoming links.

Trial a separate, temporary migration checklist for execution tasks, linked to requirements and decisions rather than repeating them. Once migration completion is verified, retire or archive completed migration tasks; do not leave them looking like active work. Do not mark historical tasks complete merely because the component exists. Preserve deferred work, useful validation evidence, and the decision rationale.

Reusable verification procedures are not disposable migration tasks. Preserve links to existing accessibility verification guidance without restructuring it. Git history can preserve obsolete scaffolding, but future contributors should not have to search history to find an active constraint or warning.

Decide how much migration history needs a visible archive after reconciling the inventory. Do not create extra supporting documents without a distinct purpose. The experiment-wide `dsds-decisions.md` remains separate from component decisions.

### Where should supporting documents live?

For the first comparison, leave component planning in `CONTRIBUTOR-DOCS/03_project-planning/03_components/` and keep the specifications in `gen2/specs/`. This reuses the locations contributors and skills already know. Co-location beside each spec is an alternative to evaluate, not a prerequisite for the experiment.

Directory separation is manageable if links are explicit. Trial a tabs context entry point linking its spec, decision record, migration checklist, core and SWC source, tests, stories, MDX, and consumer migration guide, including related child entries. Test that a fresh reader can follow those links without knowing a filename from chat history.

If a plan is renamed, update inbound links and generated contributor navigation in the same change. A rename is justified only if the resulting document has an ongoing purpose beyond migration; it is not an automatic cleanup step.

## Phases and review checkpoints

### Phase 1: Inventory and reconcile

- [x] Classify the substantive content of the tabs migration plan using the ownership table above, and account for the tabs rendering and styling placeholder. Record each source section's destination or reason for retention; keep the tabs accessibility specification as a linked input.
- [x] Compare in-scope proposed requirements with current TypeScript, tests, stories, and MDX. Classify conflicts as unresolved design questions, implementation differences, or stale documentation rather than silently treating either side as authoritative. Flag accessibility-specific conflicts for coordination.
- [x] Identify metadata whose ownership or evidence needs clarification, including existing accessibility-related `checkedBy` claims, without auditing or changing those claims in this experiment.
- [x] Select concrete examples of durable rationale and temporary tasks from tabs. Account for gaps in the tabs DSDS sample.

Output: a reviewable source-to-destination inventory for the tabs migration plan and its styling placeholder, with an explicit disposition for every substantive section and links to reference inputs and coordination dependencies. Review it before editing or removing existing plans.

Review draft: [Tabs planning inventory](tabs-planning-inventory.md), including document comparisons with accordion and button. These checks record inventory work, not approval of the dispositions or verification of historical migration completion.

### Phase 2: Agree on the supporting assets

- [x] Trial the single component decision record and separate migration checklist against the inventory, keeping intended requirements in the spec and linking rather than duplicating decisions.
- [x] Review the proposed filenames and history disposition, including extraction rather than a direct rename of the existing plan. Accessibility specifications are excluded.
- [x] Define the component context entry point and verify that it reaches both implementation layers and the whole tabs family.
- [x] Record which schema questions remain unresolved instead of hiding them in generator-specific behavior.

Output: an approved supporting-document structure for tabs, including the checklist lifecycle and link strategy. Keep the existing workflow unchanged.

Reviewed on 2026-11-30: [Tabs supporting assets trial](tabs-supporting-assets-trial.md). The supporting-document structure is approved and applied in Phase 3.

### Phase 3: Restructure the tabs planning set

- [x] Update the specs and in-scope supporting documents according to the reviewed inventory. Preserve meaningful rationale, references, and deferred work; leave accessibility specifications and their requirements unchanged.
- [x] Replace repeated requirements with links where practical. Do not force content into a DSDS field that cannot represent it accurately.
- [x] Repair inbound links and regenerate contributor navigation if the restructure requires it.
- [x] Validate DSDS, review in-scope content accuracy, and compare the result with the original inventory for lost information. Record accessibility-related questions as coordination dependencies rather than conducting a separate review.

Output: one worked tabs planning example and an account of what became clearer, what became harder, and what still requires judgment. Leave status light's planning documents unchanged. Do not present this as a proven end-to-end migration workflow.

Worked example: [Tabs context index](../../CONTRIBUTOR-DOCS/03_project-planning/03_components/tabs/README.md). Requirements, rationale, and temporary work now have distinct entry points. Recorded decisions are separated from source-observed outcomes without recovered approval. Both old filenames remain navigation pointers so existing references, especially the separate accessibility input, remain usable.

The smaller active reading surface relies more on links: historical inventories and verification procedures are preserved at a fixed Git revision rather than maintained as live tables. The checklist accounts for all 73 original unchecked entries by group without asserting completion. Human review still needs to confirm unresolved component outcomes and the future location of reusable procedures before checklist retirement. [The exploration log](exploration-log.md) records the structural comparison.

The [conversion notes](migration-plan-conversion-notes.md) capture this extraction as material for a possible future skill, without changing skills now. DSDS validation passed with the four existing documentation warnings. Contributor navigation was regenerated; its 27 pre-existing link errors remain outside this conversion, with no new errors. Scoped path and historical-anchor checks passed. These checks do not verify component behavior or historical migration sign-off.

### Phase 4: Probe documentation and metadata generation

- [x] Define a field-ownership map for DSDS, source declarations, JSDoc, CEM, stories, and MDX before generating anything.
- [x] Produce a parallel MDX draft for status light, then tabs. Cover usage, options, and behavior where the spec has sufficient information. Preserve existing accessibility guidance or reference it unchanged; do not generate new accessibility requirements. Preserve story references and existing CEM-backed API rendering; show missing content explicitly.
- [x] Audit JSDoc duplication with concrete examples. Keep compiler/runtime declarations, analyzer-required tags, and useful editor descriptions unless a replacement preserves those consumers.
- [x] Generate and inspect the CEM using the existing pipeline. Compare intended spec information with extracted implementation data and decide whether validation, documentation generation, or narrowly scoped enrichment addresses each gap.

Output: side-by-side documentation examples and a metadata ownership recommendation. Evaluate readable output, deterministic regeneration, preservation of examples and API information, and failure behavior for missing or conflicting data. Keep generated drafts separate from maintained docs until reviewed.

First-item review draft: [Documentation field ownership](documentation-field-ownership.md). It distinguishes authored requirements, implemented facts, API annotations, generated metadata, executable examples, and page composition. The pipeline was inspected without producing a CEM or MDX draft. Review the map and its recorded gaps before proceeding to generation; the checked item records a completed draft, not adoption or approval of its proposals.

Second-item review drafts: [Parallel MDX comparison](mdx-drafts/README.md), with status light followed by tabs. The agent-produced drafts retain existing story/API wiring and accessibility text, label preserved material and missing inputs, and withhold the conflicting tabs registration recipe. They remain outside Storybook discovery. This tests prose drafting, not a deterministic generator or rendered-page integration.

The [comparison findings and questions](mdx-drafts/README.md#comparison-findings-and-questions) record the separate-agent review, recovered provenance, draft-author explanations, and unresolved recommendations. They distinguish incomplete spec input from deliberate content placement and copied material. A clean spec-driven rebuild, spec corrections, and Storybook preview remain proposed follow-ups, not work completed by the checked draft item.

Third/fourth-item evidence: [JSDoc and CEM findings](jsdoc-cem-findings.md). The existing analyzer generated a manifest from source revision `bbb52c1fdd`; scoped inspection exposed annotation precedence, inherited size/default gaps, and extraction/display distinctions. The audit recommends retaining analyzer/editor inputs and evaluating agreement checks, with direct spec-read documentation as a future direction. Checked items record completed investigations, not safe tag deletion or an implemented ownership change. Removal experiments, rendered review, and remaining consumer/lifecycle questions are explicit follow-ups; Phase 5 evaluation remains open.

### Phase 5: Evaluate before changing the workflow

- [ ] Decide whether the result reduces independently maintained copies of the same requirement without losing context or adding more manual synchronization.
- [ ] Check that a reader can explain the contract, rationale, remaining work, and validation evidence using the repository alone.
- [ ] Record limitations of the retrospective pilot. Repeat with a not-yet-migrated component and a suitable Spectrum Source input when available before claiming forward-workflow validation.
- [ ] Choose to adopt, revise, or stop. Only after adoption should a separate change update planning and documentation skills, JSDoc guidance, and consistency checks. Coordinate any accessibility-spec or accessibility-skill implications with the separate workstream rather than taking them on here.

Output: an evidence-backed recommendation, not automatic adoption. Pausing until an upstream sample is ready is a valid result.

## CEM boundary to preserve

The CEM is generated API metadata, not a replacement for a design specification or a migration plan. Today, the analyzer reads TypeScript, Lit metadata, and JSDoc. Storybook uses the result for API tables and controls. The generated JSON is not hand-authored.

The initial direction to evaluate is:

```text
Shared design requirements (eventually Spectrum Source)
    + reviewed SWC-specific requirements
        -> intended component specification
        -> implementation and source annotations
        -> generated CEM

Specification + stories + CEM-backed API blocks
        -> consumer documentation

Compare specification and extracted API
        -> report mismatches for review
```

These are proposed relationships, not an implemented pipeline. Upstream design requirements can inform the implementation and its documentation, and therefore the CEM indirectly. Direct enrichment is a later option only for explicitly owned metadata, with conflict checks. Never overwrite an extracted type, attribute mapping, or default solely to make the output match a design that is not implemented.

## Evidence and presentation record

Add short entries to [the exploration log](exploration-log.md) as work happens: what changed and why, with evidence links where useful. Include unsuccessful attempts when there are some to record. Keep background explanations and proposed work out of the log. Update [the modeling decisions log](dsds-decisions.md) when a DSDS modeling question is actually settled.

Keep detailed probe findings, source evidence, questions, and limitations beside the probe artifacts; for the MDX trial, use the [draft comparison record](mdx-drafts/README.md#comparison-findings-and-questions). Link that record here and summarize only the most useful observations in the exploration log. Findings and recommendations are not settled decisions.

The [JSDoc/CEM record](jsdoc-cem-findings.md) holds the metadata audit evidence, reported user interests and directions, corrections, and completion limits. Keep actual extraction separate from downstream display and proposed future information flow.

The presentation should distinguish what exists, what was observed, what is proposed, and what remains untested. Do not treat a validating YAML file as proof of component correctness, reduced maintenance, or successful documentation generation.
