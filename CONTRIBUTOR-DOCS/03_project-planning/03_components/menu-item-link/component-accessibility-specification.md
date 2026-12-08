<!-- Generated breadcrumbs - DO NOT EDIT -->

[CONTRIBUTOR-DOCS](../../../README.md) / [Project planning](../../README.md) / [Components](../README.md) / Menu Item Link / Menu item link component accessibility specification

<!-- Document title (editable) -->

# Menu item link component accessibility specification

<!-- Generated TOC - DO NOT EDIT -->

<details open>
<summary><strong>In this doc</strong></summary>

- [Overview](#overview)
- [Analysis context and evidence limits](#analysis-context-and-evidence-limits)
- [Related 1st-gen accessibility (Jira)](#related-1st-gen-accessibility-jira)

</details>

<!-- Document content (editable) -->

## Overview

The draft [Menu Item Link DSDS](../../../../gen2/specs/components/menu-item-link.dsds.yaml) owns public guidelines on what Link Menu Item is, when to use it or an alternative, and what it is not, together with proposed anchor semantics, native activation, focus, visual accessibility, and verification expectations. Purpose is recorded in the `component-purpose` guideline, not only the entry description. No gen2 implementation or standalone migration plan was found. Extraction does not expand Menu's current allowed children, execute tests, or establish WCAG 2.2 Level AA compliance.

## Analysis context and evidence limits

Menu Q17 settles a separate `swc-menu-item-link`; Q19 and the navigation-menu-button example put the shared `menuitem` role on the real anchor rather than a second interactive host. React Spectrum's documented Links/API support the use case, not a requirement to reproduce its combined command/link API or event handling. The original review used that documentation, not React implementation source.

The original analysis compared 1st-gen MenuItem's click-capture proxy and anchor-to-host focus proxy with native anchor focus. Those paths are historical evidence for avoiding duplicate activation, not recipes to port. Parent integration must reach the anchor and preserve native defaults; command-row collection and cancellation in the current Menu do not establish that capability. Rendering/delegation API remains for a future plan.

The user-supplied `S2 _ Web (3).pdf`, pages 2, 3, and 4, informed destination descriptions, sizes, external-link treatment and default/hover/disabled rows. It does not define keyboard behavior, role placement or event handling. No source/frame URL was supplied.

The [Menu plan](../menu/migration-plan.md) retains Q4's APG/controller versus React Spectrum disabled-focus disagreement. Proposed discoverability here follows sibling requirements and does not close that decision. Native disabled link affordances and destination-appropriate focus still need implementation and browser/AT evidence. The [roadmap](../menu/rendering-and-styling-migration-analysis.md) retains shared historical context.

## Related 1st-gen accessibility (Jira)

| Jira | Type | Status (snapshot) | Resolution (snapshot) | Summary |
| --- | --- | --- | --- | --- |
| [SWC-1343](https://jira.corp.adobe.com/browse/SWC-1343) | Bug | Done | Fixed | Menu multiple-selection keyboard issues |
| [SWC-1941](https://jira.corp.adobe.com/browse/SWC-1941) | Bug | To Do | Unresolved | Keyboard activation fails for menu items inside modal overlay-trigger and popover composition |
| [SWC-2407](https://jira.corp.adobe.com/browse/SWC-2407) | Bug | To Do | Unresolved | Menu items rendered inside another Lit element's shadow DOM are not keyboard accessible |
| [SWC-2408](https://jira.corp.adobe.com/browse/SWC-2408) | Bug | To Do | Unresolved | Menu in overlay-trigger has accessibility problems and does not close with keyboard Escape |

These are shared November 3, 2026 snapshots, not live-verified issue descriptions/acceptance criteria or passing regressions. The multiple-selection issue remains family history, not a link selection requirement. The [menu-wide inventory](../menu/component-accessibility-specification.md#related-1st-gen-accessibility-jira) retains the double-link-activation issue for later applicability review.
