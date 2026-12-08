<!-- Generated breadcrumbs - DO NOT EDIT -->

[CONTRIBUTOR-DOCS](../../../README.md) / [Project planning](../../README.md) / [Components](../README.md) / Menu Item / Menu item component accessibility specification

<!-- Document title (editable) -->

# Menu item component accessibility specification

<!-- Generated TOC - DO NOT EDIT -->

<details open>
<summary><strong>In this doc</strong></summary>

- [Overview](#overview)
- [Analysis context](#analysis-context)
- [Related 1st-gen accessibility (Jira)](#related-1st-gen-accessibility-jira)

</details>

<!-- Document content (editable) -->

## Overview

The draft [Menu Item DSDS](../../../../gen2/specs/components/menu-item.dsds.yaml) owns public guidelines on what Menu Item is, when to use it or an alternative, and what it is not, together with semantics, interaction, and verification expectations. Purpose is recorded in the `component-purpose` guideline, not only the entry description. This context page does not assert WCAG 2.2 Level AA compliance, test execution, or future submenu support.

## Analysis context

The [item migration plan](./migration-plan.md) is the decision/history record. Its review decisions supersede Menu's older minimal-row description: description and trailing `secondary` text, as well as a leading icon or thumbnail, are part of the current plain row. Q20 rejects `DisabledMixin` because it also writes `tabindex`; Q23 settles named `label`, and Q25 separates label/name from description and secondary text through element references. Using `ElementInternals` for default naming does not create form association.

Earlier recommendations co-located the top-level trigger in Menu shadow DOM and used `swc-popover` for submenu placement. Menu's later Q16 and Q3 decisions supersede that architecture. Submenus remain conditional, not implemented merely because the older draft described their target tree. The plain command and anchor-backed link share an ARIA role but not native behavior or role placement.

The plan still contains older family spellings (`swc-menu-link`, `swc-menuitem-checkbox`, `swc-menuitem-radio`, `swc-menu-divider`). Menu's explicit Q17 settles `swc-menu-item-link`; the requested component documents use `menu-item-checkbox`, `menu-item-radio`, and `menu-separator`. Historical checklist wording is retained rather than treated as registration evidence. Family folder placement remains in tension with the separator's standalone proposal; no proposed implementation path is fabricated in DSDS.

Menu's disabled-focus policy Q4 remains open despite current command-row discoverability. Item Q22 (`noWrap`), Q24 (`aria-current` product need), and Q21 (design-source follow-up) remain in the plan. No plain-item current-page or selection API is inferred from link/checked siblings.

## Related 1st-gen accessibility (Jira)

| Jira | Type | Status (snapshot) | Resolution (snapshot) | Summary |
| --- | --- | --- | --- | --- |
| [SWC-923](https://jira.corp.adobe.com/browse/SWC-923) | Bug | To Do | Unresolved | `menu-item` with `href` triggers link twice |
| [SWC-1332](https://jira.corp.adobe.com/browse/SWC-1332) | Bug | To Do | Unresolved | Custom content as submenu not keyboard accessible |

These snapshots and the [menu-wide inventory](../menu/component-accessibility-specification.md#related-1st-gen-accessibility-jira) are unverified context. Issue descriptions and gen2 applicability were not re-read for this extraction; they are not passing regressions. Link activation expectations live on the separate link entry, not a link mode on the command item.
