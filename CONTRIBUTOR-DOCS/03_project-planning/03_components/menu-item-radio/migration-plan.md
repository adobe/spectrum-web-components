<!-- Generated breadcrumbs - DO NOT EDIT -->

[CONTRIBUTOR-DOCS](../../../README.md) / [Project planning](../../README.md) / [Components](../README.md) / Menu Item Radio / Menu item radio migration plan

<!-- Document title (editable) -->

# Menu item radio migration plan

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

> **Epic [SWC-2684](https://jira.corp.adobe.com/browse/SWC-2684)** · Planning output for [SWC-2686](https://jira.corp.adobe.com/browse/SWC-2686) (implementation stories [SWC-2687](https://jira.corp.adobe.com/browse/SWC-2687)–[SWC-2691](https://jira.corp.adobe.com/browse/SWC-2691)). Follows the architecture and API conventions established in `swc-menu-item-checkbox` (PR #7025).

---

## TL;DR

- **Dedicated single-select row component.** 1st-gen handled single-select by setting `selects="single"` on `<sp-menu>` and mutating `role="menuitemradio"` and `selected` on `<sp-menu-item>`. gen2 splits selectable rows into dedicated elements; `<swc-menu-item-radio>` owns one fixed semantic role (`menuitemradio`) and a mutually exclusive `checked` boolean state (`aria-checked="true" | "false"`).
- **Extends `MenuItemBase` and reuses `menu-item.css`.** `swc-menu-item` shipped in `gen2/packages/core/components/menu/` and `gen2/packages/swc/components/menu/` with `grid-template-areas: "selection content decorator"` reserved in `menu-item.css`. Extending `MenuItemBase` avoids duplicating slot naming (`label`, `description`, `secondary`, `visual`), disabled handling (`aria-disabled`), `size` propagation, and `pointer-focus` behavior.
- **Requires targeted `swc-menu` integration.** `MenuBase` is updated to collect, size, and navigate `swc-menu-item-radio` rows, focus the checked row on open when one exists, warn in dev mode when mixing item selection types as direct siblings without `<swc-menu-group>`, and keep the menu open on `Space` while closing on `Enter` and pointer/touch click.
- **Spectrum 2 checkmark visual indicator with reserved gutter.** Per Figma `S2 / Web` (`Selection=Single`), checked items display an accent-colored checkmark (`swc-ui-icon` `icon="checkmark"`) in the `selection` grid area (`aria-hidden="true"`). Unchecked items reserve the same inline gutter width so labels and leading visuals remain vertically aligned across checked and unchecked rows. No nested `<input type="radio">` or form association is used.
- **Mutually exclusive within the direct parent container.** Checking a `swc-menu-item-radio` unchecks any other checked direct-sibling `swc-menu-item-radio` in the same parent element (`swc-menu`, or `swc-menu-group` once groups ship). Activating an already-checked radio item does not uncheck it and does not fire `change`.

### Most blocking open questions

None. All design, API, and behavioral decisions are resolved and recorded in the [Decision log](#decision-log), aligned with the [component accessibility specification](./component-accessibility-specification.md), Figma `S2 / Web`, React Spectrum S2 `Menu`, and `swc-menu-item-checkbox` (PR #7025).

---

## 1st-gen API surface

**Source:** [`1st-gen/packages/menu/src/MenuItem.ts`](../../../../1st-gen/packages/menu/src/MenuItem.ts) and [`1st-gen/packages/menu/src/Menu.ts`](../../../../1st-gen/packages/menu/src/Menu.ts)
**Version:** `@spectrum-web-components/menu@1.12.6`
**Custom element tag:** `sp-menu-item` (inside `<sp-menu selects="single">`)

1st-gen has no separate `sp-menu-item-radio` element. Single-select rows are plain `<sp-menu-item>` elements whose `role` is switched to `menuitemradio` by an ancestor `<sp-menu selects="single">` via `setRole('menuitemradio')`, with selection stored in `selected` (`aria-checked`) and mutual exclusion managed by `Menu.selectOrToggleItem()`.

### Properties / attributes

| Property | Type | Default | Attribute | Notes |
| -------- | ---- | ------- | --------- | ----- |
| `selected` | `boolean` | `false` | `selected` (reflect) | Maps to `aria-checked="true"` when inside `<sp-menu selects="single">`. Replaced by `checked` in gen2. |
| `disabled` | `boolean` | `false` | `disabled` (reflect) | From `Focusable`. Maps to `aria-disabled="true"`. |
| `value` | `string` (getter/setter) | trimmed item text | `value` | Used by parent `<sp-menu>` selection tracking (`menu.selected`). Deferred to Menu Phase C. |
| `active` | `boolean` | `false` | `active` (reflect) | Internal pressed state. Dropped in gen2. |
| `focused` | `boolean` | `false` | `focused` (reflect) | Internal keyboard-focus styling flag. Replaced by `:focus-visible` + `pointer-focus`. |
| `noWrap` | `boolean` | `false` | `no-wrap` (reflect) | Controls label wrapping. |
| `hasSubmenu` / `open` | `boolean` | `false` | `has-submenu` / `open` | Submenu state; not applicable to radio rows. |
| `href`, `target`, `download`, `rel`, `referrerpolicy`, `label` | various | `undefined` | matching | From `LikeAnchor`; not applicable to radio rows. |

### Methods

| Method | Signature | Notes |
| ------ | --------- | ----- |
| `setRole` | `(role: string) => void` | Parent menu called `setRole('menuitemradio')`. Dropped in gen2 because the role is fixed. |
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
| `submenu` | Nested menu | Dropped; radio items are not submenu triggers. |

### CSS custom properties

1st-gen `sp-menu-item` exposes 45 `--mod-menu-item-*` properties plus checkmark overrides in `1st-gen/packages/menu/src/checkmark-overrides.css`.

This full modifier surface will not be carried forward to gen2.

### Shadow DOM output (rendered HTML)

1st-gen (`<sp-menu-item selected>` inside `<sp-menu selects="single">`):

```html
<sp-menu-item role="menuitemradio" selected aria-checked="true" tabindex="0">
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
| `@adobe/spectrum-wc-core` (`components/menu`) | workspace (`2.0.0-beta.8`) | `MenuItemBase`, `MenuBase`, `MENU_ITEM_VALID_SIZES`, `isMenuActivationKey`, `MENU_ITEM_TAGS`, `MENU_ALLOWED_CHILDREN` |
| `@adobe/spectrum-wc` (`components/menu`) | workspace (`2.0.0-beta.8`) | `Menu`, `MenuItem`, `menu-item.css` |
| `@adobe/spectrum-wc` (`components/ui-icons`) | workspace (`2.0.0-beta.8`) | `UiIcon` (`icon="checkmark"`) for the checked indicator |
| `SlotPresenceController` | workspace (`2.0.0-beta.8`) | Detects `swc-thumbnail[slot="visual"]` and `[slot="description"]` |
| `FocusgroupNavigationController` | workspace (`2.0.0-beta.8`) | Owned by `MenuBase` for roving tabindex and arrow-key navigation |

---

## Open gen1 issues

| Jira | Type | Status (snapshot) | Summary |
| ---- | ---- | ----------------- | ------- |
| [SWC-2408](https://jira.corp.adobe.com/browse/SWC-2408) | Bug | To Do | `[Bug]: sp-menu used within an overlay-trigger breaks a11y and does not close via keyboard escape` |
| [SWC-2407](https://jira.corp.adobe.com/browse/SWC-2407) | Bug | To Do | `[Bug]: sp-menu - when sp-menu-items are rendered in a lit elements shadow dom, the items are not accessible with the keyboard` |
| [SWC-1941](https://jira.corp.adobe.com/browse/SWC-1941) | Bug | To Do | `[Bug]: Keyboard activation (Space/Enter) does not work for sp-menu-item inside overlay-trigger type="modal" + sp-popover` |
| [SWC-1517](https://jira.corp.adobe.com/browse/SWC-1517) | Bug | To Do | `[Bug]: Menu item with submenu has focus outline when hovered on Safari #5913` |
| [SWC-1386](https://jira.corp.adobe.com/browse/SWC-1386) | Story | To Do | `spike: summarize issues with menu, menuitem, etc` |
| [SWC-1231](https://jira.corp.adobe.com/browse/SWC-1231) | Story | To Do | `[Feat]: Add vertical expansion for nested submenus` |
| [SWC-1223](https://jira.corp.adobe.com/browse/SWC-1223) | Story | To Do | `docs(Menu): Create migration documentation` |
| [SWC-1090](https://jira.corp.adobe.com/browse/SWC-1090) | Bug | To Do | `[Bug]: keyboard navigation in scrollable picker menu is interrupted by mouse hover #5693` |
| [SWC-1085](https://jira.corp.adobe.com/browse/SWC-1085) | Bug | To Do | `[Bug]: sp-menu is scrolling automatically when the cursor is placed at the bottom of the list #5618` |
| [SWC-1080](https://jira.corp.adobe.com/browse/SWC-1080) | Bug | To Do | `[Bug]: Scroll-jumping behavior in picker menus on hover #5551` |
| [SWC-856](https://jira.corp.adobe.com/browse/SWC-856) | Bug | To Do | `chore: fix linting warnings` |
| [SWC-781](https://jira.corp.adobe.com/browse/SWC-781) | Bug | To Do | `[Bug]: Submenu flashes and is hard to interact with on iPad` |
| [SWC-266](https://jira.corp.adobe.com/browse/SWC-266) | Story | To Do | `[Feat]: Support validation of Picker value without rendered child items` |

## Migration sequencing and prerequisites

### Dependency-aware recommendation

Proceed now. Both prerequisites (`swc-menu` and `swc-menu-item`) are already migrated and shipped on `main` in `gen2/packages/core/components/menu/` and `gen2/packages/swc/components/menu/`. `swc-menu-item-radio` extends `MenuItemBase`, reuses `menu-item.css` (which already reserves the `selection` grid area), and adds minimal parent-menu integration in `MenuBase` / `Menu` parallel to `swc-menu-item-checkbox` (PR #7025).

### Related components and ordering notes

- **Component family:** Overlays and menus / Collections and navigation.
- **Migrated siblings read first:** `swc-menu`, `swc-menu-item`, `swc-menu-separator`, and `swc-menu-item-checkbox` (PR #7025).
- **Reuse ladder:**
  - **Rung 1 (Reuse):** `SizedMixin`, `SlotPresenceController`, `validateRequiredSlot`, `isMenuActivationKey`, `menu-item.css`, `ui-icons` `UiIcon` (`icon="checkmark"`).
  - **Rung 2 (Extend):** `MenuItemBase` (`protected get itemRole(): string`) and `MenuBase` / `Menu` (include `swc-menu-item-radio` in `MENU_ITEM_TAGS` / `MENU_ALLOWED_CHILDREN`, row collection, size propagation, `Menu.dependencies`, mixed-item-type dev warning, initial focus on checked row, and keep-open on `Space`).
  - **Future siblings:** `swc-menu-group` will later extend `getMenuItems()` beyond direct `:scope >` children; because `MenuItemRadioBase` scopes mutual exclusion to direct siblings in `this.parentElement`, separate `<swc-menu-group>` containers will automatically form independent radio sets without rewriting radio logic.

### User confirmation needed

None — all architectural patterns (co-location in `components/menu/`, `MenuItemBase` subclassing, `checked` / `aria-checked`, non-cancelable `change` event, deferred `value`, and mixed-item-type dev warning) follow the confirmed `swc-menu-item-checkbox` (PR #7025) decisions.

---

## Changes overview

### Must ship — breaking or a11y-required

#### API and naming

| # | What changes | 1st-gen behavior | gen2 behavior | Consumer migration path |
| --- | --- | --- | --- | --- |
| **B1** | Dedicated element for single-select rows (source: `menu/migration-plan.md`, `menu-item-radio/component-accessibility-specification.md`) | `<sp-menu selects="single"><sp-menu-item selected>` mutated `role` to `menuitemradio`. | Dedicated `<swc-menu-item-radio checked>` with fixed `role="menuitemradio"`. | Replace `<sp-menu-item>` inside `<sp-menu selects="single">` with `<swc-menu-item-radio>`. |
| **B2** | `selected` renamed to `checked` (source: WAI-ARIA `menuitemradio` `aria-checked`, `component-accessibility-specification.md`) | `selected` boolean property on `sp-menu-item`. | `checked` boolean property reflecting to `checked` attribute and `aria-checked="true" \| "false"`. | Rename `selected` to `checked`. |
| **B3** | Named `label`, `visual`, and `secondary` slots (source: `swc-menu-item`) | Default slot for label, `icon` slot, `value` slot. | Named `label`, `visual`, `description`, and `secondary` slots, matching `swc-menu-item`. | Wrap label in `slot="label"`, rename `slot="icon"` to `slot="visual"`, rename `slot="value"` to `slot="secondary"`. |
| **B4** | Removed link and submenu APIs (source: `component-accessibility-specification.md`) | `sp-menu-item` carried `LikeAnchor` (`href`, etc.) and `submenu` slot. | Neither supported on `swc-menu-item-radio`. | Use `swc-menu-item` for submenus and `swc-menu-item-link` for navigation. |

#### Styling and visuals

| # | What changes | 1st-gen behavior | gen2 behavior | Consumer migration path |
| --- | --- | --- | --- | --- |
| **B5** | S2 accent checkmark with reserved selection gutter (source: Figma `S2 / Web` nodes `37252:2848`, `37252:2291`, `37252:3399`, `37252:3950`, `37252:3385`) | Rendered `<sp-icon-checkmark100>` with 1st-gen checkmark overrides. | Renders `<swc-ui-icon icon="checkmark">` in accent color inside a reserved `grid-area: selection` gutter (`aria-hidden="true"`) scaled across `s`/`m`/`l`/`xl`. | Remove custom checkmark overrides; use `--swc-menu-item-*` and `--swc-menu-item-radio-*` tokens. |
| **B6** | Drop `--mod-menu-item-*` custom properties | 45 `--mod-menu-item-*` properties. | Inherits `--swc-menu-item-*` from `menu-item.css` plus a minimal `--swc-menu-item-radio-*` set. | Migrate overrides to documented `--swc-*` properties. |

#### Accessibility and behavior

| # | What changes | 1st-gen behavior | gen2 behavior | Consumer migration path |
| --- | --- | --- | --- | --- |
| **B7** | Key-specific dismissal (`Enter` vs `Space`) (source: `component-accessibility-specification.md`, APG editor menubar example) | Activation behavior coupled to `sp-menu` `selects="single"`. | `Space` checks the focused item without closing and retains focus on the row; `Enter` and pointer/touch click check the item, close the menu, and restore trigger focus. | No change needed unless relying on `Space` closing the menu. |
| **B8** | Disabled rows stay arrow-reachable (source: `swc-menu-item` B20, `component-accessibility-specification.md`) | Disabled items could lose keyboard discoverability in some compositions. | `disabled` sets `aria-disabled="true"` (preserving `aria-checked`), stays in roving tabindex, and swallows keyboard/pointer activation. | Use `disabled` attribute; do not set `aria-disabled` manually. |

### Additive — ships when ready, zero breakage for consumers already on gen2

| # | What is added | Notes |
| --- | --- | ----- |
| **A1** | Parent `swc-menu` aggregate selection API (`selectionMode`, `selectedKeys` / `value`, `selectedItems`) | Deferred to Menu Phase C per `menu/migration-plan.md`. |
| **A2** | `swc-menu-group` composition | `MenuBase.getMenuItems()` currently queries direct children; group traversal joins when `swc-menu-group` ships. `MenuItemRadioBase` already scopes mutual exclusion to direct siblings in `parentElement`. |

---

## gen2 API decisions

These are derived from the 1st-gen implementation, the [component accessibility specification](./component-accessibility-specification.md), the Figma `S2 / Web` single-selection menu item frames (`37252:2848`, `37252:2291`, `37252:3399`, `37252:3950`, `37252:3360`, `37252:3385`), React Spectrum S2 `Menu`, `swc-menu-item`, and `swc-menu-item-checkbox` (PR #7025).

### Public API

#### Properties / attributes (gen2)

| Property | Type | Default | Attribute | Notes |
| -------- | ---- | ------- | --------- | ----- |
| `checked` | `boolean` | `false` | `checked` (reflect) | **Confirmed.** Mutually exclusive state among direct `swc-menu-item-radio` siblings. Syncs `aria-checked="true"` when `true` and `aria-checked="false"` when `false`. |
| `disabled` | `boolean` | `false` | `disabled` (reflect) | **Confirmed.** Inherited from `MenuItemBase`. Maps to `aria-disabled="true"`, keeps row in roving tabindex, suppresses selection and dismissal. |
| `size` | `'s' \| 'm' \| 'l' \| 'xl'` | `'m'` | `size` (reflect) | **Confirmed.** Inherited from `MenuItemBase`. Propagated by owning `swc-menu` via `SlotAttributePropagationController`. |

#### Events (gen2)

| Event | Type | Bubbles / Composed / Cancelable | Notes |
| ----- | ---- | ------------------------------- | ----- |
| `change` | `Event` | `true` / `true` / `false` | **Confirmed.** Dispatched on the newly checked item when user interaction changes it from unchecked to checked. Not fired when activating an already-checked item or on programmatic `checked` assignment. |

#### Visual matrix (gen2)

Based on Figma `S2 / Web` (`37252:2848` S, `37252:2291` M, `37252:3399` L, `37252:3950` XL, `37252:3360` Thumbnail, `37252:3385` Unselected) and `swc-menu-item`:

| Dimension | Supported values |
| --------- | ---------------- |
| Sizes | `s` (`10px` checkmark), `m` (default, `10px` checkmark), `l` (`12px` checkmark), `xl` (`14px` checkmark) — maps 1:1 to `<swc-ui-icon icon="checkmark" size=${this.resolvedSize}>` |
| Checked state | Unchecked (`checked=false`: empty reserved gutter matching indicator width), Checked (`checked=true`: accent-colored checkmark glyph) |
| Interactive states | Default (`accent-content-color-default`), Hover (`pointer-focus`, `accent-content-color-hover`), Keyboard focus (`:focus-visible:not([pointer-focus])`, `accent-content-color-key-focus`), Active/Down (`accent-content-color-down` + press transform), Disabled (`disabled`, `disabled-content-color`) |
| Content modes | Label only, Visual (icon or `swc-thumbnail`, vertically centered when thumbnail has no description) + label, Description, Secondary text, Forced colors (`forced-colors: active`) |

#### Slots (gen2)

| Slot | Content | Notes |
| ---- | ------- | ----- |
| `label` | Required visible row text; provides accessible name | **Confirmed.** Inherited from `MenuItemBase` (`ariaLabelledByElements` + `validateRequiredSlot`). |
| `visual` | Optional leading icon or `swc-thumbnail` | **Confirmed.** Inherited from `MenuItem` layout. |
| `description` | Optional supporting text below label; provides accessible description | **Confirmed.** Inherited from `MenuItemBase` (`ariaDescribedByElements`). |
| `secondary` | Optional trailing text (e.g. keyboard shortcut); appended to accessible description | **Confirmed.** Inherited from `MenuItemBase`. |

#### CSS custom properties (gen2)

No `--mod-*` properties are exposed. `MenuItemRadio` inherits the `--swc-menu-item-*` surface from `menu-item.css` and exposes:

- `--swc-menu-item-radio-checkmark-color` (defaults to `token("accent-content-color-default")`, with hover/focus/down/disabled state tokens)
- `--swc-menu-item-radio-size` (inline and block size of the reserved checkmark indicator box, defaulting to `token("ui-icon-medium")` and scaling with `size`)

Each exposed `--swc-*` property is documented with a `@cssprop` JSDoc tag on `MenuItemRadio`.

### Behavioral semantics

- **Exclusive selection:** Activating an enabled unchecked `swc-menu-item-radio` sets `this.checked = true`, unchecks any other checked direct-sibling `swc-menu-item-radio` in `this.parentElement`, and dispatches a non-cancelable `change` event (`bubbles: true, composed: true`).
- **Idempotent re-activation:** Activating an already-checked `swc-menu-item-radio` leaves `checked = true` and does not dispatch `change`.
- **Programmatic assignment:** Setting `item.checked = true` programmatically also unchecks checked direct-sibling `swc-menu-item-radio` elements to preserve the single-checked invariant, without dispatching `change`.
- **Keyboard activation:**
  - `Enter`: checks the focused enabled item (unchecking its previous peer), dispatches `change` if state changed, closes the owning `swc-menu`, and restores focus to the trigger (with the existing `_activationKeyHeld` guard).
  - `Space`: checks the focused enabled item (unchecking its previous peer), dispatches `change` if state changed, and keeps `swc-menu` open with focus retained on the row. Prevents page scroll and repeat activation (`event.repeat`).
  - Modified presses (`Shift+Enter`, `Ctrl+Space`, etc.) do not activate.
- **Pointer/touch activation:** Clicking an enabled row checks it (unchecking its previous peer), dispatches `change` if state changed, and closes the owning `swc-menu` (matching React Spectrum S2 `selectionMode="single"`, 1st-gen `selects="single"`, and APG editor menubar behavior).
- **Homogeneous selection types per container:** Mixing `<swc-menu-item-radio>` with `<swc-menu-item>` (or `<swc-menu-item-checkbox>`) as direct children of `<swc-menu>` without `<swc-menu-group>` emits a dev warning via `warnIf` in `MenuBase.handleDefaultSlotChange`.
- **Disabled state:** Clicking or pressing `Enter`/`Space` on a disabled row does not change `checked`, does not uncheck siblings, does not dispatch `change`, and does not close the menu.
- **Focus and hover:** Moving focus with arrows, `Home`/`End`, typeahead, or hovering never changes `checked`.
- **Persistence & initial focus:** Closing and reopening the menu preserves each row's `checked` state; opening a menu focuses the first enabled checked row when one exists.

### Accessibility semantics notes (gen2)

Authoritative source: [Menu item radio component accessibility specification](./component-accessibility-specification.md).

- Fixed `role="menuitemradio"` set on the host in `connectedCallback()` before `swc-menu`'s first discovery pass.
- `aria-checked="true"` or `aria-checked="false"` always present on the host (never `aria-selected`, `aria-pressed`, or `mixed`).
- `aria-disabled="true"` when `disabled`, preserving `aria-checked` and remaining in `FocusgroupNavigationController`'s roving tabindex.
- Accessible name via `internals.ariaLabelledByElements` from `slot[name="label"]`; description via `internals.ariaDescribedByElements` from `slot[name="description"]` + `slot[name="secondary"]`.
- Visual indicator wrapper and checkmark icon carry `aria-hidden="true"` so no duplicate control or glyph name is announced.
- Non-form-associated (`static formAssociated` is not set).

---

## Architecture: core vs SWC split

| Layer | Path | Contains |
| ----- | ---- | -------- |
| **Core** | `gen2/packages/core/components/menu/` | `MenuItemRadio.base.ts` (extends `MenuItemBase`), updates to `MenuItem.base.ts` (`protected get itemRole()`), `Menu.types.ts` (`MENU_ITEM_TAGS`, `MENU_ALLOWED_CHILDREN`), `Menu.base.ts` (row discovery, size propagation, mixed-item warning, initial focus on checked row, keep-open on `Space` for radio rows), and `index.ts`. |
| **SWC** | `gen2/packages/swc/components/menu/` | `MenuItemRadio.ts`, `swc-menu-item-radio.ts`, `menu-item-radio.css` (paired with `menu-item.css`), updates to `Menu.ts` (`dependencies`), `index.ts`, plus stories, tests, a11y specs, VRTs, and docs in `menu.mdx` / `migration-guide.mdx`. |

Planned rendering shape:

- Core owns fixed `role="menuitemradio"`, `checked` / `aria-checked` syncing, direct-sibling mutual exclusion, `change` event dispatch, and `MenuBase` row discovery / dismissal coordination.
- SWC renders `.swc-MenuItem` with a `.swc-MenuItemRadio-indicator` (`aria-hidden="true"`) in `grid-area: selection` containing `<swc-ui-icon icon="checkmark" size=${this.resolvedSize}>` when `checked`, alongside `.swc-MenuItem-content` and its four slots (`visual`, `label`, `description`, `secondary`).

---

## Migration checklist

### Preparation (this ticket)

- [x] 1st-gen API surface documented
- [x] Dependencies identified
- [x] Breaking changes documented
- [x] gen2 API decisions drafted
- [x] Open gen1 Jira issues table verified against Adobe Jira
- [x] Figma `S2 / Web` visual references verified across S, M, L, XL, Selected/Unselected, and Thumbnail

### Setup

- [x] Add `MenuItemRadio.base.ts` in `gen2/packages/core/components/menu/`
- [x] Add `MenuItemRadio.ts`, `swc-menu-item-radio.ts`, and `menu-item-radio.css` in `gen2/packages/swc/components/menu/`
- [x] Wire exports in `core/components/menu/index.ts`, `swc/components/menu/index.ts`, and package entry points
- [x] Check out `spectrum-css` at `spectrum-two` branch as sibling directory (verified at `/Users/ruben/spectrum-css`)

### API

- [x] `MenuItemBase`: expose `protected get itemRole(): string` (default `'menuitem'`)
- [x] `MenuItemRadioBase`: implement `checked` property, `aria-checked="true" | "false"`, `role="menuitemradio"`, direct-sibling mutual exclusion, idempotent re-activation, and non-cancelable `change` event
- [x] `MenuBase` / `Menu.types.ts` / `Menu.ts`: include `swc-menu-item-radio` in `MENU_ITEM_TAGS` / `MENU_ALLOWED_CHILDREN`, `getMenuItems()`, `_sizePropagation`, `Menu.dependencies`, mixed-item-type dev warning, initial focus on checked row, and `Space` keep-open vs `Enter`/pointer close

### Styling

- [x] Reuse `menu-item.css` and style `.swc-MenuItemRadio-indicator` in `grid-area: selection` with reserved inline size and `margin-inline-end: var(--_swc-menu-item-gap)`
- [x] Style `<swc-ui-icon icon="checkmark">` with Spectrum 2 accent tokens (`accent-content-color-default`, `-hover`, `-key-focus`, `-down`, `disabled-content-color`) and `ui-icon-*` sizing across S/M/L/XL
- [x] Center `.swc-MenuItemRadio-indicator` vertically when a thumbnail has no description
- [x] Verify forced-colors rendering (`forced-colors: active`) for checked, hover, focus, and disabled states
- [x] Add `@cssprop` JSDoc tags on `MenuItemRadio` for every exposed `--swc-*` property
- [x] Pass stylelint

### Accessibility

- [x] Fixed `role="menuitemradio"` on host on connect
- [x] Named from `label` slot and described by `description` + `secondary` slots via `ElementInternals`
- [x] Decorative indicator and checkmark icon marked `aria-hidden="true"` (no nested interactive control)
- [x] `aria-checked="true"` when `checked`, `aria-checked="false"` when unchecked
- [x] `disabled` sets `aria-disabled="true"`, preserves `aria-checked`, stays in roving tabindex, and blocks selection and dismissal
- [x] `Space` checks without closing and keeps focus on the row; `Enter` and pointer click check, close menu, and restore trigger focus
- [x] Arrow keys, `Home`/`End`, typeahead, and hover never change `checked`

### Testing

- [x] Add unit tests in `menu-item-radio.test.ts` covering defaults, mutual exclusion, idempotent re-activation, programmatic `checked`, `Space` keep-open, `Enter` and pointer close, disabled rows, size propagation, persistence across reopen, and mixed-item dev warning
- [x] Add Playwright `menu-item-radio.a11y.spec.ts` with `toMatchAriaSnapshot` and trusted keyboard interaction (`Space`, `Enter`, `Escape`, arrows)
- [x] Add VRT coverage in `menu-item-radio.vrt.ts` and `menu-item-radio-custom-properties.vrt.ts`

### Documentation

- [x] JSDoc on all public props, slots, events, and CSS custom properties
- [x] Add `RadioSelection` story in `menu.stories.ts` and document single-selection rows in `menu.mdx`
- [x] Update `gen2/packages/swc/components/menu/migration-guide.mdx` covering `<sp-menu selects="single">` + `<sp-menu-item selected>` to `<swc-menu-item-radio checked>`

### Review

- [x] `yarn lint:gen2` passes (ESLint, Stylelint, Prettier)
- [x] `yarn build` passes
- [x] `yarn lint:ai` and contributor-docs nav check pass
- [x] Cross-model adversarial review completed
- [ ] PR created as `rubencarvalho` referencing `SWC-2686`–`SWC-2691` and Epic `SWC-2684`

---

## Blockers and open questions

### Design

| # | Item | Blocking? | Status | Owner |
| --- | --- | --- | --- | --- |
| — | None. | — | — | — |

### Architecture and behavior

| # | Item | Blocking? | Status | Owner |
| --- | --- | --- | --- | --- |
| — | None. | — | — | — |

### Scope and prerequisites

| # | Item | Blocking? | Status | Owner |
| --- | --- | --- | --- | --- |
| — | None. | — | — | — |

---

## Decision log

| Ref | Decision | Rationale / context |
| --- | -------- | ------------------- |
| B1 | Dedicated `<swc-menu-item-radio>` with fixed `role="menuitemradio"` | Carried forward from `menu/migration-plan.md` and `menu-item-radio/component-accessibility-specification.md`; eliminates runtime role-swapping and removes the need for a parent `selectionMode` attribute. |
| B5 | S2 accent checkmark with reserved gutter width on unchecked rows | Verified from Figma `S2 / Web` (`37252:2848`, `37252:2291`, `37252:3399`, `37252:3950`, `37252:3385`): single-selection uses an accent checkmark (not a radio circle) and keeps labels/icons aligned across selected and unselected rows. |
| B8 | Disabled rows map to `aria-disabled="true"` without `DisabledMixin` | Carried forward from `menu-item/migration-plan.md` Q20; `DisabledMixin` conflicts with `FocusgroupNavigationController` roving tabindex. |
| D1 | Co-locate `MenuItemRadio` inside `components/menu/` alongside `MenuItem` | Matches `swc-menu-item` and `swc-menu-item-checkbox` (PR #7025); extends `MenuItemBase` and reuses `menu-item.css`. |
| D2 | Dispatch non-cancelable `change` (`Event`, `bubbles: true, composed: true`) only when user interaction checks an unchecked item | Matches `swc-menu-item-checkbox`, `swc-radio`, and native `<input type="radio">` (no `change` when re-activating an already-checked item or on programmatic assignment). |
| D3 | Defer `value` property and parent aggregate selection to Menu Phase C | Matches `swc-menu-item-checkbox` (PR #7025); keeps MVP API minimal and additive. |
| D4 | Pointer/touch click and `Enter` close the menu; `Space` keeps the menu open | Matches React Spectrum S2 `selectionMode="single"`, 1st-gen `selects="single"`, APG editor menubar example, and `menu-item-radio/component-accessibility-specification.md`. |
| D5 | Mutual exclusion scoped to direct `swc-menu-item-radio` siblings in `this.parentElement` | Enforces single selection within `<swc-menu>` today and automatically isolates radio sets per `<swc-menu-group>` when menu groups ship. |
| D6 | Emit dev warning when mixing item selection types as direct siblings without `<swc-menu-group>` | Matches `swc-menu-item-checkbox` (PR #7025); enforces one selection kind per container. |

---

## References

- [Washing machine workflow](../../02_workstreams/02_gen2-component-migration/02_step-by-step/01_washing-machine-workflow.md)
- [gen2 migration status table](../../02_workstreams/02_gen2-component-migration/01_status.md)
- [Component accessibility specification](./component-accessibility-specification.md)
- [Menu migration plan](../menu/migration-plan.md)
- [Menu item migration plan](../menu-item/migration-plan.md)
- [Menu rendering and styling migration analysis](../menu/rendering-and-styling-migration-analysis.md)
- [CSS style guide — Component Custom Property Exposure](../../../../CONTRIBUTOR-DOCS/02_style-guide/01_css/02_custom-properties.md#component-custom-property-exposure)
- [1st-gen menu source](../../../../1st-gen/packages/menu/src/Menu.ts)
- [1st-gen menu item source](../../../../1st-gen/packages/menu/src/MenuItem.ts)
- [1st-gen menu selection tests](../../../../1st-gen/packages/menu/test/menu-selects.test.ts)
- [1st-gen menu README](../../../../1st-gen/packages/menu/README.md)
- [React Spectrum S2 Menu — Selection](https://react-spectrum.adobe.com/Menu#selection)
- Figma `S2 / Web` reference: [Menu item single-select M (`37252:2291`)](https://www.figma.com/design/Mngz9H7WZLbrCvGQf3GnsY/S2---Web--Desktop-scale-?node-id=37252-2291&m=dev)
- Spectrum CSS `spectrum-two` reference: `spectrum-css/components/menu/index.css`
- Jira: Epic [SWC-2684](https://jira.corp.adobe.com/browse/SWC-2684), stories [SWC-2686](https://jira.corp.adobe.com/browse/SWC-2686)–[SWC-2691](https://jira.corp.adobe.com/browse/SWC-2691)
