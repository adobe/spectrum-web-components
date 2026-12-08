<!-- Generated breadcrumbs - DO NOT EDIT -->

[CONTRIBUTOR-DOCS](../../../README.md) / [Project planning](../../README.md) / [Components](../README.md) / Menu Separator / Menu separator component accessibility specification

<!-- Document title (editable) -->

# Menu separator component accessibility specification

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

The draft [Menu Separator DSDS](../../../../gen2/specs/components/menu-separator.dsds.yaml) is the editing home for component purpose, usage, accessibility requirements, and verification expectations.

The [separator migration plan](./migration-plan.md) corrects the older accessibility draft's predecessor name: 1st-gen has `sp-menu-divider` / `MenuDivider`, not `sp-menu-separator`. Its Q1 standalone-element decision supersedes Menu's earlier suggestion to reuse Divider, while author review of that reversal remains recorded. The older `swc-separator` alternative naming did not establish a new gen2 Divider API.

## Open questions

Internal `DividerBase` reuse remains unresolved (Q2). Q8 still asks when the role is applied. Q3 records a design/token mismatch: the newer medium container's 7px top/bottom spacing is not present in the plan's reviewed token version, which still supplies 5px. The plan confirms the 2px medium thickness, but the spacing discrepancy remains unresolved. Shared CSS extraction, optional placement warnings, and migration ordering remain open in the plan.

## Evidence limits

No gen2 Separator implementation was found. Parent integration remains future work; extraction does not establish WCAG 2.2 Level AA compliance or completed testing. The plan's recorded token measurements are source-reported design context, not independent token verification. Legacy issue descriptions were not verified during extraction.

## Legacy Jira inventories

The [menu-wide Jira inventory](../menu/component-accessibility-specification.md#legacy-jira-inventories) and the plan's open-gen1 snapshot remain unverified context. No separator-specific issue was recorded; this is not evidence that none exists. The deleted empty Jira table carried no regression requirements.
