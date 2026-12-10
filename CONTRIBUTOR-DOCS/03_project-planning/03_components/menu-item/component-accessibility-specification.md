<!-- Generated breadcrumbs - DO NOT EDIT -->

[CONTRIBUTOR-DOCS](../../../README.md) / [Project planning](../../README.md) / [Components](../README.md) / Menu Item / Menu item component accessibility specification

<!-- Document title (editable) -->

# Menu item component accessibility specification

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

The draft [Menu Item DSDS](../../../../gen2/specs/components/menu-item.dsds.yaml) is the editing home for component purpose, usage, accessibility requirements, and verification expectations.

The [item migration plan](./migration-plan.md) is the decision/history record. Its review decisions supersede Menu's older minimal-row description: description and trailing `secondary` text, as well as a leading icon or thumbnail, are part of the current plain row. Q20 rejects `DisabledMixin` because it also writes `tabindex`; Q23 settles named `label`, and Q25 separates label/name from description and secondary text through element references. Using `ElementInternals` for default naming does not create form association.

Earlier recommendations co-located the top-level trigger in Menu shadow DOM and used `swc-popover` for submenu placement. Menu's later Q16 and Q3 decisions supersede that architecture. Submenus remain conditional, not implemented merely because the older draft described their target tree. The plain command and anchor-backed link share an ARIA role but not native behavior or role placement.

The plan still contains older family spellings (`swc-menu-link`, `swc-menuitem-checkbox`, `swc-menuitem-radio`, `swc-menu-divider`). Menu's explicit Q17 settles `swc-menu-item-link`; the requested component documents use `menu-item-checkbox`, `menu-item-radio`, and `menu-separator`. Historical checklist wording is retained rather than treated as registration evidence.

## Open questions

Menu's disabled-focus policy Q4 remains open despite current command-row discoverability. Item Q22 (`noWrap`), Q24 (`aria-current` product need), and Q21 (design-source follow-up) remain in the plan. Family folder placement remains in tension with the separator's standalone proposal. These questions do not establish plain-item current-page or selection API, or proposed implementation paths.

## Evidence limits

This context page does not establish WCAG 2.2 Level AA compliance, test execution, or future submenu support. Issue descriptions and gen2 applicability were not re-read for this extraction; snapshots are not passing regressions.

## Legacy Jira inventories

| Jira | Type | Status (snapshot) | Resolution (snapshot) | Summary |
| --- | --- | --- | --- | --- |
| [SWC-923](https://jira.corp.adobe.com/browse/SWC-923) | Bug | To Do | Unresolved | `menu-item` with `href` triggers link twice |
| [SWC-1332](https://jira.corp.adobe.com/browse/SWC-1332) | Bug | To Do | Unresolved | Custom content as submenu not keyboard accessible |

These snapshots and the [menu-wide inventory](../menu/component-accessibility-specification.md#legacy-jira-inventories) are retained for applicability review. The double-activation issue is link history, not evidence of a link mode on the command item.
