<!-- Generated breadcrumbs - DO NOT EDIT -->

[CONTRIBUTOR-DOCS](../../../README.md) / [Project planning](../../README.md) / [Components](../README.md) / Menu Separator / Menu separator component accessibility specification

<!-- Document title (editable) -->

# Menu separator component accessibility specification

<!-- Generated TOC - DO NOT EDIT -->

<details open>
<summary><strong>In this doc</strong></summary>

- [Overview](#overview)
- [Analysis context and unresolved questions](#analysis-context-and-unresolved-questions)

</details>

<!-- Document content (editable) -->

## Overview

The draft [Menu Separator DSDS](../../../../gen2/specs/components/menu-separator.dsds.yaml) owns public guidelines on what Separator is, when to use it or an alternative, and what it is not, together with proposed semantics, contrast and focus requirements, and the contributor verification plan. Purpose is recorded in the `component-purpose` guideline, not only the entry description. No gen2 Separator implementation was found. Parent integration is future work, not demonstrated WCAG 2.2 Level AA compliance or completed testing.

## Analysis context and unresolved questions

The [separator migration plan](./migration-plan.md) corrects the older accessibility draft's predecessor name: 1st-gen has `sp-menu-divider` / `MenuDivider`, not `sp-menu-separator`. Its Q1 standalone-element decision supersedes Menu's earlier suggestion to reuse Divider, while author review of that reversal remains recorded. That distinction does not settle whether the internal base reuses `DividerBase` (Q2).

Q8 still asks when the role is applied. Q3 records a design/token mismatch: the newer medium container's 7px top/bottom spacing is not present in the plan's reviewed token version, which still supplies 5px. The 2px medium thickness is confirmed in the plan, but container sizing must consume the intended token rather than treat source-reported pixels as permission to hard-code them. Shared CSS extraction, optional placement warnings, and migration ordering remain open there.

The [menu-wide Jira inventory](../menu/component-accessibility-specification.md#related-1st-gen-accessibility-jira) and the plan's open-gen1 snapshot remain unverified context. No separator-specific issue was recorded; this is not evidence that none exists. The deleted empty Jira table carried no regression requirements. The older `swc-separator` alternative naming is not used to invent a new gen2 Divider API.
