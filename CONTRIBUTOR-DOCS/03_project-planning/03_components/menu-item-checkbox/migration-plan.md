<!-- Generated breadcrumbs - DO NOT EDIT -->

[CONTRIBUTOR-DOCS](../../../README.md) / [Project planning](../../README.md) / [Components](../README.md) / Menu Item Checkbox / Menu item checkbox migration plan

<!-- Document title (editable) -->

# Menu item checkbox migration plan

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

> **Epic SWC-1980 (provisional — confirm against SWC-2676)** · Planning output for [SWC-2676](https://jira.corp.adobe.com/browse/SWC-2676). Approved to proceed with recommended defaults for Q1–Q5.
>
> **Note:** `adobe-builder-gateway` MCP authentication was unavailable during drafting, so live Jira verification for `SWC-2676` and open gen1 issues remains tracked as Q6.

---

## TL;DR

- **Dedicated multi-select row component.** 1st-gen handled multi-select by setting `selects="multiple"` on `<sp-menu>` and mutating `role="menuitemcheckbox"` and `selected` on `<sp-menu-item>`. gen2 splits selectable rows into dedicated elements; `<swc-menu-item-checkbox>` owns one fixed semantic role (`menuitemcheckbox`) and an independent `checked` boolean state (`aria-checked="true" | "false"`).
- **Extends `MenuItemBase` and reuses `menu-item.css`.** `swc-menu-item` already shipped in `gen2/packages/core/components/menu/` and `gen2/packages/swc/components/menu/` with `grid-template-areas: "selection content decorator"` reserved in `menu-item.css`. Extending `MenuItemBase` avoids duplicating slot naming (`label`, `description`, `secondary`, `visual`), disabled handling (`aria-disabled`), `size` propagation, and `pointer-focus` behavior.
- **Requires targeted `swc-menu` integration.** Today `MenuBase` only discovers `:scope > swc-menu-item`, only allows `swc-menu-item` and `swc-menu-separator` in `MENU_ALLOWED_CHILDREN`, only propagates `size` to `swc-menu-item`, and closes on every row click. This migration updates `MenuBase` to collect, size, and navigate `swc-menu-item-checkbox` rows, closing on `Enter` and keeping the menu open on `Space` and pointer click (Q4).
- **Non-interactive visual indicator.** The checkbox box and checkmark (`swc-ui-icon` / `Checkmark`) render purely as decorative shadow DOM in the `selection` grid area (`aria-hidden="true"`). No nested `<input type="checkbox">` or form association is used, per the [component accessibility specification](./component-accessibility-specification.md).
- **Scoped to on/off checkbox rows.** Indeterminate/`mixed` state, switch-styled rows, parent `swc-menu` aggregate `selectedKeys`/`selectionMode` APIs, link rows, and submenus remain out of scope for this pass.

### Most blocking open questions

- **Q6** in [Scope and prerequisites](#scope-and-prerequisites): live verification of Jira ticket `SWC-2676`, its parent Epic, and open gen1 Jira issues once `adobe-builder-gateway` is authenticated.

Q1–Q5 are settled in the [Decision log](#decision-log).

---

## 1st-gen API surface

**Source:** [`1st-gen/packages/menu/src/MenuItem.ts`](../../../../1st-gen/packages/menu/src/MenuItem.ts) and [`1st-gen/packages/menu/src/Menu.ts`](../../../../1st-gen/packages/menu/src/Menu.ts)
**Version:** `@spectrum-web-components/menu@1.12.6`
**Custom element tag:** `sp-menu-item` (inside `<sp-menu selects="multiple">`)

1st-gen has no separate `sp-menu-item-checkbox` element. Multi-select rows are plain `<sp-menu-item>` elements whose `role` is switched to `menuitemcheckbox` by an ancestor `<sp-menu selects="multiple">` via `setRole('menuitemcheckbox')`, with selection stored in `selected` (`aria-checked`).

### Properties / attributes

| Property | Type | Default | Attribute | Notes |
| -------- | ---- | ------- | --------- | ----- |
| `selected` | `boolean` | `false` | `selected` (reflect) | Maps to `aria-checked="true"` when inside a selectable menu. Replaced by `checked` in gen2. |
| `disabled` | `boolean` | `false` | `disabled` (reflect) | From `Focusable`. Maps to `aria-disabled="true"`. |
| `value` | `string` (getter/setter) | trimmed item text | `value` | Used by parent `<sp-menu>` selection tracking (`menu.selected`). |
| `active` | `boolean` | `false` | `active` (reflect) | Internal pressed state. Dropped in gen2. |
| `focused` | `boolean` | `false` | `focused` (reflect) | Internal keyboard-focus styling flag. Replaced by `:focus-visible` + `pointer-focus`. |
| `noWrap` | `boolean` | `false` | `no-wrap` (reflect) | Controls label wrapping. |
| `hasSubmenu` / `open` | `boolean` | `false` | `has-submenu` / `open` | Submenu state; not applicable to checkbox rows. |
| `href`, `target`, `download`, `rel`, `referrerpolicy`, `label` | various | `undefined` | matching | From `LikeAnchor`; not applicable to checkbox rows. |

### Methods

| Method | Signature | Notes |
| ------ | --------- | ----- |
| `setRole` | `(role: string) => void` | Parent menu called `setRole('menuitemcheckbox')`. Dropped in gen2 because the role is fixed. |
| `dispatchUpdate` | `() => void` | Announced item updates to ancestor `sp-menu`. Dropped in gen2. |

### Events

- `change` (dispatched by ancestor `<sp-menu>`, `bubbles: true, composed: true, cancelable: true`): fired when selection changes via `selectOrToggleItem()`.
- `sp-menu-item-added-or-updated`: internal registration event. Dropped in gen2.

### Slots

| Slot | Content | Notes |
| ---- | ------- | ----- |
| default | Label text | Replaced by named `label` slot in gen2 (matching `swc-menu-item`). |
| `icon` | Leading icon | Renamed to `visual` in gen2 (supports icon or `swc-thumbnail`). |
| `description` | Supporting text below label | Kept in gen2. |
| `value` | Trailing text or shortcut | Renamed to `secondary` in gen2. |
| `submenu` | Nested menu | Dropped; checkbox items are not submenu triggers. |

### CSS custom properties

1st-gen `sp-menu-item` exposes 45 `--mod-menu-item-*` properties plus checkmark overrides in `1st-gen/packages/menu/src/checkmark-overrides.css`.

This full modifier surface will not be carried forward to gen2.

### Shadow DOM output (rendered HTML)

1st-gen (`<sp-menu-item selected>` inside `<sp-menu selects="multiple">`):

```html
<sp-menu-item role="menuitemcheckbox" selected aria-checked="true" tabindex="0">
  #shadow-root
  <sp-icon-checkmark100 id="selected" class="spectrum-Menu-checkmark"></sp-icon-checkmark100>
  <slot name="icon"></slot>
  <div id="label"><slot></slot></div>
  <slot name="description"></slot>
  <slot name="value"></slot>
</sp-menu-item>
```

---

## Dependencies

| Package | Version | Role |
| ------- | ------- | ---- |
| `@adobe/spectrum-wc-core` (`components/menu`) | workspace (`2.0.0-beta.8`) | `MenuItemBase`, `MenuBase`, `MENU_ITEM_VALID_SIZES`, `isMenuActivationKey`, `MENU_ALLOWED_CHILDREN` |
| `@adobe/spectrum-wc` (`components/menu`) | workspace (`2.0.0-beta.8`) | `Menu`, `MenuItem`, `menu-item.css` |
| `@adobe/spectrum-wc` (`components/ui-icons`) | workspace (`2.0.0-beta.8`) | `Checkmark` SVG / `swc-ui-icon` for the checked indicator |
| `SlotPresenceController` | workspace (`2.0.0-beta.8`) | Detects `swc-thumbnail[slot="visual"]` and `[slot="description"]` |
| `FocusgroupNavigationController` | workspace (`2.0.0-beta.8`) | Owned by `MenuBase` for roving tabindex and arrow-key navigation |

---

## Open gen1 issues

| Jira | Type | Status (snapshot) | Summary |
| ---- | ---- | ----------------- | ------- |
| Pending Jira auth | — | — | Live Jira query blocked because `adobe-builder-gateway` MCP requires sign-in (see Q6). |

## Migration sequencing and prerequisites

### Dependency-aware recommendation

Proceed now. Both prerequisites (`swc-menu` and `swc-menu-item`) are already migrated and shipped on `main` in `gen2/packages/core/components/menu/` and `gen2/packages/swc/components/menu/`. `swc-menu-item-checkbox` extends `MenuItemBase`, reuses `menu-item.css` (which already reserves the `selection` grid area), and adds minimal parent-menu integration in `MenuBase` / `Menu`.

### Related components and ordering notes

- **Component family:** Overlays and menus / Collections and navigation.
- **Migrated siblings read first:** `swc-menu`, `swc-menu-item`, `swc-menu-separator`.
- **Reuse ladder:**
  - **Rung 1 (Reuse):** `SizedMixin`, `SlotPresenceController`, `validateRequiredSlot`, `isMenuActivationKey`, `menu-item.css`, `ui-icons` `Checkmark`.
  - **Rung 2 (Extend):** `MenuItemBase` (allow subclass-defined semantic `role` and activation hook) and `MenuBase` / `Menu` (include `swc-menu-item-checkbox` in allowed children, row collection, size propagation, dependencies, and keep-open dismissal rules).
  - **Future siblings:** `swc-menu-item-radio` will reuse the same `MenuItemBase` role/activation extension and `MenuBase` row collection hooks. `swc-menu-group` will later extend `getMenuItems()` beyond direct `:scope >` children.

### User confirmation needed

- Confirm **Q1** (co-locate in `components/menu/` vs standalone `components/menu-item-checkbox/` directory). Resolved: standalone directory.
- Confirm **Q2** (`change` event name and non-cancelable behavior).
- Confirm **Q3** (whether `value` ships now or stays deferred with parent `swc-menu` aggregate selection).
- Confirm **Q4** (pointer/touch click keeps the menu open).

---

## Changes overview

> **Priority framing:**
>
> - Use the component's full feature/functionality inventory to decide what belongs here; do not classify scope without first identifying the full surface area.
> - **Must ship** items define the in-scope work required for this migration.
> - **Additive** items are typically deferred or out of scope for this migration unless the user explicitly pulls them in.
> - **Additive / deferred** does not mean deprecated or dropped; it usually means not required to meet the baseline 80% consumer-use needs for this migration.
> - **Accessibility is non-negotiable** — all a11y requirements ship as part of this migration.
> - **Breaking changes** are assessed on merit — some must ship now to avoid a second, more disruptive migration event later.
> - **Additive changes** can be deferred and will not cause consumer breakage when they do ship.

### Must ship — breaking or a11y-required

#### API and naming

| # | What changes | 1st-gen behavior | gen2 behavior | Consumer migration path |
| --- | --- | --- | --- | --- |
| **B1** | Dedicated element for multi-select rows (source: `menu/migration-plan.md`, `menu-item-checkbox/component-accessibility-specification.md`) | `<sp-menu selects="multiple"><sp-menu-item selected>` mutated `role` to `menuitemcheckbox`. | Dedicated `<swc-menu-item-checkbox checked>` with fixed `role="menuitemcheckbox"`. | Replace `<sp-menu-item>` inside `<sp-menu selects="multiple">` with `<swc-menu-item-checkbox>`. |
| **B2** | `selected` renamed to `checked` (source: WAI-ARIA `menuitemcheckbox` `aria-checked`, `component-accessibility-specification.md`) | `selected` boolean property on `sp-menu-item`. | `checked` boolean property reflecting to `checked` attribute and `aria-checked="true" \| "false"`. | Rename `selected` to `checked`. |
| **B3** | Named `label`, `visual`, and `secondary` slots (source: `swc-menu-item`) | Default slot for label, `icon` slot, `value` slot. | Named `label`, `visual`, `description`, and `secondary` slots, matching `swc-menu-item`. | Wrap label in `slot="label"`, rename `slot="icon"` to `slot="visual"`, rename `slot="value"` to `slot="secondary"`. |
| **B4** | Removed link and submenu APIs (source: `component-accessibility-specification.md`) | `sp-menu-item` carried `LikeAnchor` (`href`, etc.) and `submenu` slot. | Neither supported on `swc-menu-item-checkbox`. | Use `swc-menu-item` for submenus and `swc-menu-item-link` for navigation. |

#### Styling and visuals

| # | What changes | 1st-gen behavior | gen2 behavior | Consumer migration path |
| --- | --- | --- | --- | --- |
| **B5** | S2 checkbox indicator replaces S1 floating checkmark (source: Figma `S2 / Web` node `37252:3785`) | Rendered a bare checkmark icon when selected; empty space when unselected. | Renders a Spectrum 2 checkbox box in the `selection` grid area (outlined when unchecked, filled neutral-selected with white checkmark when checked). | Remove custom checkmark overrides; use `--swc-menu-item-*` and `--swc-menu-item-checkbox-*` tokens. |
| **B6** | Drop `--mod-menu-item-*` custom properties | 45 `--mod-menu-item-*` properties. | Inherits `--swc-menu-item-*` from `menu-item.css` plus a small reviewed `--swc-menu-item-checkbox-*` set. | Migrate overrides to documented `--swc-*` properties. |

#### Accessibility and behavior

| # | What changes | 1st-gen behavior | gen2 behavior | Consumer migration path |
| --- | --- | --- | --- | --- |
| **B7** | Key-specific dismissal (`Enter` vs `Space`) (source: `component-accessibility-specification.md`, APG editor menubar example) | Activation behavior coupled to `sp-menu` `selects="multiple"`. | `Space` toggles `checked` and keeps the menu open with focus retained on the row; `Enter` toggles `checked`, closes the menu, and restores trigger focus. | No change needed unless relying on `Space` closing the menu. |
| **B8** | Disabled rows stay arrow-reachable (source: `swc-menu-item` B20, `component-accessibility-specification.md`) | Disabled items could lose keyboard discoverability in some compositions. | `disabled` sets `aria-disabled="true"` (preserving `aria-checked`), stays in roving tabindex, and swallows keyboard/pointer activation. | Use `disabled` attribute; do not set `aria-disabled` manually. |

### Additive — ships when ready, zero breakage for consumers already on gen2

| # | What is added | Notes |
| --- | --- | --- |
| **A1** | Parent `swc-menu` aggregate selection API (`selectionMode`, `selectedKeys` / `value`, `selectedItems`) | Deferred to Menu Phase C per `menu/migration-plan.md`. |
| **A2** | Switch-styled multi-select row (`Multi-select (switch)` in Figma) | Separate visual presentation; out of scope for `swc-menu-item-checkbox` (Q5). |
| **A3** | Mixed / indeterminate state (`aria-checked="mixed"`) | Explicitly out of scope per `component-accessibility-specification.md` until aggregate semantics are defined. |
| **A4** | `swc-menu-group` composition | `MenuBase.getMenuItems()` currently queries direct children; group traversal joins when `swc-menu-group` ships. |

---

## gen2 API decisions

These are derived from the 1st-gen implementation, the [component accessibility specification](./component-accessibility-specification.md), the Figma `S2 / Web` menu item checkbox frame (`37252:3785`), React Spectrum S2 `Menu`, and the shipped `swc-menu-item` implementation. Confirmed items are marked; open items are tracked in [Blockers and open questions](#blockers-and-open-questions).

### Public API

#### Properties / attributes (gen2)

| Property | Type | Default | Attribute | Notes |
| -------- | ---- | ------- | --------- | ----- |
| `checked` | `boolean` | `false` | `checked` (reflect) | **Confirmed.** Independent on/off state. Syncs `aria-checked="true"` when `true` and `aria-checked="false"` when `false`. |
| `disabled` | `boolean` | `false` | `disabled` (reflect) | **Confirmed.** Inherited from `MenuItemBase`. Maps to `aria-disabled="true"`, keeps row in roving tabindex, suppresses toggling and dismissal. |
| `size` | `'s' \| 'm' \| 'l' \| 'xl'` | `'m'` | `size` (reflect) | **Confirmed.** Inherited from `MenuItemBase`. Propagated by owning `swc-menu` via `SlotAttributePropagationController`. |
| `value` | `string \| undefined` | `undefined` | `value` (reflect) | **Open question (Q3).** Optional identifier for consumers handling `change` events or future parent selection. |

#### Events (gen2)

| Event | Type | Bubbles / Composed / Cancelable | Notes |
| ----- | ---- | ------------------------------- | ----- |
| `change` | `Event` | `true` / `true` / `false` | **Inferred (Q2).** Dispatched when user interaction toggles `checked` (not on programmatic `checked` property assignment). |

#### Visual matrix (gen2)

Based on Figma `S2 / Web` (`37252:3785`) and `swc-menu-item`:

| Dimension | Supported values |
| --------- | ---------------- |
| Sizes | `s`, `m` (default), `l`, `xl` (checkbox box uses `checkbox-control-size-{small,medium,large,extra-large}`) |
| Checked state | Unchecked (`checked=false`: 2px border box, transparent fill), Checked (`checked=true`: neutral-selected fill + white checkmark) |
| Interactive states | Default, Hover (`pointer-focus`), Keyboard focus (`:focus-visible:not([pointer-focus])`), Active/Down (press transform), Disabled (`disabled`) |
| Content modes | Label only, Visual (icon or `swc-thumbnail`) + label, Description, Secondary text, Forced colors (`forced-colors: active`) |

#### Slots (gen2)

| Slot | Content | Notes |
| ---- | ------- | ----- |
| `label` | Required visible row text; provides accessible name | **Confirmed.** Inherited from `MenuItemBase` (`ariaLabelledByElements` + `validateRequiredSlot`). |
| `visual` | Optional leading icon or `swc-thumbnail` | **Confirmed.** Inherited from `MenuItem` layout. |
| `description` | Optional supporting text below label; provides accessible description | **Confirmed.** Inherited from `MenuItemBase` (`ariaDescribedByElements`). |
| `secondary` | Optional trailing text (e.g. keyboard shortcut); appended to accessible description | **Confirmed.** Inherited from `MenuItemBase`. |

#### CSS custom properties (gen2)

No `--mod-*` properties will be exposed. New `--swc-*` component-level properties may be introduced where needed — these are additive and not breaking. See [Component Custom Property Exposure](../../../../CONTRIBUTOR-DOCS/02_style-guide/01_css/02_custom-properties.md#component-custom-property-exposure) for what to expose and how.

Each exposed `--swc-*` property must be documented with a `@cssprop` JSDoc tag on the primary SWC component class. Storybook picks these up and surfaces them in the API docs panel automatically.

Initial expectation for `MenuItemCheckbox` is inheriting the `--swc-menu-item-*` surface from `menu-item.css` plus a minimal checkbox-indicator set:

- `--swc-menu-item-checkbox-size` (defaults to `token("checkbox-control-size-medium")`, scaled per `size`)
- `--swc-menu-item-checkbox-border-color` (unchecked border color)
- `--swc-menu-item-checkbox-background-color-checked` (checked fill color, defaults to `token("neutral-background-color-selected-default")`)
- `--swc-menu-item-checkbox-checkmark-color` (checkmark glyph color)

### Behavioral semantics

- **Independent toggling:** Activating an enabled `swc-menu-item-checkbox` flips `this.checked = !this.checked` and dispatches `change`. Other `swc-menu-item-checkbox` siblings are unaffected.
- **Keyboard activation:**
  - `Enter`: toggles `checked`, dispatches `change`, and lets the owning `swc-menu` close and restore focus to the trigger (with the existing `_activationKeyHeld` guard).
  - `Space`: toggles `checked` and dispatches `change`, while keeping `swc-menu` open and retaining focus on the row. Prevents page scroll and repeat activation (`event.repeat`).
  - Modified presses (`Shift+Enter`, `Ctrl+Space`, etc.) do not toggle.
- **Pointer/touch activation:** Clicking an enabled row toggles `checked` and dispatches `change` once per gesture without closing the menu (matching React Spectrum S2 `selectionMode="multiple"`), so users can toggle multiple settings in one visit.
- **Homogeneous selection types per container:** Direct item children of `<swc-menu>` (or of a single `<swc-menu-group>`) must share one selection kind. Mixing `<swc-menu-item-checkbox>` with plain `<swc-menu-item>` (or future `<swc-menu-item-radio>`) as direct siblings without `<swc-menu-group>` emits a dev warning via `warnIf` in `MenuBase.handleDefaultSlotChange`.
- **Disabled state:** Clicking or pressing `Enter`/`Space` on a disabled row does not toggle `checked`, does not dispatch `change`, and does not close the menu.
- **Focus and hover:** Moving focus with arrows, `Home`/`End`, typeahead, or hovering never toggles `checked`.
- **Persistence:** Closing and reopening the menu preserves each row's `checked` state.

### Accessibility semantics notes (gen2)

Authoritative source: [Menu item checkbox component accessibility specification](./component-accessibility-specification.md).

- Fixed `role="menuitemcheckbox"` set on the host in `connectedCallback()` before `swc-menu`'s first discovery pass.
- `aria-checked="true"` or `aria-checked="false"` always present on the host (never `aria-selected` or `aria-pressed`; never `mixed`).
- `aria-disabled="true"` when `disabled`, preserving `aria-checked` and remaining in `FocusgroupNavigationController`'s roving tabindex.
- Accessible name via `internals.ariaLabelledByElements` from `slot[name="label"]`; description via `internals.ariaDescribedByElements` from `slot[name="description"]` + `slot[name="secondary"]`.
- Visual checkbox box and checkmark icon carry `aria-hidden="true"` so no duplicate checkbox control or glyph name is announced.
- Non-form-associated (`static formAssociated` is not set).

---

## Architecture: core vs SWC split

> The 1st-gen component is a **reference only** — gen2 is built independently. Neither generation imports from the other.

Follow the [Badge migration reference](../../02_workstreams/02_gen2-component-migration/02_step-by-step/01_washing-machine-workflow.md#reference-badge-migration) and the shipped `swc-menu-item` layout, with the component in its own directory (Q1).

| Layer | Path | Contains |
| ----- | ---- | -------- |
| **Core** | `gen2/packages/core/components/menu-item-checkbox/` | `MenuItemCheckbox.base.ts` (extends `MenuItemSelectableBase` from `components/menu-item/`). Also updates `components/menu/Menu.types.ts` (`MENU_ITEM_TAGS`, `MENU_ALLOWED_CHILDREN`). Row discovery, size propagation, and keep-open behavior live in `components/menu/Menu.base.ts`. |
| **SWC** | `gen2/packages/swc/components/menu-item-checkbox/` | `MenuItemCheckbox.ts`, `swc-menu-item-checkbox.ts`, `menu-item-checkbox.css` (paired with `menu-item.css`), `menu-item-checkbox.mdx`, stories, tests, a11y specs, and VRTs. Also updates `components/menu/Menu.ts` (`dependencies`), `menu.mdx`, and `migration-guide.mdx`. |

Planned rendering shape:

- Core owns fixed `role="menuitemcheckbox"`, `checked` / `aria-checked` syncing, toggle on activation, `change` event dispatch, and `MenuBase` row discovery / dismissal coordination.
- SWC renders `.swc-MenuItem` with a `.swc-MenuItemCheckbox-box` (`aria-hidden="true"`) in `grid-area: selection` containing the `Checkmark` SVG when `checked`, alongside `.swc-MenuItem-content` and its four slots (`visual`, `label`, `description`, `secondary`).

---

## Migration checklist

### Preparation (this ticket)

- [x] 1st-gen API surface documented
- [x] Dependencies identified
- [x] Breaking changes documented
- [x] gen2 API decisions drafted
- [x] Plan reviewed by at least one other engineer (user approved recommended plan)

### Setup

- [x] Add `MenuItemCheckbox.base.ts` in `gen2/packages/core/components/menu-item-checkbox/` (per Q1)
- [x] Add `MenuItemCheckbox.ts`, `swc-menu-item-checkbox.ts`, and `menu-item-checkbox.css` in `gen2/packages/swc/components/menu-item-checkbox/`
- [x] Wire exports through the package entry point (`gen2/packages/swc/components/menu-item-checkbox.ts`)
- [x] Check out `spectrum-css` at `spectrum-two` branch as sibling directory (verified at `/Users/ruben/spectrum-css`)

### API

#### Naming and public surface

- [x] `MenuItemBase`: expose `protected get itemRole(): string` (default `'menuitem'`) so `MenuItemCheckboxBase` overrides role without duplicating listeners
- [x] `MenuItemCheckboxBase`: implement `checked` property, `aria-checked="true" | "false"`, `role="menuitemcheckbox"`, toggle logic, and `change` event
- [x] `MenuBase` / `Menu.types.ts` / `Menu.ts`: include `swc-menu-item-checkbox` in `MENU_ITEM_TAGS` / `MENU_ALLOWED_CHILDREN`, `getMenuItems()`, `_sizePropagation`, `Menu.dependencies`, mixed-item-type dev warning, and key-specific dismissal (`Space` and pointer click keep open; `Enter` closes)

#### Alignment checks

- [x] Confirm Q1–Q5 with reviewer before implementation
- [ ] Verify Jira `SWC-2676` acceptance criteria once authenticated (Q6)

### Styling

> Follow the [CSS style guide](../../../../CONTRIBUTOR-DOCS/02_style-guide/01_css/) as the source of truth for all styling work. Key references: [migration steps](../../../../CONTRIBUTOR-DOCS/02_style-guide/01_css/04_spectrum-swc-migration.md), [custom properties](../../../../CONTRIBUTOR-DOCS/02_style-guide/01_css/02_custom-properties.md), [anti-patterns](../../../../CONTRIBUTOR-DOCS/02_style-guide/01_css/05_anti-patterns.md).

- [x] Reuse `menu-item.css` and style `.swc-MenuItemCheckbox-box` in `grid-area: selection` with `margin-inline-end: var(--_swc-menu-item-gap)`
- [x] Align checkbox box sizing (`checkbox-control-size-*`), border width (`border-width-200`), corner radius, and neutral-selected fill/hover/down/focus/disabled tokens with S2 Figma (`37252:3785`) and `spectrum-css` `components/checkbox/index.css`
- [x] Verify forced-colors rendering (`forced-colors: active`) for checked, unchecked, hover, focus, and disabled checkbox indicators
- [x] Add `@cssprop` JSDoc tags on `MenuItemCheckbox` for every exposed `--swc-*` property
- [x] Pass stylelint (property order, `no-descending-specificity`, token validation)

### Accessibility

#### Naming and semantics

- [x] Fixed `role="menuitemcheckbox"` on host on connect
- [x] Named from `label` slot and described by `description` + `secondary` slots via `ElementInternals`
- [x] Decorative checkbox box and checkmark icon marked `aria-hidden="true"` (no nested interactive control)

#### State verification

- [x] `aria-checked="true"` when `checked`, `aria-checked="false"` when unchecked (never `aria-selected`, `aria-pressed`, or `mixed`)
- [x] `disabled` sets `aria-disabled="true"`, preserves `aria-checked`, stays in roving tabindex, and blocks toggling and dismissal
- [x] `Space` toggles without closing and keeps focus on the row; `Enter` toggles, closes menu, and restores trigger focus
- [x] Arrow keys, `Home`/`End`, typeahead, and hover never toggle `checked`

### Testing

- [x] Port applicable `1st-gen/packages/menu/test/menu-selects.test.ts` multi-select coverage (`menu-item-checkbox.test.ts`)
- [x] Add Playwright `menu-item-checkbox.a11y.spec.ts` with `toMatchAriaSnapshot` and trusted keyboard interaction (`Space`, `Enter`, `Escape`)

#### Behavior

- [x] Unit/Storybook tests for defaults (`checked=false`, `aria-checked="false"`, `role="menuitemcheckbox"`, `size="m"`)
- [x] Independent toggling of multiple `swc-menu-item-checkbox` rows (toggling one does not affect siblings)
- [x] `Space` toggles and keeps menu open with focus retained; `Enter` toggles and closes menu with focus restored to trigger
- [x] Pointer click toggles once per gesture and keeps menu open (Q4)
- [x] Disabled row cannot toggle, fires no `change`, does not close menu, and stays arrow-reachable
- [x] `size` propagates from `swc-menu` onto `swc-menu-item-checkbox`
- [x] Checked state persists across menu close and reopen
- [x] Dev warning emitted when mixing `swc-menu-item` and `swc-menu-item-checkbox` as direct siblings without `swc-menu-group`

#### Visual regression

- [x] Add VRT coverage for `swc-menu-item-checkbox` sizes (`s`, `m`, `l`, `xl`), unchecked/checked, hover/focus/disabled, with visual/description/secondary slots, dark mode, forced colors, and custom properties (`menu-item-checkbox.vrt.ts`, `menu-item-checkbox-custom-properties.vrt.ts`)

### Documentation

#### General

- [x] JSDoc on all public props, slots, events, and CSS custom properties
- [x] Storybook story (`Selection`) in `menu-item-checkbox.stories.ts` and documentation section in `menu-item-checkbox.mdx` demonstrating independently checkable settings and explaining how `swc-menu-item-checkbox` differs from a form checkbox

#### Breaking changes

- [x] Update `gen2/packages/swc/components/menu/migration-guide.mdx` covering `<sp-menu selects="multiple">` + `<sp-menu-item selected>` to `<swc-menu-item-checkbox checked>`

### Review

- [ ] `yarn lint:gen2` passes (ESLint, Stylelint, Prettier)
- [ ] Status table in workstream doc updated
- [ ] PR created with description referencing `SWC-2676` and Epic
- [ ] Peer engineer sign-off

---

## Blockers and open questions

During drafting, this section tracks active blockers and open questions. As each item resolves, move it out of these tables: settled **decisions** go to the [Decision log](#decision-log) (with their rationale), and **deferred** items with tickets go to the deferred-ticket table. In the final review-ready plan, these tables should contain only genuinely open items plus the deferred-ticket table.

### Design

| # | Item | Blocking? | Status | Owner |
| --- | --- | --- | --- | --- |
| — | None currently (Q5 settled in Decision log). | — | — | — |

### Architecture and behavior

| # | Item | Blocking? | Status | Owner |
| --- | --- | --- | --- | --- |
| — | None currently (Q1–Q4 settled in Decision log). | — | — | — |

### Scope and prerequisites

| # | Item | Blocking? | Status | Owner |
| --- | --- | --- | --- | --- |
| **Q6** | `adobe-builder-gateway` MCP required authentication during drafting, so Jira `SWC-2676` details, its parent Epic (assumed `SWC-1980`), and open gen1 Jira issues could not be fetched live. Sign in or paste `SWC-2676` details to finalize. | No (non-blocking for implementation) | Open | Ticket owner |

---

## Decision log

| Ref | Decision | Rationale / context |
| --- | -------- | ------------------- |
| B1 | Dedicated `<swc-menu-item-checkbox>` with fixed `role="menuitemcheckbox"` | Carried forward from `menu/migration-plan.md` and `menu-item-checkbox/component-accessibility-specification.md`; eliminates runtime role-swapping and removes the need for a parent `selectionMode` attribute. |
| B8 | Disabled rows map to `aria-disabled="true"` without `DisabledMixin` | Carried forward from `menu-item/migration-plan.md` Q20; `DisabledMixin` conflicts with `FocusgroupNavigationController` roving tabindex. |
| Q1 | Put `MenuItemCheckbox` in its own `components/menu-item-checkbox/` directory | Each menu family component has its own directory, like `menu-item` and `menu-separator`. It still extends the shared `menu-item` base and reuses `menu-item.css`. |
| Q2 | Dispatch non-cancelable `change` (`Event`, `bubbles: true, composed: true`) on user toggle | Matches `swc-checkbox` and `swc-radio` gen2 conventions. Note for Menu Phase C (A1): if `swc-menu` later adds an aggregate selection event, it must use a distinct event name (e.g. `swc-selection-change`) or intercept/re-dispatch so listeners on `<swc-menu>` do not receive two `change` events per toggle. |
| Q3 | Defer `value` property and parent aggregate selection to Menu Phase C | Keeps MVP API minimal; additive when parent aggregate selection lands. |
| Q4 | Pointer/touch click toggles `checked` without closing the menu | Matches React Spectrum S2 `selectionMode="multiple"` and allows toggling multiple settings in one visit (`Enter` still toggles and closes; `Space` toggles and stays open). |
| Q5 | Switch-styled multi-select rows remain out of scope (additive) | Separate visual presentation; does not belong on `swc-menu-item-checkbox`. |
| C1 | Emit dev warning when mixing item selection types as direct siblings without `<swc-menu-group>` | Enforces one selection kind per container; mixing selection types in a menu requires separate `<swc-menu-group>` sections. |

---

## References

- [Washing machine workflow](../../02_workstreams/02_gen2-component-migration/02_step-by-step/01_washing-machine-workflow.md)
- [gen2 migration status table](../../02_workstreams/02_gen2-component-migration/01_status.md)
- [Component accessibility specification](./component-accessibility-specification.md)
- [Menu migration plan](../menu/migration-plan.md)
- [Menu item migration plan](../menu-item/migration-plan.md)
- [Menu rendering and styling migration analysis](../menu/rendering-and-styling-migration-analysis.md)
- [CSS style guide — Component Custom Property Exposure](../../../../CONTRIBUTOR-DOCS/02_style-guide/01_css/02_custom-properties.md#component-custom-property-exposure)
- [1st-gen menu item source](../../../../1st-gen/packages/menu/src/MenuItem.ts)
- [1st-gen menu selection tests](../../../../1st-gen/packages/menu/test/menu-selects.test.ts)
- [1st-gen menu README](../../../../1st-gen/packages/menu/README.md)
- [React Spectrum S2 Menu — Selection](https://react-spectrum.adobe.com/Menu#selection)
- Figma `S2 / Web` reference: [Menu item checkbox (`37252:3785`)](https://www.figma.com/design/Mngz9H7WZLbrCvGQf3GnsY/%F0%9F%9A%AB-S2---Web--Deprecated-?node-id=37252-3785&m=dev)
- Spectrum CSS `spectrum-two` reference: `spectrum-css/components/menu/index.css` and `spectrum-css/components/checkbox/index.css`
- Jira: [SWC-2676](https://jira.corp.adobe.com/browse/SWC-2676) (Epic SWC-1980, provisional)
