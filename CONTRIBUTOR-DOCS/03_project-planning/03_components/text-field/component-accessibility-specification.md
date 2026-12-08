<!-- Generated breadcrumbs - DO NOT EDIT -->

[CONTRIBUTOR-DOCS](../../../README.md) / [Project planning](../../README.md) / [Components](../README.md) / Text Field / Text field component accessibility specification

<!-- Document title (editable) -->

# Text field component accessibility specification

<!-- Generated TOC - DO NOT EDIT -->

<details open>
<summary><strong>In this doc</strong></summary>

- [Overview](#overview)
    - [Also read](#also-read)
- [Historical accessibility context](#historical-accessibility-context)
    - [Shadow DOM and cross-root ARIA Issues](#shadow-dom-and-cross-root-aria-issues)
- [Outstanding accessibility work](#outstanding-accessibility-work)
- [Related 1st-gen accessibility (Jira)](#related-1st-gen-accessibility-jira)
- [References](#references)

</details>

<!-- Document content (editable) -->

## Overview

The [Text field DSDS](../../../../gen2/specs/components/text-field.dsds.yaml) is the editing home for public guidelines on what Text Field is, when to use it or an alternative, and what it is not, together with current accessibility requirements and contributor verification expectations. Purpose is recorded in the `component-purpose` guideline, not only the entry description. This document retains unique analysis, unresolved accessibility work, and the legacy issue inventory. The target remains WCAG 2.2 Level AA; this cleanup establishes neither compliance nor executed coverage. Text Area and Combobox are outside this extraction and will be specified separately.

### Also read

- [Migration plan](./migration-plan.md) for decisions, dependencies, deferred scope, and delivery evidence.
- [Textfield and Textarea migration roadmap](../textfield/rendering-and-styling-migration-analysis.md) for the combined legacy rendering and styling comparison, not a shared current contract.

## Historical accessibility context

<!-- markdownlint-disable MD033 -->
<a id="recommendations-swc-text-field"></a>
<a id="aria-roles-states-and-properties"></a>
<a id="related"></a>
<a id="keyboard-and-focus"></a>
<a id="automated-tests"></a>
<!-- markdownlint-enable MD033 -->

These compatibility anchors preserve incoming references from documents not included in this extraction. Their original guidance is retained in the [historical accessibility analysis](https://github.com/adobe/spectrum-web-components/blob/bc325273b7/CONTRIBUTOR-DOCS/03_project-planning/03_components/text-field/component-accessibility-specification.md). Some original recommendations were superseded during Text Field migration; the rationale remains in the migration plan's decision log. Neither the old shared guidance nor Text Field's current contract automatically specifies a sibling component.

### Shadow DOM and cross-root ARIA Issues

In 1st-gen, `sp-field-label` reaches into the text field's shadow root to set `aria-label` on the inner input. The field's render path also writes that attribute, creating a two-writer hazard. A light-DOM IDREF cannot resolve an input ID in a disconnected shadow tree, so substituting a cross-root `aria-labelledby` string would not fix the boundary.

This history motivated Text Field's in-shadow approach. The form-strategy demos explore same-root rendering and externally supplied element references; they are architectural context, not proof that arbitrary shadow-root compositions are supported. The shared render-directive precedent is the pending spinner, not a requirement to add a pending state to text field.

## Outstanding accessibility work

The migration plan still records contrast re-evaluation against Spectrum 2 tokens as Q25, label overflow and reflow policy as Q24, and broader form-validation behavior as Q19. Its necessity-indicator screen-reader verification is also pending. These remain unresolved or unverified work, not completed by extracting their expected outcomes into DSDS. If character count is scheduled later, the decision log requires a dedicated announcement plan rather than assuming a description relationship announces live changes.

## Related 1st-gen accessibility (Jira)

This is the original issue snapshot, not refreshed Jira status or regression coverage. Issue descriptions and acceptance criteria could not be retrieved because of certificate validation failure. Preserve this inventory until each issue's Text Field applicability can be inspected; titles and resolutions alone do not define new tests.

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

---

## References

- [Web component form strategy demos](https://github.com/nikkimk/web-component-form-strategy-demos/tree/main), supporting the historical architecture comparison.
- [Pending-spinner directive](../../../../gen2/packages/core/directives/pending-spinner/src/pending-spinner.ts), the shared-render-directive precedent.
- 1st-gen history: [Text field](../../../../1st-gen/packages/textfield/README.md), [Field label](../../../../1st-gen/packages/field-label/README.md), and [Help text](../../../../1st-gen/packages/help-text/README.md).
- Research: [SWC-2324](https://jira.corp.adobe.com/browse/SWC-2324). Migration and shared-resource delivery tickets remain in the migration plan.
