<!-- Generated breadcrumbs - DO NOT EDIT -->

[CONTRIBUTOR-DOCS](../../../README.md) / [Project planning](../../README.md) / [Components](../README.md) / Menu Item Radio / Menu item radio component accessibility specification

<!-- Document title (editable) -->

# Menu item radio component accessibility specification

<!-- Generated TOC - DO NOT EDIT -->

<details open>
<summary><strong>In this doc</strong></summary>

- [Overview](#overview)
- [Analysis context and evidence limits](#analysis-context-and-evidence-limits)
- [Related 1st-gen accessibility (Jira)](#related-1st-gen-accessibility-jira)

</details>

<!-- Document content (editable) -->

## Overview

The draft [Menu Item Radio DSDS](../../../../gen2/specs/components/menu-item-radio.dsds.yaml) owns public guidelines on what Radio Menu Item is, when to use it or an alternative, and what it is not, together with proposed semantics, interaction, visual accessibility, and verification expectations. Purpose is recorded in the `component-purpose` guideline, not only the entry description. No gen2 implementation or standalone migration plan was found. Parent integration remains future work; extraction is not executed testing or WCAG 2.2 Level AA compliance.

## Analysis context and evidence limits

The original analysis used a user-supplied React Spectrum API snapshot, not source-level implementation verification. The supplied `S2 _ Web (3).pdf`, pages 1, 3, and 4, showed single-selection rows including thumbnails. No source/frame URL was supplied; the export does not define keyboard or form behavior. The APG editor example informs exclusive sets and key-specific dismissal, not a production AT-support claim.

The older alternative advising a slotted anchor inside plain `swc-menu-item` conflicts with Menu Q17 and the dedicated Link specification. The extraction uses the explicit separate-link decision, not a new command/link mode. Exclusive checked state does not establish ordinary form-radio semantics or form participation.

The [Menu plan](../menu/migration-plan.md) and [roadmap](../menu/rendering-and-styling-migration-analysis.md) retain selection-phase context. Its first-pass menu-wide selection description conflicts with its later independent group mechanism, and mixed-section UX remains open. This proposed semantic contract does not choose property/event names or resolve that discrepancy. Q4's disabled-focus review is also still open.

## Related 1st-gen accessibility (Jira)

| Jira | Type | Status (snapshot) | Resolution (snapshot) | Summary |
| --- | --- | --- | --- | --- |
| [SWC-1343](https://jira.corp.adobe.com/browse/SWC-1343) | Bug | Done | Fixed | Menu multiple-selection keyboard issues |
| [SWC-1941](https://jira.corp.adobe.com/browse/SWC-1941) | Bug | To Do | Unresolved | Keyboard activation fails for menu items inside modal overlay-trigger and popover composition |
| [SWC-2407](https://jira.corp.adobe.com/browse/SWC-2407) | Bug | To Do | Unresolved | Menu items rendered inside another Lit element's shadow DOM are not keyboard accessible |
| [SWC-2408](https://jira.corp.adobe.com/browse/SWC-2408) | Bug | To Do | Unresolved | Menu in overlay-trigger has accessibility problems and does not close with keyboard Escape |

These are November 3, 2026 supplied snapshots, not live-verified issue descriptions, acceptance criteria, or gen2 regressions. Done/Fixed does not prove coverage. Shared multiple-selection history is not permission to change exclusive-set semantics.
