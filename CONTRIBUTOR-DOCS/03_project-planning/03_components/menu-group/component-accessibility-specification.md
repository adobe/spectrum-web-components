<!-- Generated breadcrumbs - DO NOT EDIT -->

[CONTRIBUTOR-DOCS](../../../README.md) / [Project planning](../../README.md) / [Components](../README.md) / Menu Group / Menu group component accessibility specification

<!-- Document title (editable) -->

# Menu group component accessibility specification

<!-- Generated TOC - DO NOT EDIT -->

<details open>
<summary><strong>In this doc</strong></summary>

- [Overview](#overview)
- [Analysis context and unresolved questions](#analysis-context-and-unresolved-questions)

</details>

<!-- Document content (editable) -->

## Overview

The draft [Menu Group DSDS](../../../../gen2/specs/components/menu-group.dsds.yaml) owns public guidelines on what Group is, when to use it or an alternative, and what it is not, together with proposed naming, structure, focus boundaries, and verification expectations. Purpose is recorded in the `component-purpose` guideline, not only the entry description. No gen2 Group implementation or standalone migration plan was found. This is future intent, not current parent-menu acceptance, executed testing, or WCAG 2.2 Level AA compliance.

## Analysis context and unresolved questions

The [Menu migration plan](../menu/migration-plan.md) rejects inheriting Menu's menu-button API for Group (Q11). Its later per-group selection mechanism and earlier Phase C single-mode description disagree on timing/scope. Group's original draft specifies command-row structure, not a settled selection property or checked-row allow-list. A dedicated group plan and family selection design remain necessary before publishing those API details.

The original label-region table accidentally said roving focus reaches separator rows. That contradicts both its keyboard section and the separator specification. The extracted requirement preserves item traversal and separator skipping, not the erroneous focus stop. Local group-to-label IDREF naming is distinct from the rejected cross-root per-item active-descendant model.

The [menu-wide Jira inventory](../menu/component-accessibility-specification.md#related-1st-gen-accessibility-jira) remains historical context. No group-specific issue was recorded, and issue descriptions were not verified during extraction. Parent Action Menu integration is conditional and its own documentation remains outside this request.
