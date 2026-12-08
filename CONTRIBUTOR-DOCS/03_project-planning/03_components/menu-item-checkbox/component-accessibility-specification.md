<!-- Generated breadcrumbs - DO NOT EDIT -->

[CONTRIBUTOR-DOCS](../../../README.md) / [Project planning](../../README.md) / [Components](../README.md) / Menu Item Checkbox / Menu item checkbox component accessibility specification

<!-- Document title (editable) -->

# Menu item checkbox component accessibility specification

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

The draft [Menu Item Checkbox DSDS](../../../../gen2/specs/components/menu-item-checkbox.dsds.yaml) is the editing home for component purpose, usage, accessibility requirements, and verification expectations.

The original analysis reviewed the documented React Spectrum Menu API, not its implementation. It compared independent on/off rows with WAI-ARIA's aggregate mixed-state possibility. Reviewed on/off designs and 1st-gen handling did not establish aggregate state as a capability, and different sibling values were not evidence of an aggregate. The APG editor example informed the proposed key-specific dismissal model.

## Open questions

The [Menu plan](../menu/migration-plan.md) and [roadmap](../menu/rendering-and-styling-migration-analysis.md) retain shared phase/dependency context. Parent integration is missing, and Q4's disabled-focus policy review remains open. Selection-mode ownership and mixed-menu UX are unsettled, as are any public checked-property name or selection event. Aggregate activation and announcements would need separate explicit design before being specified.

## Evidence limits

This component is not implemented in the inspected checkout and has no standalone migration plan. Extraction neither expands Menu's current allow-list nor establishes WCAG 2.2 Level AA compliance or test results. The APG example is illustrative, not production AT-support evidence.

The user-supplied `S2 _ Web (3).pdf`, pages 1, 3, and 4, showed selected/unselected multiple-selection rows with checkbox and switch presentations. No source/frame URL was supplied. That export informed visual/checked-state guidance, not keyboard interaction or form behavior. Jira descriptions and acceptance criteria were not inspected during extraction.

## Legacy Jira inventories

| Jira | Type | Status (snapshot) | Resolution (snapshot) | Summary |
| --- | --- | --- | --- | --- |
| [SWC-1343](https://jira.corp.adobe.com/browse/SWC-1343) | Bug | Done | Fixed | Menu multiple-selection keyboard issues |
| [SWC-1941](https://jira.corp.adobe.com/browse/SWC-1941) | Bug | To Do | Unresolved | Keyboard activation fails for menu items inside modal overlay-trigger and popover composition |
| [SWC-2407](https://jira.corp.adobe.com/browse/SWC-2407) | Bug | To Do | Unresolved | Menu items rendered inside another Lit element's shadow DOM are not keyboard accessible |
| [SWC-2408](https://jira.corp.adobe.com/browse/SWC-2408) | Bug | To Do | Unresolved | Menu in overlay-trigger has accessibility problems and does not close with keyboard Escape |

Issue/status/resolution snapshots came from the list supplied November 3, 2026. They were not live-verified or read as descriptions/acceptance criteria during extraction. Retain them for applicability review, not as passing or title-derived regressions.
