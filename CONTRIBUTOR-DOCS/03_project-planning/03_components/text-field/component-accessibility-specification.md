<!-- Generated breadcrumbs - DO NOT EDIT -->

[CONTRIBUTOR-DOCS](../../../README.md) / [Project planning](../../README.md) / [Components](../README.md) / Text Field / Text field component accessibility specification

<!-- Document title (editable) -->

# Text field component accessibility specification

<!-- Generated TOC - DO NOT EDIT -->

<details open>
<summary><strong>In this doc</strong></summary>

- [Historical analysis](#historical-analysis)
- [Open questions](#open-questions)
- [Evidence limits](#evidence-limits)
- [Legacy Jira inventories](#legacy-jira-inventories)

</details>

<!-- Document content (editable) -->

## Historical analysis

The [Text field DSDS](../../../../gen2/specs/components/text-field.dsds.yaml) is the editing home for component purpose, usage, accessibility requirements, and verification expectations.

The [migration plan](./migration-plan.md) retains decisions, dependencies, deferred scope, and delivery evidence. The [Textfield and Textarea migration roadmap](../textfield/rendering-and-styling-migration-analysis.md) records the combined legacy rendering and styling comparison, not a shared current contract.

The [historical accessibility analysis](https://github.com/adobe/spectrum-web-components/blob/bc325273b7/CONTRIBUTOR-DOCS/03_project-planning/03_components/text-field/component-accessibility-specification.md) preserves the original guidance. Some recommendations were superseded during Text Field migration; the rationale remains in the migration plan's decision log. Neither the old shared guidance nor Text Field's current contract automatically specifies a sibling component.

In 1st-gen, [Field label](../../../../1st-gen/packages/field-label/README.md) reaches into [Text field](../../../../1st-gen/packages/textfield/README.md)'s shadow root to set `aria-label` on the inner input. The field's render path also writes that attribute, creating a two-writer hazard. A light-DOM IDREF cannot resolve an input ID in a disconnected shadow tree, so substituting a cross-root `aria-labelledby` string would not fix the boundary. The original field-family comparison also consulted [Help text](../../../../1st-gen/packages/help-text/README.md).

This history motivated Text Field's in-shadow approach. The [form-strategy demos](https://github.com/nikkimk/web-component-form-strategy-demos/tree/main) explored same-root rendering and externally supplied element references. The shared render-directive precedent was the [pending spinner](../../../../gen2/packages/core/directives/pending-spinner/src/pending-spinner.ts), not a requirement to add a pending state to text field.

## Open questions

The migration plan still records contrast re-evaluation against Spectrum 2 tokens as Q25, label overflow and reflow policy as Q24, and broader form-validation behavior as Q19. Its necessity-indicator screen-reader verification is also pending. These remain unresolved or unverified work, not completed by extracting their expected outcomes into DSDS. If character count is scheduled later, the decision log requires a dedicated announcement plan rather than assuming a description relationship announces live changes.

## Evidence limits

The target remains WCAG 2.2 Level AA; this cleanup establishes neither compliance nor executed coverage. Text Area and Combobox are outside this extraction. The form-strategy demos are architectural context, not proof that arbitrary shadow-root compositions are supported.

Issue descriptions and acceptance criteria could not be retrieved because of certificate validation failure. Titles and resolutions alone do not define new tests; Text Field applicability remains unverified.

## Legacy Jira inventories

This is the original issue snapshot, not refreshed Jira status or regression coverage. The analysis also referenced research ticket [SWC-2324](https://jira.corp.adobe.com/browse/SWC-2324), without independently verified issue details. Migration and shared-resource delivery tickets remain in the migration plan.

| Jira | Type | Status (snapshot) | Resolution (snapshot) | Summary |
| --- | --- | --- | --- | --- |
| [SWC-1870](https://jira.corp.adobe.com/browse/SWC-1870) | Bug | To Do | Unresolved | Pressing <kbd>Esc</kbd> during a rename discards the edit instead of cancelling IME composition first |
| [SWC-1316](https://jira.corp.adobe.com/browse/SWC-1316) | Story | Done | Fixed | Align slotted field label CSS styling with the standalone field-label component |
| [SWC-1208](https://jira.corp.adobe.com/browse/SWC-1208) | Story | Done | Done | [Docs] Create migration documentation for text field/area, search, number field, color field |
| [SWC-1176](https://jira.corp.adobe.com/browse/SWC-1176) | Bug | Done | Fixed | Missing input-purpose identification on `sp-textfield` ([WCAG 1.3.5](https://www.w3.org/WAI/WCAG22/Understanding/identify-input-purpose.html)) |
| [SWC-1078](https://jira.corp.adobe.com/browse/SWC-1078) | Bug | To Do | Unresolved | Cannot view truncated placeholder text in `sp-textfield` |
| [SWC-1072](https://jira.corp.adobe.com/browse/SWC-1072) | Story | Done | Done | Improve text field components in the `spectrum-two` theme |
| [SWC-1042](https://jira.corp.adobe.com/browse/SWC-1042) | Story | Done | Done | Create `FormFieldMixin` and refactor two components |
| [SWC-847](https://jira.corp.adobe.com/browse/SWC-847) | Bug | To Do | Unresolved | Number field / text field: invalid border colors |
| [SWC-772](https://jira.corp.adobe.com/browse/SWC-772) | Story | Done | Fixed | RFC: form element patterns |
| [SWC-713](https://jira.corp.adobe.com/browse/SWC-713) | Bug | To Do | Unresolved | Validation icons not responsive to field resizing |
| [SWC-645](https://jira.corp.adobe.com/browse/SWC-645) | Epic | In Progress | Unresolved | Improve accessibility of form/field components |
| [SWC-634](https://jira.corp.adobe.com/browse/SWC-634) | Bug | Done | Cannot Reproduce | Escape/delete key doesn't work in Japanese language input |
| [SWC-523](https://jira.corp.adobe.com/browse/SWC-523) | Bug | Done | Fixed | Incorrect icon sizes in dialog, search, textfield, menu, etc. |
| [SWC-499](https://jira.corp.adobe.com/browse/SWC-499) | Story | Done | Fixed | S2 Foundations: text field updates to current SWC implementation |
| [SWC-417](https://jira.corp.adobe.com/browse/SWC-417) | Story | Done | Fixed | docs(textfield): audit documentation |
| [SWC-320](https://jira.corp.adobe.com/browse/SWC-320) | Story | Done | Deferred | Improve form association for input elements |
| [SWC-306](https://jira.corp.adobe.com/browse/SWC-306) | Bug | Done | Fixed | Textfield: line-height for input has decreased |
| [SWC-267](https://jira.corp.adobe.com/browse/SWC-267) | Story | Done | Deferred | Consistency and documentation around labelling of form fields |
| [SWC-214](https://jira.corp.adobe.com/browse/SWC-214) | Bug | Done | Won't Fix | Textfield border should have a 3:1 minimum contrast ratio |
| [SWC-196](https://jira.corp.adobe.com/browse/SWC-196) | Epic | Done | Duplicate | Loosening the API for form input elements |
| [SWC-76](https://jira.corp.adobe.com/browse/SWC-76) | Story | Done | Won't Fix | Text fields with patterns should validate positively/negatively independently |
| [SWC-48](https://jira.corp.adobe.com/browse/SWC-48) | Epic | Done | Deferred | RFC: recommendations for form-associated custom elements (`ElementInternals`) |
