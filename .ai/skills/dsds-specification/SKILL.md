---
name: dsds-specification
description: Author, extract, update, or review gen2 Design System Documentation Spec (DSDS) component requirements. DSDS authoring requests use the component accessibility specification and migration documents, then reconcile those sources to remove covered duplication and preserve context, decisions, and live work. Review-only requests remain read-only; published documentation generation is separate.
---

# DSDS specification authoring and review

Use this skill for explicitly requested DSDS work. The path-scoped constraints are in [the DSDS rule](../../rules/dsds-specification.md). Authoring, extracting, or updating DSDS includes reconciling the selected component's source planning documents afterward; do not require a second cleanup request. Respect an explicit read-only or source-preservation constraint. This default does not replace migration-phase skills or authorize pipeline changes.

## 1. Establish scope and inputs

Read [the specs entry point](../../../gen2/specs/README.md), [experiment plan](../../../gen2/specs/experiment-plan.md), and [modeling decisions](../../../gen2/specs/dsds-decisions.md). Identify the component family, requested output, schema version, draft or agreed status, and workstream boundaries. Do not infer approval from a committed file or checked experiment task.

Start at the component context index when one exists. Follow its spec, decisions, implementation, and relevant test/story/doc links; otherwise locate only the inputs needed for the requested slice. Include core bases and mixins when the SWC class delegates behavior. Read any applicable directory instructions before editing outside `.ai/`.

Always read the selected component's `component-accessibility-specification.md` and migration documents: `migration-plan.md`, available rendering/styling analysis, and any existing split decision record or migration checklist. Extract purpose, usage, semantics, supported options, behavior, and verification expectations from these inputs together. Explicit later decisions can supersede older recommendations; identify that provenance rather than silently treating every source sentence as current. Missing documents are a reported limitation, not permission to invent a plan or expand to unrelated components.

Keep the requested component boundary explicit. Shared mixins, a combined legacy analysis, or sibling references do not authorize specifying or reconciling those siblings. For example, text-field DSDS covers only text field, not text area or combobox. Alternative-component names may explain when not to use the selected component; they do not import those components' contracts or verification plans. Leave sibling specifications and plans for their own DSDS requests.

Use the upstream schema and normative documentation matching the declared version. The current samples use `0.23.1`; the upstream website may describe a newer draft. Do not transplant newer field names or `checkedBy` values into older documents. A version upgrade needs an explicitly scoped migration and matching validation tools.

The system document supplies `metadata.sourceRoot`, which currently resolves to the SWC repository root. Its placeholder entries resolve sample references; they are not complete component specifications. Parent/child grouping, behavioral traits, lifecycle ownership, upstream imports, and default/display ordering remain subject to the modeling decisions, not universal conventions.

## 2. Classify information before writing

Use [the field-ownership map](../../../gen2/specs/documentation-field-ownership.md) and [JSDoc/CEM findings](../../../gen2/specs/jsdoc-cem-findings.md) to distinguish authored intent, implementation evidence, extraction, and display.

| Information                                                                           | Owner or input                                                                     |
| ------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| Agreed intended purpose, options, states, behavior, and usage restrictions            | DSDS requirements                                                                  |
| Implemented names, types, attribute mappings, defaults, inheritance, and callable API | Source declarations and runtime logic; generated CEM for tool consumption          |
| API explanations and extraction/editor metadata                                       | Source JSDoc until a replacement is demonstrated                                   |
| Questions, reasons, alternatives, and reconsideration conditions                      | One durable component decision record                                              |
| Delivery actions, dependencies, and completion evidence                               | Temporary checklist or verified work tracker                                       |
| Runnable examples, interactions, and visual fixtures                                  | Stories and existing example helpers                                               |
| Page composition and API rendering                                                    | MDX, story metadata, and existing CEM-backed blocks                                |
| Consumer upgrade instructions                                                         | Migration guide informed by verified legacy/current differences                    |
| Accessibility requirements and verification expectations                              | DSDS for the requested extraction; unique analysis stays in accessibility Markdown |

Split mixed passages rather than copying whole API or planning tables into traits. CSS-only hover/focus states are not necessarily attributes or CEM properties. Keep intended defaults, runtime defaults, automatic attribute presence, and display order distinct. Treat sample lifecycle values as provisional until confirmed.

## 3. Author supported requirements with provenance

For each extracted or materially changed requirement, retain its supporting source or evidence link in an appropriate DSDS field or scoped review record. Distinguish direct extraction, synthesis, recommendation, and unresolved intent. Do not create another permanent document solely to repeat the spec.

Use stable descriptive IDs for items that other content needs to reference. Keep links and relationship fields consistent with the declared version; do not use a file relationship for ordinary implementation files. Use namespaced extensions only for a demonstrated SWC need, and record unsettled modeling choices rather than inventing schema fields. In particular, do not add `traitType: behavior` to resolve the current behavioral-option question.

Verify claims at the controlling implementation path. A registration recipe requires checking registration modules, transitive imports, and package exports, not just a class description. The [tabs registration finding](../../../gen2/specs/mdx-drafts/README.md#tabs-registration-an-unsupported-expansion-of-historical-wording) shows how "single entrypoint" was incorrectly expanded into "registers all three elements."

When inputs disagree, classify the issue as a possible draft-spec error, implementation drift from an agreed contract, stale documentation, or an unresolved contract decision. Give evidence and a recommended resolution; do not make code conform to an unsupported extracted sentence or silently make agreed requirements conform to code.

Do not remove JSDoc based on apparent prose duplication or absent Storybook display. Analyzer precedence, inherited metadata, editor consumers, and rendered API tables need separate evidence. Never hand-edit CEM or overwrite extracted types/defaults to hide disagreement.

Preserve existing accessibility guidance within the selected scope, transferring covered requirements into DSDS before source cleanup. Flag unresolved conflicts for coordination; do not invent new semantic decisions or infer coverage from referenced tests. Keep the existing accessibility document as context rather than relocating it or maintaining a second contract.

### Lossless accessibility migration gate

Moving accessibility content into DSDS is a representation change, not permission to redesign, correct, strengthen, weaken, or omit its contract. Rewording, splitting, and deduplication are allowed only when the meaning and every constraint remain equivalent. A pre-existing, explicit superseding decision is a separately evidenced disposition, not a silent extraction change. Propose any other semantic correction separately and obtain user approval before applying it.

Complete the following gate for every extraction or reconciliation, including follow-up corrections, before deleting any affected source passage:

1. Preserve the actual inputs. Record an immutable revision containing the original accessibility and migration passages, and preserve relevant uncommitted source edits before rewriting them. For already-reconciled documents, recover the original sources rather than assuming the current DSDS contains everything that was removed. Open each cited source and verify the referenced passage and anchor; a plausible URL, heading, issue title, design export, or adjacent implementation is not evidence for an uninspected claim.
2. Inventory atomic source claims. Include purpose, usage, exclusions, roles, names, states, relationships, interaction, visual and form constraints, verification scenarios, and pass criteria, including substantive table cells, footnotes, and checklist items. In a temporary comparison or existing scoped review record, record each source location and exact wording, obligation strength, applicability and exceptions, thresholds and expected outcomes, destination entry/item IDs or retained-context location, and disposition. Use dispositions such as equivalent migration, explicitly superseded with decision evidence, retained context, or blocked. Do not create another permanent specification or duplicate task tracker.
3. Check semantic equivalence explicitly. Preserve who is responsible, what outcome is required, when it applies, exceptions, negative constraints, supported modes, numeric thresholds, and test pass/fail criteria. Map mandatory outcomes to `must` or `must-not`, recommendations to `should` or `should-not`, and permissions to `may` according to the source meaning, including requirements expressed through an applicable standard rather than literal keywords. A conditional requirement remains mandatory when its condition holds. Split mixed-strength source sentences into separate items instead of assigning the whole sentence the weaker level. Do not merge items if doing so drops a qualifier or changes their applicability.
4. Compare source to DSDS. For every substantive passage being cut from an accessibility document, locate its equivalent DSDS guideline, definition, verification step, or supporting reference in the correct ownership category, or document its explicit superseding decision. Unique historical analysis, unresolved questions, evidence limits, and Jira snapshots stay in their designated context sections. A matching topic, item count, keyword, summary, source link, or test filename does not prove that the constraint survived. Preserve required outcomes in guidelines and their observable pass criteria in the linked verification steps.
5. Compare DSDS to source. Trace every new or changed DSDS claim, including descriptions, values, defaults, relationships, and verification expectations, back to an inspected source or explicit approved decision. Do not infer extra capabilities, API names, browser/AT support, allowed compositions, approval, test execution, or compliance. Check that the cited passage actually supports the statement, not merely the same general subject. Report unsupported additions and conflicting or unreadable evidence; do not fill gaps with plausible behavior or silently choose between sources.
6. Block lossy cleanup. Do not remove the affected source content or declare its migration complete while any claim is unmapped, unsupported, or semantically different without an evidenced, approved disposition. Resolve the discrepancy or retain the source and report the blocker. After reconciliation, inspect the actual source-document diff and rerun both comparison directions against the final DSDS, not an earlier draft. All substantive content must have a verified destination; only redundant wording and structural markup may disappear without a separate content destination.

Two regression examples must remain true: a source requirement that a separator line meets non-text contrast cannot become merely "review contrast" or lose its measurable pass criterion; required matching `autocomplete` tokens for applicable personal-data fields cannot become `should` merely because the same sentence also recommends optional `inputmode` hints. Conversely, do not broaden a conditional personal-data requirement to every input or invent a numeric threshold without supporting evidence.

Report the source-to-destination coverage, unsupported additions, semantic differences, explicit supersessions, retained context, and blocked items in the scoped review summary. Claim lossless extraction only after both comparison directions have no unexplained discrepancies. Schema validation, formatting, link checks, and automated assertions can support this review but cannot establish semantic fidelity or guarantee that nothing was hallucinated.

### Component purpose and usage guidance

Move the source's "What it is", "When to use" / "When to use something else", and "What it is not" content into public `kind: guidelines` with `for: all`, `framing: when-to-use`, stable IDs, and supporting `evidence`. This includes the component's identity and intended purpose, not just alternatives and exclusions. A concise entry `description` may summarize identity for discovery, but is not the destination for the extracted "What it is" content and does not satisfy guideline coverage. Keep these guidelines consumer-facing, not inside contributor-only sections or definitions.

Before removing source prose, check each source topic against its owning guideline IDs: identity/purpose, appropriate uses and conditional alternatives, and exclusions. Reuse existing guidelines rather than adding duplicate usage statements. A purpose guideline can also express appropriate use, and one guideline can cover several related exclusions; do not invent a missing source category or new semantic decision merely to fill a template. Preserve qualifiers, proposed status, applicability, and obligation strength; incorporate explicit superseding decisions and state alternatives rather than only prohibitions. Preserve immutable evidence for each migrated topic, and retain unique rationale or unresolved questions in Markdown. Entry descriptions, relationship fields, and definitions alone do not count as migrated public guidelines.

Keep detailed roles, relationships, and interaction outcomes in the existing accessibility guidelines rather than repeating the full contract in the description. Consumer selection guidance is not internal contributor-only content. During source reconciliation, remove covered Markdown passages, put one DSDS ownership link in Historical analysis, preserve original evidence, update incoming anchors, and regenerate navigation. Use immutable original-document references or appropriate supporting standards for extracted evidence, not rewritten sections that point back to DSDS. Follow the [four-section accessibility context format](../component-accessibility-specification/SKILL.md#approved-dsds-owned-context-documents); do not recreate removed sections as repeated DSDS pointers.

### Internal contributor accessibility requirements

For DSDS authoring, read the accessibility specification alongside the migration documents as the accessibility input. Capture its requirements as ordinary `guidelines` on the owning family entries, with stable item IDs and `evidence` links to the originating sections. Reconcile explicit superseding decisions before extraction. DSDS becomes the editing home for the extracted requirements; this does not make draft claims agreed requirements. Retain unresolved decisions and historical verification claims as context, not newly approved requirements or passing test results.

Mark contributor-only sections with the following section-level extension, after confirming that the declared schema supports it:

```yaml
kind: guidelines
for: all
title: Contributor accessibility requirements
$extensions:
  com.adobe.swc:
    visibility: internal
    audience: contributors
```

This is a section fragment; add its requirement `items` in the actual document. `for` accepts `all`, `human`, or `agent`, not contributor or consumer roles. `visibility: internal` and `audience: contributors` are SWC metadata conventions, not built-in DSDS filtering or access control. Consumer documentation tooling must explicitly honor them; development agents should still read the requirements. Do not mark consumer responsibilities internal merely because they concern accessibility.

Separate testable outcomes from implementation recipes, rationale, consumer responsibilities, and verification procedures. Preserve the source's obligation strength and applicability. Flag unsafe recipes, ambiguous focus behavior, unresolved API names, and source disagreements rather than silently resolving them during extraction. Record source sections not represented in DSDS and why in the scoped report or existing review record.

Use `checks` for concrete verification assets: inspected test assertions or an explicitly authored verification step. Label expected test-plan coverage separately from implemented tests. `checkedBy` declares a verification method, not a result; omit it when the method has not been established. An existing test path, an unchecked checklist, or an historical completion claim does not establish coverage or compliance. Keep manual assistive-technology review separate from automated checks.

In DSDS `0.23.1`, `checkedBy: automated` requires an executable `checks.href`; a `checks.to` pointing only at a planned step is not enough. Do not add an uninspected test path or change the method just to silence validation or lint. Leave the method unset and report the advisory when only expected automation is available.

### Accessibility test plans

An accessibility extraction includes the source's testing section and applicable verification checklist items, not only its behavioral requirements. Preserve each stated test category, scenario, activation mode, orientation, applicability condition, and expected outcome. Do not discard a test expectation because no implementation was found. Leave historical completion marks and test results in their original evidence records.

Represent the test plan as an internal contributor `kind: steps` section with `ordered: false`, stable item IDs, and the same section-level visibility extension. Each step has a `title`, a `description` stating the action and expected outcome, and `refs` with `rel: cites` linking its source. Use `uses` when a family-level step covers child entries. Separate automated tests from contrast or focus review and manual assistive-technology testing; preserve the source's specified tools without inventing commands or broader audit obligations.

Point relevant guidelines' `checks` to the test-plan steps using DSDS addresses, such as `to: tabs#keyboard-verification`, with a `role` identifying required coverage. These pointers make the acceptance plan discoverable; they do not assert that executable tests exist. Add file-based `checks` only after inspecting the assertions, and identify partial coverage rather than presenting a fixture as verification of all supported compositions or consumer markup. A step's provenance belongs in `refs`; `evidence`, `checks`, and `checkedBy` are guideline fields, not step fields.

Reconcile the extracted test categories with the source before finishing. Validate that every `checks` target resolves and report expected coverage, inspected existing assets, unverified coverage, and actual execution results separately. Do not run or implement the test plan unless that work is within the user's requested scope.

### Jira-derived regression tests

When asked to include the accessibility document's Jira issues, inspect each linked issue's description and acceptance criteria before rephrasing it as a regression-test expectation. Preserve the triggering scenario, affected state or interaction, and expected accessible outcome. Confirm that a 1st-gen issue applies to the gen2 contract; do not import obsolete APIs, unresolved decisions, or issue-status snapshots as requirements. If the source lists no issues, or an issue cannot be read, report that limitation instead of inventing tests from a title or searching beyond the agreed scope.

Add the regression scenario to the existing internal contributor test plan, reusing a step when it already covers the same scenario rather than duplicating it. Use a descriptive behavioral ID, not the Jira number as the test name. Preserve the issue number and URL as provenance: on a step, use `refs` with `rel: cites` and the issue key in `role`; on a guideline, use `evidence` with the issue URL and key in `role`. Link the guideline's `checks` to the step where applicable. Closed or resolved issues are not evidence of implemented coverage, passing tests, or compliance.

## 4. Reconcile source documents, then preserve probe boundaries

After validating the extracted coverage, update the selected component's accessibility specification and migration documents in the same task. Before deleting a source passage, assign each requirement, usage statement, test expectation, decision, question, dependency, and completion claim a destination. Preserve a concrete immutable Git revision containing the original passages, or direct supporting evidence, before rewriting DSDS provenance links; never cite a deleted heading or a rewritten pointer as the evidence for the requirement it now references.

Use exactly four H2 sections in the accessibility context document, in order: Historical analysis, Open questions, Evidence limits, and Legacy Jira inventories. Put one DSDS ownership link in Historical analysis and attach contextual sources to the passages they support. Do not add Overview, References, Recommendations, Testing, or Summary checklist sections. Preserve unique rationale, unresolved questions, evidence limits, historical completion evidence, and unread Jira snapshots in the appropriate category; state explicitly when a category has no retained material. Put all component purpose/usage, semantic and interaction requirements, verification plans, and their foundational references in DSDS before removing the source copies. Do not silently discard a requirement merely because the narrower context outline has no place for it.

In migration documents, replace covered current-contract tables and repeated verification expectations with links to the relevant DSDS sections or item IDs. Keep legacy comparisons and any API detail not yet represented in DSDS; extract missing in-scope requirements before deleting them. Keep settled rationale and rejected alternatives in the existing decision record, and unresolved questions, dependencies, live delivery actions, and execution/completion evidence in the plan or existing tracker. Do not duplicate decision tables, invent a new tracker, change historical check marks, or retire a checklist without a verified destination for every remaining item. Collapse redundant pointer-only subsections instead of preserving the old outline with repeated links.

Update incoming links to removed anchors and regenerate contributor navigation. A DSDS pointer is an editing-home change, not proof of implementation agreement, test execution, accessibility compliance, or migration completion. If coverage or evidence cannot be established, retain that source material and report the specific limit.

Full planning-file conversion, relocation, tracker retirement, and documentation generation still require a separately scoped request and review checkpoint.

For planning extraction, use [the conversion notes](../../../gen2/specs/migration-plan-conversion-notes.md) and [supporting assets trial](../../../gen2/specs/tabs-supporting-assets-trial.md) as evidence from one retrospective example, not an adopted template. Inventory content before replacing files; review destinations and preserve unresolved work, historical evidence, reusable verification procedures, and incoming links. Do not mechanically rename a plan or infer historical completion from source agreement. Retire a checklist only after every remaining item has an explicit disposition and live work has a verified destination.

For documentation drafting, follow [the parallel MDX probe boundaries](../../../gen2/specs/mdx-drafts/README.md). Keep drafts separate from maintained pages, preserve story/API wiring and the explicit accessibility inputs, and identify spec-derived prose, preserved content, missing inputs, and conflicts. Existing MDX may be an inventory/comparison baseline, not a hidden permanent generation input. An agent-produced draft is not a deterministic generator or proof of a rendered page. Do not add upstream merging, CEM enrichment, or published-page replacement without separate authorization.

## 5. Validate the requested slice

Run the [lossless accessibility migration gate](#lossless-accessibility-migration-gate) against the final source and DSDS diffs. The completeness check asks whether every removed substantive source claim has a verified destination; the correctness check asks whether every new or changed DSDS claim is supported and semantically faithful. Neither check is satisfied by schema validity alone.

Use the existing local DSDS checkout described in [the validation instructions](../../../gen2/specs/README.md#validation). Confirm that its validator/schema supports the documents' declared version. If the checkout or matching tooling is unavailable, report the blocker; do not invent a `yarn lint:dsds` command or claim validation passed.

From the SWC repository root, with `DSDS_ROOT` set to that checkout:

```sh
node "$DSDS_ROOT/scripts/validate/validate.js" gen2/specs/system.dsds.yaml gen2/specs/components/*.dsds.yaml
node "$DSDS_ROOT/scripts/validate/lint-docs.js" gen2/specs/system.dsds.yaml gen2/specs/components/*.dsds.yaml
```

Validate system and related component documents together so cross-file references and source paths resolve. The extraction baseline has DSDS-14 advisories for unannotated verification methods and two DSDS-15 warnings for the badge/action-button placeholders; Tab and Tab Panel now have usage guidance. Report actual results and new findings separately; a historical baseline is not a current passing result. Distinguish schema/semantic errors from advisory documentation warnings.

Check touched requirements against the relevant source and existing docs. Run behavior tests only when the requested scope requires runtime verification; do not perform a component-wide audit to fill historical checkboxes. A test definition is not a test result, and component tests do not automatically verify consumer-authored markup.

Check formatting and changed local references. When contributor headings or file structure change, follow the contributor navigation instructions and report existing versus new link errors. For AI customization changes, run `yarn ai:sync` and `yarn lint:ai`; these do not validate DSDS YAML.

## 6. Report evidence and limits

Summarize the affected requirements and their provenance, validation commands/results, unresolved discrepancies, and decisions requiring review. Clearly separate what exists, what was observed, what is proposed, and what remains untested.

Do not describe a valid YAML file as proof of component correctness, accessibility compliance, reduced maintenance, deterministic documentation generation, or adoption of the experiment.
