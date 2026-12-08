<!-- Generated breadcrumbs - DO NOT EDIT -->

[CONTRIBUTOR-DOCS](../../../README.md) / [Project planning](../../README.md) / [Components](../README.md) / Menu / Menu component accessibility specification

<!-- Document title (editable) -->

# Menu component accessibility specification

<!-- Generated TOC - DO NOT EDIT -->

<details open>
<summary><strong>In this doc</strong></summary>

- [Overview](#overview)
- [Analysis context and unresolved questions](#analysis-context-and-unresolved-questions)
- [Related 1st-gen accessibility (Jira)](#related-1st-gen-accessibility-jira)

</details>

<!-- Document content (editable) -->

## Overview

The draft [Menu DSDS](../../../../gen2/specs/components/menu.dsds.yaml) owns public guidelines on what Menu is, when to use it or an alternative, and what it is not, together with accessibility requirements, phase boundaries, and contributor verification expectations. Purpose is recorded in the `component-purpose` guideline, not only the entry description. Each `menu-*` subcomponent has its own DSDS file, listed in the [spec catalog](../../../../gen2/specs/README.md#files). This page retains analysis context and unverified legacy issues, not a second contract. The target remains WCAG 2.2 Level AA; extraction does not establish compliance or executed coverage.

## Analysis context and unresolved questions

The [migration plan](./migration-plan.md) records why gen2 moves away from 1st-gen's detached menu/listbox surface toward a complete menu-button interaction. Its later external-trigger decision (Q16) and direct `PlacementController` decision (Q3) supersede this document's earlier shadow-rendered-trigger and `swc-popover` advice. The [roadmap](./rendering-and-styling-migration-analysis.md) retains legacy context and the migration epic [SWC-1980](https://jira.corp.adobe.com/browse/SWC-1980), whose current status was not verified. Native `popover="auto"` on Menu's surface is not composition with the dialog component `swc-popover`.

The earlier accessibility draft described groups and separators as current children and selectable rows as waiting on one product decision. The plan instead separates plain commands, future structure/submenus, and later selection. The DSDS records that precedence without making later phases available now. Menu's current allow-list accepts only direct `swc-menu-item` children. No Action Menu, Picker, Combobox, Popover, or Divider contract is migrated by this extraction.

Q4 remains an explicit disabled-focus policy question: APG/controller discoverability and React Spectrum's unfocusable `disabledKeys` differ. The current implementation keeps disabled commands arrow-reachable while skipping them for initial focus and printable matching. That observation does not close Q4 or settle the future Unavailable distinction.

The plan's Phase C single-mode description conflicts with its later independent group-selection mechanism, and its mixed-menu UX recommendation remains unresolved. Preserve those questions for selection design rather than publishing speculative selection API. Mobile tray/drilldown was dropped without a committed replacement; mobile Jira history is not a requirement to restore it. Menubar is a separate potential pattern.

The original draft rejected combobox-like typeahead but allowed menu printable-character navigation. Later plan/source evidence records buffered label matching at the top level. The DSDS distinguishes this from text-entry selection; submenu parity remains future work.

The original cross-root analysis also cited [SWC-617](https://jira.corp.adobe.com/browse/SWC-617) for fragile IDREF relationships across unrelated roots. Its description and applicability were not re-read; retain the reference as context, not a new regression claim.

The [Action Menu accessibility document](../action-menu/component-accessibility-specification.md) is outside this extraction. Shared architectural follow-ups remain open for its owner; reconciling Menu and Menu Item here does not claim that sibling's documentation is corrected.

## Related 1st-gen accessibility (Jira)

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

These are retained snapshots, not live issue verification or regression acceptance criteria. Descriptions and applicability were not re-read during extraction. Related picker/mobile issues do not expand Menu's scope, and closed or fixed status would not prove gen2 coverage.
