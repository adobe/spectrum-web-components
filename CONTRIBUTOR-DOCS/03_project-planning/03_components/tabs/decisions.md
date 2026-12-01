<!-- Generated breadcrumbs - DO NOT EDIT -->

[CONTRIBUTOR-DOCS](../../../README.md) / [Project planning](../../README.md) / [Components](../README.md) / [Tabs](README.md) / Tabs decisions

<!-- Document title (editable) -->

# Tabs decisions

<!-- Generated TOC - DO NOT EDIT -->

<details open>
<summary><strong>In this doc</strong></summary>

- [D-activation-default: Automatic activation by default](#d-activation-default-automatic-activation-by-default)
- [D-overflow-scope: Defer overflow instead of porting scroll controls](#d-overflow-scope-defer-overflow-instead-of-porting-scroll-controls)
- [D-s2-api: Keep the Spectrum 2 configuration surface](#d-s2-api-keep-the-spectrum-2-configuration-surface)
- [D-focus-delegation: Do not inherit the legacy focusable surface](#d-focus-delegation-do-not-inherit-the-legacy-focusable-surface)
- [D-dom-boundary: Keep rendering mechanics out of the public API](#d-dom-boundary-keep-rendering-mechanics-out-of-the-public-api)
- [D-styling-surface: Replace the legacy customization surface](#d-styling-surface-replace-the-legacy-customization-surface)
- [D-controller: Reconcile shared navigation adoption](#d-controller-reconcile-shared-navigation-adoption)
- [D-change-event: Confirm the event-naming outcome](#d-change-event-confirm-the-event-naming-outcome)
- [D-direction: Confirm removal of the right-side variant](#d-direction-confirm-removal-of-the-right-side-variant)
- [D-association: Confirm composition and panel-slot outcomes](#d-association-confirm-composition-and-panel-slot-outcomes)
- [D-exports: Confirm the remaining legacy export disposition](#d-exports-confirm-the-remaining-legacy-export-disposition)
- [D-api-names: Reconcile old tables with the documented API](#d-api-names-reconcile-old-tables-with-the-documented-api)
- [D-family-docs: Confirm the shared documentation page](#d-family-docs-confirm-the-shared-documentation-page)

</details>

<!-- Document content (editable) -->

One record for design questions and rationale across `swc-tabs`, `swc-tab`, and `swc-tab-panel`. The [spec](../../../../gen2/specs/components/tabs.dsds.yaml) holds intended requirements; the [checklist](migration-checklist.md) tracks execution and evidence. Use the [context index](README.md) for implementation and consumer documentation.

Extracted from the [original plan at the pre-extraction revision][original]. `Decided` means the plan explicitly records an outcome, not that this experiment recovered independent sign-off. `Open reconciliation` means the old question and current implementation disagree about what remains unresolved. Source observations do not silently approve a design change. Unknown rationale remains unknown.

## D-activation-default: Automatic activation by default

**Status:** Decided. Legacy reference: Q20 in “Recently resolved,” not the separate Q20 about documentation structure.

**Decision and reason:** Choose automatic activation by default to align with React Spectrum/React Aria. The original plan records always-present light-DOM panel content as the basis for meeting the performance precondition. Manual activation remains available for expensive or incompletely present panels.

**Alternative and reconsideration:** Do not preserve the legacy implicit manual default. Revisit the choice if panel-loading assumptions change; coordinate accessibility implications with the separate workstream.

**Evidence:** [Original resolution][activation-source], [current default](../../../../gen2/packages/core/components/tabs/Tabs.types.ts), [consumer guidance](../../../../gen2/packages/swc/components/tabs/migration-guide.mdx). The spec's `keyboard-activation` trait owns the current values and default.

## D-overflow-scope: Defer overflow instead of porting scroll controls

**Status:** Decided scope deferral. Legacy references: Q5, Q6, Q14, Q19; B11, B14, B26.

**Decision and reason:** Do not port the old scroll-based overflow implementation in the initial migration. The plan targets Picker-based collapse later, after design alignment and Picker availability. Porting scroll controls would create work intended to be replaced.

**Alternative and reconsideration:** Do not promise `swc-tabs-overflow`, a renamed scroll attribute, or restored scroll methods simply because a breaking-change table once listed them. Revisit delivery when the prerequisites are ready. “Phase 2” in the old component plan means future overflow work, not Phase 2 of the spec-first experiment.

**Evidence and tracking:** [Original resolved scope][resolved-source] and [migration guide](../../../../gen2/packages/swc/components/tabs/migration-guide.mdx). Follow-up ticket identity and current status are unverified; locating durable tracking remains a [checklist task](migration-checklist.md#active-reconciliation).

## D-s2-api: Keep the Spectrum 2 configuration surface

**Status:** Decided. Legacy references: Q8, Q16–Q18; B12, B21–B25.

**Decision and reason:** Use enum configuration for activation and density; do not carry forward `quiet`, `emphasized`, or T-shirt `size`. The original plan identifies these as Spectrum Design-aligned changes and a single default typography scale.

**Alternative and reconsideration:** Do not preserve legacy switches or a size API just for compatibility. Reconsider only with a new supported design requirement. Reasons for individual naming choices beyond the recorded alignment are not documented.

**Evidence:** [Original resolved scope][resolved-source], [source types](../../../../gen2/packages/core/components/tabs/Tabs.types.ts), and [migration guide](../../../../gen2/packages/swc/components/tabs/migration-guide.mdx). The spec holds supported traits; the guide holds upgrade instructions.

## D-focus-delegation: Do not inherit the legacy focusable surface

**Status:** Decided. Legacy references: Q2; B16, B17.

**Decision and reason:** Do not use the legacy `Focusable` mixin or expose its `focusElement` getter. The plan places focus behavior in the tabs base and uses shadow focus delegation rather than retaining that inherited surface. The controller itself is not a consumer API.

**Alternative and reconsideration:** Do not make the legacy controller field public in the new implementation. Revisit delegation only if a concrete focus requirement cannot be met through the supported DOM API.

**Evidence:** [Original resolution][resolved-source], [TabsBase](../../../../gen2/packages/core/components/tabs/Tabs.base.ts), and [Tabs rendering class](../../../../gen2/packages/swc/components/tabs/Tabs.ts). Controller adoption has a separate unresolved record below.

## D-dom-boundary: Keep rendering mechanics out of the public API

**Status:** Decided boundary; implementation-removal wording requires care. Legacy references: Q10, Q11; B8, A1.

**Decision and reason:** Internal shadow structure and indicator bookkeeping are not consumer contracts. The original plan says to reimplement internal indicator mechanics as needed without exposing them, even though its additive table also calls for their “removal.”

**Alternative and reconsideration:** Do not interpret that wording as an instruction to delete a working private mechanism or document unsupported shadow selectors as migration APIs. Revisit only when a consumer requirement justifies a reviewed public hook.

**Evidence:** [Original questions][questions-source] and [TabsBase](../../../../gen2/packages/core/components/tabs/Tabs.base.ts), where `selectionIndicatorStyle` and `shouldAnimate` are protected reactive state. This is an observation, not new approval of every internal detail.

## D-styling-surface: Replace the legacy customization surface

**Status:** Decided. Legacy references: B4, B18 and the gen2 slots discussion.

**Decision and reason:** Use the documented `--swc-*` customization surface rather than carrying forward the full legacy modifier/token surface or stylesheet deep imports. The original plan also explicitly excludes `::part(tablist)`. It does not record a separate rationale for every omitted hook.

**Alternative and reconsideration:** Do not promise one-to-one replacements for every legacy override. Evaluate a new public hook against the shared [custom-property guidance](../../../02_style-guide/01_css/02_custom-properties.md#component-custom-property-exposure), not against incidental internal CSS.

**Evidence:** [Original API section][api-source] and [current migration guidance](../../../../gen2/packages/swc/components/tabs/migration-guide.mdx). Remaining export/documentation gaps stay visible in the checklist.

## D-controller: Reconcile shared navigation adoption

**Status:** Open reconciliation. Legacy reference: Q1; B10.

**Question and evidence:** The original plan calls shared-controller adoption optional and assigns navigation to `handleKeyDown`. [TabsBase](../../../../gen2/packages/core/components/tabs/Tabs.base.ts) already constructs `FocusgroupNavigationController` and handles its active-item events; `handleKeyDown` handles activation separately.

**Recorded reason and next decision:** The plan's proposed benefit was shared wrap, focus-memory, and navigation infrastructure, with readiness discussed in [#6129](https://github.com/adobe/spectrum-web-components/pull/6129). Confirm the accepted architecture and record any missing adoption rationale rather than treating implementation as proof of approval. Revisit the split if focus traversal and selection become coupled incorrectly.

## D-change-event: Confirm the event-naming outcome

**Status:** Open reconciliation. Legacy reference: Q7.

**Question and evidence:** The plan still requests naming alignment, while its API section, [implementation](../../../../gen2/packages/core/components/tabs/Tabs.base.ts), and [MDX](../../../../gen2/packages/swc/components/tabs/tabs.mdx) use cancelable `change`. Existing test definitions assert dispatch and rollback; this extraction did not run them.

**Recorded argument and next decision:** Retaining a native-like name follows the [event-naming guidance](../../../02_style-guide/02_typescript/07_jsdoc-standards.md) and avoids breaking existing listeners; the plan recommends against renaming it to `swc-change`. Confirm the outcome with a maintainer. Update this record's status and rationale, and update the spec only if the intended event contract changes.

## D-direction: Confirm removal of the right-side variant

**Status:** Open reconciliation. Legacy reference: Q4; B13.

**Question and evidence:** The plan recommends dropping the SWC-only `vertical-right` value because it is not in the referenced Spectrum Design/CSS surface. [Types](../../../../gen2/packages/core/components/tabs/Tabs.types.ts) and consumer documentation expose only horizontal and vertical.

**Alternative and next decision:** Carrying forward a right-side value would preserve a legacy extension. Confirm the recorded removal outcome before closing the question. Revisit if design requirements explicitly support that layout; do not silently add an enum value.

## D-association: Confirm composition and panel-slot outcomes

**Status:** Open reconciliation and accessibility coordination. Legacy references: Q3, Q15; B19, B20.

**Question and evidence:** The plan asks how ID references survive DOM changes and whether panel slot assignment is preserved. The implementation keeps assigned tabs and panels in light DOM, links matching `tabId` values, and assigns the panel slot in `TabPanelBase`. The plan's API section already calls slot assignment preserved.

**Next decision:** Confirm the recorded composition outcome and route accessibility-specific questions to the owner of the [accessibility specification](component-accessibility-specification.md). This record does not establish support for arbitrary cross-root arrangements or replace that specification. Existing panel focus requirements and test procedures remain with that input and the historical verification material.

## D-exports: Confirm the remaining legacy export disposition

**Status:** Open. Legacy reference: Q9; B15.

**Question and recorded direction:** Scroll helper exports are deferred with overflow; `ScaledIndicator` is described as an internal detail. The plan favors internalization unless a consumer use case is identified, but also has a broader table calling exports removed.

**Next decision:** Confirm the supported export surface and retain consumer upgrade guidance for any removed imports. The source export map and generated API are implementation evidence, not substitutes for the missing rationale or review outcome. Do not invent a compatibility promise to reconcile the old tables.

## D-api-names: Reconcile old tables with the documented API

**Status:** Open reconciliation. Legacy source: gen2 API tables, not a uniquely identified question.

**Question and evidence:** The old plan lists `label` on tabs and `value` on children. Source and the [migration guide](../../../../gen2/packages/swc/components/tabs/migration-guide.mdx) use `accessible-label` and `tab-id`; the draft spec already uses those names in its guidance.

**Next decision:** Confirm these intended names and record rationale if available. Do not invent a reason for the renames or copy the outdated table into the spec. Detailed types, defaults, and attribute mappings remain in source/API metadata.

## D-family-docs: Confirm the shared documentation page

**Status:** Open reconciliation. Legacy reference: Q20 in “Open scope and prerequisites,” not Q20 about activation.

**Question and evidence:** The original plan asks whether child APIs should share the Tabs page. [Story metadata](../../../../gen2/packages/swc/components/tabs/stories/tabs.stories.ts) uses `additionalApiTables` for `swc-tab` and `swc-tab-panel`.

**Next decision:** Confirm the shared-page outcome and preserve any rationale not recorded in the plan. Revisit if child elements gain an independent usage model. Do not split the spec family or docs merely to make the old question disappear.

[original]: https://github.com/adobe/spectrum-web-components/blob/db8b019de769fa1c4b0d511e748732404f38ce7c/CONTRIBUTOR-DOCS/03_project-planning/03_components/tabs/migration-plan.md
[activation-source]: https://github.com/adobe/spectrum-web-components/blob/db8b019de769fa1c4b0d511e748732404f38ce7c/CONTRIBUTOR-DOCS/03_project-planning/03_components/tabs/migration-plan.md#recently-resolved
[resolved-source]: https://github.com/adobe/spectrum-web-components/blob/db8b019de769fa1c4b0d511e748732404f38ce7c/CONTRIBUTOR-DOCS/03_project-planning/03_components/tabs/migration-plan.md#resolved-decisions
[questions-source]: https://github.com/adobe/spectrum-web-components/blob/db8b019de769fa1c4b0d511e748732404f38ce7c/CONTRIBUTOR-DOCS/03_project-planning/03_components/tabs/migration-plan.md#blockers-and-open-questions
[api-source]: https://github.com/adobe/spectrum-web-components/blob/db8b019de769fa1c4b0d511e748732404f38ce7c/CONTRIBUTOR-DOCS/03_project-planning/03_components/tabs/migration-plan.md#gen2-api-decisions
