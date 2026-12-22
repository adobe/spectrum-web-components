<!-- Generated breadcrumbs - DO NOT EDIT -->

[CONTRIBUTOR-DOCS](../../../README.md) / [Project planning](../../README.md) / [Components](../README.md) / Menu Item Link / Menu item link migration plan

<!-- Document title (editable) -->

# Menu item link migration plan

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

> **Epic SWC-1980** · Planning output for [SWC-2702](https://jira.corp.adobe.com/browse/SWC-2702). Approved to proceed with recommended defaults for Q1–Q4.
>
> **Note:** `adobe-builder-gateway` MCP timed out during drafting, so live Jira verification for `SWC-2702` and open gen1 Menu issues remains tracked as Q5.

---

## TL;DR

- **Dedicated navigation row component.** 1st-gen rendered link rows by mixing `LikeAnchor` into `<sp-menu-item>` and overlaying an `aria-hidden="true"` proxy `<a>` with a host click proxy (source of [SWC-923](https://jira.corp.adobe.com/browse/SWC-923), double activation). gen2 moves link rows into a dedicated `<swc-menu-item-link>` element (`menu/migration-plan.md` Q17/B2), keeping `<swc-menu-item>` strictly for commands and submenus.
- **Semantic `<a role="menuitem">` inside shadow DOM, not on the host.** Per the [component accessibility specification](./component-accessibility-specification.md), the real `<a>` element inside `<swc-menu-item-link>`'s shadow root owns `role="menuitem"`, real DOM focus, roving `tabindex`, `aria-disabled`, `aria-current="page"`, and `ariaLabelledByElements`/`ariaDescribedByElements`. The host exposes no competing ARIA role and no second tab stop.
- **Sibling of `MenuItemBase` (not a subclass), reusing `menu-item.css`.** Because `MenuItemBase` writes `role="menuitem"`, `aria-disabled`, `ElementInternals` naming, and `Enter` prevention onto the host, `MenuItemLinkBase` extends `SizedMixin(SpectrumElement, { validSizes: MENU_ITEM_VALID_SIZES })` directly with `delegatesFocus: true`. SWC `MenuItemLink` layers `menu-item-link.css` on top of `menu-item.css` and renders `<a class="swc-MenuItem" role="menuitem">`.
- **Targeted `swc-menu` integration.** `MenuBase` updates `MENU_ITEM_TAGS` and `MENU_ALLOWED_CHILDREN` to include `swc-menu-item-link`, resolves each row's focus target (`focusElement ?? row`) for `FocusgroupNavigationController` so roving `tabindex` and arrow-key focus land directly on the shadow-internal `<a>`, maps `pointer-focus` and typeahead labels back to the row host, and preserves native `Enter` activation on enabled anchors without calling `event.preventDefault()`.
- **External-link indicator (`link-out`).** When `target="_blank"`, `swc-menu-item-link` automatically renders a decorative `<swc-ui-icon icon="link-out" aria-hidden="true">` in the trailing `decorator` grid area (matching React Spectrum S2's `MenuItem` behavior), with `hide-link-out-icon` (`hideLinkOutIcon`) to opt out.

### Most blocking open questions

- **Q5** in [Scope and prerequisites](#scope-and-prerequisites): live Jira verification for `SWC-2702` and open gen1 issues once `adobe-builder-gateway` is reachable.

Q1–Q4 are settled in the [Decision log](#decision-log).

---

## 1st-gen API surface

**Source:** [`1st-gen/packages/menu/src/MenuItem.ts`](../../../../1st-gen/packages/menu/src/MenuItem.ts) and [`1st-gen/tools/shared/src/like-anchor.ts`](../../../../1st-gen/tools/shared/src/like-anchor.ts)
**Version:** `@spectrum-web-components/menu@1.12.6`
**Custom element tag:** `sp-menu-item` (with `href` set via `LikeAnchor`)

1st-gen has no separate `sp-menu-item-link` element. Link rows are `<sp-menu-item href="...">` elements that mix in `LikeAnchor`, render an empty `<a id="button" class="button anchor hidden" aria-hidden="true" tabindex="-1">` sibling inside shadow DOM, proxy host clicks onto `this.anchorElement.click()`, and proxy anchor focus back to the host.

### Properties / attributes

| Property | Type | Default | Attribute | Notes |
| --- | --- | --- | --- | --- |
| `href` | `string \| undefined` | `undefined` | `href` | From `LikeAnchor`. Destination URL. |
| `target` | `'_blank' \| '_parent' \| '_self' \| '_top' \| undefined` | `undefined` | `target` | From `LikeAnchor`. Browsing context target. |
| `download` | `string \| undefined` | `undefined` | `download` | From `LikeAnchor`. Download filename hint. |
| `rel` | `string \| undefined` | `undefined` | `rel` | From `LikeAnchor`. Space-separated link relationship tokens. |
| `referrerpolicy` | `ReferrerPolicy \| undefined` | `undefined` | `referrerpolicy` | From `LikeAnchor`. Referrer policy for the link. |
| `label` | `string \| undefined` | `undefined` | `label` | From `LikeAnchor`. Wrote `aria-label` on the hidden anchor; replaced by the required `label` slot in gen2. |
| `disabled` | `boolean` | `false` | `disabled` (reflect) | From `Focusable`. Maps to `aria-disabled="true"`. |
| `active` / `focused` / `selected` / `value` / `hasSubmenu` / `open` / `noWrap` | various | various | various | Command, selection, or submenu state on `sp-menu-item`. Dropped / not applicable to `swc-menu-item-link`. |

### Methods

| Method | Signature | Notes |
| --- | --- | --- |
| `renderAnchor` | `(options: RenderAnchorOptions) => TemplateResult` | From `LikeAnchor`. Dropped in gen2; `MenuItemLink` renders the semantic `<a>` directly. |
| `setRole` | `(role: string) => void` | Dropped in gen2; role is fixed to `menuitem` on the internal anchor. |
| `dispatchUpdate` | `() => void` | Dropped in gen2; `swc-menu` discovers items on `slotchange`. |

### Events

- `change` (dispatched by ancestor `<sp-menu>` unconditionally and non-cancelably on `href` items): **dropped** in gen2 ([B2](../menu/migration-plan.md#must-ship--breaking-or-a11y-required), [SWC-923](https://jira.corp.adobe.com/browse/SWC-923)). Native `click` / anchor navigation is the sole activation path.
- `sp-menu-item-added-or-updated`: **dropped**.

### Slots

| Slot | Content | Notes |
| --- | --- | --- |
| default | Item label text | Replaced by named required `label` slot in gen2. |
| `icon` | Leading icon | Renamed to `visual` in gen2 (also supports `swc-thumbnail`). |
| `description` | Supporting text below label | Kept in gen2. |
| `value` | Trailing text | Renamed to `secondary` in gen2. |
| `submenu` | Submenu element | Not applicable to link rows. |

### CSS custom properties

1st-gen exposed 45 `--mod-menu-item-*` custom properties. This full modifier surface is not carried forward to gen2; `swc-menu-item-link` inherits the reviewed `--swc-menu-item-*` surface from `menu-item.css`.

### Shadow DOM output (rendered HTML)

```html
<!-- 1st-gen sp-menu-item with href -->
<slot name="icon"></slot>
<div id="label"><slot></slot></div>
<slot name="value"></slot>
<slot name="description"></slot>
<a id="button" class="button anchor hidden" href="https://adobe.com" aria-hidden="true" tabindex="-1"></a>
```

---

## Dependencies

| Package | Version | Role |
| --- | --- | --- |
| `@spectrum-web-components/shared` | `1.12.6` | 1st-gen `LikeAnchor` mixin and `randomID`. Not carried forward; gen2 renders a real `<a>` directly. |
| `@adobe/spectrum-wc-core` (`MenuBase`, `FocusgroupNavigationController`, `SlotAttributePropagationController`, `SizedMixin`, `validateRequiredSlot`) | workspace | Owning menu integration, roving tabindex across shadow boundaries, size propagation, and dev-mode label validation. |
| `swc-menu` / `menu-item.css` | workspace | Co-located parent menu and shared row chrome stylesheet. |
| `swc-ui-icon` (`LinkOut`) | workspace | Decorative trailing external-link arrow when `target="_blank"`. |

---

## Open gen1 issues

| Jira | Type | Status (snapshot) | Summary | Notes |
| --- | --- | --- | --- | --- |
| [SWC-923](https://jira.corp.adobe.com/browse/SWC-923) | Bug | Open (snapshot from `menu/migration-plan.md`) | `menu-item` with `href` triggers link twice | Resolved structurally by removing the host-to-anchor click proxy and using a single semantic `<a role="menuitem">` (Q5 tracks live Jira refresh). |

---

## Migration sequencing and prerequisites

### Dependency-aware recommendation

Proceed now in dedicated `gen2/packages/core/components/menu-item-link/` and `gen2/packages/swc/components/menu-item-link/` component folders (matching PR #6979's `components/menu-item/` layout). All prerequisites are already shipped on `main`: `swc-menu` (`MenuBase`), `swc-menu-item` (`MenuItem.types.ts`, `menu-item.css`), `FocusgroupNavigationController` (which already supports shadow-root descendants via `isNodeWithinHostScope` and `composedPath()`), `SlotAttributePropagationController`, and `swc-ui-icon` (`LinkOut`).

### Related components and ordering notes

- **`swc-menu` (`MenuBase` / `Menu.types.ts` / `Menu.ts`)**: updated in this migration to register `MenuItemLink` in `dependencies`, accept `swc-menu-item-link` in `MENU_ITEM_TAGS` / `MENU_ALLOWED_CHILDREN`, resolve `focusElement` for roving tabindex, and avoid calling `event.preventDefault()` on `Enter` for enabled anchor items.
- **`swc-menu-item`**: unchanged; stays strictly for command rows and future submenus.
- **`swc-menu-item-checkbox`** (in-flight PR #7025): touches `Menu.types.ts` (`MENU_ITEM_TAGS`) and `Menu.base.ts` (`getMenuItems`, `handleKeyDown`, `handleItemActivate`). Both PRs follow the same `MENU_ITEM_TAGS` pattern so merging either first produces only a trivial merge in `Menu.types.ts`/`Menu.base.ts`.
- **`swc-menu-group`**: deferred; once groups ship, `MenuBase` row discovery will traverse groups for all item tags uniformly.

### User confirmation needed

- Confirm **Q1–Q4** (automatic `link-out` icon on `target="_blank"` with `hide-link-out-icon`, `current` boolean mapping to `aria-current="page"`, native link attribute set with omitted `href` when disabled, and `MenuItemLinkBase` as a sibling of `MenuItemBase` with `delegatesFocus: true`).

---

## Changes overview

### Must ship — breaking or a11y-required

#### API and naming

| # | What changes | 1st-gen behavior | gen2 behavior | Consumer migration path |
| --- | --- | --- | --- | --- |
| **B1** | Separate link-item element (`menu/migration-plan.md` Q17/B2) | `<sp-menu-item href="...">` renders a dual-mode command/link item via `LikeAnchor`. | Dedicated `<swc-menu-item-link href="...">` element in `components/menu-item-link/`. `<swc-menu-item>` never carries `href`. | Replace `<sp-menu-item href="...">` with `<swc-menu-item-link href="...">` and import `@adobe/spectrum-wc/components/menu-item-link/swc-menu-item-link.js`. |
| **B2** | Named slots (`menu-item/migration-plan.md` B22–B23) | Default slot for label, `icon` slot, `value` slot. | Required `label` slot, optional `visual`, `description`, and `secondary` slots (identical to `swc-menu-item`). | Wrap label text in `<span slot="label">`, rename `icon` to `visual` and `value` to `secondary`. |
| **B3** | Link `change` event removed (`menu/migration-plan.md` B2, SWC-923) | `<sp-menu>` dispatched a non-cancelable `change` event on `href` activation alongside a proxy `anchor.click()`. | No `change` event; single native anchor activation (`click` bubbles natively). | Listen to `click` on the link or menu for SPA routing; call `event.preventDefault()` to intercept navigation without triggering a replay. |
| **B4** | `LikeAnchor` `label` property removed | `label` attribute wrote `aria-label` to the hidden anchor. | Accessible name comes from the required `label` slot (via `ariaLabelledByElements` on the internal `<a>`). | Move visible text into `slot="label"`. |
| **B5** | `referrerPolicy` property casing | `referrerpolicy` (all lowercase property and attribute). | `referrerPolicy` JS property (matching standard `HTMLAnchorElement.referrerPolicy` and React Spectrum S2) with `referrerpolicy` HTML attribute. | Update JS property reads/writes from `.referrerpolicy` to `.referrerPolicy`; HTML attribute `referrerpolicy` is unchanged. |

#### Styling and visuals

| # | What changes | 1st-gen behavior | gen2 behavior | Consumer migration path |
| --- | --- | --- | --- | --- |
| **B6** | CSS custom properties | 45 `--mod-menu-item-*` custom properties. | Inherits the 19 `--swc-menu-item-*` properties from `menu-item.css` plus the 5 state-specific `--swc-menu-item-link-out-icon-color-{default,hover,focus,down,disabled}` properties; no `--mod-*` properties. | Replace `--mod-menu-item-*` overrides with `--swc-menu-item-*` equivalents. |

#### Accessibility and behavior

| # | What changes | 1st-gen behavior | gen2 behavior | Consumer migration path |
| --- | --- | --- | --- | --- |
| **B7** | Role and focus placement (`component-accessibility-specification.md`) | `role="menuitem"` and `tabindex` on `<sp-menu-item>` host; hidden `aria-hidden="true"` proxy `<a>` inside shadow DOM. | `role="menuitem"`, roving `tabindex`, `aria-disabled`, `aria-current="page"`, and real DOM focus live on the shadow-internal `<a>`. Host has no `role` and no `tabindex`. | Do not target `swc-menu-item-link[role="menuitem"]` or `swc-menu-item-link[tabindex]` in selectors or tests; query the semantic `menuitem` role via accessibility APIs or `focusElement`. |
| **B8** | Disabled link inertness (`component-accessibility-specification.md`) | `aria-disabled="true"` on host, while hidden `<a>` still retained `href`. | `aria-disabled="true"` on internal `<a>` and `href` is omitted while `disabled` is true, so pointer click, `Enter`, `Space`, middle-click, modified click, and context-menu link actions cannot navigate while the row remains arrow-key discoverable. | Set `disabled` on `<swc-menu-item-link>`. |
| **B9** | Single native activation & `Space` support (`component-accessibility-specification.md`) | Host click capture called `anchorElement.click()`, causing double activation ([SWC-923](https://jira.corp.adobe.com/browse/SWC-923)). `MenuBase` previously called `preventDefault()` on `Enter`. | Native `Enter` and pointer clicks activate `<a>` once without `preventDefault()` or synthetic replay. `Space` prevents page scroll and calls `anchor.click()` once when enabled. | No consumer action required; SPA routers can call `event.preventDefault()` on `click` normally. |

### Additive — ships when ready, zero breakage for consumers already on gen2

| # | What is added | Notes |
| --- | --- | --- |
| **A1** | Automatic `link-out` icon on `target="_blank"` + `hideLinkOutIcon` (`hide-link-out-icon`) | **In scope for this pass (Q1).** Matches React Spectrum S2 `MenuItem` and uses existing `<swc-ui-icon icon="link-out">` in `menu-item.css`'s `decorator` grid area. |
| **A2** | `current` boolean (`aria-current="page"`) | **In scope for this pass (Q2).** Directly specified in `component-accessibility-specification.md` for current-page navigation rows. |
| **A3** | `hreflang` and `ping` native anchor attributes | **In scope for this pass (Q3).** Matches HTML `<a>` and React Spectrum S2 `MenuItem` link props. |
| **A4** | `xl` size | Matches `swc-menu` and `swc-menu-item` (`s`, `m`, `l`, `xl`). |

---

## gen2 API decisions

### Public API

#### Properties / attributes (gen2)

| Property | Type | Default | Attribute | Notes |
| --- | --- | --- | --- | --- |
| `size` | `'s' \| 'm' \| 'l' \| 'xl'` | `'m'` | `size` (reflect) | **Confirmed.** Inherited from `SizedMixin`; propagated by owning `swc-menu`. |
| `disabled` | `boolean` | `false` | `disabled` (reflect) | **Confirmed.** Sets `aria-disabled="true"` on internal `<a>` and omits `href` while true. Row remains in roving tabindex. |
| `href` | `string \| undefined` | `undefined` | `href` | **Confirmed.** Forwarded to internal `<a href>` when not `disabled`. |
| `target` | `string \| undefined` | `undefined` | `target` | **Confirmed.** Forwarded to internal `<a target>`. When `'_blank'` and `!hideLinkOutIcon`, renders decorative `link-out` UI icon. |
| `rel` | `string \| undefined` | `undefined` | `rel` | **Confirmed.** Forwarded to internal `<a rel>`. |
| `download` | `string \| undefined` | `undefined` | `download` | **Confirmed.** Forwarded to internal `<a download>`. |
| `referrerPolicy` | `ReferrerPolicy \| undefined` | `undefined` | `referrerpolicy` | **Inferred (Q3).** Forwarded to internal `<a referrerpolicy>`. |
| `hreflang` | `string \| undefined` | `undefined` | `hreflang` | **Inferred (Q3).** Forwarded to internal `<a hreflang>`. |
| `ping` | `string \| undefined` | `undefined` | `ping` | **Inferred (Q3).** Forwarded to internal `<a ping>`. |
| `current` | `boolean` | `false` | `current` (reflect) | **Inferred (Q2).** Sets `aria-current="page"` on internal `<a>` when true. |
| `hideLinkOutIcon` | `boolean` | `false` | `hide-link-out-icon` | **Inferred (Q1).** Suppresses the automatic trailing `link-out` icon when `target="_blank"`. |

Public read-only getter:

- `labelText: string` — trimmed text of the `label` slot, used by `swc-menu` typeahead (matches `MenuItemBase.labelText`).
- `focusElement: HTMLAnchorElement | null` — returns the shadow-internal `<a role="menuitem">` so `swc-menu`'s `FocusgroupNavigationController` manages `tabindex` and focus directly on the anchor.

Internal property (not public API):

- `pointerFocus` (`pointer-focus`, `@internal`): set by owning `swc-menu` to suppress the keyboard focus ring during pointer hover, matching `MenuItemBase`.

#### Visual matrix (gen2)

| Variant / state | Supported | Notes |
| --- | --- | --- |
| Sizes: `s`, `m`, `l`, `xl` | Yes | Propagated from owning `swc-menu`; reuses `menu-item.css` size tokens. |
| Slots: `label`, `visual` (icon or `swc-thumbnail`), `description`, `secondary` | Yes | Identical grid layout to `swc-menu-item`. |
| External link (`target="_blank"`) | Yes | Renders `<swc-ui-icon icon="link-out" aria-hidden="true">` in the `decorator` grid area unless `hide-link-out-icon` is set. |
| States: default, hover, keyboard focus-visible, active/down, disabled, current (`current`) | Yes | Focus ring and keyboard focus background key off `.swc-MenuItem:focus-visible` inside `:host(:not([pointer-focus]))`. |
| Forced colors (`forced-colors: active`) | Yes | Inherits `menu-item.css` forced-colors rules plus anchor focus-ring and `link-out` icon parity. |

#### Slots (gen2)

| Slot | Content | Notes |
| --- | --- | --- |
| `label` | Required visible label text; provides the anchor's accessible name | **Confirmed.** Validated in dev mode via `validateRequiredSlot`. |
| `visual` | Optional leading icon or `swc-thumbnail` | **Confirmed.** Identical to `swc-menu-item`. |
| `description` | Optional supporting text below the label; provides accessible description | **Confirmed.** |
| `secondary` | Optional trailing text (for example a shortcut or hint); appended to accessible description after `description` | **Confirmed.** |

#### CSS custom properties (gen2)

No `--mod-*` properties are exposed. `swc-menu-item-link` layers `menu-item-link.css` on top of `menu-item.css`, so all 19 `--swc-menu-item-*` custom properties apply directly to link rows, alongside 5 state-specific external-link icon color properties (`--swc-menu-item-link-out-icon-color-default`, `--swc-menu-item-link-out-icon-color-hover`, `--swc-menu-item-link-out-icon-color-focus`, `--swc-menu-item-link-out-icon-color-down`, and `--swc-menu-item-link-out-icon-color-disabled`). Each exposed property is documented with `@cssprop` on `MenuItemLink`.

### Behavioral semantics

- **Single native activation:** Clicking an enabled `<swc-menu-item-link>` or pressing `Enter` while its `<a>` has focus uses browser-native anchor activation once. Neither `MenuItemLinkBase` nor `MenuBase` calls `event.preventDefault()` on `Enter` for an enabled anchor, and neither dispatches a synthetic click.
- **Space key activation:** Per the APG navigation menu button example and `component-accessibility-specification.md`, pressing `Space` on a focused `<swc-menu-item-link>` calls `event.preventDefault()` (preventing page scroll) and calls `anchor.click()` once when enabled and `!event.repeat`. `keyup` on `Space` calls `event.preventDefault()` without acting again.
- **Modified clicks, middle click, and context menu:** Because the real `<a href>` is the interactive hit target covering the full row, Cmd/Ctrl/Shift+click, middle-click (`auxclick`), and right-click context menu ("Open link in new tab", "Copy link address", etc.) work natively.
- **Disabled state:** When `disabled` is true, `href` is omitted from `<a>`, `aria-disabled="true"` is set on `<a>`, and capture-phase `click` prevention blocks consumer listeners and menu dismissal. The `<a>` remains in `FocusgroupNavigationController`'s roving sequence so arrow keys can still discover it.
- **Menu dismissal & focus:** Clicking an enabled link closes the owning `swc-menu` (`this.open = false`). If same-document navigation or an SPA router already moved focus out of the menu during the click, `MenuBase._onBeforeToggle` sees `isFocusWithin() === false` and does not steal focus back to the trigger; if focus stayed inside the menu (e.g. `target="_blank"`), focus restores to the trigger.
- **Mixed menus:** `swc-menu-item` and `swc-menu-item-link` both expose `role="menuitem"` and can coexist in the same `<swc-menu>` without triggering a mixed-selection-type warning.

### Accessibility semantics notes (gen2)

- **One semantic `menuitem` on `<a>`:** `<a class="swc-MenuItem" role="menuitem">` is the sole semantic menu item and focus target. The `<swc-menu-item-link>` host has no `role` attribute, no `tabindex`, and no `aria-disabled`/`aria-current`.
- **Naming and description on `<a>`:** `handleTextSlotChange()` sets `anchor.ariaLabelledByElements` from `slot[name="label"]` assigned elements and `anchor.ariaDescribedByElements` from `slot[name="description"]` + `slot[name="secondary"]` assigned elements, keeping descriptions out of the accessible name.
- **Current page:** `current` reflects to `aria-current="page"` on `<a>` (never `aria-checked`, `aria-selected`, or `aria-pressed`).
- **Decorative external-link icon:** `<swc-ui-icon icon="link-out" aria-hidden="true">` is hidden from the accessibility tree so it never causes duplicate icon announcements.
- **Not form-associated:** `static formAssociated` is not set; no `ElementInternals` form value or validation.

---

## Architecture: core vs SWC split

> The 1st-gen component is a **reference only** — gen2 is built independently. Neither generation imports from the other.

Follows PR #6979's dedicated component-folder layout (`components/menu-item-link/` alongside `components/menu/` and `components/menu-item/`).

| Layer | Path | Contains |
| --- | --- | --- |
| **Core** | `gen2/packages/core/components/menu-item-link/` | `MenuItemLink.base.ts` (`MenuItemLinkBase` extending `SizedMixin(SpectrumElement)` with `delegatesFocus: true`, link properties, `disabled` click + `auxclick` guard, `current`, `hideLinkOutIcon`, `focusElement`, `labelText`, `Space` activation, and anchor ARIA wiring including new-tab hint), plus `components/menu/Menu.types.ts` and `components/menu/Menu.base.ts` integration. |
| **SWC** | `gen2/packages/swc/components/menu-item-link/` | `MenuItemLink.ts`, `swc-menu-item-link.ts`, `menu-item-link.css` (layered on `../menu-item/menu-item.css`), `menu-item-link.mdx`, `stories/menu-item-link.stories.ts`, unit/a11y/VRT tests under `test/`, barrel `components/menu-item-link.ts`, plus `components/menu/Menu.ts` (`dependencies`). |

Planned rendering shape:

- Core owns link properties, disabled semantics, `Space` activation, `focusElement` exposure, `labelText`, and anchor `ariaLabelledByElements`/`ariaDescribedByElements` wiring.
- SWC renders `<a class="swc-MenuItem" role="menuitem" ...>` containing `.swc-MenuItem-content` (slots `visual`, `label`, `description`, `secondary`) and an optional `.swc-MenuItemLink-decorator` containing `<swc-ui-icon icon="link-out" aria-hidden="true">` when `target === '_blank' && !hideLinkOutIcon`.

---

## Migration checklist

### Preparation (this ticket)

- [x] 1st-gen API surface documented
- [x] Dependencies identified
- [x] Breaking changes documented
- [x] gen2 API decisions drafted
- [x] Plan reviewed / open questions confirmed

### Setup

- [x] Add `MenuItemLink.base.ts` in `gen2/packages/core/components/menu-item-link/`
- [x] Add `MenuItemLink.ts`, `swc-menu-item-link.ts`, and `menu-item-link.css` in `gen2/packages/swc/components/menu-item-link/` and barrel `gen2/packages/swc/components/menu-item-link.ts`
- [x] Update `Menu.types.ts`, `Menu.base.ts`, and `Menu.ts` for `swc-menu-item-link` discovery, sizing, and activation
- [x] Confirm build passes before feature implementation

### API

#### Naming and public surface

- [x] `MenuItemLinkBase`: `size`, `disabled`, `href`, `target`, `rel`, `download`, `referrerPolicy` (`referrerpolicy`), `hreflang`, `ping`, `current`, `hideLinkOutIcon` (`hide-link-out-icon`), `pointerFocus` (`@internal`), `labelText`, `focusElement`
- [x] `MenuBase`: `MENU_ITEM_TAGS` / `MENU_ALLOWED_CHILDREN` include `swc-menu-item-link`; `getMenuItems()` resolves `focusElement ?? row`; `hostForItem()` maps focus targets to row hosts for `pointer-focus` and typeahead; `handleKeyDown()` preserves native `Enter` on enabled anchors

#### Alignment checks

- [x] Confirm Q1–Q4 against React Spectrum S2 Menu Links and `component-accessibility-specification.md`

### Styling

- [x] Layer `menu-item-link.css` on top of `menu-item.css` in `MenuItemLink.styles`
- [x] Reset native `<a>` text-decoration and visited/link colors on `.swc-MenuItem`
- [x] Wire focus-visible ring and keyboard-focus colors on `:host(:not([pointer-focus])) .swc-MenuItem:focus-visible` (and `:not([disabled])`)
- [x] Style `.swc-MenuItemLink-decorator` in `grid-area: decorator` with optically sized `<swc-ui-icon icon="link-out">`
- [x] Verify forced-colors and `prefers-reduced-motion` parity
- [x] Add `@cssprop` JSDoc tags on `MenuItemLink`
- [x] Pass stylelint

### Accessibility

#### Naming and semantics

- [x] Exactly one `role="menuitem"` on internal `<a>`; no `role` or `tabindex` on `<swc-menu-item-link>` host
- [x] `ariaLabelledByElements` (`label`) and `ariaDescribedByElements` (`description`, `secondary`) wired on `<a>`
- [x] `validateRequiredSlot` dev warning when `label` slot is missing
- [x] Decorative `link-out` icon marked `aria-hidden="true"`

#### State verification

- [x] `disabled` sets `aria-disabled="true"` and removes `href` on `<a>`; row stays discoverable by arrow keys and blocks all navigation/click/Space/Enter activation
- [x] `current` sets `aria-current="page"` on `<a>` (never `aria-checked`/`aria-selected`)
- [x] Single native activation on `Enter` and pointer click; single `anchor.click()` on `Space` with scroll prevented

### Testing

- [x] Unit tests in `gen2/packages/swc/components/menu-item-link/test/menu-item-link.test.ts` (API, attributes, slot naming/description, disabled inertness, `current`, `link-out` icon & `hide-link-out-icon`, `Space`/`Enter`/click single activation, `swc-menu` roving tabindex & typeahead & size propagation)
- [x] Playwright a11y tests in `gen2/packages/swc/components/menu-item-link/test/menu-item-link.a11y.spec.ts` (`toMatchAriaSnapshot`, trusted keyboard `ArrowDown`/`ArrowUp`/`Home`/`End`/`Enter`/`Space`/`Escape`/`Tab`, focus on internal `<a>`, axe scan, shadow-root composition)
- [x] VRT coverage in `gen2/packages/swc/components/menu-item-link/test/vrt/menu-item-link.vrt.ts` and `menu-item-link-custom-properties.vrt.ts` (sizes, icons/thumbnails, descriptions, `target="_blank"` `link-out`, `current`, `disabled`, hover/focus-visible, forced colors)

### Documentation

- [x] JSDoc on all public properties, slots, and CSS custom properties
- [x] Storybook stories in `gen2/packages/swc/components/menu-item-link/stories/menu-item-link.stories.ts` and docs in `gen2/packages/swc/components/menu-item-link/menu-item-link.mdx`
- [x] Update `gen2/packages/swc/components/menu/menu.mdx` with link items documentation
- [x] Update `gen2/packages/swc/components/menu/migration-guide.mdx` to document `<swc-menu-item-link>` migration from `<sp-menu-item href>`

### Review

- [x] Run conformance checks (`yarn lint`, `yarn build`, Vitest, Playwright a11y, Storybook tests)
- [x] Add changeset in `gen2/.changeset/`
- [x] Complete cross-model review before opening PR

---

## Blockers and open questions

### Design

| ID | Question | Blocking? | Owner | Status |
| --- | --- | --- | --- | --- |
| Q1 | Should `swc-menu-item-link` automatically render `<swc-ui-icon icon="link-out" aria-hidden="true">` in the trailing `decorator` area when `target="_blank"`, with a `hideLinkOutIcon` (`hide-link-out-icon`) boolean opt-out (matching React Spectrum S2)? **Recommendation:** Yes. | Yes (visual API) | Engineering / Design | Resolved |

### Architecture and behavior

| ID | Question | Blocking? | Owner | Status |
| --- | --- | --- | --- | --- |
| Q2 | Should `swc-menu-item-link` expose a boolean `current` property (`current` attribute) that sets `aria-current="page"` on the internal `<a>` (per `component-accessibility-specification.md`)? **Recommendation:** Yes. | Yes (public API) | Engineering | Resolved |
| Q3 | Should the native anchor attribute surface include `href`, `target`, `rel`, `download`, `referrerPolicy` (`referrerpolicy`), `hreflang`, and `ping`, omitting `href` from `<a>` while `disabled` is true? **Recommendation:** Yes. | Yes (public API) | Engineering | Resolved |
| Q4 | Should `MenuItemLinkBase` extend `SizedMixin(SpectrumElement)` directly (sibling of `MenuItemBase`, with `delegatesFocus: true` and `focusElement` getter) rather than subclassing `MenuItemBase`, since `role="menuitem"`, `aria-disabled`, naming, and focus all live on the internal `<a>` instead of the host? **Recommendation:** Yes. | Yes (architecture) | Engineering | Resolved |

### Scope and prerequisites

| ID | Question | Blocking? | Owner | Status |
| --- | --- | --- | --- | --- |
| Q5 | Live Jira verification for the `menu-item-link` ticket number, parent Epic (provisional `SWC-1980`), and open gen1 Menu issues (`adobe-builder-gateway` MCP timed out during drafting). | No (non-blocking for implementation) | Engineering | Open |

---

## Decision log

| ID | Decision & rationale |
| --- | --- |
| Q17 / B2 (from `menu/migration-plan.md`) | `swc-menu-item-link` is a separate navigation component; `swc-menu-item` never carries `href` or renders an anchor. |
| Q19 (from `menu/migration-plan.md`) | `role="menuitem"` and actual DOM focus live on the real `<a>` element, with no competing host role, no extra host tab stop, and no host-to-anchor proxy click. |
| Q1 | Automatically render `<swc-ui-icon icon="link-out">` inside a decorative `aria-hidden="true"` wrapper in the `decorator` grid area when `target="_blank"`, with `hideLinkOutIcon` (`hide-link-out-icon`) to opt out (matches React Spectrum S2). |
| Q2 | Expose boolean `current` (`current` attribute) that maps to `aria-current="page"` on the internal `<a>` (never `aria-checked`/`aria-selected`). |
| Q3 | Forward `href`, `target`, `rel`, `download`, `referrerPolicy` (`referrerpolicy`), `hreflang`, and `ping` to the internal `<a>`, omitting `href` while `disabled` is true so disabled rows cannot navigate via any input or browser link affordance. |
| Q4 | Implement `MenuItemLinkBase` as a sibling of `MenuItemBase` extending `SizedMixin(SpectrumElement)` with `delegatesFocus: true` and `focusElement`, rather than subclassing `MenuItemBase`, because `role="menuitem"`, `aria-disabled`, naming, and focus live on the internal `<a>`. |

---

## References

- [Menu item link component accessibility specification](./component-accessibility-specification.md)
- [Menu migration plan](../menu/migration-plan.md)
- [Menu item migration plan](../menu-item/migration-plan.md)
- [React Spectrum S2 Menu — Links](https://react-spectrum.adobe.com/Menu#links)
- [WAI-ARIA APG: Navigation menu button example](https://www.w3.org/WAI/ARIA/apg/patterns/menu-button/examples/menu-button-links/)
- [1st-gen `MenuItem.ts`](../../../../1st-gen/packages/menu/src/MenuItem.ts)
- [1st-gen `like-anchor.ts`](../../../../1st-gen/tools/shared/src/like-anchor.ts)
- [gen2 `Menu.base.ts`](../../../../gen2/packages/core/components/menu/Menu.base.ts)
- [gen2 `MenuItem.base.ts`](../../../../gen2/packages/core/components/menu-item/MenuItem.base.ts)
- [gen2 `menu-item.css`](../../../../gen2/packages/swc/components/menu-item/menu-item.css)
- [gen2 `LinkOut.ts` UI icon](../../../../gen2/packages/swc/components/ui-icons/icon-set/LinkOut.ts)
