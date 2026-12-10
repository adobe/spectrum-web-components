<!-- Generated breadcrumbs - DO NOT EDIT -->

[CONTRIBUTOR-DOCS](../../../README.md) / [Project planning](../../README.md) / [Components](../README.md) / Menu / Menu component accessibility specification

<!-- Document title (editable) -->

# Menu component accessibility specification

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

The draft [Menu DSDS](../../../../gen2/specs/components/menu.dsds.yaml) is the editing home for component purpose, usage, accessibility requirements, and verification expectations. Each `menu-*` subcomponent has its own file in the [spec catalog](../../../../gen2/specs/README.md#files).

The [migration plan](./migration-plan.md) records why gen2 moves away from 1st-gen's detached menu/listbox surface toward a complete menu-button interaction. Its later external-trigger decision (Q16) and direct `PlacementController` decision (Q3) supersede this document's earlier shadow-rendered-trigger and `swc-popover` advice. The [roadmap](./rendering-and-styling-migration-analysis.md) retains legacy context and the migration epic [SWC-1980](https://jira.corp.adobe.com/browse/SWC-1980), whose current status was not verified. Native `popover="auto"` on Menu's surface is not composition with the dialog component `swc-popover`.

The earlier accessibility draft described groups and separators as current children and selectable rows as waiting on one product decision. The plan instead separates plain commands, future structure/submenus, and later selection. At extraction, Menu's allow-list accepted only direct `swc-menu-item` children; the draft family analysis was not implementation evidence for later phases.

The original draft rejected combobox-like typeahead but allowed menu printable-character navigation. Later plan/source evidence recorded buffered label matching at the top level, superseding the earlier optional single-character description.

## Open questions

Q4 remains an explicit disabled-focus policy question: APG/controller discoverability and React Spectrum's unfocusable `disabledKeys` differ. The current implementation keeps disabled commands arrow-reachable while skipping them for initial focus and printable matching. That observation does not close Q4 or settle the future Unavailable distinction.

The plan's Phase C single-mode description conflicts with its later independent group-selection mechanism, and its mixed-menu UX recommendation remains unresolved. No speculative selection API is settled here. Mobile tray/drilldown was dropped without a committed replacement; mobile Jira history is not a requirement to restore it. Menubar remains a separate potential pattern, and submenu printable-matching parity remains future work.

The [Action Menu accessibility document](../action-menu/component-accessibility-specification.md) is outside this extraction. Shared architectural follow-ups remain open for its owner; reconciling Menu and Menu Item here does not claim that sibling's documentation is corrected.

## Evidence limits

The target remains WCAG 2.2 Level AA; extraction does not establish compliance or executed coverage. No Action Menu, Picker, Combobox, Popover, or Divider contract is migrated here. Issue descriptions and applicability, including the migration epic, were not re-read during extraction. Related picker/mobile issues do not expand Menu's scope, and closed or fixed status would not prove gen2 coverage.

## Legacy Jira inventories

The original cross-root analysis cited [SWC-617](https://jira.corp.adobe.com/browse/SWC-617) for fragile IDREF relationships across unrelated roots. Its description and applicability remain unverified, not a new regression claim. The following table preserves the original issue snapshots.

| Jira | Type | Status (snapshot) | Resolution (snapshot) | Summary |
| --- | --- | --- | --- | --- |
| [SWC-923](https://jira.corp.adobe.com/browse/SWC-923) | Bug | To Do | Unresolved | `menu-item` with `href` triggers link twice |
| [SWC-1332](https://jira.corp.adobe.com/browse/SWC-1332) | Bug | To Do | Unresolved | Custom content as submenu not keyboard accessible |
| [SWC-1941](https://jira.corp.adobe.com/browse/SWC-1941) | Bug | To Do | Unresolved | Space/Enter on `sp-menu-item` in modal overlay + `sp-popover` |
| [SWC-933](https://jira.corp.adobe.com/browse/SWC-933) / [SWC-932](https://jira.corp.adobe.com/browse/SWC-932) | Bug | Blocked / To Do | Unresolved | Picker: arrow navigation when popover is overlay |
| [SWC-671](https://jira.corp.adobe.com/browse/SWC-671) | Bug | Blocked | Unresolved | Submenus not visible on mobile |
| [SWC-686](https://jira.corp.adobe.com/browse/SWC-686) | Bug | Not recorded | Unresolved | iOS VoiceOver: submenu tray closes unexpectedly |
| [SWC-1517](https://jira.corp.adobe.com/browse/SWC-1517) | Bug | To Do | Unresolved | Submenu item focus outline on hover (Safari) |
| [SWC-1174](https://jira.corp.adobe.com/browse/SWC-1174) | Not recorded | To Do | Unresolved | Picker / dropdown visible label (Menu-related) |
| [SWC-89](https://jira.corp.adobe.com/browse/SWC-89) | Story | Not recorded | Unresolved | Mobile submenu UI |
| [SWC-963](https://jira.corp.adobe.com/browse/SWC-963) | Epic | To Do | Unresolved | Align menu components with APG; reduce semantic confusion |

These are retained snapshots, not live issue verification or regression acceptance criteria.
