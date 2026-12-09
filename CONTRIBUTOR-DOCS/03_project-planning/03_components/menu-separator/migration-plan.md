<!-- Generated breadcrumbs - DO NOT EDIT -->

[CONTRIBUTOR-DOCS](../../../README.md) / [Project planning](../../README.md) / [Components](../README.md) / Menu Separator / Menu separator migration plan

<!-- Document title (editable) -->

# Menu separator migration plan

<!-- Generated TOC - DO NOT EDIT -->

<details open>
<summary><strong>In this doc</strong></summary>

- [TL;DR](#tldr)
    - [Most blocking open questions](#most-blocking-open-questions)
- [1st-gen API surface](#1st-gen-api-surface)
    - [Properties / attributes](#properties--attributes)
    - [Methods](#methods)
    - [Events](#events)
    - [Slots](#slots)
    - [CSS custom properties](#css-custom-properties)
    - [Shadow DOM output (rendered HTML)](#shadow-dom-output-rendered-html)
- [Dependencies](#dependencies)
- [Open gen1 issues](#open-gen1-issues)
- [Migration sequencing and prerequisites](#migration-sequencing-and-prerequisites)
    - [Dependency-aware recommendation](#dependency-aware-recommendation)
    - [Related components and ordering notes](#related-components-and-ordering-notes)
    - [User confirmation needed](#user-confirmation-needed)
- [Changes overview](#changes-overview)
    - [Must ship — breaking or a11y-required](#must-ship--breaking-or-a11y-required)
    - [Additive — ships when ready, zero breakage for consumers already on gen2](#additive--ships-when-ready-zero-breakage-for-consumers-already-on-gen2)
- [gen2 API decisions](#gen2-api-decisions)
    - [Public API](#public-api)
    - [Behavioral semantics](#behavioral-semantics)
    - [Accessibility semantics notes (gen2)](#accessibility-semantics-notes-gen2)
- [Architecture: core vs SWC split](#architecture-core-vs-swc-split)
- [Migration checklist](#migration-checklist)
    - [Preparation (this ticket)](#preparation-this-ticket)
    - [Setup](#setup)
    - [API](#api)
    - [Styling](#styling)
    - [Accessibility](#accessibility)
    - [Testing](#testing)
    - [Documentation](#documentation)
    - [Review](#review)
- [Blockers and open questions](#blockers-and-open-questions)
    - [Design](#design)
    - [Architecture and behavior](#architecture-and-behavior)
    - [Scope and prerequisites](#scope-and-prerequisites)
- [Decision log](#decision-log)
- [References](#references)

</details>

<!-- Document content (editable) -->

> **Epic [SWC-2668](https://jira.corp.adobe.com/browse/SWC-2668)** · Planning output. Must be reviewed before implementation begins. **Provisional:** the 1st-gen Jira issue list was pulled from Jira (`component = "Menu"`, SWC project only). The Figma `S2 / Web` Menu and Divider frames and the Spectrum CSS `spectrum-two` menu source have been reviewed.
>
> This plan migrates `sp-menu-divider` to a standalone **`swc-menu-separator`**, following the [menu separator component accessibility specification](./component-accessibility-specification.md), which takes precedence. The [Menu plan](../menu/migration-plan.md) (Q14, Q15, Q21, Phase B) has been updated to match, so the two plans no longer conflict.

---

## TL;DR

- `sp-menu-divider` becomes **`swc-menu-separator`**. It is a static, non-focusable `role="separator"` line with no slotted content, used only as a direct child of `swc-menu`, `swc-action-menu`, or `swc-menu-item` (submenu), never inside `swc-menu-group`.
- Naming follows the component accessibility specification and ARIA terminology (`separator`). 1st-gen has only `sp-menu-divider`; there is no 1st-gen `sp-menu-separator`.
- The 1st-gen `size` property is dropped. Size, spacing, and thickness come from Spectrum 2 tokens, so the element exposes no public properties.
- Confirmed: a separate `swc-menu-separator` element is required (Q1). This reverses [Menu plan Q14](../menu/migration-plan.md#blockers-and-open-questions), and the Menu plan (Q14, Q15, Q21, Phase B) is updated to match.
- Confirmed: the Figma Divider frame ([node 9233:4610](https://www.figma.com/design/xHBWBBIe2eo5vwoCeNrC4Q/S2---Web?node-id=9233-4610)) defines Small as 1px, Medium as 2px and Large as 4px, so the 2px menu line is the Medium thickness (Q6).
- Menu Phase A defers dividers, so this component ships with Menu Phase B or earlier if the team pulls it forward.

### Most blocking open questions

- None block the baseline. Q3 (container height depends on a spacing token update) is the main open item before the styling phase.

---

## 1st-gen API surface

**Source:** [`1st-gen/packages/menu/src/MenuDivider.ts`](../../../../1st-gen/packages/menu/src/MenuDivider.ts)
**Version:** `@spectrum-web-components/menu@1.12.5`
**Custom element tag:** `sp-menu-divider`

### Properties / attributes

| Property | Type                | Default | Attribute | Notes                                                                                |
| -------- | ------------------- | ------- | --------- | ------------------------------------------------------------------------------------ |
| `size`   | `'s' \| 'm' \| 'l'` | `'m'`   | `size`    | From `SizedMixin`. Reflects to the attribute. Does not feed any menu-specific style. |

No other public API. `role="separator"` is set on the host in `firstUpdated`.

### Methods

| Method | Signature | Notes |
| ------ | --------- | ----- |
| None   | n/a       | n/a   |

### Events

None.

### Slots

| Slot | Content | Notes                       |
| ---- | ------- | --------------------------- |
| None | n/a     | Renders no slotted content. |

### CSS custom properties

Styles come from `divider.css` plus [`menu-divider.css`](../../../../1st-gen/packages/menu/src/menu-divider.css), `spectrum-menu-divider.css`, and `menu-divider-overrides.css`. Highlights: `--spectrum-menu-divider-thickness` (defaults to `--spectrum-divider-thickness-medium`), `--mod-menu-section-divider-margin-block`, and `--mod-menu-item-label-inline-edge-to-content` for the inline margin. Host is `display: block; flex-shrink: 0; inline-size: auto; overflow: visible`.

Spectrum CSS `spectrum-two` ([`components/menu/index.css`](https://github.com/adobe/spectrum-css/blob/spectrum-two/components/menu/index.css), `.spectrum-Menu-divider`) matches this: thickness defaults to `--spectrum-divider-thickness-medium` and switches to `--spectrum-divider-thickness-small` under `.spectrum-Divider--sizeS`. Block margin is `max(0px, (--spectrum-menu-item-section-divider-height - thickness) / 2)`, and inline margin is `--spectrum-menu-item-label-inline-edge-to-content`.

This full modifier surface will not be carried forward to gen2.

### Shadow DOM output (rendered HTML)

`MenuDivider` has no `render()` of its own. The shadow content comes from the inherited `SpectrumElement` render (an empty shadow root styled by `divider.css`), with `role="separator"` on the host.

```html
<sp-menu-divider role="separator" size="m"></sp-menu-divider>
```

---

## Dependencies

| Package                                   | Version   | Role                                                        |
| ----------------------------------------- | --------- | ----------------------------------------------------------- |
| `@spectrum-web-components/base`           | workspace | `SpectrumElement`, `SizedMixin`.                            |
| `@spectrum-web-components/divider`        | workspace | Shared `divider.css`.                                       |
| `@spectrum-web-components/menu` (sibling) | workspace | Parent context: `sp-menu`, `sp-menu-group`, `sp-menu-item`. |

---

## Open gen1 issues

| Jira | Type | Status (snapshot) | Summary | Notes |
| --- | --- | --- | --- | --- |
| [SWC-266](https://jira.corp.adobe.com/browse/SWC-266) | Story | To Do | [Feat]: Support validation of Picker value without rendered child items | Label `gen2-tbd`. Picker-related. |
| [SWC-781](https://jira.corp.adobe.com/browse/SWC-781) | Bug | To Do | [Bug]: Submenu flashes and is hard to interact with on iPad | Menu-wide; none is specific to `sp-menu-divider`. |
| [SWC-856](https://jira.corp.adobe.com/browse/SWC-856) | Bug | To Do | chore: fix linting warnings | Menu-wide; none is specific to `sp-menu-divider`. |
| [SWC-1080](https://jira.corp.adobe.com/browse/SWC-1080) | Bug | To Do | [Bug]: Scroll-jumping behavior in picker menus on hover #5551 | Menu-wide; none is specific to `sp-menu-divider`. |
| [SWC-1085](https://jira.corp.adobe.com/browse/SWC-1085) | Bug | To Do | [Bug]: sp-menu is scrolling automatically when the cursor is placed at the bottom of the list #5618 | Menu-wide; none is specific to `sp-menu-divider`. |
| [SWC-1090](https://jira.corp.adobe.com/browse/SWC-1090) | Bug | To Do | [Bug]: keyboard navigation in scrollable picker menu is interrupted by mouse hover #5693 | Menu-wide; none is specific to `sp-menu-divider`. |
| [SWC-1223](https://jira.corp.adobe.com/browse/SWC-1223) | Story | To Do | docs(Menu): Create migration documentation | Menu-wide; none is specific to `sp-menu-divider`. |
| [SWC-1231](https://jira.corp.adobe.com/browse/SWC-1231) | Story | To Do | [Feat]: Add vertical expansion for nested submenus | Label `gen2-tbd`. |
| [SWC-1386](https://jira.corp.adobe.com/browse/SWC-1386) | Story | To Do | spike: summarize issues with menu, menuitem, etc | Menu-wide; none is specific to `sp-menu-divider`. |
| [SWC-1517](https://jira.corp.adobe.com/browse/SWC-1517) | Bug | To Do | [Bug]: Menu item with submenu has focus outline when hovered on Safari #5913 | Menu-wide; none is specific to `sp-menu-divider`. |
| [SWC-1941](https://jira.corp.adobe.com/browse/SWC-1941) | Bug | To Do | [Bug]: Keyboard activation (Space/Enter) does not work for sp-menu-item inside overlay-trigger type="modal" + sp-popover | Menu-wide; none is specific to `sp-menu-divider`. |
| [SWC-2407](https://jira.corp.adobe.com/browse/SWC-2407) | Bug | To Do | [Bug]: sp-menu - when sp-menu-items are rendered in a lit elements shadow dom, the items are not accessible with the keyboard | Menu-wide; none is specific to `sp-menu-divider`. |
| [SWC-2408](https://jira.corp.adobe.com/browse/SWC-2408) | Bug | To Do | [Bug]: sp-menu used within an overlay-trigger breaks a11y and does not close via keyboard escape | Menu-wide; none is specific to `sp-menu-divider`. |

## Migration sequencing and prerequisites

### Dependency-aware recommendation

Migrate `swc-menu-separator` independently of the other menu parts. It has no behavior to wait on: `swc-divider` already exists, and the parents only need to accept it as a child. It can ship before `swc-menu` Phase B, but it is only usable inside menus once Phase B lands.

### Related components and ordering notes

- `swc-divider` ([`gen2/packages/swc/components/divider`](../../../../gen2/packages/swc/components/divider)): closest existing implementation. Core `DividerBase` sets `role="separator"` and owns `size`, `vertical`, and `staticColor`, which the separator does not need (Q2).
- `swc-menu`: parent. Must list `swc-menu-separator` in its allowed children and skip it in `FocusgroupNavigationController`. Its Phase B scope and Q14 text are updated to match (Q1).
- `swc-action-menu` and `swc-menu-item` (submenu): also valid parents.
- `swc-menu-group`: the separator must not be placed inside it.
- Shared `_lit-styles/` fragment: none needed if the separator keeps its own CSS. If the divider line styling is shared with `swc-divider`, consider a fragment (Q2).
- Shared render template: N/A, the render output is a single empty element.
- Global stylesheet (`global-menu-separator.css`): not planned. The element only has meaning inside `swc-menu`.
- Shared core resources ([gen2 shared resources](../../../01_contributor-guides/16_gen2-shared-resources.md)): `FocusgroupNavigationController` is used by the parent, not the separator.

### User confirmation needed

1. Confirm the core base (stand-alone `SpectrumElement`, implemented) (Q2) and the `role` timing (Q8).

---

## Changes overview

> **Priority framing:** Accessibility ships with this migration; breaking changes are assessed on merit; additive items are deferred and not deprecated.

### Must ship — breaking or a11y-required

#### API and naming

| #      | What changes                                       | 1st-gen behavior                            | gen2 behavior                                                      | Consumer migration path                                                                                  |
| ------ | -------------------------------------------------- | ------------------------------------------- | ------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------- |
| **B1** | Rename `sp-menu-divider` to `swc-menu-separator`   | `<sp-menu-divider>`                         | `<swc-menu-separator>`. Source: [component accessibility specification](./component-accessibility-specification.md), ARIA `separator`. | Replace the tag. No attribute changes beyond B2.                                                         |
| **B2** | Remove `size`                                      | `size` `s`/`m`/`l`, reflected               | No public properties. Thickness and spacing come from Spectrum 2 tokens.    | Delete any `size` attribute on `sp-menu-divider`. Not a no-op: in 1st-gen `size="s"` and `size="l"` render the small and large divider thickness (`l` also uses a darker gray, `spectrum-gray-800`), so consumers using either will see a different line after migrating. |
| **B3** | Placement is restricted                            | Allowed anywhere, including inside groups   | Direct child of `swc-menu`, `swc-action-menu`, or `swc-menu-item` only | Move separators out of `swc-menu-group`; use group labels for sectioning.                                |

#### Styling and visuals

| #      | What changes                           | 1st-gen behavior                                                                                | gen2 behavior                                                                                          | Consumer migration path                                                                  |
| ------ | -------------------------------------- | ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------- |
| **B4** | No `--mod-*`; S2 tokens                | Thickness and color from `--mod-divider-thickness` and `--mod-divider-background-color` (`divider.css`); margin-block from `--mod-menu-section-divider-margin-block`; margin-inline from item label edge | Spacing from S2 tokens (`menu-item-section-divider-height`, `--swc-menu-item-padding-inline`, defined on `swc-menu` from `base-padding-horizontal-*`; `menu-item-label-inline-edge-to-content` is a Spectrum CSS variable, not a token), thickness per Q6 | Remove `--mod-divider-*` and `--mod-menu-section-divider-margin-block` overrides; no replacement API planned. |

#### Accessibility and behavior

| #      | What changes                            | 1st-gen behavior                  | gen2 behavior                                                                                   | Consumer migration path                    |
| ------ | --------------------------------------- | --------------------------------- | ----------------------------------------------------------------------------------------------- | ------------------------------------------ |
| **B5** | Fixed `role="separator"`, non-focusable | Set in `firstUpdated`             | Set deterministically (confirm timing, Q8); no `tabindex`; no value semantics; no accessible name by default | None.                                      |
| **B6** | Skipped by roving focus                 | `sp-menu` skips dividers          | `FocusgroupNavigationController` in the parent skips it                                         | None; verify in tests.                     |

### Additive — ships when ready, zero breakage for consumers already on gen2

| #      | What is added                                                           | Notes                                       |
| ------ | ----------------------------------------------------------------------- | ------------------------------------------- |
| **A1** | Dev-mode warning when placed inside `swc-menu-group` or outside a menu | Supports B3; not required for the baseline. |

---

## gen2 API decisions

Derived from the [component accessibility specification](./component-accessibility-specification.md) (preferred source), the 1st-gen implementation, the gen2 `swc-divider` source, the Spectrum CSS `spectrum-two` menu source, and the Figma `S2 / Web` Menu frame. The React S2 `Divider` was not reviewed. Items are **Inferred** unless noted.

### Public API

#### Properties / attributes (gen2)

| Property | Type | Default | Attribute | Notes                                                                 |
| -------- | ---- | ------- | --------- | --------------------------------------------------------------------- |
| N/A      | n/a  | n/a     | n/a       | **Inferred.** No public properties. `role` is fixed, not configurable. |

#### Visual matrix (gen2)

N/A: a single horizontal line. Figma shows a 2px line in a container of 10px (small item rows) or 16px (larger rows), inset 10 to 12px from each side. No static-color or vertical variants.

#### Slots (gen2)

None. The host must not expose a default slot (confirmed by the component accessibility specification).

#### CSS custom properties (gen2)

No `--mod-*` properties will be exposed. New `--swc-*` component-level properties may be introduced where needed — these are additive and not breaking. See [Component Custom Property Exposure](../../../02_style-guide/01_css/02_custom-properties.md#component-custom-property-exposure) for what to expose and how.

Initial expectation for menu separator is zero or one reviewed property (for example thickness). The shipped decision: `--_swc-menu-separator-thickness` stays internal, is declared once on `.swc-MenuSeparator` with the medium divider thickness, and is not documented with `@cssprop`.

### Behavioral semantics

- Static, non-interactive, no events, not focusable, not a `menuitem`.
- Spacing comes from tokens, not from a `size` attribute (Q3).

### Accessibility semantics notes (gen2)

From the [component accessibility specification](./component-accessibility-specification.md):

- `role="separator"` on the host, no `aria-valuenow` or splitter semantics, no accessible name by default.
- Direct child of `swc-menu`, `swc-action-menu`, or `swc-menu-item`; not inside `swc-menu-group`. Light-DOM slotting is fine.
- The line uses `gray-200` to follow the Spectrum 2 design and React Spectrum. That is about 1.3:1 on light and 1.2:1 on dark, below the 3:1 of [WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html). Design decided to keep it for 2.0 and revisit divider contrast system-wide later.
- Docs favor separators between labelled `swc-menu-group` blocks, and discourage them between loose items.

---

## Architecture: core vs SWC split

> The 1st-gen component is a **reference only** — gen2 is built independently. Neither generation imports from the other.

Follow the [Badge migration reference](../../02_workstreams/02_gen2-component-migration/02_step-by-step/01_washing-machine-workflow/README.md#reference-badge-migration) as the concrete pattern for the core/SWC split.

| Layer    | Path                                                  | Contains                                                                                                                    |
| -------- | ----------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| **Core** | `gen2/packages/core/components/menu-separator/`       | `MenuSeparator.base.ts` (sets `role="separator"`, no properties), `MenuSeparator.types.ts` if needed. No rendering.          |
| **SWC**  | `gen2/packages/swc/components/menu-separator/`        | `MenuSeparator.ts`, `menu-separator.css`, `swc-menu-separator.ts` registration, stories, tests, docs.                       |

Planned rendering shape:

- Core owns the role and any dev-mode placement warnings (A1).
- SWC renders a single internal `<div class="swc-MenuSeparator">` (keep styling off `:host`), styled with S2 tokens.
- Whether the core base extends `DividerBase` or `SpectrumElement` is open (Q2). Recommendation: `SpectrumElement`, because `DividerBase` carries `size`, `vertical`, and `staticColor` that the separator must not expose.

---

## Migration checklist

### Preparation (this ticket)

- [x] 1st-gen API surface documented
- [x] Dependencies identified
- [x] Breaking changes documented
- [x] gen2 API decisions drafted
- [ ] Plan reviewed by at least one other engineer

### Setup

- [x] Create `gen2/packages/core/components/menu-separator/`
- [x] Create `gen2/packages/swc/components/menu-separator/`
- [x] Wire exports in both `package.json` files (the swc package uses a wildcard export, so only core needed entries)
- [x] Check out `spectrum-css` at `spectrum-two` branch as sibling directory (done at `4df8792e1`)

### API

#### Naming and public surface

- [x] `MenuSeparator.base.ts`: set `role="separator"`; no public properties
- [x] No default slot
- [x] Add `swc-menu-separator` to the allowed children of `swc-menu` (`MENU_ALLOWED_CHILDREN`). `swc-action-menu` and `swc-menu-item` do not exist yet, so they stay with Menu Phase B

#### Alignment checks

- [x] Compare against Figma `S2 / Web` Menu frame (Q3, Q6)
- [ ] Compare against React S2 `Divider`

### Styling

> Follow the [CSS style guide](../../../02_style-guide/01_css/) as the source of truth for all styling work. Key references: [migration steps](../../../02_style-guide/01_css/04_spectrum-swc-migration.md), [custom properties](../../../02_style-guide/01_css/02_custom-properties.md), [anti-patterns](../../../02_style-guide/01_css/05_anti-patterns.md).

- [x] Add `.swc-MenuSeparator` to the internal element in `render()`; keep styling off `:host`
- [x] Copy the `.spectrum-Menu-divider` rule from `spectrum-css` `spectrum-two` `components/menu/index.css` into `menu-separator.css` as baseline
- [x] Apply the Medium divider thickness (2px, Q6) and the container heights from Q3 (12px container via `menu-item-section-divider-height`; the 7px token update is still pending, Q3)
- [x] Add `@cssprop` JSDoc for every exposed `--swc-*` property (none: `--_swc-menu-separator-thickness` is internal, declared on `.swc-MenuSeparator`; no `--mod-*` per B4)
- [x] Pass stylelint (property order, `no-descending-specificity`, token validation)

#### Visual model and regressions

- [ ] Add VRT of the separator inside `swc-menu` at each menu size, including forced-colors

### Accessibility

#### Naming and semantics

- [x] Host `role="separator"`, no accessible name by default, no splitter value semantics (set in `connectedCallback`; no `aria-*`, `tabindex` or slot is rendered)
- [x] Line uses `gray-200` per the Spectrum 2 design and React Spectrum. Contrast is below 3:1 ([1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html)), a design decision for 2.0 to be revisited system-wide

#### State verification

- [ ] Not focusable; roving focus skips it
- [ ] Keyboard and screen reader testing per the [component accessibility specification](./component-accessibility-specification.md#testing)

### Testing

- [ ] Port 1st-gen menu tests that include `sp-menu-divider` ([`menu.test.ts`](../../../../1st-gen/packages/menu/test/menu.test.ts), [`menu-group.test.ts`](../../../../1st-gen/packages/menu/test/menu-group.test.ts))
- [x] Add Playwright `menu-separator.a11y.spec.ts` with `toMatchAriaSnapshot` (authored; needs a Storybook run in CI to confirm)

#### Behavior

- [ ] ArrowUp and ArrowDown move between `menuitem` rows past the separator

#### Visual regression

- [ ] See Styling > Visual model and regressions

### Documentation

#### General

- [x] JSDoc on the class and any CSS custom properties (the separator defines no custom properties; the inline inset reads `--swc-menu-item-padding-inline` from `swc-menu`)
- [ ] Storybook story with a separator between labelled `swc-menu-group` blocks

#### Breaking changes

- [x] Migration guide: `sp-menu-divider` → `swc-menu-separator`, `size` removed, placement rules (B1 to B3)

### Review

- [x] `yarn lint:gen2` passes (ESLint, Stylelint, Prettier)
- [ ] Status table regenerated with `yarn validate:status --write`
- [x] PR created with description referencing Epic SWC-2668 (phases 2 to 7 merged in #6893; phase 8 in #6892)
- [ ] Peer engineer sign-off

---

## Blockers and open questions

### Design

| #   | Item                                                                                                                                                                                                                                                                                                  | Blocking? | Status | Owner                   |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- | ------ | ----------------------- |
| Q3  | Figma `S2 / Web` Menu frame ([node 10095:400](https://www.figma.com/design/xHBWBBIe2eo5vwoCeNrC4Q/S2---Web?node-id=10095-400)) shows a 2px line in a 16px container (and 10px in places), inset 10 to 12px. Per design (A Ramos Dash), the 16px container exists because the top and bottom spacing token for the M menu moved from 5px to 7px (2px line + 7px × 2). SWC `main` pins `@adobe/spectrum-tokens` 15.6.0 (`gen2/packages/tools/swc-tokens`), which is also the latest published version, and it still has the 5px spacing (`menu-item-section-divider-height` is 12px), as does RSP. In `@adobe/spectrum-tokens` 15.6.0, `component-edge-to-text-*` is deprecated and renamed to `base-padding-horizontal-small/medium/large/extra-large` (10, 12, 16, 18px on desktop), which gen2 already uses (for example in button and action button). The 10px small value likely explains the "10 to 12px" inset seen in Figma. Likely not a discrepancy, only a pending token update. Next action: ask the tokens team which release will carry the 7px value (none published yet) and confirm that the other Figma container size (10px) follows the same token change; consume the token rather than hard-coding pixels. | No        | Open   | Design + implementation |

### Architecture and behavior

| #   | Item                                                                                                                                                                                  | Blocking? | Status | Owner                 |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- | ------ | --------------------- |
| Q5  | Should shared line styling be extracted to a `_lit-styles/` fragment used by both `swc-divider` and `swc-menu-separator`? Recommend no unless Q2 chooses standalone and duplication grows. | No        | Open   | CSS reviewer          |
| Q7  | Dev-mode warning for placement inside `swc-menu-group` or outside a menu (A1): not implemented in the API phase; stays Additive until the team decides it is in scope. | No        | Open   | Architecture reviewer |

### Scope and prerequisites

| #   | Item                                                                                                                                                                                                                                              | Blocking? | Status | Owner                  |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- | ------ | ---------------------- |
| Q4  | Breaking-change ticket(s) for B1 to B3 are missing. The Jira query found no open gen1 issue specific to `sp-menu-divider`. | No        | Open   | Ticket owner           |
| Q9  | Which tickets and migration order cover `swc-menu-separator` relative to `swc-menu`, `swc-menu-item`, and `swc-menu-group` (Menu plan Q15)?                                                                                                      | No        | Open   | Ticket owner           |
| Q2  | Core base: extend `SpectrumElement` (implemented) or `DividerBase`? `DividerBase` carries `size`, `vertical` and `staticColor`, which the separator must not expose. Pending reviewer confirmation. | No        | Open   | Architecture reviewer  |
| Q8  | `role="separator"` is set in `connectedCallback` (implemented), unlike 1st-gen and `swc-divider`, which set it in `firstUpdated`. Pending accessibility reviewer confirmation. | No        | Open   | Accessibility reviewer |

---

## Decision log

| Ref | Decision                                                                                  | Rationale / context                                                                                                                                                                         |
| --- | ----------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Q1  | Standalone `swc-menu-separator`; do not reuse `swc-divider`. | Direction confirmed by blunteshwar (PR author) in this PR. nikkimk made the earlier call (Menu plan Q14, reuse `swc-divider`), so her review of the revised decision is still pending. Consistent with the menu-separator component accessibility specification. Supersedes Menu plan Q14. The Menu plan (Q14, Q15, Q21, Phase B) is updated to match. |
| Q6  | Use the Medium divider thickness (2px). | Figma Divider frame (node 9233:4610): Small 1px, Medium 2px, Large 4px. The Menu frame draws 2px. 1st-gen also defaults to medium. The Spectrum CSS story passing `size: "s"` does not match Figma. |

---

## References

- [Washing machine workflow](../../02_workstreams/02_gen2-component-migration/02_step-by-step/01_washing-machine-workflow/README.md)
- [gen2 migration status table](../../02_workstreams/02_gen2-component-migration/01_status.md)
- [Menu separator component accessibility specification](./component-accessibility-specification.md)
- [Menu migration plan](../menu/migration-plan.md) (Q14, Q15, Q21)
- [Divider component accessibility specification](../divider/component-accessibility-specification.md)
- [Divider rendering and styling migration analysis](../divider/rendering-and-styling-migration-analysis.md)
- [Menu rendering and styling migration analysis](../menu/rendering-and-styling-migration-analysis.md)
- Epic: [SWC-2668](https://jira.corp.adobe.com/browse/SWC-2668)
- Figma: [S2 / Web, Menu](https://www.figma.com/design/xHBWBBIe2eo5vwoCeNrC4Q/S2---Web?node-id=10095-400)
- Figma: [S2 / Web, Divider](https://www.figma.com/design/xHBWBBIe2eo5vwoCeNrC4Q/S2---Web?node-id=9233-4610)
- 1st-gen source: [`MenuDivider.ts`](../../../../1st-gen/packages/menu/src/MenuDivider.ts), [`menu-divider.css`](../../../../1st-gen/packages/menu/src/menu-divider.css)
- gen2 `swc-divider`: [`Divider.ts`](../../../../gen2/packages/swc/components/divider/Divider.ts), [`Divider.base.ts`](../../../../gen2/packages/core/components/divider/Divider.base.ts)
- Spectrum CSS: [`components/menu/index.css`](https://github.com/adobe/spectrum-css/blob/spectrum-two/components/menu/index.css) and `components/menu/stories/template.js` on `spectrum-two` (commit `4df8792e1`)
