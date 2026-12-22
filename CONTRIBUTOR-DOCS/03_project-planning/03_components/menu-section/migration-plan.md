<!-- Generated breadcrumbs - DO NOT EDIT -->

[CONTRIBUTOR-DOCS](../../../README.md) / [Project planning](../../README.md) / [Components](../README.md) / Menu Section / Menu section migration plan

<!-- Document title (editable) -->

# Menu section migration plan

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
- [Decision log](#decision-log)
- [References](#references)

</details>

<!-- Document content (editable) -->

> **Epic [SWC-2660](https://jira.corp.adobe.com/browse/SWC-2660)** · Child stories [SWC-2661](https://jira.corp.adobe.com/browse/SWC-2661) through [SWC-2667](https://jira.corp.adobe.com/browse/SWC-2667). Co-located in `gen2/packages/core/components/menu/` and `gen2/packages/swc/components/menu/`.

---

## TL;DR

- **Renamed from `sp-menu-group` to `swc-menu-section`.** Aligns with React Spectrum S2's `MenuSection` and Spectrum 2 Figma's "Menu section header" / "Menu section description" terminology. Confirmed in planning (Q1).
- **Plain `role="group"` primitive — does NOT extend `MenuBase`.** 1st-gen `MenuGroup extends Menu` inherited the full menu, selection, and roving-tabindex machinery and overrode `ownRole` and `controlsRovingTabindex`. In gen2, `MenuSectionBase` extends `SizedMixin(SpectrumElement, { validSizes: MENU_VALID_SIZES })` directly, carrying zero menu-overlay, roving-tabindex, or selection-engine state (Q2).
- **Supports optional `label` and `description` slots plus headerless `aria-label` sections.** Replaces 1st-gen's `header` slot with `label` (matching `swc-menu-item` and the [component accessibility specification](../menu-group/component-accessibility-specification.md)) and adds `description` to match Spectrum 2 Figma and React Spectrum S2. Sections without a visible `label` slot must provide `aria-label` or `aria-labelledby`, enforced with a dev-mode warning.
- **Enables mixed item types across sections in one `<swc-menu>`.** Updating `MenuBase` to collect `:scope > swc-menu-section > <item>`, propagate `size` through `<swc-menu-section>` to its rows, refresh roving focus on nested slot changes, and scope mixed-type dev warnings per container lets a single menu combine command rows (`swc-menu-item`) in one section with checkable rows (`swc-menu-item-checkbox`) in another.
- **Separators stay siblings at the `<swc-menu>` level.** `<swc-menu-separator>` is not valid inside `<swc-menu-section>`, and nested `<swc-menu-section>` elements are rejected by dev-mode slot validation.

### Most blocking open questions

None. Q1–Q4 are resolved in the [Decision log](#decision-log).

---

## 1st-gen API surface

**Source:** [`1st-gen/packages/menu/src/MenuGroup.ts`](../../../../1st-gen/packages/menu/src/MenuGroup.ts) and [`1st-gen/packages/menu/src/menu-group.css`](../../../../1st-gen/packages/menu/src/menu-group.css)
**Version:** `@spectrum-web-components/menu@1.12.6`
**Custom element tag:** `sp-menu-group`

### Properties / attributes

`MenuGroup` declares no public properties of its own, but inherits the entire `Menu` property surface (`selects`, `selected`, `value`, `valueSeparator`, `label`, `ignore`, `isSubmenu`, `size`) because it extends `Menu`.

### Methods

`MenuGroup` overrides `ownRole` (returning `'group'`) and `controlsRovingTabindex` (returning `false`), and adds protected `updateLabel()` to assign a generated `id` to the first `[slot="header"]` node and wire `aria-labelledby` on the host.

### Events

Inherits `change` from `Menu` when `selects` is set on the group.

### Slots

| Slot | Content | Notes |
| ---- | ------- | ----- |
| `header` | Section headline | Renamed to `label` in gen2. |
| default | `sp-menu-item` rows (and nested `sp-menu-group` in 1st-gen) | Restricted to `MENU_ITEM_TAGS` in gen2; no nested sections or separators. |

### CSS custom properties

1st-gen `menu-group.css` imports `spectrum-menu-sectionHeading.css`, exposing `--mod-menu-section-header-*` and `--mod-menu-item-*` properties. This modifier surface is replaced by `--swc-menu-section-*` custom properties in gen2.

### Shadow DOM output (rendered HTML)

```html
<sp-menu-group role="group" aria-labelledby="sp-menu-group-label-1234">
  #shadow-root
  <span class="header">
    <slot name="header"></slot>
  </span>
  <slot></slot>
</sp-menu-group>
```

---

## Dependencies

| Package | Version | Role |
| ------- | ------- | ---- |
| `@adobe/spectrum-wc-core` (`components/menu`) | workspace (`2.0.0-beta.8`) | `MenuBase`, `MENU_VALID_SIZES`, `MENU_ITEM_TAGS`, `MENU_ALLOWED_CHILDREN` |
| `@adobe/spectrum-wc` (`components/menu`) | workspace (`2.0.0-beta.8`) | `Menu`, `MenuItem`, `MenuItemCheckbox`, `menu.css` (`--swc-menu-item-padding-inline`) |
| `SlotAttributePropagationController` | workspace (`2.0.0-beta.8`) | Propagates `size` from `swc-menu` → `swc-menu-section` → slotted menu item rows |
| `SlotPresenceController` | workspace (`2.0.0-beta.8`) | Tracks `[slot="label"]` and `[slot="description"]` to hide empty header regions |
| `FocusgroupNavigationController` | workspace (`2.0.0-beta.8`) | Owned by `MenuBase`; navigates across section boundaries without any controller on `swc-menu-section` |

---

## Open gen1 issues

| Jira | Type | Status (snapshot) | Summary |
| ---- | ---- | ----------------- | ------- |
| [SWC-266](https://jira.corp.adobe.com/browse/SWC-266) | Story | To Do | `[Feat]: Support validation of Picker value without rendered child items` |
| [SWC-781](https://jira.corp.adobe.com/browse/SWC-781) | Bug | To Do | `[Bug]: Submenu flashes and is hard to interact with on iPad` |
| [SWC-856](https://jira.corp.adobe.com/browse/SWC-856) | Bug | To Do | `chore: fix linting warnings` |
| [SWC-1080](https://jira.corp.adobe.com/browse/SWC-1080) | Bug | To Do | `[Bug]: Scroll-jumping behavior in picker menus on hover #5551` |
| [SWC-1085](https://jira.corp.adobe.com/browse/SWC-1085) | Bug | To Do | `[Bug]: sp-menu is scrolling automatically when the cursor is placed at the bottom of the list #5618` |
| [SWC-1090](https://jira.corp.adobe.com/browse/SWC-1090) | Bug | To Do | `[Bug]: keyboard navigation in scrollable picker menu is interrupted by mouse hover #5693` |
| [SWC-1223](https://jira.corp.adobe.com/browse/SWC-1223) | Story | To Do | `docs(Menu): Create migration documentation` |
| [SWC-1231](https://jira.corp.adobe.com/browse/SWC-1231) | Story | To Do | `[Feat]: Add vertical expansion for nested submenus` |
| [SWC-1386](https://jira.corp.adobe.com/browse/SWC-1386) | Story | To Do | `spike: summarize issues with menu, menuitem, etc` |
| [SWC-1517](https://jira.corp.adobe.com/browse/SWC-1517) | Bug | To Do | `[Bug]: Menu item with submenu has focus outline when hovered on Safari #5913` |
| [SWC-1941](https://jira.corp.adobe.com/browse/SWC-1941) | Bug | To Do | `[Bug]: Keyboard activation (Space/Enter) does not work for sp-menu-item inside overlay-trigger type="modal" + sp-popover` |
| [SWC-2407](https://jira.corp.adobe.com/browse/SWC-2407) | Bug | To Do | `[Bug]: sp-menu - when sp-menu-items are rendered in a lit elements shadow dom, the items are not accessible with the keyboard` |
| [SWC-2408](https://jira.corp.adobe.com/browse/SWC-2408) | Bug | To Do | `[Bug]: sp-menu used within an overlay-trigger breaks a11y and does not close via keyboard escape` |

---

## Migration sequencing and prerequisites

### Dependency-aware recommendation

- `swc-menu`, `swc-menu-item`, `swc-menu-separator`, and `swc-menu-item-checkbox` (PR #7025) are already in place on this stacked branch.
- `swc-menu-section` co-locates in `gen2/packages/core/components/menu/` and `gen2/packages/swc/components/menu/` and is exported from `@adobe/spectrum-wc/menu` alongside `Menu`, `MenuItem`, and `MenuItemCheckbox`.
- No new shared controller, mixin, or `_lit-styles/` fragment is required; `SlotAttributePropagationController` and `SlotPresenceController` cover all section behaviors.

### Related components and ordering notes

- **`swc-menu-item-link` (PR #7026)** and **`swc-menu-item-radio`**: once merged, adding their tag names to `MENU_ITEM_TAGS` in `Menu.types.ts` automatically makes them valid inside `<swc-menu-section>` with size propagation, roving focus, and per-section mixed-type validation.
- **`swc-menu-separator`**: remains a direct child of `<swc-menu>` placed between `<swc-menu-section>` elements, never inside a section.

---

## Changes overview

### Must ship — breaking or a11y-required

| ID | Change | Rationale | Source |
| -- | ------ | --------- | ------ |
| B1 | Rename `<sp-menu-group>` (`MenuGroup`) to `<swc-menu-section>` (`MenuSection` / `MenuSectionBase`). | Aligns with React Spectrum S2 `MenuSection` and Spectrum 2 Figma. | React Spectrum S2 `Menu.tsx`; Figma `S2 / Web`; user confirmation |
| B2 | Stop extending `MenuBase`; drop `selects`, `selected`, `value`, `valueSeparator`, `ignore`, and `isSubmenu`. | `swc-menu-section` is a `role="group"` labeling/grouping primitive. Selection is element-driven (`swc-menu-item-checkbox`, future `swc-menu-item-radio`). | Menu migration plan; [a11y spec](../menu-group/component-accessibility-specification.md) |
| B3 | Rename `header` slot to `label` and add optional `description` slot. | Matches `swc-menu-item` slots, [a11y spec](../menu-group/component-accessibility-specification.md), React Spectrum S2, and Spectrum 2 Figma. | [a11y spec](../menu-group/component-accessibility-specification.md); Figma `S2 / Web` |
| B4 | Disallow nested `<swc-menu-section>` and `<swc-menu-separator>` inside a section's default slot (dev-mode warning). | Keeps the menu list flat under `role="menu"` and avoids nested groups. | [a11y spec](../menu-group/component-accessibility-specification.md) |
| B5 | Require an accessible name on every `<swc-menu-section>` (`label` slot, `aria-label`, or `aria-labelledby`), warning in dev mode when unnamed. | Matches WCAG 4.1.2 / 1.3.1 and React Spectrum S2 ("Sections without a header must have an `aria-label`"). | [a11y spec](../menu-group/component-accessibility-specification.md); React Spectrum S2 docs |

### Additive — ships when ready, zero breakage for consumers already on gen2

| ID | Change | Notes |
| -- | ------ | ----- |
| A1 | `swc-menu-item-radio` and `swc-menu-item-link` inside sections | Automatically supported once their tags join `MENU_ITEM_TAGS`. |
| A2 | Submenu sections (`swc-menu-item` submenu list) | When submenus ship, each submenu list can host its own `<swc-menu-section>` children. |

---

## gen2 API decisions

### Public API

- **Element:** `<swc-menu-section>` (`MenuSection` extending `MenuSectionBase`)
- **Attributes / Properties:**
  - `size`: `'s' | 'm' | 'l' | 'xl'` (default `'m'`, reflected). Normally propagated from the owning `<swc-menu>`, then propagated down to slotted menu item rows.
- **Slots:**
  - `label`: optional section heading text; names the `role="group"` host via `ElementInternals.ariaLabelledByElements`.
  - `description`: optional supporting text below the heading; describes the `role="group"` host via `ElementInternals.ariaDescribedByElements`.
  - default: menu item rows (`MENU_ITEM_TAGS`: `swc-menu-item`, `swc-menu-item-checkbox`).
- **Events:** none (non-interactive structural element).
- **CSS custom properties:**
  - `--swc-menu-section-header-min-block-size`
  - `--swc-menu-section-header-padding-block`
  - `--swc-menu-section-header-padding-inline` (falls back to `--swc-menu-item-padding-inline`, then `token("base-padding-horizontal-medium")`)
  - `--swc-menu-section-label-color`
  - `--swc-menu-section-label-font-size`
  - `--swc-menu-section-label-font-weight`
  - `--swc-menu-section-label-line-height`
  - `--swc-menu-section-text-gap`
  - `--swc-menu-section-description-color`
  - `--swc-menu-section-description-font-size`
  - `--swc-menu-section-description-line-height`

### Behavioral semantics

- **Roving focus & keyboard navigation:** owned entirely by `<swc-menu>` (`FocusgroupNavigationController`). `MenuBase.getMenuItems()` collects direct items and direct children of `:scope > swc-menu-section` in DOM order, so ArrowUp/ArrowDown/Home/End, typeahead, pointer focus, and initial open focus traverse seamlessly across sections without stopping on section headers.
- **Dynamic slot updates:** `MenuSectionBase.handleDefaultSlotChange` propagates `size`, validates allowed children and per-section mixed item types, and dispatches an internal bubbling `swc-menu-section-slotchange` `Event` so `MenuBase` refreshes `FocusgroupNavigationController`.
- **Mixed item types:** `<swc-menu>` warns when different item tags are mixed as direct children of `<swc-menu>`, and `<swc-menu-section>` warns when different item tags are mixed inside the same section. Placing `swc-menu-item` rows in one `<swc-menu-section>` and `swc-menu-item-checkbox` rows in another `<swc-menu-section>` emits zero warnings.

### Accessibility semantics notes (gen2)

- Host sets `role="group"` in `connectedCallback()`.
- Shadow DOM wraps `<slot name="label">` and `<slot name="description">` in `role="presentation"` containers inside `.swc-MenuSection-header` (hidden when both slots are empty).
- `ElementInternals.ariaLabelledByElements` and `ariaDescribedByElements` point directly at assigned `label` and `description` elements without mutating consumer `id`s; native host `aria-label` and `aria-labelledby` work directly for headerless sections.
- Neither the section host nor its header is focusable.

---

## Architecture: core vs SWC split

- **`gen2/packages/core/components/menu/MenuSection.base.ts`**: `MenuSectionBase` (extends `SizedMixin(SpectrumElement, { validSizes: MENU_VALID_SIZES })`) — `role="group"`, `ElementInternals` naming/description wiring, `SlotAttributePropagationController` for child row `size`, dev-mode child/mixed-type/accessible-name validation, and `swc-menu-section-slotchange` notification.
- **`gen2/packages/core/components/menu/Menu.types.ts` & `Menu.base.ts`**: adds `MENU_SECTION_TAG = 'swc-menu-section'`, includes it in `MENU_ALLOWED_CHILDREN` and `_sizePropagation`, updates `getMenuItems()` to traverse `:scope > swc-menu-section > <item>`, scopes direct mixed-type warning to direct items, and refreshes `focusNavigation` on `swc-menu-section-slotchange`.
- **`gen2/packages/swc/components/menu/MenuSection.ts`, `menu-section.css`, `swc-menu-section.ts`**: shadow template, `SlotPresenceController` for conditional header/description visibility, S2 tokens, and custom element registration.

---

## Migration checklist

### Preparation (this ticket)

- [x] Reviewed 1st-gen `MenuGroup.ts`, `menu-group.css`, `menu-group.test.ts`, React Spectrum S2 `Menu.tsx`, Figma `S2 / Web` (`node-id=10095-400`), and `menu-group/component-accessibility-specification.md`.
- [x] Confirmed naming (`swc-menu-section`) and architecture (does not extend `MenuBase`).
- [x] Checked Jira `SWC-2660` (`SWC-2661`–`SWC-2667`) and open gen1 Menu issues.

### Setup

- [x] Add `MenuSection.base.ts`, `MenuSection.ts`, `menu-section.css`, `swc-menu-section.ts`, and barrel exports.

### API

- [x] Implement `MenuSectionBase` and `MenuBase` integration (`MENU_ALLOWED_CHILDREN`, `getMenuItems()`, `size` propagation, mixed-type validation, dynamic slot refresh).

### Styling

- [x] Author `menu-section.css` with Spectrum 2 tokens, `s`/`m`/`l`/`xl` sizes, `--swc-menu-section-*` custom properties, and `forced-colors` support.

### Accessibility

- [x] Wire host `role="group"`, `role="presentation"` header wrappers, `ElementInternals` label/description references, headerless `aria-label` support, and dev-mode unnamed-section warning.

### Testing

- [x] Add unit tests (`menu-section.test.ts`), Playwright a11y tests (`menu-section.a11y.spec.ts`), and VRT + custom-properties VRT stories (`menu-section.vrt.ts`, `menu-section-custom-properties.vrt.ts`).

### Documentation

- [x] Update `menu.mdx`, `migration-guide.mdx`, and `menu.stories.ts` with sections and mixed-section examples.

### Review

- [x] Run conformance, build, lint, tests, cross-model review, changeset, and open PR as `rubencarvalho`.

---

## Blockers and open questions

No unresolved blockers.

---

## Decision log

| ID | Decision | Rationale |
| -- | -------- | --------- |
| Q1 | Name the gen2 element `<swc-menu-section>` (`MenuSection` / `MenuSectionBase`). | Matches React Spectrum S2 `MenuSection` and Spectrum 2 Figma; explicitly confirmed by `@rubencarvalho`. |
| Q2 | `MenuSectionBase` extends `SizedMixin(SpectrumElement)` directly, not `MenuBase`. | Avoids carrying 1st-gen's menu/selection/roving-tabindex inheritance onto a structural `role="group"` container. |
| Q3 | Stack on PR #7025 (`swc-menu-item-checkbox`) to ship live mixed-section support and validation. | Explicitly confirmed by `@rubencarvalho`; exercises command + checkbox sections together in stories and tests. |
| Q4 | Put `role="group"` on the host with `ElementInternals` (`ariaLabelledByElements`/`ariaDescribedByElements`) and `role="presentation"` wrappers in shadow DOM. | Matches `MenuItemBase` and `MenuSeparatorBase`, avoids mutating consumer `id`s, and allows native `aria-label`/`aria-labelledby` on headerless `<swc-menu-section>` elements. |

---

## References

- [Epic SWC-2660](https://jira.corp.adobe.com/browse/SWC-2660)
- [Menu group component accessibility specification](../menu-group/component-accessibility-specification.md)
- [Menu migration plan](../menu/migration-plan.md)
- [1st-gen `MenuGroup.ts`](../../../../1st-gen/packages/menu/src/MenuGroup.ts)
- [React Spectrum S2 `Menu.tsx`](https://github.com/adobe/react-spectrum/blob/main/packages/%40react-spectrum/s2/src/Menu.tsx)
- [S2 / Web Figma — Menu](https://www.figma.com/design/xHBWBBIe2eo5vwoCeNrC4Q/S2---Web?node-id=10095-400&m=dev)
