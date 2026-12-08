<!-- Generated breadcrumbs - DO NOT EDIT -->

[CONTRIBUTOR-DOCS](../../../README.md) / [Project planning](../../README.md) / [Components](../README.md) / Menu / Menu migration roadmap

<!-- Document title (editable) -->

# Menu migration roadmap

<!-- Generated TOC - DO NOT EDIT -->

<details open>
<summary><strong>In this doc</strong></summary>

- [Overview](#overview)
    - [Also read](#also-read)
- [References](#references)

</details>

<!-- Document content (editable) -->

## Overview

The draft [Menu DSDS](../../../../gen2/specs/components/menu.dsds.yaml) owns the extracted rendering boundaries, interaction requirements, and contributor verification expectations. Each `menu-*` component has its own file in the [spec catalog](../../../../gen2/specs/README.md#files). This roadmap retains migration context; it is not a second API contract or a complete modifier mapping.

The original roadmap described a bundled trigger and `swc-popover`, and treated groups and separators as current content. Later migration-plan decisions supersede that architecture: Q16 uses an externally referenced trigger, Q3 uses `PlacementController` directly, and the current parent allow-list accepts command Items only. Group, Separator, checked rows, Link Item, and submenus remain proposed parent integration; mobile tray/drilldown is excluded. See the [migration plan](./migration-plan.md) for decisions and live work rather than treating this extraction as completion.

The legacy distinction remains useful: `sp-menu` was most often a detached list or listbox under external triggers and overlays, whereas `sp-action-menu` bundled trigger and list. That history does not determine the current gen2 ownership split or change Action Menu's separate contract.

The source roadmap tracked work under [SWC-1980](https://jira.corp.adobe.com/browse/SWC-1980), documentation under [SWC-1223](https://jira.corp.adobe.com/browse/SWC-1223), and accessibility recommendations under [SWC-1981](https://jira.corp.adobe.com/browse/SWC-1981). Their current status and acceptance criteria were not verified during extraction.

### Also read

- [Menu accessibility context](./component-accessibility-specification.md) retains source disagreements, unresolved accessibility questions, and unverified Jira history.
- [Action menu migration roadmap](../action-menu/rendering-and-styling-migration-analysis.md) is related context, not part of this extraction.
- [Popover migration roadmap](../popover/rendering-and-styling-migration-analysis.md) is related placement history; it does not imply a `swc-popover` wrapper for Menu.

## References

- [React Spectrum Menu](https://react-spectrum.adobe.com/Menu) informed the migration comparison; its API and mobile behavior are not automatically SWC requirements.
- 1st-gen: [`sp-menu`](../../../../1st-gen/packages/menu/README.md), the legacy list/listbox composition reference.
