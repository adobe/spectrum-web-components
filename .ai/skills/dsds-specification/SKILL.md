---
name: dsds-specification
description: Author, extract, or review gen2 Design System Documentation Spec (DSDS) component requirements. Use when asked to write or update a DSDS YAML spec, reconcile a draft spec with source, or review DSDS content and provenance. Supports explicitly scoped experiments; does not automatically convert migration plans or generate published documentation.
---

# DSDS specification authoring and review

Use this skill for explicitly requested DSDS work. The path-scoped constraints are in [the DSDS rule](../../rules/dsds-specification.md). This skill does not adopt a new migration workflow, replace existing skills, or authorize pipeline changes.

## 1. Establish scope and inputs

Read [the specs entry point](../../../gen2/specs/README.md), [experiment plan](../../../gen2/specs/experiment-plan.md), and [modeling decisions](../../../gen2/specs/dsds-decisions.md). Identify the component family, requested output, schema version, draft or agreed status, and workstream boundaries. Do not infer approval from a committed file or checked experiment task.

Start at the component context index when one exists. Follow its spec, decisions, implementation, and relevant test/story/doc links; otherwise locate only the inputs needed for the requested slice. Include core bases and mixins when the SWC class delegates behavior. Read any applicable directory instructions before editing outside `.ai/`.

Use the upstream schema and normative documentation matching the declared version. The current samples use `0.23.1`; the upstream website may describe a newer draft. Do not transplant newer field names or `checkedBy` values into older documents. A version upgrade needs an explicitly scoped migration and matching validation tools.

The system document supplies `metadata.sourceRoot`, which currently resolves to the SWC repository root. Its placeholder entries resolve sample references; they are not complete component specifications. Parent/child grouping, behavioral traits, lifecycle ownership, upstream imports, and default/display ordering remain subject to the modeling decisions, not universal conventions.

## 2. Classify information before writing

Use [the field-ownership map](../../../gen2/specs/documentation-field-ownership.md) and [JSDoc/CEM findings](../../../gen2/specs/jsdoc-cem-findings.md) to distinguish authored intent, implementation evidence, extraction, and display.

| Information                                                                           | Owner or input                                                            |
| ------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| Agreed intended purpose, options, states, behavior, and usage restrictions            | DSDS requirements                                                         |
| Implemented names, types, attribute mappings, defaults, inheritance, and callable API | Source declarations and runtime logic; generated CEM for tool consumption |
| API explanations and extraction/editor metadata                                       | Source JSDoc until a replacement is demonstrated                          |
| Questions, reasons, alternatives, and reconsideration conditions                      | One durable component decision record                                     |
| Delivery actions, dependencies, and completion evidence                               | Temporary checklist or verified work tracker                              |
| Runnable examples, interactions, and visual fixtures                                  | Stories and existing example helpers                                      |
| Page composition and API rendering                                                    | MDX, story metadata, and existing CEM-backed blocks                       |
| Consumer upgrade instructions                                                         | Migration guide informed by verified legacy/current differences           |
| Accessibility requirements and verification claims                                    | Separate accessibility workstream and maintained guidance                 |

Split mixed passages rather than copying whole API or planning tables into traits. CSS-only hover/focus states are not necessarily attributes or CEM properties. Keep intended defaults, runtime defaults, automatic attribute presence, and display order distinct. Treat sample lifecycle values as provisional until confirmed.

## 3. Author supported requirements with provenance

For each extracted or materially changed requirement, retain its supporting source or evidence link in an appropriate DSDS field or scoped review record. Distinguish direct extraction, synthesis, recommendation, and unresolved intent. Do not create another permanent document solely to repeat the spec.

Use stable descriptive IDs for items that other content needs to reference. Keep links and relationship fields consistent with the declared version; do not use a file relationship for ordinary implementation files. Use namespaced extensions only for a demonstrated SWC need, and record unsettled modeling choices rather than inventing schema fields. In particular, do not add `traitType: behavior` to resolve the current behavioral-option question.

Verify claims at the controlling implementation path. A registration recipe requires checking registration modules, transitive imports, and package exports, not just a class description. The [tabs registration finding](../../../gen2/specs/mdx-drafts/README.md#tabs-registration-an-unsupported-expansion-of-historical-wording) shows how "single entrypoint" was incorrectly expanded into "registers all three elements."

When inputs disagree, classify the issue as a possible draft-spec error, implementation drift from an agreed contract, stale documentation, or an unresolved contract decision. Give evidence and a recommended resolution; do not make code conform to an unsupported extracted sentence or silently make agreed requirements conform to code.

Do not remove JSDoc based on apparent prose duplication or absent Storybook display. Analyzer precedence, inherited metadata, editor consumers, and rendered API tables need separate evidence. Never hand-edit CEM or overwrite extracted types/defaults to hide disagreement.

Preserve existing accessibility guidance within the agreed scope. Flag overlap or conflict for coordination; do not relocate accessibility specifications, generate new requirements, or infer coverage from referenced tests as part of this skill alone.

### Internal contributor accessibility requirements

When explicitly asked to extract a component accessibility specification into DSDS, read that specification and preserve it as the authoritative accessibility input unless a separate ownership change is approved. Capture its requirements as ordinary `guidelines` on the owning family entries, with stable item IDs and `evidence` links to the originating sections. Retain unresolved decisions and historical verification claims as context, not newly approved requirements or passing test results.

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

Use `checks` only for real verification assets whose assertions were inspected for the requirement. `checkedBy` declares a verification method, not a result; omit it when the method has not been established. An existing test path, an unchecked checklist, or an historical completion claim does not establish coverage or compliance. Keep manual assistive-technology review separate from automated checks.

## 4. Preserve optional probe boundaries

Authoring a spec does not authorize planning conversion or documentation generation. If either is separately requested, establish its scope and review checkpoint first.

For planning extraction, use [the conversion notes](../../../gen2/specs/migration-plan-conversion-notes.md) and [supporting assets trial](../../../gen2/specs/tabs-supporting-assets-trial.md) as evidence from one retrospective example, not an adopted template. Inventory content before replacing files; review destinations and preserve unresolved work, historical evidence, reusable verification procedures, and incoming links. Do not mechanically rename a plan or infer historical completion from source agreement. Retire a checklist only after every remaining item has an explicit disposition and live work has a verified destination.

For documentation drafting, follow [the parallel MDX probe boundaries](../../../gen2/specs/mdx-drafts/README.md). Keep drafts separate from maintained pages, preserve story/API wiring and the explicit accessibility inputs, and identify spec-derived prose, preserved content, missing inputs, and conflicts. Existing MDX may be an inventory/comparison baseline, not a hidden permanent generation input. An agent-produced draft is not a deterministic generator or proof of a rendered page. Do not add upstream merging, CEM enrichment, or published-page replacement without separate authorization.

## 5. Validate the requested slice

Use the existing local DSDS checkout described in [the validation instructions](../../../gen2/specs/README.md#validation). Confirm that its validator/schema supports the documents' declared version. If the checkout or matching tooling is unavailable, report the blocker; do not invent a `yarn lint:dsds` command or claim validation passed.

From the SWC repository root, with `DSDS_ROOT` set to that checkout:

```sh
node "$DSDS_ROOT/scripts/validate/validate.js" gen2/specs/system.dsds.yaml gen2/specs/components/*.dsds.yaml
node "$DSDS_ROOT/scripts/validate/lint-docs.js" gen2/specs/system.dsds.yaml gen2/specs/components/*.dsds.yaml
```

Validate system and related component documents together so cross-file references and source paths resolve. The current baseline has four DSDS-15 documentation warnings: badge/action-button placeholders and tab/tab-panel usage guidance. Report actual results and new findings separately; a historical baseline is not a current passing result. Distinguish schema/semantic errors from advisory documentation warnings.

Check touched requirements against the relevant source and existing docs. Run behavior tests only when the requested scope requires runtime verification; do not perform a component-wide audit to fill historical checkboxes. A test definition is not a test result, and component tests do not automatically verify consumer-authored markup.

Check formatting and changed local references. When contributor headings or file structure change, follow the contributor navigation instructions and report existing versus new link errors. For AI customization changes, run `yarn ai:sync` and `yarn lint:ai`; these do not validate DSDS YAML.

## 6. Report evidence and limits

Summarize the affected requirements and their provenance, validation commands/results, unresolved discrepancies, and decisions requiring review. Clearly separate what exists, what was observed, what is proposed, and what remains untested.

Do not describe a valid YAML file as proof of component correctness, accessibility compliance, reduced maintenance, deterministic documentation generation, or adoption of the experiment.
