<!-- Generated breadcrumbs - DO NOT EDIT -->

[CONTRIBUTOR-DOCS](../../../README.md) / [Project planning](../../README.md) / [Components](../README.md) / Menu Item Checkbox / Menu item checkbox component accessibility specification

<!-- Document title (editable) -->

# Menu item checkbox component accessibility specification

<!-- Generated TOC - DO NOT EDIT -->

<details open>
<summary><strong>In this doc</strong></summary>

- [Overview](#overview)
- [Analysis context and evidence limits](#analysis-context-and-evidence-limits)
- [Related 1st-gen accessibility (Jira)](#related-1st-gen-accessibility-jira)

</details>

<!-- Document content (editable) -->

## Overview

The draft [Menu Item Checkbox DSDS](../../../../gen2/specs/components/menu-item-checkbox.dsds.yaml) owns public guidelines on what Checkbox Menu Item is, when to use it or an alternative, and what it is not, together with proposed semantics, interaction, visual accessibility, and verification expectations. Purpose is recorded in the `component-purpose` guideline, not only the entry description. This component is not implemented in the inspected checkout and has no standalone migration plan. Extraction neither expands Menu's current allow-list nor establishes WCAG 2.2 Level AA compliance or test results.

## Analysis context and evidence limits

The original analysis reviewed the documented React Spectrum Menu API, not its implementation. The user-supplied `S2 _ Web (3).pdf`, pages 1, 3, and 4, showed selected/unselected multiple-selection rows with checkbox and switch presentations. No source/frame URL was supplied. That export informed visual/checked-state guidance, not keyboard interaction or form behavior.

WAI-ARIA permits aggregate mixed checkbox-menu-item state, but reviewed on/off designs and 1st-gen handling do not establish it as a capability. Aggregate activation and announcements need a separate explicit definition. Different sibling values do not establish an aggregate. The APG editor example supports the proposed key-specific dismissal model but is illustrative, not production AT-support evidence.

The [Menu plan](../menu/migration-plan.md) and [roadmap](../menu/rendering-and-styling-migration-analysis.md) retain shared phase/dependency context. Parent integration is missing, and Q4's disabled-focus policy review remains open. Selection-mode ownership and mixed-menu UX in the plan are not settled by extracting this semantic contract. No public checked-property name or selection event is chosen here.

## Related 1st-gen accessibility (Jira)

| Jira | Type | Status (snapshot) | Resolution (snapshot) | Summary |
| --- | --- | --- | --- | --- |
| [SWC-1343](https://jira.corp.adobe.com/browse/SWC-1343) | Bug | Done | Fixed | Menu multiple-selection keyboard issues |
| [SWC-1941](https://jira.corp.adobe.com/browse/SWC-1941) | Bug | To Do | Unresolved | Keyboard activation fails for menu items inside modal overlay-trigger and popover composition |
| [SWC-2407](https://jira.corp.adobe.com/browse/SWC-2407) | Bug | To Do | Unresolved | Menu items rendered inside another Lit element's shadow DOM are not keyboard accessible |
| [SWC-2408](https://jira.corp.adobe.com/browse/SWC-2408) | Bug | To Do | Unresolved | Menu in overlay-trigger has accessibility problems and does not close with keyboard Escape |

Issue/status/resolution snapshots came from the list supplied November 3, 2026. They were not live-verified or read as descriptions/acceptance criteria during extraction. Retain them for applicability review, not as passing or title-derived regressions.
