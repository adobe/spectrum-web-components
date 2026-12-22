<!-- Generated breadcrumbs - DO NOT EDIT -->

[CONTRIBUTOR-DOCS](../../../README.md) / [Project planning](../../README.md) / [Components](../README.md) / Toast / Toast migration plan

<!-- Document title (editable) -->

# Toast migration plan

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

## TL;DR

- Toast is the individual notification element: one host, one message slot, one optional action, and a close button. It is designed to be used with `swc-toast-region`. Standalone use is not an intended supported configuration (Q15). The container and its queue manage placement, stacking, focus behavior, and timing.
- Toast ships alongside a first-party `swc-toast-region` and `ToastQueue` export in this migration (Q6, Q13). The initial container renders only the front toast and implements queue operations, placement, timing, actions, and focus return when the queue empties. The visual stack and expanded view follow separately; Q8 (repositioning animation) and Q16 (expanded-view interactions) do not block the initial container. See [Migration sequencing and prerequisites](#migration-sequencing-and-prerequisites).
- 1st-gen defines 5 variant values (`negative`, `positive`, `info`, `error`, `warning`); `error` and `warning` are already deprecated aliases of `negative` in 1st-gen and do not carry forward. gen2 has 4 variants: `neutral`, `info`, `positive`, `negative`.
- Q1 through Q18 are resolved; see the [Decision log](#decision-log). Q8 was revised in the expanded view and motion work: motion uses CSS transitions and script animations, not View Transitions.

### Most blocking open questions

- **Stack geometry check** (action item, not blocking): the collapsed stack's depth values (perspective 80px, origin 55px, 0.75rem of depth per layer, opacity 0 from the third layer) come from RSP S2's `Toast.tsx`. They were compared with the deprecated S2 / Web Toast guidelines ("Multiple toast usage guidelines"). Matches: up to three toasts show in the default state, and layers are fully opaque and take each toast's variant color. Differences, from the guideline's static illustration: its layers are about 0.9 and 0.81 of the front toast's width and peek 8px and 16px, while the implementation renders about 0.88 and 0.79 and peeks 6.4px and 11.4px. Design should confirm whether the small differences matter or whether the values should be tuned to the illustration. The guidelines also describe a hover animation on the stack, which belongs to the expanded view and motion work. Tokens match: layer colors resolve to the same values as Figma's variant backgrounds (`#3b63fb`, `#05834e`, `#d73220` in light mode), and `--swc-drop-shadow-elevated` equals Figma's "Drop shadow/elevated". The guidelines show that elevated shadow on every stacked toast, while the single toast in the main S2 file has none. So the layers and the front toast get the shadow only while stacked (`.swc-ToastRegion--stacked`), and a lone toast keeps its approved look. Design should confirm that, and whether dark mode and neutral layers look right, since the Figma frame shows only light mode and no neutral toast.

---

## 1st-gen API surface

**Source:** [`1st-gen/packages/toast/src/Toast.ts`](../../../../1st-gen/packages/toast/src/Toast.ts)
**Version:** `@spectrum-web-components/toast@1.12.3`
**Custom element tag:** `sp-toast`

### Properties / attributes

| Property | Type | Default | Attribute | Notes |
| -------- | ---- | ------- | --------- | ----- |
| `open` | `boolean` | `false` | `open` (reflect) | Visibility |
| `timeout` | `number \| null` | `null` | `timeout` | Auto-dismiss delay in ms. Setter floors any value `> 0` to `6000`; `null`/`0`/negative disables auto-dismiss |
| `variant` | `ToastVariants` | `''` | `variant` | `'negative' \| 'positive' \| 'info' \| 'error' \| 'warning' \| ''`. `error`/`warning` deprecated, alias `negative`. Invalid values strip the attribute |
| `iconLabel` | `string \| undefined` | `undefined` | `icon-label` | Override for the variant icon label; omitted uses the variant default, empty renders the icon decorative |

### Methods

| Method | Signature | Notes |
| ------ | --------- | ----- |
| `close` | `close(): void` | Sets `open = false` directly, no event |

### Events

| Event | Dispatched when | Notes |
| ----- | --------------- | ----- |
| `close` | Close button clicked or timeout elapses | `composed`, `bubbles`, `cancelable`. If not cancelled, `close()` runs internally |

### Slots

| Slot | Content | Notes |
| ---- | ------- | ----- |
| default | Toast message text | |
| `action` | Optional action button (light DOM) | Max one, per design |

### CSS custom properties

No dedicated rendering-and-styling analysis doc exists for Toast (out of scope this cycle); this is pulled directly from `1st-gen/packages/toast/src/toast.css`.

1st-gen exposes roughly two dozen `--mod-toast-*` passthrough properties over spectrum-css tokens:

- **Sizing:** `max-inline-size`, `block-size`, `border-width`, `corner-radius`
- **Typography:** `font-size`, `font-weight`, `line-height` (plus a separate CJK `line-height` variant)
- **Color:** `background-color-default`, per-variant background colors (`negative`, `informative`, `positive`), `text-and-icon-color`, `divider-color`
- **Spacing:** ~9 tokens positioning the icon, text, action button, divider, and close button relative to each other and the toast edges

This full modifier surface will not be carried forward to gen2.

### Shadow DOM output (rendered HTML)

```html
<sp-toast variant="info" open>
  <sp-icon-info label="Information" class="type"></sp-icon-info>
  <div class="body" role="alert">
    <div class="content"><slot></slot></div>
    <slot name="action"></slot>
  </div>
  <div class="buttons">
    <sp-close-button label="Close" static-color="white"></sp-close-button>
  </div>
</sp-toast>
```

---

## Dependencies

| Package | Version | Role |
| ------- | ------- | ---- |
| `@spectrum-web-components/base` | 1.12.3 | Lit base class |
| `@spectrum-web-components/button` | 1.12.3 | `sp-close-button` |
| `@spectrum-web-components/icon` | 1.12.3 | Declared in `package.json` but not directly imported anywhere in the toast package; likely a transitive requirement of `icons-workflow` |
| `@spectrum-web-components/icons-workflow` | 1.12.3 | `sp-icon-info`, `sp-icon-alert`, `sp-icon-checkmark-circle` |
| `@spectrum-web-components/shared` | 1.12.3 | `FocusVisiblePolyfillMixin` |
| `swc-popover`'s `modal` mode (native `<dialog>.showModal()`, `gen2/packages/core/components/popover/Popover.base.ts`) | already built | Used for the expanded view (Q16): native `<dialog>.showModal()` for a native focus trap, native background inert, and a native `::backdrop` scrim, in place of a hand-rolled focus-trap implementation. Paired below with `PageScrollLockController` and `dismissibleStack` for the same kind of blocking surface. |
| `PageScrollLockController` | already built | Reference-counted page-scroll lock for the expanded view, matching RSP S2's `useModalOverlay` ("prevent scroll... since we take over the whole screen"). Already used by `swc-popover`'s `modal` mode for the same kind of stacked blocking surface. See [`gen2/packages/core/controllers/page-scroll-lock-controller/`](../../../../gen2/packages/core/controllers/page-scroll-lock-controller/page-scroll-lock-controller.mdx). |
| `registerDismissible()` / `unregisterDismissible()` / `isTopDismissible()` (`dismissibleStack`, `gen2/packages/core/utils/dismissible-stack.ts`) | already built | Used with `<dialog>.showModal()` (Q16): coordinates `Escape`-to-collapse in the expanded view with other open top-layer surfaces (a popover or tooltip open at the same time), so only the topmost one closes. Without it, a background tooltip takes <kbd>Escape</kbd> and the expanded view stays open. Already shared by `swc-popover`'s `modal` mode and `swc-tooltip`. |
| `getActiveElement()` / `deepContains()` (`gen2/packages/core/utils/`) | already built | Shadow-DOM-aware focus tracking, needed to know which toast currently has focus and what was focused before the user entered the region (focus-management-on-close). Already used by `swc-popover`. |
| `focusableSelector` (`gen2/packages/core/utils/focusable-selectors.ts`) | already built | Not used. It was proposed to enumerate the expanded list's focusable elements for a focus trap, but `<dialog>.showModal()` traps focus natively (Q16). |
| `uniqueId()` (`gen2/packages/swc/utils/id.ts`) | already built | Generates the content-element ID the host's `aria-labelledby` references. Expected to be called by the container when it builds the message element (SWC-2567), not by Toast. |
| `warnIf()` / `validateEnum()` (`gen2/packages/core/utils/dev-validation.ts`) | already built | The established dev-mode warning framework; use for variant validation, the timeout-plus-action dev warning (Q2), and warning if more than one `swc-toast-region` connects at once (Q13), rather than a hand-rolled `console.warn`. |

None of the shared core resources above are sequenced dependencies; all are already built and available now.

---

## Open gen1 issues

| Jira | Type | Status (snapshot) | Summary | Notes |
| ---- | ---- | ----------------- | ------- | ----- |
| SWC-610 | Bug | To Do | Toast timeout minimum differs from design docs | See Q1 |

Already-fixed gen1 bugs whose behavior must not regress in gen2 (not listed as rows since they're Done/Closed, not open work; evidence is cross-referenced where it's already used elsewhere in this plan):

- SWC-281, SWC-280 (Done): screen-reader announcement on toast add, and icon alt-text override. Both already required; see [Accessibility](#accessibility).
- SWC-475 (Done), duplicate of SWC-213 ([GH #4587](https://github.com/adobe/spectrum-web-components/issues/4587)): long unbroken words overflow the toast bounds. Fix carried into the [Styling](#styling) checklist.
- SWC-603 (Closed, Won't fix), [GH #4931](https://github.com/adobe/spectrum-web-components/issues/4931): `error`/`warning`/`success` marked `// deprecated` in code but never formally documented. Confirms those variants were already stale in 1st-gen.

## Migration sequencing and prerequisites

### Dependency-aware recommendation

No external prerequisites. Toast has no dependents in-tree. It depends on `swc-close-button`, on `swc-button` for the action it renders (Q3), and on `swc-action-button` for Show all, Clear all, and Collapse. All three already exist in gen2 (`gen2/packages/swc/components/close-button/`, `gen2/packages/swc/components/button/`, `gen2/packages/swc/components/action-button/`). The countdown can't live inline in `Toast.base.ts`. Resolved Q12: it runs only while a toast is the front toast in the collapsed stack, it does not run while that toast is a peek layer, and promotion back to front starts a fresh timeout rather than restoring a saved remainder. The container is what knows which toast is front and whether the view is expanded (no auto-dismiss while expanded), so the countdown belongs to the queue construct, not the toast instance. Pause still preserves remaining time, but only while that same toast stays the collapsed front toast. Q5 places the countdown in a container-specific `ReactiveController` under `gen2/packages/core/components/toast/`, separate from `Toast.base.ts`; extraction to a shared controller waits for a second consumer. Toast retains the per-notification `timeout` configuration, not the running timer (Q13).

The single-toast skeleton can precede the container, but does not make standalone Toast a supported configuration (Q15). The initial container adds timeout/pause behavior (Q1/Q2/Q7/Q12), queue operations, actions, placement, the named region, and focus return when the queue empties. Q5, Q9, and Q13 are resolved, so this work need not wait for Q8 or Q16. Focus movement to the nearest remaining toast belongs to the later collapsed-stack work; collapse-to-region and expanded-view interactions belong to the expanded-view work.

### Related components and ordering notes

| Component | Relationship | Notes |
| --------- | ------------ | ----- |
| `swc-close-button` | Dependency, already migrated | `accessible-label` confirmed as the real gen2 attribute (verified in `button` family source) |
| `swc-button` | Dependency, already migrated | Toast renders the optional action as `swc-button`, not `swc-action-button` (Q3). Callers do not slot it in |
| `swc-action-button` | Dependency, already migrated | Show all, Clear all, and Collapse. Show all is quiet, `static-color="white"`, default size, with the accordion chevron. Clear all and Collapse are size `s` |
| Toast region / queue | In scope, ships alongside `swc-toast` | Q5, Q9, and Q13 settle the initial container and queue contract. The visual stack, expanded view, and cross-position animation follow separately; see note below. |

### User confirmation needed

Q5, Q9, and Q13 are agreed implementation decisions, recorded in the [Decision log](#decision-log). Q8 and Q16 were settled in the expanded view and motion work; no further confirmation is required to start the initial container.

**Container/queue delivery:** first build the container and queue with only the front toast rendered; waiting entries remain in queue data without elements. Include placement, countdown, actions, focus return when the queue empties, unit tests, a single-toast region ARIA snapshot, and stories for adding toasts and each placement. The collapsed-stack work adds decorative layers, depth styling, stacking direction, and focus movement to the nearest remaining toast. The expanded-view work adds Show all, the expanded list, and movement animation. Storybook docs, the consumer migration guide, and the full Toast test-suite review remain separate work. All remain part of the overall migration (Q6).

---

## Changes overview

> **Priority framing:**
>
> - **Must ship** items define the in-scope work required for this migration.
> - **Additive** items are deferred or out of scope for this migration; they will not cause consumer breakage when they do ship.
> - **Accessibility is non-negotiable** — all a11y requirements ship as part of this migration.
> - **Breaking changes** are assessed on merit — some must ship now to avoid a second, more disruptive migration later.

### Must ship — breaking or a11y-required

#### API and naming

| # | What changes | 1st-gen behavior | gen2 behavior | Consumer migration path |
| --- | ------------ | ---------------- | ---------------- | ----------------------- |
| B1 | `variant` set shrinks | `negative`, `positive`, `info`, `error`, `warning`, `''` | `neutral`, `info`, `positive`, `negative` | Replace `error`/`warning` with `negative` |
| B2 | `close()` behavior | Direct `open = false`, no signal | Requests cancelable closure through `swc-close`; `swc-toast-region` removes a rendered toast after `swc-after-close`, not merely when `close()` is called. An unrendered queue entry has no element or running timer (Q12); explicit closure or `clear()` removes it directly. Timeout dismissal happens only after promotion to front, once the fresh timeout elapses and the real element closes through `swc-after-close`. See [Architecture](#architecture-core-vs-swc-split) | None |
| B3 | Action API | Light-DOM `action` slot, caller-provided button | No caller-provided `action` slot. `actionLabel` renders one Toast-owned `swc-button`, not `swc-action-button`; activation dispatches `swc-toast-action`. The queue owns the callback and optional close-on-action behavior | Stop providing an `action` slot. Configure the action through the queue and set its label |

#### Styling and visuals

| # | What changes | 1st-gen behavior | gen2 behavior | Consumer migration path |
| --- | ------------ | ---------------- | ---------------- | ----------------------- |
| S1 | Adopt S2 tokens | S1 tokens | S2 tokens from `spectrum-css` `spectrum-two` | Visual update only |
| S2 | Peek-stack depth styling | None (no queue exists) | Stacked-card depth behind the front toast: positional offset behind the front toast, with only the two nearest layers rendered (RSP S2 renders every layer and sets `opacity: 0` from the third) | None (new functionality) |
| S3 | Expand/collapse layout | None (no queue exists) | Full-screen expanded-view layout with a dismissible scrim and a collapsed/expanded transition. Show all is a quiet `swc-action-button` with `static-color="white"` at the default size (`m`) and an accordion-style chevron, laid out via `gridTemplateAreas` alongside the toast action. Clear all and Collapse are `swc-action-button` at size `s` | None (new functionality) |

#### Accessibility and behavior

| # | What changes | 1st-gen behavior | gen2 behavior | Consumer migration path |
| --- | ------------ | ---------------- | ---------------- | ----------------------- |
| A1 | Host role | `role="alert"` on inner `.body` div only | Collapsed host: `role="alertdialog"` + `aria-modal="false"`. Expanded host: named `gridcell` in a row within the modal `alertdialog`'s grid. New arrivals keep the inner `role="alert"` + `aria-atomic="true"`; previously announced expanded cells do not | None |
| A2 | Host naming | None | `aria-labelledby` referencing the ID-bearing message wrapper created by the container in the default slot; no bare-text `aria-label` fallback (Q9) | Supply the message string through `ToastQueue.add()` |
| A3 | `aria-hidden` when closed | Not set (CSS only) | `aria-hidden="true"` on host when `open` is false | None |
| A4 | Timer pause | `focusin`/`focusout` only; restarts full timeout | Pause on `pointerenter` + `focusin` while the toast is the collapsed front toast; preserve remaining time only while it stays front; resume only when both clear. Region-wide pause (Q7) pauses that one running timer when pointer or focus is anywhere in the collapsed region. No auto-dismiss in the expanded view (Q12). Mouseout must not resume a timer for any toast that is not the collapsed front toast | None |
| A5 | Timeout minimum | 6000ms | 6000ms (Q1) | None |
| A6 | Action + auto-dismiss | Unguarded | Hard-disabled when the queue configures an action with `actionLabel` and `onAction`; paired with a `warnIf()` dev warning (Q2) | None |
| A7 | Close button label | `label="Close"` | `accessible-label` on `swc-close-button`, default "Close", overridable through `close-label` on `swc-toast` and `closeLabel` on queue entries (SWC-2567 review) | Added override for localization |

#### Container and queue

| # | What changes | 1st-gen behavior | gen2 behavior | Consumer migration path |
| --- | ------------ | ---------------- | ---------------- | ----------------------- |
| C1 | First-party toast region/queue | None (new functionality) | `swc-toast-region` and the shared `ToastQueue.add()`/`close()`/`clear()` export ship alongside `swc-toast`; see Q5, Q6, Q9, and Q13 in the [Decision log](#decision-log) | Place one container per app view and submit message strings through `ToastQueue.add()` |

### Additive — ships when ready, zero breakage for consumers already on gen2

| # | What is added | Notes |
| --- | ------------- | ----- |
| P1 | `--swc-*` custom properties | None in the initial set; add a property only once a concrete override need surfaces, see [CSS custom properties (gen2)](#css-custom-properties-gen2) |
| P3 | `ToastQueue.snapshot()` | Returns the serializable parts of the entries. `ToastQueue.entries` is already public, and `toast-region.mdx` shows how to save from it |
| P4 | `restored` (or no-animation) queue option | Not needed (SWC-2654). Only the front toast is a real element while collapsed, and `addAll()` adds a restored backlog in one queue change, so a restore plays one enter transition, not one per toast. The layers behind the front toast fade in as one stack. Revisit only if a consumer restores toasts one at a time with `add()` and an `await` between calls |
| P5 | Announcing a restored backlog once | Announce through the region's count label instead of one alert per toast. Needs an accessibility decision, see Q10 and Q11 |

---

## gen2 API decisions

Derived from the 1st-gen implementation, the component accessibility specification, the Figma `S2 / Web` Toast frame, and React Spectrum S2 (`@react-spectrum/s2/src/Toast.tsx`, `react-aria/src/toast/useToast.ts`). Confirmed items are marked; open items are tracked in [Blockers and open questions](#blockers-and-open-questions).

- **Confirmed**: directly supported by source material
- **Inferred**: recommended based on multiple signals, but not explicitly specified in one authoritative source
- **Open question**: unresolved and needs review or more input

### Public API

#### Properties / attributes (gen2)

| Property | Type | Default | Attribute | Notes |
| -------- | ---- | ------- | --------- | ----- |
| `open` | `boolean` | `false` | `open` (reflect) | **Confirmed.** |
| `variant` | `'neutral' \| 'info' \| 'positive' \| 'negative'` | `'neutral'` | `variant` (reflect) | **Confirmed.** Figma and RSP S2 both show 4 variants; 1st-gen's `error`/`warning` are deprecated aliases of `negative`, not carried forward |
| `timeout` | `number \| null` | `null` | `timeout` (reflect) | **Confirmed.** Positive values have a 6000ms minimum; longer values remain valid. `null`/`0`/negative disables auto-dismiss, matching 1st-gen (Q1). The queue call supplies the value, the container applies it to Toast, and the countdown controller reads it as configuration; Toast does not own a running timer (Q13). Has no effect when the queue configures an action with `actionLabel` and `onAction` (Q2). The countdown runs only while that toast is the collapsed front toast, not in the expanded view (Q12). Standalone use without `swc-toast-region` is not an intended supported configuration (Q15) |
| `icon-label` | `string \| undefined` | `undefined` | `icon-label` | Carried forward. Default per-variant labels added after review (SWC-2567): omitted uses the default, empty is decorative |
| `actionLabel` | `string \| undefined` | `undefined` | `action-label` | **Confirmed (Q3).** Renders the optional action button when provided |

**Action (Q3).** One optional action, configured with `actionLabel`. There is no caller-provided `action` slot or Toast-level `onAction` property. Toast renders its own `swc-button` and dispatches the bubbling, composed `swc-toast-action` event when it is activated. The queue listens for that event, invokes its configured `onAction` callback, and closes the toast only when `shouldCloseOnAction` is true; that option defaults to `false`. Supply these options through `ToastQueue.add()` (Q13). See [Visual matrix (gen2)](#visual-matrix-gen2).

#### Visual matrix (gen2)

| Variant | Figma label | Icon |
| ------- | ----------- | ---- |
| `neutral` (default) | Neutral | None |
| `info` | Informative | `InfoCircle` |
| `positive` | Positive | `CheckmarkCircle` |
| `negative` | Negative | `AlertTriangle` |

Icons confirmed against Figma. Source from the public `@adobe/spectrum-wc-icons` workflow-icon package (`Icon_InfoCircle()`, `Icon_CheckmarkCircle()`, `Icon_AlertTriangle()`, or the `<swc-icon-*>` elements), not the internal lean icon set in `gen2/packages/swc/components/icon/elements/`. Render the icon decorative and Toast's `icon-label` as visually hidden status-label text right after it in the live region, because Chrome and Edge with VoiceOver read a labeled image twice there (Q11). Lead the host's accessible name with that status label by naming the host through `ElementInternals.ariaLabelledByElements = [status label, message]`, so the variant is read when focus lands on the toast (the live-region label is only read on announcement). The host `aria-labelledby` attribute stays the fallback for a plain message name. Semantic variants have default English labels ("Information", "Success", "Error"), resolved at render time and not written to the property or reflected, so a default is distinguishable from an override. Omitted uses the default, a nonempty `icon-label` overrides it (for localization), and an empty `icon-label` renders the icon decorative. `neutral` has no icon, so `icon-label` is ignored. The defaults are not yet localized (`@todo` for `LanguageResolutionController`).

Action button (when present): Toast renders one `swc-button`, not `swc-action-button`, styled as secondary, outline, `static-color="white"`. Callers do not slot this button in (Q3). Icons on the action are disallowed so they do not compete with the Toast UI. Confirmed by Figma playground and RSP S2 (`variant="secondary" fillStyle="outline" staticColor="white"`).

#### Slots (gen2)

| Slot | Content | Notes |
| ---- | ------- | ----- |
| default | Container-created message element | **Confirmed (Q9).** The container puts the consumer's message string into a light-DOM wrapper with an ID generated by `uniqueId()`. Toast references that ID with `aria-labelledby`. A named slot is unnecessary; bare-text markup without a wrapper is not supported, and the `aria-label` fallback is removed. |

No `action` slot. The optional action is configured through the constrained API in [Properties / attributes (gen2)](#properties--attributes-gen2), not provided as slotted content (Q3).

#### CSS custom properties (gen2)

No `--mod-*` properties will be exposed. New `--swc-*` component-level properties may be introduced where needed — these are additive and not breaking. See [Component Custom Property Exposure](../../../../CONTRIBUTOR-DOCS/02_style-guide/01_css/02_custom-properties.md#component-custom-property-exposure) for what to expose and how.

No properties are exposed in the initial set. Add a `--swc-toast-*` property only once implementation surfaces a concrete override need, per [Deciding What to Expose](../../../../CONTRIBUTOR-DOCS/02_style-guide/01_css/02_custom-properties.md#deciding-what-to-expose) above. Height in particular is composed from padding, font-size, and line-height rather than exposed as its own property, matching Design's direction away from explicit height controls.

**Excluded:**

- Background color, text color, icon color, per the style guide's exclusions. Toast's text/icon color is fixed white against a saturated variant background (the same contrast-intent exclusion as static-color components), and background color is set per semantic variant, not consumer-overridable per the badge/status-light precedent for semantic (non-decorative) variant colors.
- `max-inline-size`. A single constant value regardless of variant, same as `swc-tooltip`/`swc-popover` (also not exposed). The host is directly stylable from outside (`swc-toast { max-inline-size: 400px; }`), no custom property needed.

#### Container API (gen2)

**Confirmed (Q13):** a new custom element, `swc-toast-region`, that the consumer places once per app view. It owns the region/list/peek-stack/expanded-view rendering (see [Architecture](#architecture-core-vs-swc-split)), but showing a toast goes through the shared `ToastQueue` export rather than a method called on that element instance. Throughout this plan, "the queue" refers to queue state in `swc-toast-region`'s core layer; the container subscribes to changes and reads that state to render. "Decoupled" means application code does not need a DOM reference to the container, not that queue and container operate independently. Core and SWC expose the same queue instance. The names follow gen2's element/class conventions (`ToastRegionBase` and `ToastRegion`) and RSP S2's `ToastQueue` export; the `add()`/`close(key)`/`clear()` method shape follows React Stately rather than S2's per-variant methods returning close functions.

| Piece | Shape | Notes |
| ----- | ----- | ----- |
| `<swc-toast-region>` | Custom element, placed once per app view | Renders the container region; exposes no public method for adding toasts itself |
| `placement` | `'top' \| 'top-end' \| 'bottom' \| 'bottom-end'` | Default `bottom`, matching RSP S2 and how toasts have appeared in this codebase previously. The `-end` values are logical (RTL-aware), not literal left/right |
| Queue export | `ToastQueue.add(message, options)`, `ToastQueue.addAll(toasts)`, `ToastQueue.close(key)`, `ToastQueue.clear()` | `add()` accepts a message string and returns an opaque key identifying the entry. Options supply `variant`, `iconLabel`, `timeout`, `actionLabel`, `onAction`, `shouldCloseOnAction`, and optional `onClose`. `addAll()` takes `{ message, ...options }` objects, adds them in one queue change with the first item in front (the same order as `entries`), and returns their keys in that order. No per-variant convenience methods or caller-provided action element |

**Only one container per app view:** because the queue export is decoupled from the container element, nothing else stops a consumer from placing two `<swc-toast-region>` instances, which would double-render every toast. The container's `connectedCallback()` should warn via `warnIf()` (see [Dependencies](#dependencies)) if a second instance connects while one is already present.

The container's `role="region"` wrapper carries `tabindex="-1"` and a dynamic `aria-label` reflecting the full queue count (for example, `"1 notification."` or `"2 notifications."`), including waiting entries. The default English text can be replaced through the container's `getRegionLabel(count)` function property, which lets consumers localize the name and handle plural forms (SWC-2567 review). Both this default and the close button default are English until a runtime i18n solution for static strings exists (`@todo` in code).

**How content flows from the queue export to a rendered toast:** `ToastQueue.add()` stores the message string and options as queue data in core. The SWC container subscribes to queue changes, creates the front `<swc-toast>` element, applies its properties (including `timeout`), and creates its default-slot message wrapper with a `uniqueId()` ID. Insert the message as text, not HTML. Toast derives `aria-labelledby` from that wrapper (Q9). The container connects each toast closed, waits for its first update, then opens it so the two-frame live-region delay runs (Q11). Core does not create or render elements. `swc-toast` is meant to be used with `swc-toast-region` and its queue; standalone hand-authored Toast is not an intended supported configuration (Q15).

**Close callback (Q13):** accept optional `onClose: () => void`, following RSP S2 for individual closure but not `clear()`. Invoke it once when an entry is removed by user dismissal, timeout, action-driven closure, or `ToastQueue.close(key)`. For a rendered toast, wait for `swc-after-close` and removal; this intentionally differs from RSP's queue-close timing. An unrendered entry is removed directly. Canceled closure, demotion, and repeated closure of a removed key do not invoke it; `clear()` does not invoke callbacks, matching React Stately. The callback does not mean the user read or acknowledged the message.

**Timeout configuration (Q13):** queue options supply `timeout`, defaulting to `null`; the container applies it to Toast's `timeout` property/attribute and reads that property to configure its countdown controller. The property holds the configured duration, not remaining time. Positive values have a 6000ms minimum (Q1); longer durations accommodate longer messages. An auto-dismiss example must explicitly request a positive timeout.

The action contract remains unchanged (Q3): queue options accept `actionLabel`, `onAction`, and `shouldCloseOnAction` (default `false`); Toast exposes only `actionLabel` and dispatches `swc-toast-action`. The queue does not accept a caller-provided action element or DOM node. Toast renders one optional action as `swc-button` (not `swc-action-button`), with the fixed treatment in [Visual matrix (gen2)](#visual-matrix-gen2). Icons on the action are not part of the API.

### Behavioral semantics

These behaviors describe the full migration. The initial container renders only the front toast; decorative peek layers, nearest-remaining-toast focus movement, Show all, the expanded view, and cross-position animation follow separately, per [Migration sequencing and prerequisites](#migration-sequencing-and-prerequisites).

- Activating the optional action dispatches the bubbling, composed `swc-toast-action` event. Toast does not own a callback or close itself; the queue invokes its configured `onAction` callback and closes only when `shouldCloseOnAction` is true (default `false`).
- Auto-dismiss pause applies only to the collapsed front toast, the only toast with a running timer (Q12). `pointerenter` or `focusin` anywhere in the region pauses that timer and preserves its remaining time; it resumes only once both `pointerleave` and `focusout` have fired, and only if that same toast is still the collapsed front toast. Demotion discards any saved remainder; the next time that toast becomes front, its timeout starts fresh. This is the region-wide pause from Q7, applied to the one timer that is actually running, in the same spirit as RSP S2's `pauseAll()`/`resumeAll()`. It does not pause or resume peek layers, and it does not run in the expanded view, where no toast auto-dismisses. Do not carry forward RSP's bug of resuming every visible toast in the stack on mouseout.
- Matches the event set of other visibility-toggling components: `swc-open` before the enter transition plays, `swc-after-open` once it completes, `swc-close` (cancelable) before the exit transition plays, `swc-after-close` once it completes.
- Text wrapping is automatic, not an option. Content wraps naturally within whatever `max-inline-size` the host is given (directly stylable from outside; no `--swc-*` custom property, see [CSS custom properties (gen2)](#css-custom-properties-gen2)); no `width` property exists on `sp-toast` in 1st-gen or on `Toast` in RSP S2. Long unbroken words specifically need `overflow-wrap`/`word-break` (SWC-475, see [Styling](#styling)) on top of normal wrapping.
- No `placement` property on Toast. Confirmed absent from 1st-gen `sp-toast`'s own API: the 1st-gen story's `placement` values (bottom/left/right/top) belong to `overlay-trigger`, an unrelated demo wrapper, not `sp-toast` itself. RSP's `placement` (`top`/`bottom`/`top end`/`bottom end`) lives on `ToastContainer`, never on individual `Toast`. Placement is a `swc-toast-region` attribute (Q13), see [Container API](#container-api-gen2).
- Every queued toast stays tracked in the queue, with no cap; only a few are ever rendered as full content. RSP S2's own `ToastQueue` is explicitly constructed with `maxVisibleToasts: Infinity` (the primitive's own default is 1, a single visible toast; S2 overrides it), and only the front two peek positions plus the front toast itself render as anything visible.
- **Resolved (Q12):** a toast's countdown only runs while it's the front, visible toast in the collapsed stack; peek layers behind it do not count down. When the front toast auto-dismisses, the next toast is promoted to front and its own timeout starts fresh: a full duration, not a continuation of time already elapsed. Any remainder saved while it was previously front is discarded on demotion. A toast therefore never expires without first having been shown as the front toast, which removes the earlier "expire before being viewed" trade-off outright. This applies even to the last toast in the queue (nothing waiting behind it): it still auto-dismisses on its own timeout, matching RSP. The only exception is the expanded view: no toast auto-dismisses at all there, on any browser or device; auto-dismiss is otherwise a collapsed-stack-only behavior. Manual testing found RSP's own real timer/visibility behavior varies by browser and device, so this model is `swc-toast`'s own design decision, not a direct port of RSP's implementation.
- A decorative peek layer (Q14) has no running timer, so timeout never elapses while a toast is demoted, and there is no `swc-after-close` to wait on. Removing a toast that is currently a peek layer (`clear()`, or an explicit close of that queued toast) updates queue state directly. Timeout eviction happens only after that toast is promoted to front, the fresh timeout elapses, and the real element closes through `swc-after-close`. See [Architecture](#architecture-core-vs-swc-split).
- New toasts join the front of the queue, not the back (RSP S2: `queue.unshift(toast)` in `useToastState.ts`), so adding a toast while one is already showing immediately promotes the new one to front and demotes the old one behind it. Demotion stops the old toast's countdown immediately; it does not keep elapsing as a peek layer (Q12). This is intentional, not a bug: a [reported issue](https://github.com/adobe/react-spectrum/issues/7917) treats it as confusing UX, but there is no FIFO "wait your turn" queuing in the source.
- Peek stack: collapsed with two or more toasts queued, only the front toast renders as a real, interactive alertdialog; the two behind it are wholly separate, empty decorative layers with no focusable descendants (Q14), not the real toast's markup dimmed or covered. Anything further back is not rendered, so a large restored backlog does not add hundreds of nodes. RSP S2 keeps them at `opacity: 0` (`opacity: index >= 3 ? 0 : 1`) to support a smooth transition when a layer is promoted forward, so the expanded view and motion work (SWC-2654) can render more layers if it needs them; see Q8.
- A Show all control appears on the front toast once two or more toasts are queued. It is an `swc-action-button` with `quiet` and `static-color="white"` at the default size (`m`), with a chevron matching the accordion indicator (`swc-ui-icon` with `icon="chevron"`). It is laid out on its own row below the message with the toast action (RSP S2: `gridTemplateAreas: ['content content content', 'expand . action']`). Activating it moves focus to that toast's own host (since the control itself disappears once expanded) and opens every toast into a grid of named cells inside a native modal alertdialog. Clicking anywhere on the collapsed stack, not just the expand control itself, also expands it, guarded so clicking an actual button (close, action, expand) does not also trigger it (RSP S2: the toast list's own click handler checks the click target isn't a button before expanding).
- The expanded view also collapses automatically once the queue empties, without a focus redirect: a separate code path from the explicit collapse triggers described in [Accessibility semantics notes](#accessibility-semantics-notes-gen2) (RSP S2: a queue-subscription effect calls the overlay state's `close()` directly).
- The queue exposes a `clear()` operation that empties every queued toast at once, surfaced via a Clear all control in the expanded view (RSP S2: `queue.clear()`). Clear all is an `swc-action-button` at size `s`. Collapse uses that same treatment, and the two buttons sit together while the list is expanded. This is a queue-level method, not an instance method on `swc-toast` itself; 1st-gen's `close()` (single toast) has no equivalent for the whole queue.
- Toast's own enter/exit animation gates `swc-after-open`/`swc-after-close` on the host's CSS transition completion via the existing `runAfterTransition` core utility (`gen2/packages/core/utils/transition.ts`), the same mechanism `swc-popover` and `swc-tooltip` already share for their identical event pairs. No new infrastructure needed here.
- Repositioning a toast between peek, front, and expanded-list position is a separate, harder problem: no existing gen2 component does this kind of cross-position repositioning (checked Accordion, the closest analog; it has none). RSP S2 wraps queue-level state changes (add/remove/expand/collapse) in the View Transitions API for a smooth cross-position morph, falling back to no animation at all where unsupported. Q8 settled this for `swc-toast`: View Transitions cannot capture elements inside the container's shadow root, so motion uses CSS transitions and script animations instead (see the Q8 decision). Trade-offs: a View Transitions morph matches RSP S2's actual behavior and reads as more polished. It does not require keeping a demoted toast's real interactive markup mounted: RSP achieves the morph by giving the real toast and its empty decorative-div replacement (Q14) the same `viewTransitionName`, so the browser animates between two different elements rather than one persistent node. That morph is visual only. Countdown state does not travel with it: demotion stops and discards that toast's countdown, and promotion to the collapsed front starts a fresh timeout (Q12). A toast in the expanded list is not counting down at all. Its real cost is browser support: it has no effect in browsers without the View Transitions API unless a deliberate fallback is authored. An instant swap is simpler to implement, with no browser-support gap, at the cost of a less polished transition. Whichever approach is chosen, `prefers-reduced-motion` must be respected: RSP S2 falls back to a simple cross-fade instead of animating the positional move when it's set, achieved by suffixing the shared `viewTransitionName` with the toast's index so the browser treats it as a different element rather than the same one moving, matching this codebase's existing reduced-motion precedent (see `progress-circle`).

### Accessibility semantics notes (gen2)

See [Toast component accessibility specification](./component-accessibility-specification.md) for the full spec.

- While collapsed, `role="alertdialog"` + `aria-modal="false"` on the toast host; opening never moves focus. The expanded native dialog is an `alertdialog` containing a grid, with each toast host a named `gridcell` inside a row and no `aria-modal`.
- Collapsed toast hosts have `tabindex="0"` (Q4). The expanded grid has one toast host Tab stop; focus entering a toast or one of its buttons makes that toast the Tab stop.
- Host naming uses `aria-labelledby` referencing the container-created message wrapper's `id` in light DOM (Q9). The container inserts the consumer's message string into that wrapper and generates its ID with `uniqueId()`; Toast derives its naming reference from the wrapper. Keep the default slot and remove the bare-text `aria-label` fallback as part of the container work. A named slot is unnecessary because the container, not the slot name, guarantees the wrapper and ID. RSP S2 splits this further into a separate `aria-labelledby` (title) and `aria-describedby` (description) element; `swc-toast`'s single content ID is a deliberate simplification, since it has one default slot for message text rather than separate title/description slots.
- The expanded view takes over the screen: a dismissible scrim, <kbd>Escape</kbd>, and a dedicated Collapse control (an `swc-action-button` at size `s`) all collapse it, and focus is contained within it while open. `swc-popover`'s `modal` property is the gen2 precedent. Resolved (Q16): native `<dialog>.showModal()` for a native focus trap, native background inert, and a native `::backdrop` scrim, with no hand-rolled focus-trap implementation (RSP S2 does the equivalent with `FocusScope`/`useModalOverlay`, a React-only mechanism with no gen2 counterpart). `Escape` handling goes through the shared `dismissibleStack` (`registerDismissible()`/`isTopDismissible()`) so it coordinates with a popover or tooltip also open at the same time. The screen-takeover itself should use `PageScrollLockController` for the scroll lock; `swc-popover`'s modal mode already wires up both, all already built, see [Dependencies](#dependencies). Collapsing moves focus to the container region, not to whatever was focused before expanding (RSP S2: `collapse()` calls `regionRef.current?.focus()`). The region carries `tabindex="-1"` so it's programmatically focusable for this without joining the normal Tab sequence. A toast announces at most once, when it is created as the front toast: toasts shown only in the expanded list have no `role="alert"`, and a toast pushed back from the front loses it. A toast that reaches the front while the list is open does not gain it, because adding `role="alert"` to an element already on screen can announce it again; focus still exposes its `alertdialog` name.
- When a focused toast closes (close button, action button, or auto-dismiss) and other toasts remain, focus moves to the nearest still-open toast: the newer one in front of it if there is one, otherwise the older one behind it. If the user is in pointer modality, focus instead leaves the region entirely, back to whatever was focused before the user entered it, specifically so the new front toast's timer is not left paused (region-wide pause keeps the collapsed front toast's timer paused while focus stays in the region; see Q7). This does not apply in the expanded view, where no toast auto-dismisses (Q12). RSP S2's `useToastRegion.ts` branches this way explicitly. Tracking which toast currently has focus, and what was focused before the user entered the region, should use the shared `getActiveElement()`/`deepContains()` utilities (shadow-DOM-aware). The expanded list needs no `focusableSelector`: `<dialog>.showModal()` traps focus natively (Q16). All already built; see [Dependencies](#dependencies).
- When the last toast closes and the queue empties, focus always returns to whatever was focused before the user entered the region, regardless of modality (RSP S2: tracked as the region's `focusWithin` `relatedTarget` when focus first entered it).
- The container handles <kbd>F6</kbd> and <kbd>Shift</kbd> + <kbd>F6</kbd> itself: while a toast is showing, either key moves focus into the region from anywhere on the page, and pressing either key again returns focus to where it was. React Aria's toast region does the same through `useLandmark`, which adds the key handler. Screen reader landmark shortcuts reach the region through `role="region"` and its `aria-label`.
- Navigating the expanded grid uses <kbd>ArrowUp</kbd> and <kbd>ArrowDown</kbd> on toast hosts in visual order, wrapping at the ends and accounting for placement. Arrows inside buttons do not move between toasts. <kbd>Tab</kbd> and <kbd>Shift</kbd> + <kbd>Tab</kbd> reach the current toast's buttons and the expanded view's controls. Preserve the native modal dialog behavior without adding a custom focus loop. Previously announced content loses its inner alert when expanded; new arrivals retain the inner `role="alert"` path. `FocusgroupNavigationController` remains unnecessary for this focused region-managed flow.

---

## Architecture: core vs SWC split

> The 1st-gen component is a **reference only** — gen2 is built independently. Neither generation imports from the other.

Follow the [Badge migration reference](../../02_workstreams/02_gen2-component-migration/02_step-by-step/01_washing-machine-workflow.md#reference-badge-migration) as the concrete pattern for the core/SWC split.

| Layer | Path | Contains |
| ----- | ---- | -------- |
| **Core (`swc-toast`)** | `gen2/packages/core/components/toast/` | `Toast.base.ts`, `Toast.types.ts`: property declarations (including `timeout` configuration with a 6000ms minimum), variant validation, and `aria-labelledby` derivation from the container-created message wrapper (Q9). Also gates `swc-after-open`/`swc-after-close` on the host's own CSS transition completion via the shared `runAfterTransition` utility, matching `swc-popover`/`swc-tooltip`; these events are `composed`/`bubbles` (matching `Popover.base.ts`/`Tooltip.base.ts`), which is what lets `swc-toast-region` listen for them from outside the toast's shadow tree. No rendering, no timer ownership. |
| **SWC (`swc-toast`)** | `gen2/packages/swc/components/toast/` | `Toast.ts`, `toast.css`: renders host role/state attributes, variant icon, inner `role="alert"` wrapper, the default message slot, the optional action as `swc-button` from the constrained action API (Q3), and `swc-close-button`. No caller-provided `action` slot. Element registration. |
| **Core (`swc-toast-region`, Q5, Q13)** | `gen2/packages/core/components/toast/` | `ToastRegionBase`, queue records, the shared `ToastQueue` export, and a container-specific countdown `ReactiveController`; no element creation or rendering. The controller reads Toast's configured `timeout` and owns pause/resume for the collapsed front toast only (`pointerenter`/`focusin`/`pointerleave`/`focusout`, region-wide per Q7). Remaining time is tracked only while that toast stays front; demotion discards it, and promotion starts a fresh timeout (Q12). No toast auto-dismisses in the expanded view. Also owns `placement` (default `bottom`) and queue operations. A rendered toast closes through `swc-after-close` before removal; an unrendered waiting entry is removed directly by explicit closure or `clear()`, with no timer or event to await. Individual removal invokes `onClose` once; `clear()` does not. The initial container renders only the front toast; later peek layers remain decorative (Q14). Repositioning animation is separate work pending Q8. |
| **SWC (`swc-toast-region`, Q13)** | `gen2/packages/swc/components/toast/` | `ToastRegion` subscribes to core queue state, creates Toast elements and their ID-bearing message wrappers, and renders the `role="region"` wrapper with `tabindex="-1"` and a dynamic count label. Exposes the same queue instance as core. Collapsed, renders the front toast, any toast still leaving, and the decorative layers behind it; expanded, renders every toast in a modal `<dialog>`. Follows `swc-popover`'s `modal` mode (Q16), wiring `PageScrollLockController`, `dismissibleStack`, and `getActiveElement()`/`deepContains()` for scroll lock, `Escape` coordination, and focus management the same way `swc-popover` does. Owns the motion between positions (Q8). Warns via `warnIf()` in `connectedCallback()` if a second instance connects while one is already present. |

Planned rendering shape:

- Core (`swc-toast`) owns ARIA attribute wiring and variant validation; SWC (`swc-toast`) renders variant icon, inner live-region wrapper, message slot content, the optional action, and the close button
- Core (`swc-toast-region`, Q5, Q13) owns queue records, collapsed-front countdown state (Q12), `placement`, and the decoupled queue export; SWC (`swc-toast-region`) creates Toast/message elements and owns the region/list/peek-stack/expanded-view rendering

---

## Migration checklist

### Preparation (this ticket)

- [x] 1st-gen API surface documented
- [x] Dependencies identified
- [x] Breaking changes documented
- [x] gen2 API decisions drafted
- [x] Plan reviewed by at least one other engineer

### Setup

- [x] Create `gen2/packages/core/components/toast/` (holds Toast and the container, Q17)
- [x] Create `gen2/packages/swc/components/toast/` (holds Toast and the container, Q17)
- [x] Wire exports in both `package.json` files
- [x] Check out `spectrum-css` at `spectrum-two` branch as sibling directory

### API

#### Naming and public surface

- [x] `Toast.types.ts`: define `ToastVariant` as `'neutral' | 'info' | 'positive' | 'negative'`
- [x] `Toast.base.ts`: variant validation via `validateEnum()`, `icon-label` property (variant default label when omitted; decorative when empty)
- [x] Render the optional action from the constrained action API (Q3): `actionLabel` renders one Toast-owned `swc-button` (not `swc-action-button`), secondary, outline, `static-color="white"`. Dispatch `swc-toast-action` on activation; the queue owns `onAction` and optional `shouldCloseOnAction` (default `false`). Do not accept a caller-provided `action` slot
- [x] Gate `swc-open`/`swc-after-open`/`swc-close`/`swc-after-close` on the host's own CSS transition completion via the shared `runAfterTransition`

#### Container and queue

> Q5, Q9, and Q13 are resolved. Build the initial single-visible-toast region and queue first, with tests and stories alongside the code. Peek layers, stacking direction, nearest-remaining-toast focus movement, Show all, the expanded view, and repositioning animation follow separately. Q8 and Q16 do not block the initial container; standalone use remains unsupported (Q15).

- [x] Define `swc-toast-region` with `ToastRegionBase` in core and `ToastRegion` in SWC; export from both packages, per [Architecture](#architecture-core-vs-swc-split)
- [x] `placement` attribute on `swc-toast-region`: `top`/`top-end`/`bottom`/`bottom-end`, default `bottom`
- [x] Export the same `ToastQueue` instance from core and SWC: `add(message, options)` returns an opaque key, `close(key)` closes that entry, and `clear()` clears the queue; no per-variant methods (Q13)
- [x] Add Toast's `timeout` property/attribute (`number \| null`, default `null`), with a 6000ms minimum for positive values; apply queue options to it and have the container controller read it as configuration, not remaining time (Q1, Q13)
- [x] Queue options wire `actionLabel`, `onAction`, and `shouldCloseOnAction` (default `false`); actionable toasts do not auto-dismiss and warn via `warnIf()` (Q2, Q3)
- [x] Optional `onClose` fires once on individual removal, after `swc-after-close` for a rendered toast or directly for a waiting entry; canceled closure, demotion, repeated closure, and `clear()` do not invoke it (Q13)
- [x] Initially render only the front toast; waiting entries remain in queue data without elements
- [x] Dev warning (`warnIf()`) if a second `swc-toast-region` connects while one is already present
- [x] Mount rule (Q11): connect each toast closed, wait for its first update to finish, then set `open`, so the two-frame live-region delay runs
- [x] `swc-toast-region` listens for each toast's `swc-after-close` (already `composed`/`bubbles`) to evict it from the queue once that toast's own exit animation completes
- [x] An unrendered waiting entry has no timer; explicit closure or `clear()` removes it directly. Later decorative peek layers follow the same rule (Q14); timeout dismissal waits until promotion to front and `swc-after-close` (Q12)
- [x] Countdown `ReactiveController` in `gen2/packages/core/components/toast/` (Q5): read Toast's configured timeout; run only for the collapsed front toast and start fresh on promotion (Q12); pause/resume preserves remaining time only while that toast stays front (Q7). Expanded-view behavior remains for the later expanded-view work
- [x] Queue construct: `clear()` method removes waiting entries directly and closes the rendered entry through its lifecycle, without `onClose` callbacks
- [x] Surface `clear()` as a Clear all `swc-action-button` at size `s` in the expanded view
- [x] Queue construct: new toasts join the front, not the back; no cap on how many stay tracked
- [x] Restoring toasts after a reload, navigation, or sign-in: `ToastQueue.addAll()` adds a batch in one queue change, with the first item in front (the same order as `entries`), so the saved list needs no reordering. `RestoreToastsTest` covers saving from `ToastQueue.entries` (without callbacks), restoring with `addAll()` before the container connects, and a same-tick batch of `add()` calls rendering one toast; `toast-region.mdx` documents the recipe. `snapshot()`, a no-animation option, and announcing a backlog once are additive (P3 to P5)
- [x] Peek-stack rendering: only the front toast is a real `alertdialog`; the rest render as empty, non-interactive `role="presentation"` layers (Q14); anything further back is not rendered (only two layers render, so a large backlog stays cheap)
- [x] Show all control on the front toast, shown once two or more toasts are queued: `swc-action-button` with `quiet` and `static-color="white"` at the default size (`m`), with an accordion-style chevron (`swc-ui-icon` `icon="chevron"`, at UI icon size) in its `icon` slot, laid out below the message alongside the toast action. The chevron points toward the side where the list opens. The container sets the label through the toast's internal `showAllLabel` property, from its own `show-all-label`, and the control dispatches `swc-toast-expand`
- [x] Expanded-list rendering: a native modal `alertdialog` contains a grid with one row and named toast `gridcell` per entry
- [x] Expanded-view scrim, dismissible on click
- [x] Expanded view's focus containment follows `swc-popover`'s `modal` mode (native `<dialog>.showModal()`, Q16): native focus trap, native background inert, native `::backdrop` scrim, instead of a hand-rolled focus-trap implementation
- [x] `Escape`-to-collapse wired through the shared `dismissibleStack` (`registerDismissible()`/`isTopDismissible()`) alongside `<dialog>.showModal()` (Q16)
- [x] Scroll lock for the expanded view via `PageScrollLockController`
- [x] Focus management via `getActiveElement()`/`deepContains()` (which toast has focus, what was focused before entering the region). `focusableSelector` is not needed: `<dialog>.showModal()` traps focus natively (Q16)
- [x] Container region: `role="region"` + dynamic count `aria-label` + `tabindex="-1"` (programmatically focusable for the later collapse-to-region behavior, not part of the normal Tab sequence)
- [x] Clicking anywhere on the collapsed stack expands it, guarded so clicking an actual button (close, action, expand) does not also trigger expansion. The decorative layers receive pointer events, so clicking the peek behind the front toast expands the stack, and hovering it pauses the countdown like any other part of the region (Q7)
- [x] Expanded grid roves one toast host Tab stop with visual-order Up/Down navigation and wrapping; arrows on toast buttons do not move between toasts; no custom Tab loop

#### Alignment checks

- [x] Record the agreed default-slot message wrapper and `aria-labelledby`-only naming contract (Q9)
- [x] Record the agreed container name, queue API, callback behavior, and timeout configuration (Q13)

### Styling

> Follow the [CSS style guide](../../../../CONTRIBUTOR-DOCS/02_style-guide/01_css/) as the source of truth for all styling work. Key references: [migration steps](../../../../CONTRIBUTOR-DOCS/02_style-guide/01_css/04_spectrum-swc-migration.md), [custom properties](../../../../CONTRIBUTOR-DOCS/02_style-guide/01_css/02_custom-properties.md), [anti-patterns](../../../../CONTRIBUTOR-DOCS/02_style-guide/01_css/05_anti-patterns.md).

- [x] Add `.swc-Toast` to the internal semantic element in `render()`; keep styling off `:host`
- [x] Copy S2 source from `spectrum-css` `spectrum-two` branch `index.css` (not `/dist`) into `toast.css` as baseline
- [x] Update class and custom property prefixes from `.spectrum-Toast`/`--spectrum-toast-*` to `.swc-Toast`/`--swc-toast-*`; remove all `--mod-*` chains per [Component Custom Property Exposure](../../../../CONTRIBUTOR-DOCS/02_style-guide/01_css/02_custom-properties.md#component-custom-property-exposure)

#### Visual model and regressions

- [x] Verify i18n size modifiers (`:lang(ja)`, `:lang(ko)`, `:lang(zh)`) if present in S2 source
- [x] Verify `@cssprop` JSDoc for every exposed `--swc-*` property: `--swc-toast-focus-indicator-color` is documented on `Toast`, including its default token and expanded-list override. See the documentation validation note for the plan discrepancy
- [x] Pass stylelint (property order, `no-descending-specificity`, token validation)
- [x] Set `overflow-wrap: anywhere` on the message content wrapper so long unbroken words wrap within the toast bounds
- [x] The open transition starts transparent for at least the two frames before the message renders (Q11), so the empty live region is never painted. Do not reserve height: it comes from the slot. Manually verified by the implementer.

#### Container and queue visuals

- [x] Initial container supports `top`, `top-end`, `bottom`, and `bottom-end`, defaulting to `bottom`, with logical RTL-aware `-end` placement
- [x] Collapsed region renders in the top layer with `popover="manual"` and no `z-index`; its CSS resets the browser's default popover styles, and when a new toast becomes front it re-shows only if another top-layer surface covers it, so it stacks above surfaces opened since without cutting motion short (Q18)
- [x] Stacking direction flips with `placement`: newest toast closest to whichever edge the container is anchored to (top or bottom), matching RSP S2's `flexDirection: column`/`column-reverse` split
- [x] Author peek-stack depth CSS: positional offset behind the front toast, matching RSP S2's depth values. The two nearest layers show; a third renders transparent so a layer can fade in or out of the stack
- [x] Author the Show all row layout on the front toast (a row below the message, alongside the toast action) and the expanded-view Clear all and Collapse action buttons
- [x] Author the expanded-view full-screen layout: scrim, list layout, and the collapsed/expanded transition
- [x] Toast's own open/close transition CSS carries over from 1st-gen (opacity/transform), updated to S2 tokens; gates `swc-open`/`swc-after-open`/`swc-close`/`swc-after-close` via the shared `runAfterTransition`
- [x] Cross-position repositioning animation (peek/front/expanded) follows Q8: CSS transitions for layer depth, the stacked shadow, the scrim, and the controls, and script animations on expand and collapse that resize the front toast's background while its parts move, and zoom the toasts behind it between their layers and the list. Promotion starts when a close starts, so the stack moves forward while the closing toast leaves. Peek layers stay contentless per Q14. With `prefers-reduced-motion`, nothing moves: layers cross-fade in place and the expanded list fades in
- [x] Hover reveal on the collapsed stack: hovering moves the perspective origin from 55px to 95px over 400ms, as in RSP S2, so the layers peek out further. It applies only under `@media (hover: hover)`, so a tap on a touch screen does not leave it stuck, and it does not animate with `prefers-reduced-motion`. Covered by a hover test and the `HoveredStack` VRT story

### Accessibility

Checklist items for the full migration; Q9 settles naming. The initial container implements the message wrapper, region/count label, pause behavior, and focus return when the queue empties. Focus movement to the nearest remaining toast and collapse-to-region follow in the later stack and expanded-view work. Q8 and Q16 do not block the initial container.

#### Naming and semantics

- [x] Host: `role="alertdialog"`, `aria-modal="false"`, `aria-labelledby` referencing the message element's `id`
- [x] Container builds the default-slot message wrapper with `uniqueId()`; remove Toast's bare-text `aria-label` fallback and the naming comment deferring to container work (Q9)
- [x] Inner wrapper: `role="alert"`, `aria-atomic="true"`
- [x] Inner wrapper's message content is added to the live region only after the region is already exposed and empty, two frames after opening; do not populate it in the same step that creates or reveals the region, and do not reveal it by toggling `aria-hidden` (Q10, Q11)
- [x] `aria-hidden="true"` on host when `open` is false

#### State verification

- [x] Collapsed front toast pauses on `pointerenter` + `focusin` anywhere in the region, preserves remaining time only while it stays front, and resumes only when both clear (Q7). Waiting entries do not count down; mouseout does not resume another entry's timer
- [x] Auto-dismiss runs only for the collapsed front toast, including when it is the last toast in the queue (Q12)
- [x] Verify no auto-dismiss while the expanded view is open (Q12)
- [x] `timeout` hard-disabled when the queue configures an action (`actionLabel` and `onAction`), checked from that configuration when the toast opens; paired with a `warnIf()` dev warning, matching the "mutually exclusive / no-effect combination" pattern used elsewhere (e.g. Badge's `outline` + non-semantic `variant`) (Q2)
- [x] Collapsed hosts have `tabindex="0"`; expanded hosts share one roving Tab stop; opening a toast does not move focus there
- [x] Focus management on toast-close in the collapsed stack: the promoted toast for keyboard users, out of the region entirely for pointer users. The expanded list (nearest toast, newer first) follows in the expanded view work
- [x] When the last toast closes and the queue empties, focus returns to whatever was focused before the user entered the region; do not redirect focus if the user has already left the region
- [x] Collapsing the expanded view sends focus to the container region
- [x] Container handles <kbd>F6</kbd> and <kbd>Shift</kbd> + <kbd>F6</kbd>: focus moves into the region and back, as React Aria's `useLandmark` does in RSP S2

### Testing

- [x] Port `1st-gen/packages/toast/test/toast.test.ts` coverage that still applies
- [x] Add Playwright `toast.a11y.spec.ts` with `toMatchAriaSnapshot`

#### Behavior

- [x] The initial container and queue behavior described in this plan is covered by automated tests
- [x] A Playwright ARIA snapshot covers the region, and Storybook stories cover adding toasts and each placement; broader docs and full-suite review remain separate work
- [x] Timeout floor enforcement test
- [x] Demotion stops the countdown; promotion back to the collapsed front starts a fresh full timeout, not a saved remainder (Q12; see [Architecture](#architecture-core-vs-swc-split))
- [x] No toast auto-dismisses while the expanded view is open, including toasts that were counting before expand (Q12)
- [x] The last toast in the queue still auto-dismisses once it is the collapsed front toast (Q12)
- [x] `clear()` empties the whole queue in one action
- [x] Peek-stack rendering: only the front toast is a real `alertdialog`; the rest render `role="presentation"` as wholly separate, empty elements (Q14)
- [x] Peek layers have zero focusable descendants: Tab never lands on a demoted toast's close or action button while collapsed (Q14)
- [x] Expand/collapse interaction: scrim click, <kbd>Escape</kbd>, and the Collapse control (an `swc-action-button` at size `s`, beside Clear all) each collapse the expanded view
- [x] Focus management: modality branching on toast-close, collapse-to-region, and last-toast-close returning focus to whatever was focused before entering the region
- [x] New toasts join the front of the queue, not the back
- [x] A toast opened in the same turn it is created skips the two-frame delay; one opened after its first update reveals its message through it (Q11)

#### Visual regression

- [x] Add VRT coverage for all variants, with/without action button, closed state
- [x] Add VRT coverage for text wrapping: short single-line message, long message wrapping to multiple lines within the host's `max-inline-size`
- [x] Add VRT coverage for the peek stack and the expanded view
- [x] Add focus-visible regression coverage for the close and action buttons

### Documentation

#### General

- [x] JSDoc on all current public props and slots; verify the exposed focus-indicator property as described in the documentation validation note
- [x] Storybook stories for each variant, with/without action; icon-label overrides are available through Playground controls
- [x] Storybook story demonstrating text wrapping with a long message
- [x] Storybook story demonstrating the container: multiple queued toasts, the peek stack, expand/collapse, and clear-all
- [x] Container focus docs: `toast-region.mdx` covers collapsed replacement for both `add()` and `addAll()`, keyboard/pointer branching, expanded additions preserving focus, nearest-neighbor focus on dismissal, collapse-to-region, and focus restoration after the last exit
- [x] Restore demo for the container docs: buttons add several toasts, save `ToastQueue.entries` (data only), wait for the queue to clear, and restore with `ToastQueue.addAll()`. Its play function verifies saved order, new keys, reattached `onAction`/`onClose`, and no close callback from `clear()`. The buttons stand in for a page reload

#### Breaking changes

- [x] Consumer migration guide includes the WCAG 2.2.1 timing guidance verbatim: "Auto-dismissing content must be visible long enough for users to read and interact with it. The minimum is 6 seconds; add 1 second per 120 words beyond the first 120. The timer must pause on focus and hover."
- [x] Consumer migration guide states that auto-dismiss runs only for the collapsed front toast, and that no toast auto-dismisses in the expanded view (Q12)
- [x] Document the `error`/`warning` → `negative` variant consolidation in the consumer migration guide

Documentation organization follows the refined Option 3 from the engineering discussion, confirmed during this documentation pass: the whole family lives under Components → Toast rather than Patterns. The top-level [Toast overview](../../../../gen2/packages/swc/components/toast/guides/overview.mdx) is labeled Overview, explains the concept, and maps readers to the lower-level references. It includes a compact notification example that reuses the region renderer, starts with one toast, and offers Add toast without a redundant Clear button. The audience line is omitted by user direction; the standalone-use constraint is emphasized and the localization wording names the region controls. [Build a toast](../../../../gen2/packages/swc/components/toast/guides/build-a-toast.mdx) introduces the region-and-queue setup, and a family Playground exposes the complete experience. [The consumer migration guide](../../../../gen2/packages/swc/components/toast/migration-guide.mdx) is a family-level sibling of these pages, not nested under the individual element. [Toast region](../../../../gen2/packages/swc/components/toast/toast-region.mdx) documents region behavior and API with notification and stack examples, while [Toast](../../../../gen2/packages/swc/components/toast/toast.mdx) is the individual element reference with its own Playground. The family Playground reuses the region demo; the former region Playground URL remains available as a hidden compatibility entry rather than a second visible Playground. Runtime family directories and the unsupported standalone-use decision (Q15) are unchanged. Existing element, region, migration-guide, and story IDs remain stable; the newly added family page uses `components-toast-family--overview` after its user-requested label change.

Documentation validation note: the production Storybook build, gen2 type-check, documentation structure checks, scoped ESLint, formatting, and 30 documentation-story tests pass for the refined layout. Browser checks cover all five docs pages and 21 internal Storybook links, including the linked region section anchors. The compact Overview visual shows one toast on load and supports Add toast, Show all, and native Clear all without an extra reset button. Earlier checks passed the gen2 build and covered the family Playground's expand/collapse/clear flow, desktop motion, and mobile RTL reduced motion. Test and VRT story metadata is grouped under the same family with IDs preserved; component test assertions and runtime behavior are unchanged. Sidebar ordering now prioritizes only `components-toast-family--overview` within Components → Toast: Overview, Playground, Migration guide, Build a toast, Toast, and Toast region. The production index comparison confirms that all other 544 entries retain their order. Phase 7 is not finalized: existing toast test failures are being repaired on another branch and were not fixed or rerun here; the manual default-icon-label announcement checks in Q11 remain open. The current implementation exposes `--swc-toast-focus-indicator-color`, unlike the earlier "no properties" statement in P1 and the CSS custom properties subsection of [Public API](#public-api). Earlier two-layer-only descriptions also predate the transparent third motion layer already recorded in Styling. These discrepancies are flagged for review, not treated as newly approved design changes.

Overview interaction update: Add toast now chooses random, semantically matched message/variant pairs without repeating the current front variant. Its top-centered trigger and fixed initial notification are unchanged. The play function closes its added notification to leave a deterministic final visual.

The family Playground explicitly enables the shared wrapping flex layout at the story level to restore spacing between button rows. This does not change the compact Overview or other stories; its play function verifies a visible gap between rows.

The consumer migration guide names the Show all button explicitly. Its Accessibility section is limited to migration highlights: required region-and-queue usage, the verbatim timing guidance, collapsed-only auto-dismiss, actionable notifications, and localized labels. It links to the region's Accessibility and Auto-dismiss sections for details; the modal-dialog placement caveat lives in the region reference. The focus-indicator custom property remains unchanged: it was introduced for the region's expanded-list contrast requirement, a nested-component styling relationship supported by the CSS style guide.

Build a toast now connects only the region in step 2 and adds a notification after an application save operation succeeds in step 3. Dedicated notification triggers remain in the interactive Playground, not in the recommended application setup.

### Review

- [x] `yarn lint:gen2` passes (ESLint, Stylelint, Prettier)
- [x] Initial-container verification: build, type-check, and automated tests pass
- [x] Initial-container placement checked at desktop and mobile sizes, including RTL mirroring and long-message wrapping
- [ ] Manual VoiceOver/NVDA announcement and landmark-navigation checks for the initial container; automated ARIA snapshots do not establish spoken announcements
- [x] Update or remove `component-accessibility-specification.md` after the container is implemented, so Toast does not merge to `main` with stale content (host naming, action rendering, timer pause)
- [x] Status table in workstream doc updated
- [ ] PR created with description referencing Epic SWC-2257
- [ ] Peer engineer sign-off

---

## Blockers and open questions

### Design

No open design questions. Q1, Q2, Q3, Q7, Q9, Q12, and Q15 are resolved; see the [Decision log](#decision-log).

### Architecture and behavior

None currently. Q16 is resolved; see the [Decision log](#decision-log).

### Scope and prerequisites

None currently.

---

## Decision log

Resolved decisions from planning, kept here as a historical record so [Blockers and open questions](#blockers-and-open-questions) stays focused on what's still unresolved. Entries retain their original `Q`/`B`/`C` identifier so inline references elsewhere in the plan still resolve here.

| Ref | Decision | Rationale / context |
| --- | -------- | -------------------- |
| Q1 | Timeout floors to 6000ms, matching 1st-gen and the current component accessibility specification, not RSP S2's 5000ms. | Team decision going into the API phase. |
| Q2 | `timeout` is hard-disabled (not just a dev warning) when the queue configures an action with `actionLabel` and `onAction`, matching RSP S2, which forces `timeout` to `undefined` when an action is set. Presence comes from the queue's action configuration when the toast opens. | Team decision going into the API phase, restated with Q3. Paired with a `warnIf()` dev warning, matching the codebase's existing "mutually exclusive / no-effect combination" pattern (e.g. Badge's `outline` + non-semantic `variant`, Progress-circle's `indeterminate` + `value`) rather than staying silent. |
| Q3 | Do not keep a caller-provided light-DOM `action` slot. Toast exposes `actionLabel?: string` and dispatches the bubbling, composed `swc-toast-action` event when its Toast-owned button is activated. Toast has no `onAction` property and does not close itself. The queue owns the `onAction` callback and optional `shouldCloseOnAction` setting, which defaults to `false`. | The action is a single optional control with a fixed Spectrum treatment, so callers do not need broad markup control. Toast renders it as `swc-button`, not `swc-action-button`: secondary, outline, `static-color="white"`. This preserves the React Spectrum-style callback at the programmatic queue boundary while matching gen2's event-based component convention. Icons on the action are disallowed so they do not compete with the Toast UI. This replaces the earlier decision to keep the 1st-gen `action` slot. `SlotAttributePropagationController` is not used, and `SlotPresenceController` is not used to detect action content. |
| Q4 | `tabindex="0"` on host always, not conditional on container presence. Opening a toast does not move focus there. | The component accessibility specification previously recommended conditional `tabindex` and focus-on-open; both were corrected after checking the real RSP S2 source, which sets `tabIndex: 0` unconditionally but never autofocuses a toast on open. `tabindex="0"` makes the host a normal tab stop, matching RSP. |
| Q5 | Keep the countdown in a container-specific `ReactiveController` under `gen2/packages/core/components/toast/`, not in `Toast.base.ts` or the shared controllers directory. | The container knows the front entry and region interaction state. Demotion discards the countdown; promotion starts fresh (Q12). Extract a shared controller only when a second consumer needs it. |
| Q6 | `swc-toast` ships alongside a first-party container/queue in this migration, rather than shipping Toast now and deferring the container. | Settled via team sync. The initial container and queue contract is now settled by Q5, Q9, and Q13; stack and expanded-view work follow within the same migration, with Q8 and Q16 still open. `placement` (RSP precedent: `top`/`bottom`/`top end`/`bottom end`) belongs on the container, not on `swc-toast` itself. Standalone use is not an intended supported configuration (Q15). |
| Q7 | Timer pause is region-wide for the collapsed stack: pointer or focus anywhere in the region pauses the front toast's running timer, and that timer resumes only when both have cleared, and only while that toast stays front. Peek layers are not counting, and the expanded view does not auto-dismiss (Q12). This keeps the region-wide idea of RSP S2's `pauseAll()`/`resumeAll()` for the one timer that is actually running, rather than the component accessibility specification's earlier per-toast recommendation, and does not carry forward RSP's bug of resuming every visible toast on mouseout. | Team decision going into the API phase. Restated after Q12 so "every visible toast" is not read as several concurrent countdowns. Region-wide pause still matters because hovering or focusing the collapsed stack, not only the front toast's own controls, pauses that front toast. |
| Q9 | Keep the default message slot. The container creates a light-DOM message wrapper, inserts the consumer's message string as text, and assigns a `uniqueId()` ID; Toast names itself with `aria-labelledby`. Remove the bare-text `aria-label` fallback. | The wrapper, not a named slot, guarantees the naming target. Referencing the visible message avoids a duplicate accessible-label string. Consumers submit text through the queue rather than authoring standalone Toast markup (Q15). |
| Q10 | The inner `role="alert"` live region announces reliably in Safari, Chrome, and Edge with VoiceOver only when its message content is added to the DOM at least one frame after the live region is already exposed and empty (Q11 settles this as two frames). Safari is silent when the content is already present as the region is revealed. Chrome and Edge are silent when already-present content is revealed by toggling `aria-hidden` inside an exposed live region. | Manual cross-browser VoiceOver testing, including isolation pages without Toast. This is a construction-order constraint, not a general shadow DOM limitation: shadow DOM live regions otherwise announce correctly in all three browsers. |
| Q11 | Toast keeps a persistent host. When it opens, the inner live region is exposed empty; two frames later Toast renders the icon and the default slot into it. The delay runs only when `open` changes from `false` to `true` after the first update has finished: a toast rendered with `open`, or opened in the same turn it is created, skips it. The container therefore connects the toast closed, waits for its first update to finish, and then sets `open`. Toast does not toggle `aria-hidden` on the content. A separate light-DOM live region is not needed. | Manual testing: Safari, Chrome, and Edge with VoiceOver, and NVDA, announce the message on open. Chrome and Edge with VoiceOver used to read the icon label twice; Safari with VoiceOver and NVDA read it once. Cause (2026-12-16, VoiceOver speech captured through AppleScript in Chrome 159, Edge 154, and Safari 27 on macOS 27.0.1): Chrome and Edge with VoiceOver speak any labeled image twice inside a live region, including a native `<img alt>` in a plain `role="alert"` without Toast, with or without `aria-atomic`, and in `aria-live="assertive"`. The same label as text is spoken once. Toast's icon timing, its icon's nested SVG, and its host name were each ruled out with single-variable controls. Toast now renders the icon decorative and the label as visually hidden text, which reads "Information Report 41 is ready" once in all three browsers, keeps defaults, overrides, empty labels, and neutral, and keeps the label at the start of the focus reading. NVDA has not been re-tested since this change. The reproduction and results are retained outside the repository (session artifacts and `.ai-output/121626-toast-icon-announcement-repro.html`). NVDA reads the message again when focus enters the host, because the `alertdialog` is named from its own text (observed in earlier testing). |
| Q12 | Countdown timing: a toast's timer only runs while it's the front, visible toast in the collapsed stack; peek layers behind it don't count down. When the front toast auto-dismisses, the next toast is promoted to front and its timeout starts fresh (full duration, not a saved remainder). Any remainder saved by pause is discarded on demotion. This applies even to the last toast in the queue: it still auto-dismisses on its own timeout, matching RSP. The only exception is the expanded view: no toast auto-dismisses there at all, on any browser or device. | Team decision, superseding the earlier RSP-`Timer`-based leaning. Manual RSP testing found real timer/visibility behavior varies by browser and device, so this model is `swc-toast`'s own design rather than a port of RSP's implementation; it also removes the earlier "toast can expire before being viewed" trade-off outright. RSP's mouseout behavior, which resumes every visible toast in the stack, is not part of this model; see Q7. |
| Q13 | Use `swc-toast-region`, `ToastRegionBase`/`ToastRegion`, and one shared `ToastQueue` export from core and SWC. `add(message, options)` returns an opaque key; `close(key)` closes an entry; `clear()` clears the queue. No per-variant methods. Accept optional `onClose`, once per individual removal but never for `clear()`; rendered entries notify after `swc-after-close`, waiting entries on direct removal. Keep `timeout` on Toast as configuration supplied by queue options; the container reads it and owns the timer. | The container subscribes to rendering-free queue data in core; SWC creates the elements. The export name follows RSP S2; methods follow React Stately. Callback inclusion and the `clear()` exception follow RSP, with deliberate completed-close timing for rendered Toast. Positive timeouts have a 6000ms minimum, longer values remain valid, and the default `null` disables auto-dismiss (Q1). See [Container API](#container-api-gen2) for options and cancellation behavior. |
| Q14 | Peek-stack layers (decorative toasts behind the front one, while collapsed) never contain real interactive content. They render as a wholly separate, empty element, no close button, no action button, nothing focusable, not the real toast's markup hidden or dimmed behind `role="presentation"`. | Matches RSP S2's `Toast.tsx` exactly: `SpectrumToast` substitutes a plain, empty `<div role="presentation">` for any non-main toast while collapsed. This also settles the tabindex concern raised during review: `role="presentation"` alone doesn't reliably remove descendants from the tab order across every AT/browser combination, but an element with zero focusable descendants doesn't need that guarantee at all. It stays compatible with either outcome of Q8: RSP's animated morph works by matching `viewTransitionName` across the real toast and the empty decorative div, not by keeping the same interactive markup mounted across the position change. Populated layers (real toasts kept mounted behind the front one) would keep Tab out of the layers only with `inert`, because `aria-hidden` alone does not remove focusable descendants from the tab order. They would also need extra bookkeeping (toggling `inert` and the Show all button on every demotion and promotion, hiding and clipping layer content, a separate hit target for the peek, and guarding the timeout handler for non-front toasts) and would look ragged unless every layer is forced to the front toast's size. They would simplify only plain CSS motion, not View Transitions. Empty layers stay. Checked by hand on the shipped stack: the next toast is promoted and announced when the front toast closes. Not yet checked in Safari. |
| Q15 | Standalone `swc-toast` is not an intended supported configuration. `swc-toast` is the individual notification element and is designed to be used with `swc-toast-region`. The container and its queue manage placement, stacking, focus behavior, and timing, including auto-dismiss. | Supporting a hand-authored `<swc-toast open>` with no container would put placement and accessibility on the consumer, which is why the container exists. The earlier question of a standalone auto-dismiss timer was carryover from an earlier version of the plan. There is no supported standalone path for that timer to serve. |
| Q17 | `swc-toast` and `swc-toast-region` share one family directory in each package: `core/components/toast/` and `swc/components/toast/`. The shared `toast` entry point exports both family members and `ToastQueue`; `swc-toast.ts` and `swc-toast-region.ts` register the elements. | Team decision: the family directory is named `toast`, rather than matching the region component's `toast-region` name. This is an intentional exception to the usual component-directory naming convention. Standalone Toast remains unsupported (Q15); the shared entry point does not introduce standalone support. |
| Q18 | The collapsed region renders in the browser top layer through native `popover="manual"` on the region element, not through `z-index`. The region keeps `role="region"`, `tabindex="-1"`, and its count label; the attribute adds no role. When a new toast becomes front, the region re-shows only if another top-layer surface covers it, so a new toast stacks above any surface opened since. Re-showing sets `display: none` for a moment, which would cut motion short, so it is skipped when nothing covers the region. The expanded view remains the modal surface (`showModal()`, Q16). | Popover, tooltip, and menu already render in the top layer, so no gen2 floating surface relies on `z-index`. `manual` follows tooltip: showing the region never dismisses an open `auto` popover or menu, and nothing light-dismisses the region. React Spectrum has no `z-index` either, but it gets its stacking by portaling the region to the end of `<body>`, which a custom element placed by the consumer cannot do. Known trade-offs: a click on a toast light-dismisses an open `auto` popover or menu like any outside click, and a consumer's modal dialog covers the region and probably makes it inert (see Q16). |
| Q8 | Motion uses CSS transitions and script animations inside the container's shadow root, not the View Transitions API. As in RSP S2, every move is one 400ms motion on the default `ease` curve, which no Spectrum easing token matches. Layers transition their depth and opacity; the stacked shadow, the scrim, and the expanded-view controls fade. On expand and collapse, only the front toast's background (a `::before` on its surface) changes size, while its message, action, and close button each move on their own, so its text never rewraps. The parts line up by their inline-start edge, so they also move in place in right-to-left layouts. Show all fades out in place over 300ms on expand and fades in over 600ms on collapse, as in RSP S2. The toasts behind the front one zoom between their layers and their list boxes and are cropped, with their content cross-fading; the zoom steps through keyframes so that every visible edge moves one way. The Clear all and Collapse controls are as wide as their buttons, at the view's end edge. They move between their place in the view and a box flush against the front toast's far edge, aligned to its end edge, so their end edge moves in a straight line, where they are zoomed by a fixed 1.15 (`CONTROLS_ZOOM`), so they grow out of the front toast on expand and shrink back into it on collapse, with any number of toasts. The zoom is a design value, not derived from layout, so the motion is the same for any message length. They fade in CSS and paint above the toasts behind the front one. The stacked toasts' elevated drop shadow fades out on expand and back in on collapse, so it never switches on one frame; at rest, a toast outside the stack has `filter: none`. Show all stays the same element while it fades out, so its hover look fades with it. Collapsing is one motion inside the dialog: the front toast takes its stack box, the others shrink into their layers, and the stack that replaces the view looks the same, so nothing moves again. A new toast slides in from past the anchored edge while the toast it pushed back shrinks into its new layer as its content fades; a toast promoted from a layer grows out of it as its content fades in. Both start on the frame of the add or the close, with the closing toast's exit: the new toast's message renders into the live region two frames later, so the container gives the toast its final size up front, measured from a hidden, inert copy that renders its message at once and never announces. On a close, the remaining layers move from where they were to the new stack's far edge in the same motion, and the stack keeps its size until then. The old front toast shrinks to its layer's width without cropping and cross-fades with the layer, which follows it from its box, so the two read as one toast; a promoted toast's content is clipped to its growing background. The container turns off the toast's own entrance with the private `--_swc-toast-enter-*` properties. These private properties, with `--_swc-toast-exit-*` and `--_swc-toast-reduced-exit-duration`, cross from the container into the toast but are deliberately not exposed with `@cssprop`: a toast is supported only inside the container (Q15), and they carry its motion, not a consumer styling option. A closing toast slides out past the anchored edge (the end edge at an end placement): the container sets the toast's private `--_swc-toast-exit-*` properties, and a standalone toast keeps its own short exit. Expanding starts everything on one frame, the scrim and the controls fade included. Every change to the expanded list moves in one pass: a closing toast leaves the layout where it is and slides out, a new toast slides in, and the other toasts (background and parts) and the controls move to their new places. Clear all fades every toast out where it is, with no slide, and fades the stack's layers and shadow with them; the stack keeps its size until they are gone. When the queue empties while expanded, the scrim, the controls, and the toasts fade out before the view closes, and a clearing toast keeps its look, Show all included, until it is gone. No motion ends on a timer: the container waits for its animations and for the toasts' transitions, so slowed playback still lands in place, and the view keeps its width until the collapse ends. The page scroll lock keeps the space of a classic scrollbar, so the page does not shift when the view opens. A collapse that lands under the pointer puts the layers where the hovered stack shows them, and the stack holds that peek until the pointer leaves. With `prefers-reduced-motion`, nothing moves, but nothing swaps on one frame either: toasts fade in and out over 400ms (the container sets the toast's private `--_swc-toast-reduced-exit-duration`), layers cross-fade, and the list and the stack fade into each other on expand and collapse. | Revised from the provisional View Transitions decision after testing in SWC-2654. In Chromium and WebKit, `document.startViewTransition()` does not capture a `view-transition-name` on an element inside a shadow root, or one set on a host from its shadow styles. It captures light-DOM elements slotted into a shadow root, and element-scoped `element.startViewTransition()` works in Chromium only. Using View Transitions would mean moving toasts into the container's light DOM, with document-level `::view-transition-*` CSS, or accepting Chromium-only motion. CSS transitions work in every engine, keep the shadow DOM, and do not block pointer input page-wide. For that, the container cancels the dialog's native <kbd>Escape</kbd> close and runs its own collapse. Differences from RSP S2 that remain: the front toast's background and its parts are not a snapshot cross-fade, so its look changes by moving parts rather than by blending two images, and the front toast paints wholly above the controls instead of only its parts. RSP's controls zoom by the ratio of the stacked front toast's width to the controls' width, a side effect of view transitions stretching snapshots. SWC uses a fixed zoom so the motion is the same for any message length. In Firefox, a closing toast disappears at once instead of sliding or fading out (closing the front toast, closing one in the list, Clear all, and the reduced-motion fade). The closing toast stays rendered for its exit only through a `display` transition with `transition-behavior: allow-discrete`, which Firefox does not support. This is accepted as a known limitation: nothing breaks, and the rest of the motion looked right in a manual check. Countdown state does not follow the visual move: demotion discards it and promotion starts a fresh timeout (Q12). |
| Q16 | The expanded view uses `<dialog>.showModal()`, as `swc-popover`'s `modal` mode does, and registers on the shared `dismissibleStack` while open. It does not close other surfaces before expanding. An open background popover or tooltip is left as the browser leaves it: Chromium closes an open `popover="auto"` on `showModal()`, WebKit leaves it open and inert under the scrim, and a `popover="manual"` tooltip stays open in both. <kbd>Escape</kbd> collapses the expanded view first. A toast added while a consumer's modal dialog is open is inert, so the user cannot reach Show all and cannot expand; if an app opens the expanded view from script, it stacks above the modal and <kbd>Escape</kbd> returns to the modal. | Tested in Chromium and WebKit with the real popover, tooltip, and container (`ExpandedOverPopoverTest`, `ExpandedOverTooltipTest`, `ToastInsideModalTest`). Without `dismissibleStack` registration, a background tooltip's document listener takes <kbd>Escape</kbd> and the expanded view stays open. Accepting the browser's popover behavior needs no code; force-closing would close a consumer's surface they did not ask to close. In Chromium, a modal opened without user activation is grouped with the modal below it, so one <kbd>Escape</kbd> closes both: an app that expands the view from script while its own modal is open, with no user activation since that modal opened, loses both. `swc-popover` modal mode has the same exposure. Not verified in Firefox. Design has not reviewed the inside-a-modal case; the consumer migration guide covers placing a container inside the dialog. |

---

## References

- [Washing machine workflow](../../02_workstreams/02_gen2-component-migration/02_step-by-step/01_washing-machine-workflow.md)
- [gen2 migration status table](../../02_workstreams/02_gen2-component-migration/01_status.md)
- [Component accessibility specification](./component-accessibility-specification.md)
- [CSS style guide — Component Custom Property Exposure](../../../../CONTRIBUTOR-DOCS/02_style-guide/01_css/02_custom-properties.md#component-custom-property-exposure)
- [1st-gen source](../../../../1st-gen/packages/toast/src/Toast.ts)
- [1st-gen tests](../../../../1st-gen/packages/toast/test/toast.test.ts)
- [1st-gen README](../../../../1st-gen/packages/toast/README.md)
- [React Spectrum S2 Toast source](https://github.com/adobe/react-spectrum/blob/main/packages/@react-spectrum/s2/src/Toast.tsx): `variant`, RSP's own `actionLabel` / `onAction` / `shouldCloseOnAction`; SWC uses `actionLabel` and `swc-toast-action` on Toast, with `onAction` and optional `shouldCloseOnAction` owned by the queue, 6s timeout floor, hard-block on actionable auto-dismiss
- [React Aria `useToast`](https://github.com/adobe/react-spectrum/blob/main/packages/react-aria/src/toast/useToast.ts) — `role="alertdialog"`, always-on `tabIndex: 0`, inner `role="alert"`
- [React Stately `useToastState`](https://github.com/adobe/react-spectrum/blob/main/packages/react-stately/src/toast/useToastState.ts) — queue's `unshift()` newest-to-front ordering, `maxVisibleToasts`, `clear()`
- [React Aria `useToastRegion`](https://github.com/adobe/react-spectrum/blob/main/packages/react-aria/src/toast/useToastRegion.ts) — region-wide `pauseAll()`/`resumeAll()`, focus management on toast removal, `role="region"` landmark
- [React Spectrum: Toast (docs)](https://react-spectrum.adobe.com/react-spectrum/Toast.html)
- [Figma: S2 / Web — Toast](https://www.figma.com/design/xHBWBBIe2eo5vwoCeNrC4Q/S2---Web?node-id=9908-3216&m=dev)
- [Figma: deprecated S2 / Web Toast guidelines](https://www.figma.com/design/Mngz9H7WZLbrCvGQf3GnsY/%F0%9F%9A%AB-S2---Web--Deprecated-?node-id=112398-1373&m=dev): Design approves these additional guidelines as a source of truth alongside the current spec, particularly for the container's stacking and expanded behaviors.
- [Spectrum CSS — `spectrum-two` branch, Toast component](https://github.com/adobe/spectrum-css/tree/spectrum-two/components/toast)
- [Badge migration reference](../../02_workstreams/02_gen2-component-migration/02_step-by-step/01_washing-machine-workflow.md#reference-badge-migration)
