<!-- Generated breadcrumbs - DO NOT EDIT -->

[CONTRIBUTOR-DOCS](../../../README.md) / [Project planning](../../README.md) / [Components](../README.md) / Text Field / Text field migration plan

<!-- Document title (editable) -->

# Text field migration plan

<!-- Generated TOC - DO NOT EDIT -->

<details open>
<summary><strong>In this doc</strong></summary>

- [TL;DR](#tldr)
    - [Blocker status](#blocker-status)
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
    - [Must ship: breaking or a11y-required](#must-ship-breaking-or-a11y-required)
    - [Additive: ships when ready, zero breakage for consumers already on 2nd-gen](#additive-ships-when-ready-zero-breakage-for-consumers-already-on-2nd-gen)
- [2nd-gen API decisions](#2nd-gen-api-decisions)
    - [Public API](#public-api)
    - [Behavioral semantics](#behavioral-semantics)
    - [Accessibility semantics notes (2nd-gen)](#accessibility-semantics-notes-2nd-gen)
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

> **Epic SWC-2323** · Planning output. Must be reviewed before implementation begins.
>
> This plan is **provisional**. It was drafted before the Figma `S2 / Web (Desktop scale)` reference and a sibling `spectrum-css@spectrum-two` checkout were available, and before the non-a11y gen1 Jira issue list was pulled. Sections that depend on those inputs are marked. See [Blockers and open questions](#blockers-and-open-questions).
>
> This plan provides recommendations, not just observations. It draws heavily on the [component accessibility specification](./component-accessibility-specification.md), which is authoritative for the 2nd-gen semantic and labelling design and was authored against the approved [forms strategy RFC](../../05_strategies/forms-strategy-rfc.md) (SWC-1888).

---

## TL;DR

- **Scope narrows to single-line.** 1st-gen `sp-textfield` covers both single-line and multiline (`multiline`/`grows`/`rows`). 2nd-gen splits these: `swc-text-field` is **single-line only**, and multiline moves to a separate **`swc-text-area`** component (per the [a11y analysis](./component-accessibility-specification.md#recommendations-swc-text-field)). `multiline`, `grows`, and `rows` therefore leave this component's surface. **Scope split confirmed (Q6).**
- **Labelling and description/error move in-shadow.** 2nd-gen does **not** depend on a migrated `swc-field-label`/`swc-help-text`. Shared mixins render the visible label, required indicator, description, and error message inside the field's own shadow root, eliminating 1st-gen's cross-root ARIA reach-in and two-writer hazard: **`LabellingMixin`** (name/label) and **`FieldDescriptionMixin`** (description/error-text). Form participation uses a shared **`FieldAssociationController`** (SWC-2467) via `ElementInternals`. The controller remains a sequenced dependency delivered under epic SWC-2323 (Q8).
- **Build the controllers iteratively, following the `LinearProgressMixin` precedent.** Progress bar and meter share a single [`LinearProgressMixin`](../../../../2nd-gen/packages/core/mixins/linear-progress-mixin.ts) that owns the typed property surface, `label`/`description` slots (via `SlotPresenceController`), container ids, and the accessible-name dev warning, while staying deliberately silent on each component's own concerns (`role`, animation). The field controllers should be scoped the same way: prove them on `swc-text-field` first, generalize to `number-field`/`color-field`/`text-area`, and refactor toward a richer shared shape only as real similarities surface. Do not over-build the shared abstraction ahead of a second consumer.
- **Headline breaking changes (must ship):** remove `quiet` (removed in S2, Q1); rename `label` → `accessible-label` and add `accessible-labelledby`/`accessible-describedby`, dropping the placeholder-as-`aria-label` fallback in favor of a dev-warning (Q10); drop the `TruncatedValueTooltipController` and its tooltip dependency entirely (Q9).
- **A11y is non-negotiable and well-specified.** Add error association via `aria-describedby` when invalid (not `aria-errormessage`; see [Decision log](#decision-log)), `inputmode`, native form association, `delegatesFocus: true`, and a keyboard-only focus ring that appears on the first keyboard return from supporting text (B12, B14).
- **Largest risks / decisions:** now largely settled: the single-line/multiline split (Q6, confirmed), the field-family sharing model (Q7, direction set: shared controllers, iterate), and the sequenced delivery of the two shared controllers (Q8). The remaining architectural work is executing on the controllers, not choosing the approach.
- **Side-label is core, not additive.** `label-position` (`top`/`side`) is a core layout mode of the field, following the meter/progress-bar precedent in [`LinearProgressMixin`](../../../../2nd-gen/packages/core/mixins/linear-progress-mixin.ts). It is owned by the shared `.swc-FormField` grid, not `field-label`.
- **Deferred, not dropped:** character count, in-field pending (infield progress circle, not yet built), required-without-asterisk styling, the new inline variant, and in-field ContextualHelp. (`prefix` affix was pulled into scope during implementation; see the [Decision log](#decision-log).)

### Blocker status

No hard blockers remain for the plan. The prior blocker, the field-family sharing model, is directionally resolved (see the controllers bullet above and the [Decision log](#decision-log)). Remaining items are non-blocking design/token confirmations (token extraction Q20, label overflow Q24, contrast Q25) and the sequenced controller delivery (Decision log).

Settled decisions are recorded in the [Decision log](#decision-log).

---

## 1st-gen API surface

**Source:** [`1st-gen/packages/textfield/src/Textfield.ts`](../../../../1st-gen/packages/textfield/src/Textfield.ts)
**Version:** `@spectrum-web-components/textfield@1.12.2`
**Custom element tag:** `sp-textfield` (with `sp-textfield[multiline]` serving as the textarea)

The class is split `TextfieldBase` → `Textfield`, where `TextfieldBase extends ManageHelpText(SizedMixin(Focusable, { noDefaultSize: true }))`. `NumberField` and `ColorField` both `extends TextfieldBase`.

### Properties / attributes

| Property | Type | Default | Attribute | Notes |
| -------- | ---- | ------- | --------- | ----- |
| `allowedKeys` | `string` | `''` | `allowed-keys` | Regex of characters permitted to update the value. Niche; undocumented in README. |
| `focused` | `boolean` | `false` | `focused` (reflect) | `@private` internal state driven by `onFocus`/`onBlur`. |
| `invalid` | `boolean` | `false` | `invalid` (reflect) | Value is invalid. |
| `valid` | `boolean` | `false` | `valid` (reflect) | Value is valid (drives the checkmark icon). |
| `label` | `string` | `''` | `label` | Applied as `aria-label` when no visible label; also falls back to `placeholder`. |
| `name` | `string \| undefined` | `undefined` | `name` (reflect) | Form control name. |
| `placeholder` | `string` | `''` | `placeholder` | Placeholder text; also used as `aria-label` fallback (1st-gen). |
| `type` | `TextfieldType` | `'text'` | `type` (reflect) | `text \| url \| tel \| email \| password`. Backed by a private `_type` to reflect invalid values. |
| `pattern` | `string \| undefined` | `undefined` | `pattern` | Native validation pattern. |
| `grows` | `boolean` | `false` | `grows` (reflect) | Multiline autosize. **(→ `swc-text-area`)** |
| `maxlength` | `number` | `-1` | `maxlength` | `-1` sentinel = unset. |
| `minlength` | `number` | `-1` | `minlength` | `-1` sentinel = unset. |
| `multiline` | `boolean` | `false` | `multiline` (reflect) | Renders `<textarea>`. **(→ `swc-text-area`)** |
| `rows` | `number` | `-1` | `rows` | Multiline rows. **(→ `swc-text-area`)** |
| `readonly` | `boolean` | `false` | `readonly` (reflect) | Non-editable but focusable. |
| `required` | `boolean` | `false` | `required` (reflect) | Invalid when empty. |
| `quiet` | `boolean` | `false` | `quiet` (reflect) | No visible background. **Removed in S2.** |
| `value` | `string \| number` | `''` | (property; not reflected) | `TextfieldBase` allows `string \| number`; `Textfield` narrows to `string`. |
| `autocomplete` | union incl. `'list' \| 'none'` | `undefined` | `autocomplete` (reflect) | Widened with combobox-only tokens in 1st-gen. |
| `truncatedValueTooltipPlacement` | `Placement` | `'bottom'` | `tooltip-placement` | Placement of the truncated-value tooltip. **Dropped in 2nd-gen.** |
| `size` (SizedMixin) | `'s' \| 'm' \| 'l' \| 'xl'` | none (`noDefaultSize`) | `size` (reflect) | Effective default `m` via CSS/consumers. |
| `disabled`, `autofocus`, `tabIndex` (Focusable) | — | — | `disabled`, `autofocus`, `tabindex` | Standard focusable surface. |

### Methods

| Method | Signature | Notes |
| ------ | --------- | ----- |
| `setSelectionRange` | `(start: number, end: number, direction?: 'forward' \| 'backward' \| 'none') => void` | Delegates to the inner input/textarea. |
| `select` | `() => void` | Selects all text. |
| `checkValidity` | `() => boolean` | Runs native + pattern/minlength checks and sets `valid`/`invalid`. |
| `focus` / `focusElement` | (Focusable) | Focus delegates to the inner control. |

### Events

- `input`: value changed (native, re-dispatched through the control).
- `change`: value change committed by the user; re-dispatched with `{ bubbles: true, composed: true }`.

### Slots

| Slot | Content | Notes |
| ---- | ------- | ----- |
| `help-text` | Default / non-negative help text | Provided by the `ManageHelpText` mixin. |
| `negative-help-text` | Help text shown when `invalid` | Self-managed based on `invalid`. |

### CSS custom properties

1st-gen exposes a large `--mod-textfield-*` / `--mod-text-area-*` modifier surface (border colors across every focus/hover/invalid permutation, spacing, typography, icon sizing/spacing, character-count spacing, width/height). See the [rendering-and-styling migration analysis](../textfield/rendering-and-styling-migration-analysis.md) for the full list.

This full modifier surface will not be carried forward to 2nd-gen.

### Shadow DOM output (rendered HTML)

Single-line:

```html
<div id="textfield">
  <!-- state icon when invalid or valid -->
  <sp-icon-alert id="invalid" class="icon"></sp-icon-alert>
  <input
    name="…"
    type="text"
    aria-describedby="sp-help-text-…"
    aria-label="…"
    aria-invalid="true"
    class="input"
    placeholder="…"
    .value="…"
    ?disabled ?required ?readonly
    autocomplete="…"
  />
</div>
<!-- truncated-value tooltip controller output -->
<!-- help-text container (from ManageHelpText), aria-live="assertive" -->
```

Multiline (`<textarea>`, optionally with a `#sizer` div when `grows` and `rows === -1`) is structurally the same wrapper; this path becomes `swc-text-area`.

---

## Dependencies

| Package | Version | Role |
| ------- | ------- | ---- |
| `@spectrum-web-components/base` | workspace | `SizedMixin`, `Focusable` host, Lit `html`/directives (`ifDefined`, `live`). |
| `@spectrum-web-components/help-text` | workspace | `ManageHelpText` mixin (slotted help/negative-help text). **Replaced by the shared `LabellingMixin` and `FieldDescriptionMixin` in 2nd-gen.** |
| `@spectrum-web-components/shared` | workspace | `Focusable`. |
| `@spectrum-web-components/icon` | workspace | Checkmark icon styles. |
| `@spectrum-web-components/icons-ui` | workspace | `sp-icon-checkmark100` (valid icon). |
| `@spectrum-web-components/icons-workflow` | workspace | `sp-icon-alert` (invalid icon). |
| `@spectrum-web-components/overlay` | workspace | `Placement` type for the truncated-value tooltip. **Dropped in 2nd-gen.** |
| `TruncatedValueTooltipController` (internal) | — | Custom overlay/tooltip revealing a truncated value. **Dropped in 2nd-gen.** |
| `LabellingMixin` + `FieldDescriptionMixin` | workspace | In-shadow label, required indicator, description, and error rendering for `swc-text-field`; implemented in the shared core mixin path. |
| `FieldAssociationController` (SWC-2467) | workspace | `ElementInternals` form participation, including form value, reset, disabled cascade, and validity behavior; implemented and wired into `TextFieldBase`. |

**Reverse dependencies (1st-gen).** `NumberField` and `ColorField` both `extends TextfieldBase`: `NumberField` overrides `value` (number), `handleInput`, and `renderField` (wraps stepper buttons) and drives the truncation tooltip's `syncTooltipText`; `ColorField` overrides `value`, `render`, and `checkValidity`. The extension points they rely on (`handleInput`, `handleChange`, `renderField`, value coercion) must have clean equivalents in the 2nd-gen core base or shared controllers, and the dropped `syncTooltipText` coupling must be re-solved without the tooltip when `number-field` migrates. These reverse dependencies drive the shared-base decision (Q7).

---

## Open gen1 issues

<!-- Provisional: no Jira tool was available while drafting. Populate from a JQL export `component = "Textfield" AND type in (Bug, Story) AND status != Done AND labels not in (a11y, gen2)`, excluding Epics/Initiatives. The a11y-labelled issues live in the accessibility analysis's own Jira table and are intentionally NOT duplicated here. -->

| Jira | Type | Status (snapshot) | Summary |
| ---- | ---- | ----------------- | ------- |
| _TBD_ | — | — | Pending Jira export for non-a11y gen1 `sp-textfield` issues (Q18). |

> Candidates to verify (labels unknown without Jira access; include only if **not** `a11y`/`gen2`-labelled and not `Done`): [SWC-1078](https://jira.corp.adobe.com/browse/SWC-1078) (truncated placeholder: relevant since the truncation tooltip is dropped), [SWC-847](https://jira.corp.adobe.com/browse/SWC-847) (invalid border colors), [SWC-713](https://jira.corp.adobe.com/browse/SWC-713) (validation icons not responsive to resize). These surfaced in the accessibility analysis's Jira table; confirm labels before promoting them into the table above.

## Migration sequencing and prerequisites

### Dependency-aware recommendation

Migrate `swc-text-field` **first among the field family**, using it as the proving ground for shared field behavior:

1. **`LabellingMixin` + `FieldDescriptionMixin`:** render the label, required indicator, description, and error message in-shadow via shared render directives and the shared stylesheet. They expose the accessible naming and description behavior used by `swc-text-field`; future field-family generalization remains iterative.
2. **`FieldAssociationController`** (SWC-2467): wraps the host's `ElementInternals` for `setFormValue()`, reset-to-default, the `fieldset[disabled]` cascade, and the validity reads. Note `static formAssociated` (read off the constructor at element-definition time) and `attachInternals()` (element-only) cannot live on a plain controller; each host declares them, passes its `attachInternals()` result in, restores the controller's `defaultValue` on `formResetCallback()`, and delegates `formDisabledCallback()` to the controller. Centralizing that host-side boilerplate (plus the `name`/`value`/`disabled` surface) into a shared mixin or base is deferred until a second consumer demonstrates the need, per the `LinearProgressMixin` precedent.

`swc-text-field` is the simplest consumer of these shared field resources, so it is the right proving ground before `number-field`, `color-field`, and `text-area` adopt them.

### Related components and ordering notes

- **`swc-text-area`**: the multiline sibling extracted from 1st-gen `sp-textfield[multiline]`. Should follow `swc-text-field` and reuse the same field resources. Has its own [accessibility analysis](../text-area/component-accessibility-specification.md).
- **`number-field`, `color-field`**: both `extends TextfieldBase` in 1st-gen. In 2nd-gen they should consume the same field resources; whether they also share a base class is Q7.
- **`help-text`, `field-label`**: only *analyzed*, not migrated. Deliberately **not** prerequisites: 2nd-gen renders label/description/error in-shadow via `LabellingMixin` and `FieldDescriptionMixin` instead of composing separate elements.
- **`tooltip`, `progress-circle`**: migrated. `tooltip` is no longer needed here (truncation tooltip dropped). `progress-circle` is not the pending surface; **`infield-progress-circle`** is, and it is not yet built (defers in-field pending, Q15).
- **Shared `_lit-styles/` fragment**: the label/required/description/error stylesheet is a genuine shared structural pattern across every field that adopts `LabellingMixin` and `FieldDescriptionMixin` (`2nd-gen/packages/swc/stylesheets/_lit-styles/` already hosts `pending-spinner.css` as precedent). Recommend it live as a shared fragment created and owned alongside the controllers and consumed by `text-field`, not authored inside `text-field`. Name the classes **generically for the whole form family, not per-component** (e.g. `.swc-FormFieldLabel`, `.swc-FormFieldDescription`, `.swc-FormFieldErrorText`) and name the stylesheet `form-fields`. The render-root wrapper should be a shared `.swc-FormField` that sets up a CSS **grid template** reused across all form components, with a `label-position="side"` grid variant supporting the core side-label mode (C1):

  ```css
  .swc-FormField {
    display: grid;
    grid-template-areas:
      'label'
      'input'
      'messages';
  }

  :host([label-position='side']) .swc-FormField {
    grid-template-areas:
      'label input'
      '. messages';
  }
  ```

  The grid must support both `label-position` modes (`top`/`side`) from the start, since side-label is core (C1). These styles should **live in the shared `form-fields` stylesheet from the start** (text-field is the first consumer, not the owner), not authored inside `text-field`. For the render structure, follow the [shared render templates](../../../02_style-guide/02_typescript/09_rendering-patterns.md) style guide (the `card-template.ts` pattern): a standalone function taking an options object (static values, optional render callbacks, event-handler pass-throughs) and returning a `TemplateResult`. Where that shared template file lives is the open decision in Q22. Do not over-build the grid for genuinely deferred features (e.g. character counter) before they are scheduled. Fragment location/ownership is Q22.
- **Global element stylesheet**: no `stylesheets/global/global-text-field.css` is anticipated (text-field is not a bare global element like link/button). Mark **N/A** unless Design wants a global input baseline.

---

## Changes overview

> **Priority framing:**
>
> - **Must ship** items define the in-scope work required for this migration: breaking changes, a11y requirements, and **core features** (e.g. `label-position`).
> - **Additive** items are typically deferred or out of scope unless explicitly pulled in.
> - **Accessibility is non-negotiable**: all a11y requirements ship as part of this migration.
> - **Breaking changes** are assessed on merit; some must ship now to avoid a second, more disruptive migration later.

### Must ship: breaking or a11y-required

#### API and naming

| #   | What changes | 1st-gen behavior | 2nd-gen behavior | Consumer migration path |
| --- | ------------ | ---------------- | ---------------- | ----------------------- |
| B1 | Remove `quiet` | `quiet` attribute renders a no-background field | Attribute removed (confirmed by Design; sources: [rendering analysis](../textfield/rendering-and-styling-migration-analysis.md#css-spectrum-2-changes) + Figma matrix) | Remove `quiet`; dense/table use case maps to the inline variant (Q17). |
| B2 | Rename `label` → `accessible-label` | `label` sets `aria-label` and falls back to `placeholder` | `accessible-label` sets `aria-label`; placeholder fallback removed and dev-warned; visible label is slotted and rendered in-shadow (source: [a11y analysis](./component-accessibility-specification.md#aria-roles-states-and-properties)) | Rename `label` → `accessible-label`, or provide a slotted visible label. Unlabeled fields now dev-warn. |
| B3 | Split multiline into `swc-text-area` | `sp-textfield[multiline]` | `swc-text-field` is single-line only; use `swc-text-area` for multiline | Replace `<sp-textfield multiline>` with `<swc-text-area>`; `grows`/`rows` move there. |
| B4 | Drop truncated-value tooltip | `TruncatedValueTooltipController` + `tooltip-placement` | Removed; full value reachable natively; optional pointer-only `title` (source: [a11y analysis](./component-accessibility-specification.md#aria-roles-states-and-properties)) | Remove `tooltip-placement`; no replacement needed. |
| B5 | Narrow `autocomplete` type | Union widened with combobox-only `'list'`/`'none'` | Dedicated `autocomplete` type without combobox tokens (source: [a11y analysis](./component-accessibility-specification.md#aria-roles-states-and-properties)) | Combobox tokens move to the combobox component; ordinary tokens unaffected. |
| B15 | Rename help/error slots | `help-text` / `negative-help-text` slots (from `ManageHelpText`) | `description` / `error-text` slots, matching React Spectrum and the `LinearProgressMixin` precedent | Rename `slot="help-text"` → `slot="description"` and `slot="negative-help-text"` → `slot="error-text"`. |
| B16 | Consolidate authored statuses | Separate `disabled`, `readonly`, `invalid`, and `valid` booleans | Optional `fieldStatus` / `field-status` with one value: `disabled`, `invalid`, `valid`, or `readonly`; default `undefined`, no aliases | Replace the boolean with its corresponding status value. Clear it with `undefined` or remove the attribute; keep `required` separate. |

#### Styling and visuals

| #   | What changes | 1st-gen behavior | 2nd-gen behavior | Consumer migration path |
| --- | ------------ | ---------------- | ---------------- | ----------------------- |
| B6 | `--mod-*` surface removed | ~60 `--mod-textfield-*`/`--mod-text-area-*` custom properties | Not exposed; a small reviewed `--swc-*` set only | Remove `--mod-*` overrides; file requests for any needed `--swc-*`. |
| B7 | Validation icons updated | `Alert` (invalid), simple `Checkmark` (valid) | `AlertTriangle` (invalid) ships; the valid **checkmark is deferred** (source: [rendering analysis](../textfield/rendering-and-styling-migration-analysis.md#css-spectrum-2-changes)) | Internal; no consumer action. Invalid icon stays `aria-hidden`. |

> **Valid-state icon (deferred):** the valid checkmark is **not shown in React Spectrum or the newer Figma**, and per Design and RS it is **deferred** (tracked as additive A8). Consumers can author `field-status="valid"`; only the icon is deferred.

#### Accessibility and behavior

| #   | What changes | 1st-gen behavior | 2nd-gen behavior | Consumer migration path |
| --- | ------------ | ---------------- | ---------------- | ----------------------- |
| B8 | In-shadow labelling | `sp-field-label` reaches across shadow roots to set `aria-label`; two-writer hazard | `LabellingMixin` and `FieldDescriptionMixin` render label/required/description/error in one shadow root; single writer by construction | Prefer slotted label or `accessible-label`; external association via `accessible-labelledby`. |
| B9 | Associate the error via `aria-describedby` | none | While `field-status="invalid"`, replace the description with the slotted `error-text` in the input's `ariaDescribedByElements`; `aria-errormessage` is intentionally not used (see [Decision log](#decision-log)) | None (additive AT improvement). |
| B10 | Add `inputmode` | none | Author-settable virtual-keyboard hint | None (additive). |
| B11 | Native form association | Named `<input>` only; no `ElementInternals` | `FieldAssociationController` (`ElementInternals`), incl. `fieldset[disabled]` cascade and form reset | None for basic forms; gains reset/disabled cascade. |
| B12 | Keyboard-focus differentiation | Same focus styling for pointer and keyboard | Keyboard-only focus ring, JS modality tracking + `keyboard-focused` custom state (fixes [WCAG 2.4.7](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html); see [Decision log](#decision-log)) | None (visual/a11y fix). |
| B13 | Help/error `aria-live` | Container defaults to `aria-live="assertive"` | No default live region; same-root `aria-describedby` covers the common case (polite only if truly needed) | None. |
| B14 | Focus routing | Host-level focus indirection | `delegatesFocus: true` preserves native label activation and autofocus; supporting-text clicks do not activate the input | No application markup change. |

> **Note on B12 (updated in PR review):** browser heuristics for text inputs match `:focus-visible` on **either** pointer clicks **or** keyboard access, so CSS alone cannot show the ring for keyboard only. The decision (see [Decision log](#decision-log)) is to match React Spectrum: show the focus ring on **keyboard focus only**, suppressing it on pointer/touch. This is done by tracking modality in JS and exposing a `keyboard-focused` custom state the stylesheet keys the ring off of, rather than `:focus-visible` alone. The focus border-color change (shown for both modalities) remains the "field is active" indicator on pointer.

#### Core layout

| #   | What ships | 2nd-gen behavior | Consumer migration path |
| --- | ---------- | ---------------- | ----------------------- |
| C1 | `label-position` (`top`/`side`) | Core layout mode: the visible label renders above (`top`, default) or beside (`side`) the input. Owned by the shared `.swc-FormField` CSS grid, following the meter/progress-bar precedent in [`LinearProgressMixin`](../../../../2nd-gen/packages/core/mixins/linear-progress-mixin.ts), **not** `field-label`. Reclassified from additive to core. | None (new capability; default `top` matches prior single-position behavior). Ships with the shared form-field styles. |

### Additive: ships when ready, zero breakage for consumers already on 2nd-gen

> The former item A3 (side-label position) was reclassified as a core feature; see item C1 in the Core layout table above.

| #   | What is added | Notes |
| --- | ------------- | ----- |
| A1 | Character count | 1st-gen never implemented it, and React Spectrum does not support it yet, so deferral is confirmed. If added later it will need a dedicated a11y plan: `aria-describedby` alone is not sufficient given the complexities of announcing a live count. |
| A2 | In-field pending state | **Documented in Spectrum CSS** as a boolean `Loading` state (rendered via `spectrum-InfieldProgressCircle`; see the DOM in the [rendering analysis](../textfield/rendering-and-styling-migration-analysis.md#css-spectrum-2-changes)). Not yet shown in React Spectrum or the Figma state matrix Design shared, so reconcile the gap with Design. Depends on `infield-progress-circle` (not yet built). SWC terminology is "pending"; Spectrum CSS calls it "Loading"; align naming when scheduled. |
| A4 | Required-without-asterisk styling | S2 adds `isRequiredWithoutAsterisk`; needs Design confirmation (Q4). |
| A5 | Inline text-field variant | New in S2; **published in Figma** (the source of truth) as a separate "Text field (In-line)" component: corrects the earlier "not in Figma yet." Not yet built in SWC and **not yet supported in React**. Deferral confirmed; whether to schedule it now is Q17. |
| A6 | `prefix` affix | **Pulled into scope** during implementation (was deferred pending a Design decision; Design confirmed doing it now). Ships as a non-interactive `prefix` slot for leading content (icon, symbol, avatar). See the [Decision log](#decision-log). |
| A7 | In-field ContextualHelp | RS supports; future shared field description source. Placement follows RS lead (next to the label), presuming RS validated with Design; see Q23. |
| A8 | Valid-state checkmark icon | Deferred per Design and RS response (not shown in React Spectrum or the newer Figma). `field-status="valid"` stays in the API for consumers; only the icon is deferred. Revisit if Design reintroduces it. |

---

## 2nd-gen API decisions

These are derived from the 1st-gen implementation, the [component accessibility specification](./component-accessibility-specification.md), the [rendering-and-styling analysis](../textfield/rendering-and-styling-migration-analysis.md), the approved forms strategy (SWC-1888), and React Spectrum. The Figma `S2 / Web (Desktop scale)` visual spec and a `spectrum-css@spectrum-two` checkout were not available while drafting; visual-matrix items are provisional.

- **Confirmed**: directly supported by source material
- **Inferred**: recommended from multiple signals, not stated in one authoritative source
- **Open question**: unresolved; see [Blockers and open questions](#blockers-and-open-questions)

### Public API

#### Properties / attributes (2nd-gen)

| Property | Type | Default | Attribute | Notes |
| -------- | ---- | ------- | --------- | ----- |
| `accessibleLabel` | `string` | `''` | `accessible-label` | **Confirmed.** Sets `aria-label` on the input. Replaces 1st-gen `label`. |
| `accessibleLabelledby` | element refs | — | `accessible-labelledby` | **Confirmed.** External labelling via `ariaLabelledByElements` (grid header case). |
| `accessibleDescribedby` | element refs | — | `accessible-describedby` | **Confirmed.** External description via `ariaDescribedByElements`. |
| `value` | `string` | `''` | (property) | **Inferred.** Single-line value is a string; drop the `string \| number` base union (that was for `number-field`). |
| `name` | `string \| undefined` | `undefined` | `name` (reflect) | **Confirmed.** Form control name. |
| `type` | `'text' \| 'url' \| 'tel' \| 'email' \| 'password'` | `'text'` | `type` (reflect) | **Confirmed.** Closed 1st-gen set; `search` and `number` are intentionally excluded (own components), diverging from React Spectrum's open union (Q27). Unsupported values render and sanitize as `text`, while `validateEnum` warns about the authored value in debug mode; no `_type` backing property (Q13). |
| `placeholder` | `string` | `''` | `placeholder` | **Confirmed.** Never the accessible name; no `aria-placeholder`. |
| `pattern` | `string \| undefined` | `undefined` | `pattern` | **Confirmed.** |
| `inputmode` | `string \| undefined` | `undefined` | `inputmode` | **Confirmed.** New; virtual-keyboard hint. |
| `autocomplete` | dedicated token type | `undefined` | `autocomplete` (reflect) | **Confirmed.** No combobox tokens. |
| `maxlength` / `minlength` | `number` | `undefined` | `maxlength` / `minlength` | **Inferred.** Prefer `undefined` over the `-1` sentinel. |
| `required` | `boolean` | `false` | `required` (reflect) | **Confirmed.** Native `required`; no `aria-required`. Not set on the input while `field-status="readonly"`, because a read-only field is barred from validation. |
| `fieldStatus` | `'disabled' \| 'invalid' \| 'valid' \| 'readonly' \| undefined` | `undefined` | `field-status` (reflect) | **Confirmed (forms checkpoint).** Replaces the four writable status booleans without aliases. Invalid drives error presentation, `aria-invalid`, description association, and `customError`; valid does not bypass constraints and has no checkmark. Disabled and read-only preserve native form semantics: the component bars them from constraint validation itself (`willValidate` is `false`) and does not mirror `disabled` or `readonly` as host attributes. A `disabled` custom state (`:state(disabled)`, set for the authored status and the `<fieldset disabled>` cascade) is the single styling hook. The status values live in the shared core `FieldStatus` type. `required` remains independent. |
| `labelPosition` | `'top' \| 'side'` | `'top'` | `label-position` (reflect) | **Confirmed (core).** Places the visible label above (`top`) or beside (`side`) the input. Owned by the shared `.swc-FormField` grid, mirroring the meter/progress-bar `label-position` in `LinearProgressMixin` (C1). |
| `necessityIndicator` | `'icon' \| 'label'` | `'icon'` | `necessity-indicator` (reflect) | **Confirmed.** Marks the visible label with an asterisk for required fields, or with `(required)` / `(optional)` text when `label` is selected. Only the decorative icon is hidden from assistive technology; text contributes to the accessible name. Native `required` remains unchanged. |
| `size` | `'s' \| 'm' \| 'l' \| 'xl'` | `'m'` | `size` (reflect) | **Inferred.** Give an explicit default `m` (drop `noDefaultSize`). |
| `allowedKeys` | `string` | `''` | `allowed-keys` | **Open question (Q11).** Niche 1st-gen quirk; carry forward or drop. |
| `focused` | — | — | — | **Inferred: remove.** Replace the reflected `focused` attribute with CSS `:focus-visible`/`:focus-within` (Q12). |
| `quiet`, `multiline`, `grows`, `rows`, `truncatedValueTooltipPlacement` | — | — | — | **Removed** (see B1, B3, B4). |

#### Visual matrix (2nd-gen)

**Visual axes confirmed by the received S2 state matrix (2026-08-18); exact token values still to be extracted from Figma (the source of truth), Q20.** Axes: sizes `s`/`m`/`l`/`xl`; label position **top and side** (both present at every size; a core layout mode, C1, Q2); states default / hover / focus+hover / focus+not-hover / disabled; content empty / value / placeholder; invalid (red border + trailing AlertTriangle + error message). No `quiet` column (removed, Q1). **Not shown in the matrix:** an explicit valid/checkmark state (deferred, A8) and the pending/`Loading` state (A2: documented in Spectrum CSS but absent from the shared Figma matrix and React Spectrum). Read-only intentionally has no distinct visual treatment (follows RS; Q3 resolved). Character count and in-field pending remain additive (A1, A2).

#### Slots (2nd-gen)

| Slot | Content | Notes |
| ---- | ------- | ----- |
| `label` | Visible label content | **Inferred.** Rendered in-shadow as a real `<label for>` by `LabellingMixin`. Named `label` slot, matching the `LinearProgressMixin` precedent. |
| `description` | Guidance / non-error help text | **Confirmed (renamed).** Was 1st-gen `help-text`; renamed to `description` to match React Spectrum and the `LinearProgressMixin` precedent, and to disambiguate from contextual-help content. Associated via same-root `aria-describedby` only when present. |
| `error-text` | Error message shown when `field-status="invalid"` | **Confirmed (renamed).** Was 1st-gen `negative-help-text`; renamed to `error-text` for simplicity and to match design terminology. Replaces the description in `aria-describedby` while invalid; `aria-errormessage` is intentionally not used (see [Decision log](#decision-log)). |

#### CSS custom properties (2nd-gen)

No `--mod-*` properties will be exposed. New `--swc-*` component-level properties may be introduced where needed; these are additive and not breaking. See [Component Custom Property Exposure](../../../../CONTRIBUTOR-DOCS/02_style-guide/01_css/02_custom-properties.md#component-custom-property-exposure).

Each exposed `--swc-*` property must be documented with a `@cssprop` JSDoc tag on the primary SWC component class.

Initial expectation for Text field is a small reviewed set (likely field width/min-width).

### Behavioral semantics

- **Validation:** keep native constraint validation via a real `<input>`; `checkValidity()` remains public. Reflect `required`/`pattern`/`minlength`/`maxlength` to the native input. Application-authored `field-status="invalid"` sets `customError` and blocks validation/submission for eligible fields. Its validation message comes from the plain text of `error-text`, with "Enter a valid value." as the missing/empty-text fallback. Observe message edits, replacement content, and slot reassignment. Clearing invalid status clears its derived error without bypassing native constraints. The host does not expose `setCustomValidity()`. Typing and native validation failures do not automatically change `fieldStatus` or error presentation. Disabled and read-only fields remain barred from validation. Recommend `novalidate` with application-controlled checks and inline errors; explicit `reportValidity()` can still request native reporting. Component-level native-bubble suppression and the broader validation-behavior model (RS `native` vs `aria`, custom `validate`, server-error orchestration) remain deferred to the forms-strategy work (Q19).
- **Form reset:** `TextFieldBase.formResetCallback()` restores the initial `value` attribute, or an empty string when absent, and clears `valid` or `invalid` status. Disabled and read-only status, including inherited fieldset disabling, are preserved. Native constraints still apply, and reset does not emit `input` or `change` events. Browser state restoration remains separate and does not clear application-controlled status.
- **Form state restoration:** `TextFieldBase.formStateRestoreCallback()` restores saved string state supplied by the browser, including an empty string. It uses the existing value sanitization and form-value synchronization without emitting `input` or `change` events or changing the authored reset value. Non-string state is not applicable to this string-valued field and leaves its value unchanged.
- **Events:** keep `input` and `change` (composed, bubbling), matching native semantics.
- **Selection API:** keep `setSelectionRange()` and `select()`.
- **Focus:** preserve native label activation, validation focus, and autofocus with `delegatesFocus: true`. Clicking plain supporting text moves browser focus to an internal message container, not the input. Its `tabindex="-1"` adds no tab stop, and its focus has no visible outline. Preserve text selection and link indicators. The first keyboard return restores the input's ring (B12, B14 in the [Decision log](#decision-log)).
- **Truncated value:** no reveal mechanism; native caret/selection/scroll suffices; optional pointer-only `title` mirroring `value`.

### Accessibility semantics notes (2nd-gen)

Authoritative source: [component accessibility specification](./component-accessibility-specification.md). Key points: host sets no `role` (native `<input>` supplies `textbox`); exactly one accessible-name writer via `LabellingMixin` in precedence order `accessible-labelledby` > `accessible-label` > slotted label; `aria-invalid` only when invalid (never explicit `"false"`); the error replaces the description in `aria-describedby` while invalid (not `aria-errormessage`; see [Decision log](#decision-log)); validation icon stays `aria-hidden`; `readonly` and `disabled` stay distinct in tab order; no default `aria-live="assertive"`.

---

## Architecture: core vs SWC split

> The 1st-gen component is a **reference only**; 2nd-gen is built independently. Neither generation imports from the other.

Follow the [Badge migration reference](../../02_workstreams/02_2nd-gen-component-migration/02_step-by-step/01_washing-machine-workflow.md#reference-badge-migration) for the core/SWC split.

| Layer    | Path                                            | Contains                                                                                                                                                                                                 |
| -------- | ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Core** | `2nd-gen/packages/core/components/text-field/`  | `TextField.base.ts`, `TextField.types.ts`, enum/required validation, value normalization, and wiring of the shared `LabellingMixin`, `FieldDescriptionMixin`, and `FieldAssociationController`. No rendering.                 |
| **SWC**  | `2nd-gen/packages/swc/components/text-field/`   | `TextField.ts`, `text-field.css`, `swc-text-field` registration, stories, tests, and S2 rendering/styling.                                                                                              |

Planned rendering shape:

- Core owns API normalization, enum/required dev-warnings (via `validateEnum`/`warnIf`), value/validity state, and controller wiring.
- SWC renders: a `.swc-FormField swc-TextField` wrapper containing the shared mixin output (label, required indicator, description/error), the real `<input class="input">`, and the invalid icon (`aria-hidden`).

**Field-family sharing (Q7, direction confirmed).** The 1st-gen `TextfieldBase` inheritance (used by `number-field`/`color-field`) is expressed in 2nd-gen through shared field resources: `text-area`, `number-field`, and `color-field` compose the same `LabellingMixin`, `FieldDescriptionMixin`, and `FieldAssociationController` rather than deep-inheriting a single class. This mirrors how meter and progress-bar share the [`LinearProgressMixin`](../../../../2nd-gen/packages/core/mixins/linear-progress-mixin.ts) while keeping component-specific concerns (there: `role`/animation; here: `type`/validation/stepper) in each component's own base. Prove the resources on `swc-text-field` first, then generalize; introduce a small shared base only if a second consumer demonstrates the need. Iterate rather than over-engineering the shared abstraction ahead of that second consumer.

---

## Migration checklist

### Preparation (this ticket)

- [x] 1st-gen API surface documented
- [x] Dependencies identified
- [x] Breaking changes documented
- [x] 2nd-gen API decisions drafted
- [x] Plan reviewed by at least one other engineer (PR review feedback incorporated)

### Setup

- [x] Create `2nd-gen/packages/core/components/text-field/` (`TextField.base.ts`, `TextField.types.ts`, `index.ts`)
- [x] Create `2nd-gen/packages/swc/components/text-field/` (`TextField.ts`, `text-field.css`, `index.ts`, `swc-text-field.ts`)
- [x] Wire exports in both `package.json` files — core `package.json` gained explicit `./components/text-field` entries (`exports` + `typesVersions`); the SWC `package.json` uses wildcard exports (`./components/*`, `./components/*.js`), so no change was needed there
- [ ] Check out `spectrum-css` at `spectrum-two` branch as sibling directory — deferred to Phase 5 (styling); not needed to build the scaffold
- [x] Confirm the shared `LabellingMixin`, `FieldDescriptionMixin`, and `FieldAssociationController` are available and wired into `text-field`; the original `LabellingController` proposal is superseded for this implementation

> **Phase 2 note.** Stories and tests were intentionally not scaffolded in Phase 2; they are authored in their dedicated phases (Testing / Documentation). The scaffold render in `TextField.ts` is a minimal `.swc-TextField` wrapper with a bare `<input>` and no API wiring, sufficient to confirm the build passes.

### API

#### Naming and public surface

- [x] `TextField.types.ts`: define `TextFieldType`, the `size` union, and the `label-position` (`top`/`side`) union; export public types
- [x] Unsupported input types render and sanitize as `text`, preserving the authored value for enum warnings; cover initial values and type changes in Chromium, Firefox, and WebKit
- [x] `TextField.base.ts`: implement `accessible-label`, `value` (string), `type`, `placeholder`, `pattern`, `inputmode`, `autocomplete`, `maxlength`/`minlength`, `fieldStatus`, `required`, `label-position` (core; default `top`), `necessity-indicator`, `size`, form validity, and selection methods. `accessible-labelledby`/`accessible-describedby` are implemented through the shared mixin path
- [x] Make application-authored `field-status="invalid"` block eligible native validation using slotted error text; remove host `setCustomValidity()` and test message updates, pre-render content, clearing, native submission, and disabled/read-only behavior
- [x] Replace the writable status booleans with optional `fieldStatus`, without aliases; project native host/input disabled and read-only state, retain the existing controller and mixins, and migrate affected examples, docs, styles, and tests
- [x] Remove `quiet`, `multiline`, `grows`, `rows`, `focused`, `tooltip-placement` from the 2nd-gen API; leave the 1st-gen API unchanged, without new deprecation annotations or warnings, per PR review
- [ ] Resolve `allowedKeys` (Q11) before finalizing the surface

#### Alignment checks

- [ ] Verify property names and defaults against Figma `S2 / Web (Desktop scale)` and [React Spectrum TextField](https://react-spectrum.adobe.com/TextField)
- [ ] Confirm the `type`/`autocomplete` token sets with the a11y reviewer

### Styling

> Follow the [CSS style guide](../../../../CONTRIBUTOR-DOCS/02_style-guide/01_css/) as the source of truth. Key references: [migration steps](../../../../CONTRIBUTOR-DOCS/02_style-guide/01_css/04_spectrum-swc-migration.md), [custom properties](../../../../CONTRIBUTOR-DOCS/02_style-guide/01_css/02_custom-properties.md), [anti-patterns](../../../../CONTRIBUTOR-DOCS/02_style-guide/01_css/05_anti-patterns.md).

- [x] Add `.swc-TextField` to the internal wrapper in `render()`; keep styling off `:host`
- [x] Declare private minimum-height properties on the internal control, including size variants, rather than on `:host`
- [ ] Copy S2 source from `spectrum-css` `spectrum-two` branch `index.css` (not `/dist`) into `text-field.css` as baseline
- [x] Consume the shared label/description/error stylesheet fragment (the `form-fields` stylesheet: `.swc-FormField` grid, `.swc-FormFieldLabel`/`.swc-FormFieldDescription`/`.swc-FormFieldErrorText`) from `_lit-styles/`; author these styles in the shared `form-fields` stylesheet from the start (text-field is the first consumer), not inside `text-field` (Q22)
- [x] Implement both `label-position` modes (`top` default, `side`) via the `.swc-FormField` grid variant (C1)

#### Visual model and regressions

- [x] Implement keyboard-only focus ring (Modality tracking + `keyboard-focused` state) (B12)
- [ ] Verify i18n size modifiers (`:lang(ja)`, `:lang(ko)`, `:lang(zh)`) if present in S2 source
- [ ] Add `@cssprop` JSDoc tag for every exposed `--swc-*` property
- [ ] Pass stylelint (property order, `no-descending-specificity`, token validation)

### Accessibility

<!-- Sourced from component-accessibility-specification.md summary checklist. -->

#### Naming and semantics

- [x] `LabellingMixin` and `FieldDescriptionMixin` render label/required/description/error in-shadow via shared directives (no external `field-label`/`help-text`, no cross-root reach-in)
- [x] Exactly one accessible-name writer; precedence `accessible-labelledby` > `accessible-label` > slotted label; no conflicting combinations
- [x] Placeholder is never the accessible name; dev-warn an entirely unlabeled field; never set `aria-placeholder`
- [x] `accessible-labelledby`/`accessible-describedby` resolve element references (not IDREF strings)

#### State verification

- [x] `aria-invalid="true"` only when invalid (never explicit "false")
- [x] error text replaces the description in `aria-describedby` only while `field-status="invalid"`; `aria-errormessage` intentionally not used (see [Decision log](#decision-log))
- [x] While invalid without an `error-text` slot, keep the description visible and associated in the error color; preserve independent external description references and restore the normal description color when invalid clears
- [x] `FieldAssociationController` wires `formAssociated`, `attachInternals`, `setFormValue`, `formResetCallback`, `formDisabledCallback`
- [x] Invalid icon stays `aria-hidden="true"`; a valid checkmark remains deferred
- [x] Textual necessity indicators contribute to accessible names; the decorative asterisk stays hidden and native `required` is preserved. Manual screen-reader verification remains pending.
- [x] `field-status="readonly"` vs `field-status="disabled"` distinct in tab order (not just visually)
- [x] Help/error container does not default to `aria-live="assertive"`
- [ ] Border and focus-ring meet 3:1 non-text contrast ([WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html)) against S2 tokens (re-check SWC-214)

### Testing

- [x] Port applicable coverage from `1st-gen/packages/textfield/test/` (single-line only)
- [x] Add Playwright `text-field.a11y.spec.ts` with `toMatchAriaSnapshot` (name/value/description across states and label positions)
- [x] Unit: same-root unique ids; `aria-describedby` only when description/error present; form participation (`FormData`, reset, `fieldset[disabled]`)
- [x] Form state restoration: directly exercise the browser lifecycle callback with string, empty, and non-string state; verify sanitized host/input/form values, required validity, preserved reset defaults, and no synthetic `input`/`change` events in Chromium, Firefox, and WebKit

#### Behavior

- [x] `input`/`change` events; `checkValidity()`; `setSelectionRange()`/`select()`
- [x] Dev-warning story for a field with no accessible name at all

#### Visual regression

- [x] Add representative VRT coverage across all sizes for invalid state, text and avatar prefixes, keyboard focus, side labels with help text, long placeholders, and long invalid values; show the mutually exclusive authored statuses in standard and forced-colors captures, and keep hover and other non-size-sensitive states at one size
- [x] Add focus-visible regression coverage for the keyboard ring (B12)
- [x] Add forced-colors coverage for disabled labels and descriptions, invalid/valid states, and focus

### Documentation

#### General

- [x] JSDoc on all public props, slots, and `--swc-*` properties
- [x] Storybook stories: anatomy, sizes, states, validation, label positions, accessibility

#### Breaking changes

- [ ] Consumer migration guide entries for B1–B5, B15, and B16 (quiet removal, `label`→`accessible-label`, multiline→`swc-text-area`, tooltip removal, `autocomplete` narrowing, `help-text`/`negative-help-text` slots → `description`/`error-text`, status booleans → `fieldStatus`)
- [x] Document the confirmed `fieldStatus` revision, its `undefined` default, exclusive authored statuses, and slot-backed validation messages in component docs and the consumer migration guide

### Review

- [ ] `yarn lint:2nd-gen` passes (ESLint, Stylelint, Prettier)
- [ ] Status table in workstream doc updated
- [ ] PR created with description referencing Epic SWC-2323
- [ ] Peer engineer sign-off

---

## Blockers and open questions

> **Update: design context received (2026-08-18).** The full S2 state × variant matrix is available (all four sizes × top/side × five states × content/error variants), captured in the Visual matrix (2nd-gen) subsection under Public API. Also received: a separate "Text field (In-line)" component (Q17/A5) and label-overflow guidance (Q24). Not covered: an explicit valid state (deferred, A8). Read-only intentionally has no distinct visual treatment (Q3 resolved). Figma is the source of truth; exact token values still pending extraction (Q20).

### Design

| #   | Item | Blocking? | Status | Owner |
| --- | ---- | --------- | ------ | ----- |
| Q4 | Required-without-asterisk styling (`isRequiredWithoutAsterisk`): in scope? | No | Open (additive, A4) | Design |
| Q24 | Label text overflow / wrapping behavior (top and side): long labels wrap to multiple lines in Figma (per the "Prototyping edge cases" guidance), and side-label must reflow as the label column grows. Confirm wrap-vs-truncate and how side-label reflows, a `LabellingMixin` + layout concern (relates to Q2). Note: the Figma guidance describes Figma-prototyping workarounds, not necessarily component behavior. React Spectrum currently leaves the input essentially unhandled (it can shrink almost out of existence); proposal is to set a **default minimum inline size for the input (e.g. `10ch`)** and expose a `--swc-*` custom property to override it. | No | Open: proposed default `min-inline-size` + custom property override | Design + Architecture |
| Q25 | Non-text contrast (WCAG 1.4.11): re-evaluate border and focus-ring contrast for 3:1 against Spectrum 2 tokens; SWC-214 was Won't Fix under the old theme; don't assume that holds. | No | Open | Design + Styling |

### Architecture and behavior

| #   | Item | Blocking? | Status | Owner |
| --- | ---- | --------- | ------ | ----- |
| Q11 | Carry forward or drop `allowedKeys`. | No | Open; lean drop (niche, undocumented) | API |
| Q12 | Remove reflected `focused` attribute in favor of `:focus-visible`/`:focus-within`. | No | Inferred | Implementation |
| Q19 | Remaining validation behavior model: RS `native` vs `aria`, component-level native-bubble suppression, and custom `validate` / server-error orchestration. Native constraints and application-authored invalid with slot-backed validation messages are implemented (see [Decision log](#decision-log)). Use `novalidate` with application-managed checks and inline errors; explicitly calling `reportValidity()` can still request native reporting. | No | Broader model deferred to forms-strategy work | Architecture |

### Scope and prerequisites

| #   | Item | Blocking? | Status | Owner |
| --- | ---- | --------- | ------ | ----- |
| Q22 | Two shared artifacts for the field family, created with the controllers and consumed by `text-field` (the first consumer): **(1)** a shared **CSS fragment** — the `form-fields` stylesheet (`.swc-FormField` grid + `.swc-FormField*` classes) in `swc/stylesheets/_lit-styles/` (settled convention; naming and live-shared decided, see [Decision log](#decision-log)); and **(2)** a shared **render template** — a standalone `TemplateResult`-returning function per the [shared render templates](../../../02_style-guide/02_typescript/09_rendering-patterns.md) style guide (the `card-template.ts` pattern: an options object of static values, optional render callbacks, and event-handler pass-throughs). **Open decision to record: where the render template lives.** That style guide's "Where the template file lives" calls out field-family templates (`text-field`/`text-area`/`number-field`/`picker`/`combobox`) as having no settled convention: either host it in `text-field` (first to migrate, mirroring `card/`) or introduce a dedicated shared location (e.g. `swc/components/_lit-templates/`), and it says to record the choice in the migration plan. | No | CSS fragment + naming settled (Decision log); render-template **location** is the open decision to record here | CSS reviewer + Architecture |
| Q23 | In-field ContextualHelp (A7) placement: the plan describes it as **in-field**, but React Spectrum's `contextualHelp` places the element **next to the label**, not inside the input frame. **Follow the RS lead** (next to the label), presuming RS validated the placement with Design. Regardless of placement, the shared field description model should remain extensible so help text, error message, contextual help, and `prefix` can be added without an API redesign. No 2nd-gen `contextual-help` component exists yet. | No | Direction set: follow RS placement (next to label); shared field API should stay extensible | Accessibility + Architecture |
| Q15 | In-field pending/`Loading` state: documented in Spectrum CSS (boolean `Loading` state via `spectrum-InfieldProgressCircle`) but absent from React Spectrum and the shared Figma matrix. Depends on `infield-progress-circle` (not built). Reconcile the RS/Figma gap with Design and align terminology (SWC "pending" vs Spectrum CSS "Loading"). | No | Deferred (additive, A2): sourced in Spectrum CSS; reconcile RS/Figma with Design | Scope + Design |
| Q17 | Inline text-field variant is **published in Figma** (separate "Text field (In-line)" component; Figma is the source of truth); the earlier "not in Figma/Spectrum CSS yet" rationale is stale and not the deciding factor. It is a new **additive** S2 variant not yet built in SWC; default is to defer until scheduled unless prioritized into this migration. | No | Deferred (additive, A5): defer unless prioritized | Scope |
| Q18 | Pull non-a11y gen1 `sp-textfield` Jira issues into the Open gen1 issues table. | No | Open: needs Jira export | Ticket owner |
| Q20 | Finalize the visual matrix and styling baseline from Figma `S2 / Web (Desktop scale)`: **the source of truth**. The state × variant matrix is now available (see the 2026-08-18 note) and is **complete on the visual axis** (all four sizes × top/side × five states × content/error variants) except an explicit valid state (deferred, A8; read-only has no distinct visual treatment). **Tokens live in Figma** but need deeper inspection to extract exact values (spacing, radius, focus-ring width); a `spectrum-css@spectrum-two` checkout is an optional cross-reference, not a prerequisite. | No (blocks finalizing token values) | Open: visual matrix complete; token values pending deeper Figma inspection | Ticket owner |
| Q21 | Consolidate doc folder slug to `text-field` (move `rendering-and-styling-migration-analysis.md` out of `textfield/`). | No | Open: recommend `text-field` | Ticket owner |
| Q26 | "Labeled Value" component vs read-only: React Spectrum's Labeled Value displays non-editable information alongside editable fields, overlapping conceptually with a read-only text field. Check whether read-only and Labeled Value are distinct in S2, and ensure Labeled Value is on the 2nd-gen component-creation list. Deferrable. | No | Open: surfaced in review | Design + Scope |

---

## Decision log

Settled decisions from planning and PR review, kept here as a historical record so the [Blockers and open questions](#blockers-and-open-questions) tables stay focused on what still needs attention. Entries retain their original `Q`/`B`/`C` identifiers, so inline references elsewhere in the plan still resolve here.

| Ref | Decision | Rationale / context |
| --- | -------- | ------------------- |
| Forms checkpoint (authored status) | Replace `disabled`, `readonly`, `invalid`, and `valid` booleans with optional `fieldStatus` / `field-status` | Confirmed after the forms checkpoint discussion: values are `disabled`, `invalid`, `valid`, or `readonly`; untouched is `undefined`. No compatibility aliases. Required remains independent. Component-owned status resolution drives the inner input's native disabled/read-only state, bars the host from validation, exposes the `disabled` custom state, and passes an explicit invalid option to `FieldDescriptionMixin`; existing form/description resources remain responsible for their current plumbing. No new controller or mixin. The custom-validity follow-up is settled in Q19 below. The former authored disabled+invalid combination is no longer supported; inherited fieldset disabling retains existing platform behavior pending a separate team decision. Necessity-indicator overrides, disabled/`aria-disabled` semantics, and other checkpoint work remain outside this slice. |
| Q1 / B1 | Remove `quiet` | Removed in S2; confirmed intentional by Design. Corroborated by spectrum-css, the rendering analysis, and the Figma matrix; the "keep it" impression was only 1st-gen legacy docs. The dense/table use case maps to the inline variant (Q17). |
| Q6 / B3 | Single-line `swc-text-field`; multiline moves to `swc-text-area` | Confirmed by the a11y analysis (plan source of truth) and PR review. `multiline`/`grows`/`rows` leave this component's surface. |
| Q9 / B4 | Drop the truncated-value tooltip (`TruncatedValueTooltipController`, `tooltip-placement`) | Confirmed dropped; the native caret, selection, and scroll make the full value reachable. Consumers can still implement a reveal themselves. |
| Q10 / B2 | `label` → `accessible-label`; drop the placeholder-as-accessible-name fallback (dev-warn instead) | Confirmed by the a11y analysis. Visible labels are slotted and rendered in-shadow. |
| Q14 / B5, B10 | `autocomplete` dedicated token type (drop combobox tokens); add `inputmode` | Confirmed by the a11y analysis. Combobox tokens move to the combobox component. |
| B15 | Slots `help-text`/`negative-help-text` → `description`/`error-text` | Matches React Spectrum and the `LinearProgressMixin` precedent; `description` also disambiguates from contextual-help content. |
| Q7 | Field family shares resources, applied iteratively | Follow the `LabellingMixin` + `FieldDescriptionMixin` + `FieldAssociationController` pattern (tickets under epic SWC-2323), the same shared-resource approach meter and progress-bar took with `LinearProgressMixin`. Prove the resources on `text-field` first; introduce a small shared base only if a second consumer proves the need. |
| Q2 / C1 | `label-position` (`top`/`side`) is a core feature, not additive | Precedent is meter/progress-bar `label-position`. Owned by the shared `.swc-FormField` grid, not `field-label`, since it is a visual style driven by the passed attribute. |
| Q8 | Shared field behavior is implemented iteratively, not as a plan blocker | `text-field` now uses `LabellingMixin`, `FieldDescriptionMixin`, and `FieldAssociationController`; future field-family consumers can generalize the shared shape when their needs are proven. |
| Q19 (validation contract) | Use `error-text` as the validation message while invalid; remove host `setCustomValidity()` | A separate host message adds no extra value to the agreed workflow and can be reconsidered if a concrete need emerges. Consumers supply one error message and set `field-status="invalid"`. Clearing that status clears the derived custom error but preserves native constraint failures. Form reset also clears valid or invalid status while preserving disabled and read-only behavior; browser state restoration does not clear status. Hidden error content alone does not invalidate the field. Missing/empty text retains the generic fallback without fallback inline content. Error presentation stays application-controlled. Component-level native-bubble suppression and the broader forms model remain deferred. |
| Q3 | Read-only has no distinct visual treatment; stays focusable and non-editable | Follows React Spectrum, which applies no visual or cursor change; no Design input needed. See Q26 for a possible "Labeled Value" component overlap. |
| Q5 / B7 / A8 | Validation icons: `AlertTriangle` (invalid) ships; valid checkmark deferred | Per Design and RS response, the valid checkmark is deferred (not shown in React or the newer Figma); tracked as additive A8. Consumers retain `field-status="valid"` after the forms checkpoint. Invalid-icon sizing is extracted from Figma with the rest of the tokens (Q20). Design confirmed during PR review that the control reserves space for the invalid icon and its gap, preventing invalid status from changing the field width. |
| Q16 / A1 | Character count deferred | React Spectrum does not support it yet; deferral confirmed. If added later it needs a dedicated a11y plan (`aria-describedby` alone is insufficient for announcing a live count). |
| Q22 (naming) | Shared field styles live in a shared `form-fields` stylesheet from the start; the wrapper and emitted classes use `.swc-FormField*` | Text field is the first consumer, but the styles live shared, not authored in text-field. The implemented wrapper is `.swc-FormField`, with `.swc-FormFieldLabel`, `.swc-FormFieldDescription`, and `.swc-FormFieldErrorText` for shared output. `form-fields`/`FormField` (not `forms`/`Form`) reserves `form`/`Form` for a possible future form-wrapper component or utility. Render-template location/ownership remains open (Q22). Consumer contract: the fragment's disabled styling selects on `:host(:state(disabled))`, so every consuming field component must set the `disabled` custom state from its effective disabled state (authored status or fieldset cascade). |
| Q13 / Q27 | `TextFieldType` stays the closed 1st-gen set (`text/url/tel/email/password`); unsupported values fall back to `text` | Spectrum models search and number as their own components (`Search` / React Spectrum `SearchField`; `number-field`), so they are not `type` values here. Matches 1st-gen `sp-textfield`. Unsupported values use `text` for both native rendering and value sanitization; the authored property remains available to `validateEnum` for debug warnings, without a `_type` backing property. This intentionally diverges from React Spectrum's open union. Native-input implicit-submission blockers also use `TEXT_FIELD_TYPES`. Other native input types do not block submission initiated by this component when no submit button is present. |
| B9 | Error text is associated via `aria-describedby` only; `aria-errormessage` is not used | **Reverses the [component accessibility specification](./component-accessibility-specification.md) recommendation to set both.** While `invalid`, `FieldDescriptionMixin` replaces the description with supplied `error-text` in the input's `ariaDescribedByElements`. Without an `error-text` slot, the description stays visible and associated in the error color. Rationale: `aria-errormessage` AT support is still inconsistent while `aria-describedby` is universally read, and referencing only the message currently on screen avoids describing the field with hidden text and the duplicate-announcement and ordering ambiguity of pointing at both. WCAG [Error identification (3.3.1)](https://www.w3.org/WAI/WCAG22/Understanding/error-identification.html) is still met when an actionable error is supplied (the error is visible and programmatically associated). |
| B12 | Keyboard-only focus ring | Native-input focus/blur and document-level keyboard/pointer events maintain `keyboard-focused`, including the first return from supporting text. JavaScript is needed because text inputs can match `:focus-visible` after pointer activation. Pointer focus retains the active border. |
| B14 | Preserve native focus delegation | Keep `delegatesFocus: true` for native label activation and autofocus. Message containers use `tabindex="-1"` to receive browser focus when plain supporting text is clicked, leaving the input unfocused. This internal focus shows no outline and adds no tab stop; input and link indicators remain intact. |
| A6 | `prefix` affix pulled into scope (was deferred) | Originally deferred pending a Design decision (not in the Figma matrix at planning time). Design confirmed doing it now, so it ships in this migration as a non-interactive `prefix` slot for leading content (icon, symbol, avatar); clicking the prefix focuses the input. Reverses the "deferred" disposition recorded for A6. |
| B7 / A8 | Historical disabled+invalid overlap, superseded for authored statuses by the forms checkpoint | Review originally confirmed preserved errors with disabled styling after checking the [React Spectrum example](https://stackblitz.com/edit/mukkpxnx?file=src%2FExample.tsx) and [S2 field rendering](https://github.com/adobe/react-spectrum/blob/main/packages/@react-spectrum/s2/src/Field.tsx). The new API cannot author disabled and invalid together. Native inherited fieldset disabling still preserves an authored invalid status, visible associated error text, and `aria-invalid="true"` while hiding the icon and suspending validation. Re-enabling restores the error color and icon. Further policy for that inherited overlap remains deferred. |

---

## References

- [Washing machine workflow](../../02_workstreams/02_2nd-gen-component-migration/02_step-by-step/01_washing-machine-workflow.md)
- [2nd-gen migration status table](../../02_workstreams/02_2nd-gen-component-migration/01_status.md)
- [Component accessibility specification](./component-accessibility-specification.md)
- [Rendering and styling migration analysis](../textfield/rendering-and-styling-migration-analysis.md): currently under the `textfield/` slug; see Q21
- [Forms strategy RFC (SWC-1888)](../../05_strategies/forms-strategy-rfc.md)
- [Text area component accessibility specification](../text-area/component-accessibility-specification.md)
- [CSS style guide: Component Custom Property Exposure](../../../../CONTRIBUTOR-DOCS/02_style-guide/01_css/02_custom-properties.md#component-custom-property-exposure)
- [1st-gen source](../../../../1st-gen/packages/textfield/src/Textfield.ts)
- [1st-gen TruncatedValueTooltipController](../../../../1st-gen/packages/textfield/src/TruncatedValueTooltipController.ts)
- [1st-gen tests](../../../../1st-gen/packages/textfield/test/)
- [1st-gen README](../../../../1st-gen/packages/textfield/README.md)
- [React Spectrum TextField](https://react-spectrum.adobe.com/TextField)
- [Spectrum CSS: `spectrum-two` branch](https://github.com/adobe/spectrum-css/tree/spectrum-two): replace with the reviewed `spectrum-css/components/textfield/index.css` path once a sibling checkout exists (Q20)
- [Badge migration reference](../../02_workstreams/02_2nd-gen-component-migration/02_step-by-step/01_washing-machine-workflow.md#reference-badge-migration)
- Epic: [SWC-2323](https://jira.corp.adobe.com/browse/SWC-2323), Text field migration epic
- [SWC-2466](https://jira.corp.adobe.com/browse/SWC-2466), `LabellingController`
- [SWC-2467](https://jira.corp.adobe.com/browse/SWC-2467), `FieldAssociationController`
