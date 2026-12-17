<!-- Generated breadcrumbs - DO NOT EDIT -->

[CONTRIBUTOR-DOCS](../../../README.md) / [Project planning](../../README.md) / [Components](../README.md) / Asset Card / Asset card component accessibility specification

<!-- Document title (editable) -->

# Asset card component accessibility specification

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

The [Asset Card DSDS](../../../../gen2/specs/components/asset-card.dsds.yaml) is the editing home for component purpose, usage, accessibility requirements, and verification expectations. This document retains accessibility context and unresolved work rather than a second requirements contract.

The initial extraction used the user-supplied single-page `Asset card.pdf`, which showed a purpose statement and a size/style/state matrix. The user subsequently identified that PDF as old documentation and supplied newer Anatomy, Accessibility, States/Interactions/Behavior, API/tokens, and Usage Guidelines screenshots on December 11, 2026. Those screenshots supersede the PDF where they provide more specific information. The DSDS records source identifiers and the historical PDF checksum; those identifiers are not downloadable attachments.

The newer documentation distinguishes Figma appearances and properties from SWC behavior. That distinction supersedes the earlier blanket assumption that every visual state implied a card-level implementation capability. The user's instruction to assume implementation is retained as an explicit assumption, not independent code or accessibility verification.

The [Card family plan](../card/migration-plan.md#scope-and-component-boundaries) supplies shared planning context for composing Asset Card from Card rather than introducing a dedicated `swc-asset-card`. The [Asset component plan](../asset/component-plan.md) is a related planning reference, not independently inspected implementation evidence. Neither family plan is reconciled or expanded by this Asset Card-specific analysis. No older standalone Asset Card accessibility analysis was found.

## Open questions

- **Source and scope:** Supply a durable, readable export of the new documentation, its revision, and the actual Storybook and GitHub source URLs shown as labels in the screenshots. Confirm the supported Card/Asset versions and target compositions. A separate Asset Card element is not assumed.
- **Semantic and selection patterns:** Specify the supported combinations of plain, title-linked, selectable, and title-linked-plus-selectable cards; the consumer-managed container pattern; single versus multiple selection; and the resulting roles, accessible names, selection exposure, and focus ownership. The screenshots assign responsibility to consumers without choosing one universal role. Clarify the Partial checkbox transition and how application state stays synchronized.
- **Keyboard and menus:** Settle the initial menu focus target, which nearby screenshot comments question. Define focus after commands, menu closure when a trigger disappears, and the supported consumer-managed grid keyboard pattern, if any. Distinguish that pattern from standalone Card navigation. Confirm keyboard activation and cancellation without duplicate card activation in each supported composition.
- **Disabled and combined states:** Provide expected disabled-control focus and activation behavior, and the precedence of hover, focus, selection, loading, and disabled visuals when combined. Confirm which controls remain available while media loads or fails; a visual Disabled state does not establish a Card disabled API.
- **Loading and announcements:** Provide the actual progress, success, failure, and retry experience, including status wording/localization, announcement behavior, busy-region ownership, and focus/selection outcomes. Explain how consumers handle source replacement, overlapping or stale requests, and retry given the documented fact that changing an existing image source does not reset loading state. Consumer-defined recovery and the absence of a Figma Error variant leave those experiences unspecified.
- **Visual and content accessibility:** Supply measurable color/token values and expected focus, selected, disabled, and forced-colors treatments; target dimensions and spacing; zoom/reflow behavior; long-title truncation or wrapping; and right-to-left/localized examples. Confirm the accessibility standard and target level for evaluating them. The screenshots do not establish measured contrast, target-size results, or behavior at zoom.
- **Motion:** Resolve combined-state and selection/disabled/loading entrance or exit timing, General Preview timing if any, and reduced-motion expectations for Card transitions. The documented nested Progress Circle timing is not evidence that every composed animation respects the same behavior.
- **Verification:** Identify the relevant implementation files, stories, and existing tests, plus the supported browser, platform, input, and assistive-technology matrix. Provide or authorize execution of keyboard, semantics, screen-reader, contrast, forced-colors, zoom/reflow, and reduced-motion checks for the agreed compositions. The DSDS includes the screenshots' screen-reader verification expectation, not passing results or an invented complete audit plan.

## Evidence limits

This analysis uses the text and diagrams readable in the supplied screenshots and the earlier PDF extraction. The screenshot source identifiers in DSDS refer to chat evidence, not repository assets or independently retrievable design revisions. Individual token names, aliases, values, and some small nested-instance preference labels are not reliably legible. The token inventory summary is not a measured accessibility result.

The newer screenshots show labels for Storybook SWC Card, GitHub SWC Card, Storybook Asset, and GitHub SWC Asset, but not their URLs. Those labels do not establish source inspection. Figma/API access was blocked by permissions or login, and the browser remained on verification; this analysis does not claim to have inspected the live file, source-link destinations, or prototype interactions.

No runtime source, rendered accessibility tree, computed styles, executable assertions, or assistive-technology output was inspected for this extraction. No keyboard, screen-reader, visual, or compliance tests were executed. User-authorized implementation assumptions and schema validation do not establish WCAG conformance, cross-browser behavior, or passing coverage.

The red metadata/actions usage panel repeats the green panel's guidance and example. It does not provide a distinct prohibited example. Menu comments and unspecified transition timing remain unresolved rather than silently converted into requirements. Missing contrast, responsive, localization, and other visual evidence is not replaced with guessed measurements or behavior.

## Legacy Jira inventories

No Asset Card-specific legacy Jira inventory was supplied or inspected for this analysis. No issue descriptions, acceptance criteria, or status snapshots were verified. This is not a finding that no legacy accessibility issues exist, and no family-wide issue list or regression expectation is inferred from titles.
