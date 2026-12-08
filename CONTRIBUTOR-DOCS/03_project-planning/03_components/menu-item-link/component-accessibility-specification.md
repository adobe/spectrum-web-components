<!-- Generated breadcrumbs - DO NOT EDIT -->

[CONTRIBUTOR-DOCS](../../../README.md) / [Project planning](../../README.md) / [Components](../README.md) / Menu Item Link / Menu item link component accessibility specification

<!-- Document title (editable) -->

# Menu item link component accessibility specification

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

The draft [Menu Item Link DSDS](../../../../gen2/specs/components/menu-item-link.dsds.yaml) is the editing home for component purpose, usage, accessibility requirements, and verification expectations.

Menu Q17 settles a separate `swc-menu-item-link`; Q19 and the navigation-menu-button example put the shared `menuitem` role on the real anchor rather than a second interactive host. React Spectrum's documented Links/API support the use case, not a requirement to reproduce its combined command/link API or event handling. The original review used that documentation, not React implementation source.

The original analysis compared 1st-gen MenuItem's click-capture proxy and anchor-to-host focus proxy with native anchor focus. Those paths informed the duplicate-activation analysis; they were not recipes to port.

## Open questions

The [Menu plan](../menu/migration-plan.md) retains Q4's APG/controller versus React Spectrum disabled-focus disagreement. Proposed discoverability here does not close that decision. Rendering/delegation API remains for a future plan. Native disabled link affordances and destination-appropriate focus still need implementation and browser/AT evidence. The [roadmap](../menu/rendering-and-styling-migration-analysis.md) retains shared historical context.

## Evidence limits

No gen2 implementation or standalone migration plan was found. Extraction does not expand Menu's current allowed children, execute tests, or establish WCAG 2.2 Level AA compliance. Command-row collection and cancellation in the inspected Menu do not establish native anchor integration.

The user-supplied `S2 _ Web (3).pdf`, pages 2, 3, and 4, informed destination descriptions, sizes, external-link treatment and default/hover/disabled rows. It does not define keyboard behavior, role placement or event handling. No source/frame URL was supplied. Jira descriptions and acceptance criteria were not inspected during extraction.

## Legacy Jira inventories

| Jira | Type | Status (snapshot) | Resolution (snapshot) | Summary |
| --- | --- | --- | --- | --- |
| [SWC-1343](https://jira.corp.adobe.com/browse/SWC-1343) | Bug | Done | Fixed | Menu multiple-selection keyboard issues |
| [SWC-1941](https://jira.corp.adobe.com/browse/SWC-1941) | Bug | To Do | Unresolved | Keyboard activation fails for menu items inside modal overlay-trigger and popover composition |
| [SWC-2407](https://jira.corp.adobe.com/browse/SWC-2407) | Bug | To Do | Unresolved | Menu items rendered inside another Lit element's shadow DOM are not keyboard accessible |
| [SWC-2408](https://jira.corp.adobe.com/browse/SWC-2408) | Bug | To Do | Unresolved | Menu in overlay-trigger has accessibility problems and does not close with keyboard Escape |

These are shared November 3, 2026 snapshots, not live-verified issue descriptions/acceptance criteria or passing regressions. The multiple-selection issue remains family history, not a link selection requirement. The [menu-wide inventory](../menu/component-accessibility-specification.md#legacy-jira-inventories) retains the double-link-activation issue for later applicability review.
