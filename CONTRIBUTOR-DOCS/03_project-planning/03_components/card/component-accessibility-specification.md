<!-- Generated breadcrumbs - DO NOT EDIT -->

[CONTRIBUTOR-DOCS](../../../README.md) / [Project planning](../../README.md) / [Components](../README.md) / Card / Card component accessibility specification

<!-- Document title (editable) -->

# Card component accessibility specification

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

The [Card DSDS](../../../../gen2/specs/components/card.dsds.yaml) is the editing home for Card requirements and verification expectations. It is a review draft based on the supplied Prism guidance and inspected SWC source, not a declaration of implementation agreement, accessibility compliance, or migration completion. The [family plan](./migration-plan.md) retains shared and sibling decisions, dependencies, and historical delivery evidence; this analysis covers only `swc-card`.

The [original family plan](https://github.com/adobe/spectrum-web-components/blob/ae8c64add2cdae954df71c7ff08111e0c62132fe/CONTRIBUTOR-DOCS/03_project-planning/03_components/card/migration-plan.md) describes a deliberate redesign rather than literal parity with `sp-card`: slot-driven layouts, consumer-owned title links, and selection deferred to a future CardView. Its A11y-1 and A11y-2 rationale assigns media labeling to consumers and slotted components rather than duplicating their validation in Card. User Card and Product Card glyph relationships remain outside this Card specification.

The [design implementation profile](https://fictional-adventure-eo8r8q5.pages.github.io/internal/components/web/card/?impl=design&tab=implementations) groups Asset, Gallery, and Product design sets and reports an unmapped density property. That grouping does not establish separate SWC elements or expand Card to the sibling components. Its linked Figma source files were not inspected.

The [design history](https://fictional-adventure-eo8r8q5.pages.github.io/internal/components/web/card/?impl=design&tab=history) records quiet-content inline/bottom padding corrections, actions remaining at logical end in RTL, and a later SWC target-spacing correction that includes neighboring undersized-target circles. Earlier SWC records explicitly remove inherited selection/checkbox promises and restrict the focus flow to a title-link card. These are source-history observations, not newly executed tests or independent verification of upstream implementation.

The [usage guidance](https://fictional-adventure-eo8r8q5.pages.github.io/internal/components/web/card/?impl=design&tab=usage) also describes group orchestration: initial skeletons, text revealed after the last text loads, previews revealed after the last preview loads, partial previews with per-item progress after a chosen wait, and retryable failures. That is collection/application design context, not a new Card loading API or a delivery commitment. The design profile's lack of a density mapping does not remove SWC's existing density option.

## Open questions

- Q4 in the [family plan](./migration-plan.md#blockers-and-open-questions) leaves `selectable` semantics unresolved. The [SWC profile](https://fictional-adventure-eo8r8q5.pages.github.io/internal/components/web/card/?impl=swc&tab=implementations) acknowledges that the focusable host lacks its own role/name. Title-slot text and preview alternatives do not automatically name that host. A product decision is needed before specifying a fixed interactive semantic contract; this draft does not choose a button, option, row, gridcell, or author-controlled role switch.
- Q1 in the [family plan](./migration-plan.md#blockers-and-open-questions) leaves event naming open. Current source uses `swc-card-click`; describing that fact does not resolve the decision. The independent title-link and selectable branches can both act on one activation, unlike the platform's future CardView selection modes.
- The [design accessibility guidance](https://fictional-adventure-eo8r8q5.pages.github.io/internal/components/web/card/?impl=design&tab=accessibility) presents titles as card names and previews as decorative by default, while the SWC profile qualifies those statements for consumer-owned anchors and media. The generic/static host and unresolved selectable target must not be conflated. The four keyboard differences flagged by the SWC profile remain source disagreements, not approvals recovered by this analysis.
- The [usage tab](https://fictional-adventure-eo8r8q5.pages.github.io/internal/components/web/card/?impl=design&tab=usage) says quiet cards have no footer/buttons, but SWC renders the footer slot independently of variant. It also recommends preview proportions using an apparently inverted explanatory sentence about the 4:1 and 3:4 bounds. Keep those restrictions out of the agreed contract until clarified; neither rendering an available slot nor a design rule alone settles the conflict.
- Some [overview](https://fictional-adventure-eo8r8q5.pages.github.io/internal/components/web/card/?impl=design) alternatives and the usage grid-alignment item have `should-not` badges despite affirmative recommendations in their descriptions. Do not silently interpret these as prohibitions against their recommended alternatives.
- The [design token table](https://fictional-adventure-eo8r8q5.pages.github.io/internal/components/web/card/?impl=design&tab=specs) and [family styling rationale](./migration-plan.md#styling-approach) differ on gap/typography modeling. Other visual-selector permutations have not been exhaustively compared. Design press/selected/disabled/loading states and group skeleton coordination are not current Card API.
- Nested-control keyboard independence still needs direct verification. The inspected [keyboard handler](../../../../gen2/packages/core/components/card/Card.base.ts) prevents default before the nested-target filter; pointer-filtering assertions do not establish native nested Enter/Space behavior. No runtime fix is included.
- Native modifier/middle/context-menu navigation across a stretched link, arbitrary-image focus/overlay contrast, quiet-card focus without media, reflow, and manual assistive-technology outcomes remain unverified. Hover-triggered media playback also needs keyboard-equivalent operation and a clarified reduced-motion/media-owner policy; the design's playback statement alone does not establish either.

## Evidence limits

Inspected on 2026-12-18: the supplied [overview](https://fictional-adventure-eo8r8q5.pages.github.io/internal/components/web/card/?impl=design), [usage](https://fictional-adventure-eo8r8q5.pages.github.io/internal/components/web/card/?impl=design&tab=usage), [accessibility](https://fictional-adventure-eo8r8q5.pages.github.io/internal/components/web/card/?impl=design&tab=accessibility), [specs](https://fictional-adventure-eo8r8q5.pages.github.io/internal/components/web/card/?impl=design&tab=specs), [design implementation](https://fictional-adventure-eo8r8q5.pages.github.io/internal/components/web/card/?impl=design&tab=implementations), and [history](https://fictional-adventure-eo8r8q5.pages.github.io/internal/components/web/card/?impl=design&tab=history) tabs, plus the SWC implementation profile. Initial fetch/browser attempts reached Adobe SSO; browser access succeeded after user sign-in without bypassing certificate validation. Prism labels documentation review as Draft and flags drift/grooming work. Its stable design/component label does not establish approval of this draft.

Controlling source inspection covered [CardBase](../../../../gen2/packages/core/components/card/Card.base.ts), its [types](../../../../gen2/packages/core/components/card/Card.types.ts) and relevant sizing mixin, the concrete [Card](../../../../gen2/packages/swc/components/card/Card.ts), registration, shared template, and relevant shared/component CSS. The [seven accessibility test definitions](../../../../gen2/packages/swc/components/card/test/card.a11y.spec.ts) and relevant [play-function assertions](../../../../gen2/packages/swc/components/card/test/card.test.ts) establish limited intended coverage, not passing results. Visible-text checks do not prove reading order or selectable host naming. Existing MDX advice to supply a role or rely on title-slot naming is not evidence that Card implements those semantics.

No prior Card accessibility context, standalone rendering/styling analysis, or split decision record was found in the Card planning folder. The existing family plan is retained rather than inventing missing migration inputs. Original plan evidence is preserved at revision `ae8c64add2cdae954df71c7ff08111e0c62132fe`; no shared/sibling requirements or historical check marks were deleted.

No runtime, axe, screen-reader, contrast, zoom/reflow, trusted navigation, or visual regression tests were executed for this documentation task. External React implementation, original Figma nodes, every historical decision's underlying source, and the complete visual-token permutation matrix were not inspected. Published guidance and historical test reports are not fresh implementation or execution evidence.

## Legacy Jira inventories

No component-specific legacy Jira inventory was recorded in the existing Card planning folder. The family plan contains gen2 delivery references, not an inspected predecessor accessibility issue inventory. No Jira descriptions, acceptance criteria, or current statuses were read, and no title-derived regression requirements were added; this does not imply that no legacy issues exist.
