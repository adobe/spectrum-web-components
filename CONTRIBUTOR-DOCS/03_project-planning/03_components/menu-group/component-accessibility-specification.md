<!-- Generated breadcrumbs - DO NOT EDIT -->

[CONTRIBUTOR-DOCS](../../../README.md) / [Project planning](../../README.md) / [Components](../README.md) / Menu Group / Menu group component accessibility specification

<!-- Document title (editable) -->

# Menu group component accessibility specification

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

The draft [Menu Group DSDS](../../../../gen2/specs/components/menu-group.dsds.yaml) is the editing home for component purpose, usage, accessibility requirements, and verification expectations.

The [Menu migration plan](../menu/migration-plan.md) rejects inheriting Menu's menu-button API for Group (Q11). The original label-region table accidentally said roving focus reaches separator rows. That contradicted both its keyboard section and the separator specification; the extracted contract corrects that error. Local group-to-label IDREF naming was analyzed separately from the rejected cross-root per-item active-descendant model.

## Open questions

The Menu plan's later per-group selection mechanism and earlier Phase C single-mode description disagree on timing/scope. Group's original draft did not settle a selection property or checked-row allow-list. A dedicated group plan and family selection design remain missing. Parent Action Menu integration is conditional, and its own documentation remains outside this request.

## Evidence limits

No gen2 Group implementation or standalone migration plan was found. The proposed contract is not evidence of current parent-menu acceptance, executed testing, or WCAG 2.2 Level AA compliance. Legacy issue descriptions were not verified during extraction.

## Legacy Jira inventories

The [menu-wide Jira inventory](../menu/component-accessibility-specification.md#legacy-jira-inventories) remains historical context. No group-specific issue was recorded; this is not evidence that none exists.
