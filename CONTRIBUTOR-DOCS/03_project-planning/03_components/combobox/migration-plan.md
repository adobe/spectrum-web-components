<!-- Generated breadcrumbs - DO NOT EDIT -->

[CONTRIBUTOR-DOCS](../../../README.md) / [Project planning](../../README.md) / [Components](../README.md) / Combobox / Combobox migration plan

<!-- Document title (editable) -->

# Combobox migration plan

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
    - [Must ship: breaking or accessibility-required](#must-ship-breaking-or-accessibility-required)
    - [Additive: ships when ready, zero breakage for consumers already on gen2](#additive-ships-when-ready-zero-breakage-for-consumers-already-on-gen2)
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
    - [Breaking changes to verify](#breaking-changes-to-verify)
    - [What is still provisional](#what-is-still-provisional)
    - [What to provide next](#what-to-provide-next)

</details>

<!-- Document content (editable) -->

> **Epic** [**SWC-2452**](https://jira.corp.adobe.com/browse/SWC-2452). Planning story: [SWC-2454](https://jira.corp.adobe.com/browse/SWC-2454). Provisional draft, December 3, 2026. Not approved for implementation.
>
> The user approved provisional planning without the full Figma variant matrix or rendering-and-styling analysis. Confirmed decisions below record the planning discussion; remaining recommendations use verified React Spectrum S2 behavior where compatible and explicitly identify SWC adaptations. This draft can be submitted as a planning PR now. Planning acceptance and implementation approval are separate milestones.

---

## TL;DR

- Build a single-line, freeform combobox extending `TextFieldBase`, with distinct selected/requested key (`value`) and editable text (`inputValue`). Submit text under `name`, including after selection.
- Own a native Popover API surface and internal listbox in the same shadow root as the input. Project the author's real `swc-option` and `swc-option-group` elements; do not duplicate them or move DOM focus onto them.
- Support `autocomplete-mode="none"` and manually selected `"list"`, defaulting to `none`. Explicit reopening shows all options without replacing text; subsequent editing resumes prefix filtering.
- Coordinate option and option-group as separate prerequisites. Adapt text-field normalization and form lifecycle narrowly, preserving ordinary text-field behavior.
- Defer loading until its approved in-field treatment is ready. This is a real 1st-gen migration gap, not visual parity. Do not quietly substitute an available spinner.
- Review the source-backed recommendations in a planning PR; they do not require another per-detail questionnaire. Full visual fidelity, shared-resource approval, specification reconciliation and prerequisite integration remain separate gates. No Jira issues or statuses are changed by this draft.

### Most blocking open questions

None prevents opening the planning PR. The following gate the affected implementation or final planning acceptance, not discussion of this draft:

- Q7 and Q9 in [Design](#design): confirm `quiet` and full visual/width fidelity using Figma and the missing rendering analysis. Empty-state behavior/presentation has a concrete recommendation under Q8.
- Q12 in [Architecture and behavior](#architecture-and-behavior): explicitly approve existing shared field CSS reuse without assuming a shared render-template extraction. Q10/Q11 are source-backed recommendations for normal PR review, not missing user decisions.
- Q13/Q14 in [Scope and prerequisites](#scope-and-prerequisites): reconcile the source-workstream conflicts and identify option/group ownership/contracts before the affected API/integration work. Q15 tracks required follow-up administration before planning acceptance.

---

## 1st-gen API surface

**Source:** [`1st-gen/packages/combobox/src/Combobox.ts`](../../../../1st-gen/packages/combobox/src/Combobox.ts)

**Version:** `@spectrum-web-components/combobox@1.12.6`

**Custom element tag:** `sp-combobox`

### Properties / attributes

| Property | Type | Default | Attribute | Notes |
| --- | --- | --- | --- | --- |
| `value` | `string \| number`, inherited | `""` | `value` | Selection writes the display label, not the option key. An internal key is inferred from exact label equality. |
| `autocomplete` | `"none" \| "list"` | `"none"` | `autocomplete` | Suggestion mode, not browser autofill. Inner native input always uses `autocomplete="off"`. |
| `open` | `boolean` | `false` | `open`, reflected | Requested popup state; internal `overlayOpen` gates rendered rows. |
| `options` | `(ComboboxOption \| MenuItem)[] \| undefined` | `undefined` | `options`, array converter | Takes precedence over slotted options, including an explicitly supplied empty array. Data shape: `{ value, itemText, disabled?, lang?, dir? }`. |
| `pending` | `boolean` | `false` | `pending`, reflected | Closes the popup, blocks opening/combobox key handling, and renders a progress circle. |
| `pendingLabel` | `string` | `"Pending"` | `pending-label` | Separate hidden busy-label text. |
| `label`, `name`, `placeholder` | Inherited strings | `""`, `undefined`, `""` | `label`, `name`, `placeholder` | The inspected combobox render does not bind `placeholder`, despite the inherited property. |
| `size`, `quiet` | Inherited size; `boolean` | Inherited size resolution; `false` | `size`, `quiet` | Textfield/picker-button styling. |
| `disabled`, `readonly`, `required`, `invalid`, `valid` | `boolean` | `false` | Corresponding attributes | Independent legacy field-state flags. Empty/all-disabled source options can also set host `disabled` in the current implementation. |
| `pattern`, `maxlength`, `minlength` | `string \| undefined`, `number`, `number` | `undefined`, `-1`, `-1` | Corresponding attributes | Forwarded constraints on displayed text. |
| `type`, `multiline`, `grows`, `rows` | Inherited textfield API | `"text"`, `false`, `false`, `-1` | Corresponding attributes | Combobox renders a single-line text input regardless. Inheritance does not establish supported combobox behavior. |
| `allowedKeys` | `string` | `""` | `allowed-keys` | Inherited filtering API; needs explicit migration disposition rather than accidental inheritance. |
| `truncatedValueTooltipPlacement` | Placement | `"bottom"` | `tooltip-placement` | Inherited truncation behavior, distinct from popup placement. |
| `focused`, `overlayOpen` | Internal implementation state | `false` | Not a consumer contract | Public declarations in the source do not make these desirable gen2 API. |

### Methods

| Method | Signature | Notes |
| --- | --- | --- |
| `focus` | `focus(): void` | Forwards to the input. |
| `click` | `click(): void` | Forwards to the input; its click handler toggles the popup. |
| `select` | `select(): void` | Inherited text selection. |
| `setSelectionRange` | Native-style start/end/direction arguments | Inherited text selection. |
| Implementation hooks | `toggleOpen`, `handleComboboxKeydown`, `handleSlotchange`, `setOptionsFromSlottedItems`, `activateNextDescendant`, `activatePreviousDescendant`, `selectDescendant`, `filterAvailableOptions`, `handleInput`, `handleClosed`, `handleOpened`, `applyFocusElementLabel` | Publicly declared source methods, not proposed gen2 consumer methods. |

### Events

| Event | Observed behavior | Migration consequence |
| --- | --- | --- |
| `input` | Native input editing goes through inherited textfield handling. | Preserve user-edit notification, but synchronize `inputValue` before consumers observe it. |
| `change` | Native committed changes are re-dispatched as bubbling/composed field events; menu selection has its own internal change path. | Define one field-level commit contract and prevent nested option events being mistaken for duplicate field changes. Proposed contract is grouped below. |
| Overlay lifecycle | Internal `sp-opened` / `sp-closed` coordination | Do not assume these internal overlay dependencies become public gen2 events. |

### Slots

| Slot | Content | Notes |
| --- | --- | --- |
| Default | `sp-menu-item` option sources | Hidden originals are converted to data and rendered again as shadow options. |
| `tooltip` | Picker-button tooltip | Separate trigger description; disabled while open. |
| `label` | Inherited/rendered label content | Participates in legacy input naming alongside an applied label. |
| `help-text`, `negative-help-text` | Inherited supporting text | Move to the gen2 field-description vocabulary rather than copying legacy naming behavior. |

### CSS custom properties

The implementation composes textfield, chevron, combobox, picker-button, and popover styling using legacy `--mod-*`, `--spectrum-*`, and `--system-*` conventions. JavaScript measures the field width and sets the menu's minimum width. The rendering-and-styling analysis is missing, so an exhaustive modifier map and approved width API are not yet available.

This full modifier surface will not be carried forward to gen2.

### Shadow DOM output (rendered HTML)

Structural sketch of the inspected implementation, not a byte-for-byte serialization:

```html
<input id="input" type="text" role="combobox" autocomplete="off" />
<sp-picker-button tabindex="-1"></sp-picker-button>
<sp-overlay placement="bottom-start">
    <sp-popover role="presentation">
        <sp-menu id="listbox-menu" role="listbox">
            <!-- Rendered shadow copies of the option sources -->
            <sp-menu-item role="option"></sp-menu-item>
            <slot hidden></slot>
        </sp-menu>
    </sp-popover>
</sp-overlay>
<slot name="label"></slot>
<slot name="tooltip" aria-hidden="true"></slot>
```

The input and trigger each carry naming/expanded-state wiring. Navigation also writes `aria-selected` for the active row, conflating activation with selection. Current source already preserves authored option `lang`/`dir` and reconnect observation; the accessibility specification's historical language-loss discussion predates that repair.

---

## Dependencies

| Package | Version | Role |
| --- | --- | --- |
| `@spectrum-web-components/textfield` | `1.12.6` | Inherited field behavior and CSS. |
| `@spectrum-web-components/menu` | `1.12.6` | Source items, copied rows, menu selection. |
| `@spectrum-web-components/overlay` | `1.12.6` | Popup lifecycle, positioning, dismissal. |
| `@spectrum-web-components/popover` | `1.12.6` | Popup presentation. |
| `@spectrum-web-components/picker-button` | `1.12.6` | Chevron trigger. |
| `@spectrum-web-components/progress-circle` | `1.12.6` | Legacy pending treatment. |
| `@spectrum-web-components/reactive-controllers` | `1.12.6` | Shared legacy controller infrastructure. |
| `@spectrum-web-components/base`, `action-button`, `icon`, `icons-ui` | All `1.12.6` | Declared package foundations and visual dependencies; not proof every package is directly rendered. |

Gen2 reuses `TextFieldBase`, its `LabellingMixin`, `FieldDescriptionMixin`, and `FieldAssociationController`, plus compatible selection, slot, warning, placement, and dismissal resources. The following inventory covers React S2 functionality as well as existing SWC behavior before classifying migration scope.

| Feature/functionality | Evidence | Proposed disposition |
| --- | --- | --- |
| Separate key and text | React `selectedKey` / `inputValue`; legacy internal key | Must ship; user-confirmed `value` / `inputValue`. |
| Custom values and form text | Legacy freeform entry; React `allowsCustomValue` submits text | Must ship; user-confirmed always-freeform MVP. No key/text submission switch. |
| Controlled/default state | React controlled/default key/text pairs | Imperative properties plus initial attributes; reset/restore recommendation below. No React-style duplicate default-property family proposed. |
| Static/data collections | Legacy `options` or slotted items; React items/children/renderers | Real slotted options required by accessibility spec. Recommend consumers render data to elements, not a second array API; provisional breaking change B4. |
| Sections and noninteractive rich content | React item labels, descriptions, icons/avatars and sections | Groups required; supported option content and display-text extraction must be agreed with prerequisite owners. Rich-layout fidelity is not assumed. |
| Action/link rows and multiple values | React action/link rows; separate multi-value patterns | Not part of this value-option MVP; no action/menu semantics or multi-select API introduced. |
| Open triggers | Legacy typing/pointer/keys; React input/focus/manual configuration | Preserve baseline typing/pointer/keyboard interaction. No configurable `menuTrigger` proposed for MVP. |
| Popup placement/width | Legacy bottom-start/minimum field width; React direction/align/flip/menuWidth | Use RSP-backed bottom/start, flipping enabled, trigger-matched width as recommended internal defaults; viewport constraints and any public width override await Q9. |
| Loading/load-more/virtualization | Legacy pending; React loading state, load-more, virtualized collection | Loading explicitly deferred; load-more/virtualization are proposed separate follow-ups, not hidden baseline dependencies. |
| Empty results | React empty content; legacy hides popup | Must ship non-selectable message while preserving text and focus; presentation pending. |
| Field labels, prefix, help/error, necessity | Existing gen2 text-field anatomy; React shared field anatomy | Shared label/help/error/form behavior required. Recommend existing prefix vocabulary, subject to grouped shared-render review. |
| Disabled, readonly, invalid, required, sizes | Text-field base and React S2 | Must ship semantic states; propose inherited S/M/L/XL sizing, pending full visual matrix. |
| Quiet | Legacy and local S2 CSS support it; React lacks it; ticket suggests deprecation | Unresolved; do not declare removal approved. |
| Automatic selection/inline completion | Additional APG modes | Deferred; user approved only none/manual-list for MVP. |

---

## Open gen1 issues

| Jira | Type | Status (snapshot) | Summary |
| --- | --- | --- | --- |
| [SWC-20](https://jira.corp.adobe.com/browse/SWC-20) | Story | To Do, December 3, 2026 | Optional valid-selection enforcement RFC. |
| [SWC-23](https://jira.corp.adobe.com/browse/SWC-23) | Story | To Do, December 3, 2026 | Combobox value differs from the selected option's key. |
| [SWC-560](https://jira.corp.adobe.com/browse/SWC-560) | Story | To Do, December 3, 2026 | Autocomplete behavior, including showing alternatives on reopening. |
| [SWC-1227](https://jira.corp.adobe.com/browse/SWC-1227) | Story | To Do, December 3, 2026 | Cross-component migration documentation including combobox. |
| [SWC-1386](https://jira.corp.adobe.com/browse/SWC-1386) | Story | To Do, December 3, 2026 | Cross-component menu/menuitem investigation. |
| [SWC-1575](https://jira.corp.adobe.com/browse/SWC-1575) | Story | To Do, December 3, 2026 | Show the selected item on initial load. |
| [SWC-2604](https://jira.corp.adobe.com/browse/SWC-2604) | Story | To Do, December 3, 2026 | Shared focus-modality controller; not automatically a combobox prerequisite. |

## Migration sequencing and prerequisites

### Dependency-aware recommendation

Confirmed: extend `TextFieldBase` with necessary extension points. Do not wait on menu/picker migration or compose the current dialog-oriented `swc-popover`. Coordinate `swc-option` and `swc-option-group` as separate prerequisites; their APIs must be agreed before integration and both implementations are required for grouped-combobox completion.

Recommended order: finish this plan and source reconciliation; agree option/group APIs; adapt the shared text-field lifecycle with text-field regression coverage; implement combobox integration against the actual options; complete visual fidelity, conformance/testing, documentation, and final review. Option/group work and narrowly scoped field adaptation can proceed in parallel after planning approval.

### Related components and ordering notes

| Resource | Current evidence | Sequencing consequence |
| --- | --- | --- |
| Text field | `TextFieldBase` exists; normalization and form state currently use one `value`. | Adapt the existing base rather than duplicating form ownership. Preserve its existing public behavior. |
| Option and option group | Accessibility specs exist; no implementation found in the gen2 tree on December 3. | Separate coordinated work, ownership/tickets still needed. |
| Popover/placement/dismissal | Existing surface renders a dialog in another shadow root; shared placement and trigger/dismissal helpers exist. | Reuse compatible utilities, not the component topology. Do not introduce a new controller by default. |
| Field label/help text | Shared field mixins and render directives already exist. | Standalone label/help components are not prerequisites. |
| Pending infrastructure | Shared pending resources exist, but approved combobox in-field treatment is not established. | Not a baseline dependency; loading stays deferred. |
| Other consumers | Options/groups can serve other choice widgets, but those widgets have different focus models. | No decision that picker/menu extends combobox or shares its navigation logic. |

### User confirmation needed

Inheritance, popup ownership, separate option/group prerequisites, and loading deferral are already confirmed. Q12 groups the remaining recommendation to consume existing `form-fields.css`, use component-owned markup, and avoid a new shared render-template extraction. No CSS/template extraction or specific options-object shape is approved by this draft.

---

## Changes overview

> **Priority framing:**
>
> - Use the component's full feature/functionality inventory to decide what belongs here; do not classify scope without first identifying the full surface area.
> - **Must ship** items define the in-scope work required for this migration.
> - **Additive** items are typically deferred or out of scope for this migration unless the user explicitly pulls them in.
> - **Additive / deferred** does not mean deprecated or dropped; it usually means not required to meet the baseline 80% consumer-use needs for this migration.
> - **Accessibility is non-negotiable**: all accessibility requirements for shipped functionality ship as part of this migration.
> - **Breaking changes** are assessed on merit; some must ship now to avoid a second, more disruptive migration event later.
> - **Additive changes** can be deferred and will not cause consumer breakage when they do ship.

### Must ship: breaking or accessibility-required

#### API and naming

| # | What changes | 1st-gen behavior | gen2 behavior | Consumer migration path |
| --- | --- | --- | --- | --- |
| B1 | Package/tag generation | Standalone package, `sp-combobox`. | Proposed gen2 package exports and `swc-combobox`, following the accessibility spec and existing gen2 layout. | Update imports/registration/tag; do not mix generation-specific options. |
| B2 | Key versus text, confirmed | Public `value` is the displayed label; key is internal. | `value` is selected/requested string key; `inputValue` is editable/submitted text. React key/text split and Q2 support this change. | Move display-text bindings to `inputValue`; bind keys explicitly when selection identity matters. |
| B3 | Suggestion-mode name, confirmed | `autocomplete="none\|list"`. | `autocomplete-mode="none\|list"`, default `none`; native autofill remains separate. | Rename suggestion-mode bindings. Q11 recommends native off following RSP; Q13 tracks source-document reconciliation. |
| B4 | Option authoring, proposed | Array data or hidden `sp-menu-item` sources. | Real `swc-option` / `swc-option-group` children; recommend no parallel array API. Accessibility spec requires actual author elements. | Render application arrays into option elements; agree option label/key API first. |
| B5 | Shared field vocabulary, proposed | `label`, independent disabled/readonly/invalid/valid flags and legacy help slots. | Existing `accessible-*`, label/description/error slots and `field-status` vocabulary from the gen2 text field. | Migrate using the field API table below, not a mechanical attribute rename for conflicting flags. |
| B6 | No pending in initial gen2, confirmed | `pending` and `pending-label` available. | No loading/pending capability until the approved in-field treatment ships. | Keep consumers needing loading on 1st-gen until follow-up is available; do not represent busy as disabled. |
| B7 | Accidental inherited API, proposed | Type/multiline and several public implementation methods appear through inheritance. | Fixed single-line text input; retain intentional focus/text-selection/form methods, not internal menu hooks. | Use text-field for other input types; replace implementation-hook calls with supported state bindings. Final disposition reviewed with Q10. |

#### Styling and visuals

| # | What changes | 1st-gen behavior | gen2 behavior | Consumer migration path |
| --- | --- | --- | --- | --- |
| B8 | Styling surface | Legacy modifier/custom-property conventions and internal copied DOM. | Reviewed `--swc-*` properties only; exact list awaits Q9. No `--mod-*` compatibility contract. | Audit styling overrides against the eventual documented gen2 surface. |
| B9 | Trigger/popup anatomy, confirmed boundary | Picker button, overlay, popover and menu components. | Same-root native popup/listbox and non-competing inset trigger. | Do not style or query the old private descendants. Full dimensions/quiet disposition remain open. |

#### Accessibility and behavior

| # | What changes | 1st-gen behavior | gen2 behavior | Consumer migration path |
| --- | --- | --- | --- | --- |
| B10 | Real options and active/selected separation | Copied rows; navigation writes selected ARIA state. | Actual option hosts own selection; only the active-descendant reference changes during navigation. | Author unique nonempty keys and distinct sibling labels; do not rely on arrowing to commit a value. |
| B11 | Browse on reopen, confirmed | Selected/programmatic display text can filter the list. | Explicit reopening shows all options; next edit filters again. | Remove consumer clear-to-browse workarounds. |
| B12 | Empty/no-enabled options | Empty/all-disabled sources can disable the host; empty popup is hidden. | Field remains editable unless explicitly disabled; no-results message, no active option, bounded traversal. | Treat suggestion availability separately from field availability. |
| B13 | Initial/programmatic/mutated selection, confirmed core | Selection inferred by exact label match. | Explicit keys, unresolved-key retention, cancellation on editing, and clear-key/preserve-text on removal. | Assign keys to select; assigning matching text alone does not select. See state table. |
| B14 | Form participation, confirmed text contract | Legacy field behavior submits displayed values. | Native form association submits `inputValue`, never unresolved keys. | Read `value` explicitly for key-based application logic; do not expect FormData to contain it. Reset/restore details remain proposed. |

### Additive: ships when ready, zero breakage for consumers already on gen2

| # | What is added | Notes |
| --- | --- | --- |
| A1 | Loading/pending | Confirmed deferred. Approved in-field progress treatment and complete focusable-busy semantics required. B6 records the migration gap separately. Ticket not yet created. |
| A2 | Automatic selection and inline completion | Confirmed outside MVP; preserve manual selection for `list`. Follow-up tickets required before plan completion. |
| A3 | Optional selection-only mode | Candidate follow-up, not approved scope. Freeform remains MVP; use picker when a closed set is required. |
| A4 | Async load-more/virtualization | Proposed future work informed by React; delayed option arrival already works through the confirmed requested-key contract without a loading API. |
| A5 | Configurable opening policy, action/link rows, advanced collection rendering | React comparison inventory, not approved SWC promises. Reject or separately ticket each retained follow-up; do not add configuration speculatively. |
| A6 | Optional measured result-count announcements | Accessibility spec permits an opt-in approach. No default assertive/per-keystroke announcement. Empty-results accessibility still must work in MVP. |

---

## gen2 API decisions

These are derived from the 1st-gen implementation, current deprecations, the available Figma `S2 / Web` combobox crop, the React S2 implementation, and the rendering roadmap. Confirmed items are marked; open items are tracked in [Blockers and open questions](#blockers-and-open-questions).

Use lightweight confidence labels:

- **Confirmed**: explicitly agreed in this planning discussion, or directly established by the cited source; the Notes column distinguishes the two.
- **Inferred**: recommended from current source patterns but not yet approved.
- **Open question**: missing input or conflict prevents a settled contract.

### Public API

#### Properties / attributes (gen2)

| Property | Type | Default | Attribute | Notes |
| --- | --- | --- | --- | --- |
| `value` | `string` | Proposed `""` initial value | `value` | Confirmed selected/requested key; `""` means neither. Nonempty unknown assignments remain unresolved until matched or canceled. |
| `inputValue` | `string` | Proposed `""` | Proposed `input-value` | Confirmed editable/displayed/submitted text. Attribute spelling and initial/reset handling are proposed, grouped in Q10. |
| `autocompleteMode` | `"none" \| "list"` | `"none"` | `autocomplete-mode` | User-confirmed; independent of native browser autofill. |
| `open` | `boolean` | Proposed `false` | Proposed reflected `open` | Preserve legacy public intent; actual visibility and `aria-expanded` must agree, including native light dismissal. Disabled/readonly prevent opening. |
| `name` | `string \| undefined` | `undefined` | `name` | Existing base API. Named FormData entry contains text, not key. |
| `placeholder`, `pattern`, `inputmode` | String forms from `TextFieldBase` | `""`, `undefined`, `undefined` | Same names | Proposed inherited forwarding to text input; placeholder never supplies accessible name. Constraints apply to text. |
| `maxlength`, `minlength`, `required` | `number \| undefined`, `number \| undefined`, `boolean` | `undefined`, `undefined`, `false` | Same names | Existing field contract, including native user-edit constraint semantics. |
| `fieldStatus` | Existing `TextFieldStatus` | `undefined` | `field-status` | Proposed reuse of base disabled/readonly/invalid/valid status model; ancestor fieldset disabling also applies. |
| `size` | `"s" \| "m" \| "l" \| "xl"` | Proposed `"m"` | `size` | Existing text-field sizing; full combobox visual validation pending. |
| `accessibleLabel`, `accessibleLabelledby`, `accessibleDescribedby` | Existing field mixin contract | Unset | Existing `accessible-*` names | Reuse the base's actual declarations and precedence, not a second naming writer. |
| `labelPosition`, `necessityIndicator` | `"top" \| "side"`, `"icon" \| "label"` | `"top"`, `"icon"` | `label-position`, `necessity-indicator` | Proposed existing field anatomy; no independent label/help components required. |
| `autocomplete` | Inherited native `AutoFill` type | Effective `"off"` recommended | `autocomplete` | RSP's `useComboBox` explicitly forces native off. Recommend the same, with shared dev warnings for authored non-off hints rather than silently ineffective settings. Existing spec wording still needs Q13 reconciliation; this is a source-backed Q11 recommendation, not a missing behavior proposal. |
| `type` | Inherited API, fixed effective `"text"` proposed | `"text"` | `type` inherited | Do not allow inherited native normalization to turn option keys into another input type. Warn on unsupported authored types using shared validation. |
| `quiet`, width/placement overrides | Unresolved | Unresolved | Not yet specified | No invented CSS property or public placement enum; Q7/Q9. |
| `pending`, `pendingLabel`, `options` | Not proposed for initial gen2 | N/A | N/A | Loading deferred; data-array removal is a recommendation, not an already-confirmed decision. |

Retain existing base `form`, `validity`, `validationMessage`, `willValidate`, `checkValidity()`, `reportValidity()`, `select()`, and `setSelectionRange()` contracts. Preserve focus delegation to the input. Recommend preserving input-forwarding `click()` subject to disabled/readonly safeguards; do not expose traversal or lifecycle handlers as consumer methods.

#### Visual matrix (gen2)

| Presentation/state | Evidence | Status |
| --- | --- | --- |
| Expanded text field, inset chevron, rounded suggestion surface | User-supplied crop | Observed, not a full dimensional specification. |
| S/M/L/XL, top/side label, prefix and supporting text | React S2 and existing gen2 text-field anatomy | Recommended; verify exact combobox rendering against full Figma frame. |
| Disabled, readonly, invalid, required, selected, keyboard-active | Accessibility specification | Required semantic states; visual fidelity still pending. |
| Quiet | Ticket/React absence conflicts with local Spectrum CSS support | Q7; do not remove or promise it yet. |
| Loading | Legacy/React, conditional planning-ticket scope | Deferred by user decision. |
| Grouped, empty, long text, constrained width, RTL | Accessibility/behavior requirements; RSP empty-state and popup rendering | Required usable states. Empty-state recommendation is specified below; full visual fidelity and width controls remain Q9. |

#### Slots (gen2)

| Slot | Content | Notes |
| --- | --- | --- |
| Default | Real `swc-option` and labeled `swc-option-group` children | Required by accessibility specification; actual option/group API is a prerequisite. |
| `label` | Visible field label | Existing base mixin contract; one naming writer. |
| `description` | Supporting text | Proposed reuse of current field-description slot. |
| `error-text` | Invalid-state error text | Proposed reuse of current field-description slot. |
| `prefix` | Noninteractive leading content | Recommended existing text-field vocabulary; verify visual scope and shared-style strategy in Q12. |
| Legacy `tooltip` | N/A as a separate trigger contract | Recommend no independently named interactive chevron. Preserve full option names rather than requiring tooltip-only access. |

#### CSS custom properties (gen2)

No `--mod-*` properties will be exposed. New `--swc-*` component-level properties may be introduced where needed; these are additive and not breaking. See [Component custom property exposure](../../../02_style-guide/01_css/02_custom-properties.md#component-custom-property-exposure) for what to expose and how.

Each exposed `--swc-*` property must be documented with a `@cssprop` JSDoc tag on the primary SWC component class. Storybook picks these up and surfaces them in the API docs panel automatically.

Initial expectation for Combobox is a small reviewed set. Exact width/placement controls await the rendering analysis and Q9; this draft invents no names or token values.

### Behavioral semantics

#### Confirmed selection and text contract

| Action/state | `value` | `inputValue` | Selected option |
| --- | --- | --- | --- |
| Choose key `red`, label `Red` | `"red"` | `"Red"` | Red only. |
| Edit that label to `Crimson` | `""` | `"Crimson"` | None; blur preserves custom text. |
| Assign known key `red` | `"red"` | `"Red"` | Red; no user events. |
| Assign different text only | `""` | Assigned text | None, even when text equals a label. A retained old key does not override this assignment. |
| Conflicting key/text assignments in one update | Assigned valid key | Matching label | Valid assigned key wins; not a rule that old keys always win. |
| Assign unknown key `later` | `"later"` | Unchanged | None; unresolved request, not selected state. Never show/submit `"later"` as text. |
| Matching option arrives later | `"later"` | Its label | Matching option resolves the request, unless canceled by editing. |
| User edits before resolution | `""` | User text | None; late arrivals cannot overwrite that text. |
| Selected option is actually removed | `""` | Preserved label as custom text | None; reintroducing it does not reselect. |
| Selected option merely filtered out of view | Unchanged | Unchanged | Selection is retained; filtering is not removal. |

An empty key is reserved and cannot identify an option. No selection is inferred from label equality. Named form submission always uses `inputValue`, including after selection.

#### Suggestions, opening, and focus

Confirmed: `none` is unfiltered. `list` performs case-insensitive display-label prefix matching, never key matching. Explicit reopening after selected or custom text shows all options and preserves the text; the next edit filters again. Retain the legacy matching normalization as the MVP recommendation below. RSP's default is locale-sensitive substring matching, so copying it would contradict the confirmed prefix decision.

Pointer opening, typing, and <kbd>Alt</kbd> + <kbd>ArrowDown</kbd> opening leave no active option. Opening with <kbd>ArrowDown</kbd> activates the first enabled option; <kbd>ArrowUp</kbd> activates the last. Empty/all-disabled lists have no active option. Selection marking does not automatically activate a row.

Follow the accessibility specification for open-list traversal, disabled-option skipping, wrapping, caret keys, and IME priority. <kbd>Enter</kbd> selects an active option; with none active it retains ordinary text-field implicit form behavior. <kbd>Escape</kbd> closes when open and clears text when already closed, yielding to composition first. DOM focus remains on the input. A native popup must not autofocus its contents.

No matches keeps an open popup with a non-selectable message, preserves text/focus, and does not invalidate custom text. Recommend RSP's localized "No results" treatment, rendered as a non-option sibling of the listbox within the popup. Use a polite status announcement when transitioning into the empty state, without repeatedly updating it for further no-match keystrokes; verify actual announcements in production AT testing. Do not add a selectable/active row or default result-count announcements. RSP supplies the visible empty-state direction, but its underlying ListBox wraps empty content in `role="option"`; deliberately do not copy that wrapper because the confirmed SWC contract requires non-option semantics. Exact visual dimensions remain part of Q9, not a separate behavior blocker.

#### Proposed defaults for one grouped review

These are engineering recommendations for PR review, not new confirmed decisions or additional user checkpoints. RSP references below were checked against commit `77e02619d6a3ab0b4eaeb57a7836eb80c0782c62`; distinguish direct alignment from SWC-specific adaptation.

| Area | Recommended default | Reason / boundary |
| --- | --- | --- |
| Initial state | Start closed, `value=""`, `inputValue=""`. Initialize from `value` / proposed `input-value` attributes using the same known-key precedence as programmatic assignments. Unknown keys preserve authored text while awaiting options. | RSP's `getDefaultInputValue` derives text from a selected key when explicit default text is absent. SWC intentionally gives a valid assigned key precedence, following the confirmed synchronization contract instead of copying React's independent controlled/default prop rules. |
| Explicit clearing | Assigning `value=""` clears selection/request but preserves text; an explicit user clear action, including closed-field <kbd>Escape</kbd> outside composition, clears both key and text. | SWC-specific adaptation. RSP's selection reset/revert paths can replace text; preserve the distinction between identity clearing and editable-field clearing already established for SWC. |
| Reset | Restore the authored key/text attributes, close, clear active state, and clear authored valid/invalid status as text-field does. Resolve a present key to its current label; retain unmatched requested key/text per the confirmed policy. | Model resetting toward defaults on RSP's form-reset/state hooks; use SWC's existing attribute-default and native form lifecycle rather than introducing React-style default props. |
| Browser restoration | Persist key/request plus text as internal form restoration state, distinct from submitted text. Restore without user events; if the browser supplies plain autofill text, treat it as unselected text. | SWC-specific FACE adaptation, not a claim about RSP implementation. Extend the existing controller narrowly if necessary; no hook signature approved here. |
| Selected label changes | Keep the stable key. Refresh displayed/submitted text when the field is not focused; defer passive label refresh during input focus and reconcile on blur only if that key remains selected. Explicit key assignments still supply their label as confirmed. | Aligns with RSP's selected-item-text effect, which avoids replacing text during focus. User editing clears the SWC key, so blur cannot overwrite custom text. |
| Selected key changes | Treat loss of the old key as removal: clear key, preserve text; do not follow element identity to a new key. | SWC-specific consequence of the confirmed removal policy, not an assumed RSP mutation rule. |
| Selected option becomes disabled | Preserve existing selection/text, but exclude the option from new activation/selection. | SWC recommendation: disabling a suggestion should not silently erase the field. Agree the integration details with option owners; no claim that RSP mutation behavior was verified for this case. |
| User events | Exactly one bubbling/composed `input` per user text edit after synchronization. Selection emits `input` if text changes and one `change` if committed key/text changes. Commit typed text on native change semantics; avoid a second blur change for an already-notified selection. Programmatic assignments, reset/restore, and option mutations emit no user events. | Translate RSP's separate input/selection callbacks into SWC field events; do not copy callback timing or duplicate-selection notifications literally. Test identical-label keys, canceled option changes and child-event isolation against the actual prerequisite event contract. |
| Matching normalization | Use case-insensitive prefix comparison with the existing gen1 lowercasing behavior for MVP; no accent folding or configurable matcher. Test composed/decomposed accented text and non-Latin labels to document this boundary. | Intentional SWC difference: RAC defaults to `useFilter({ sensitivity: "base" }).contains`, inherited by S2. Adopting that filter would change both prefix matching and accent behavior. |
| Validation and availability | Validate displayed text through the native input. Required accepts nonempty custom text. Empty/all-disabled suggestions do not disable the field. Missing/empty/duplicate keys and duplicate sibling labels use shared dev warnings. | RSP routes freeform form submission through text and S2 enables empty collections; SWC native validity and diagnostics follow existing field/accessibility contracts. |
| Popup defaults | Open below at logical start, allow flipping, and match the full field/trigger width. Constrain the surface to available viewport space. | Bottom/start, flip enabled and trigger-width matching are explicit S2 defaults. Viewport treatment is an SWC accessibility requirement; public overrides and exact spacing remain Q9. Do not copy size-specific pixel offsets before visual review. |
| Inherited accidental API | Fixed text input; no multiline/grows/rows or `allowed-keys` compatibility API. Retain native constraints and intentional field methods. Do not publish internal traversal/lifecycle hooks. | SWC recommendation based on actual combobox semantics and the narrower gen2 field base, not an RSP API copied mechanically. |

#### Source alignment and intentional differences

| Area | Verified RSP behavior | SWC plan |
| --- | --- | --- |
| Native browser completion | `useComboBox` supplies `autoComplete: "off"` to `useTextField`. | Recommend native off; keep suggestion mode separate. Q11 is a sourced recommendation, with contradictory specification wording tracked under Q13. |
| Freeform submission | RAC forces text form submission when `allowsCustomValue` is enabled. | Matches confirmed always-freeform text submission. No new key/text switch. |
| Manual browsing and edits | State shows the original collection for manual opening, then clears active focus and returns to filtering after input changes. | Supports confirmed browse-on-reopen semantics; preserve SWC's separately confirmed initial-activation rules rather than assuming React's list-focus strategy is identical. |
| Initial/default text and live labels | Explicit default text can differ from selected key; passive label refresh waits until input is unfocused and is skipped for controlled text. | Preserve confirmed assigned-key precedence. Adopt the passive focus guard, not React's controlled-prop ownership model. |
| Matching and empty content | RAC defaults to locale-sensitive contains matching and wraps empty ListBox content in an option role. | Preserve confirmed prefix matching and non-option empty state; use only the compatible visible/localized treatment. |
| Keyboard commits | Current `useComboBox` prevents default <kbd>Enter</kbd> submission whenever open, commits on <kbd>Tab</kbd>, and uses revert semantics for <kbd>Escape</kbd>. | Keep the SWC accessibility specification's no-active <kbd>Enter</kbd> submission and closed <kbd>Escape</kbd> clearing outside composition. Recommend <kbd>Tab</kbd> exits without committing a merely active option, consistent with the manual-selection direction; this is an SWC recommendation, not an already-confirmed Tab decision. |
| Announcements | React Aria includes result-count and platform-specific live announcements. | Do not copy that strategy wholesale across a different shadow-root/AT topology. Keep measured empty-state feedback and verify the specified production AT matrix. |

#### Popup and lifecycle integration

Confirmed topology: input, native popover surface, and internal listbox share the combobox shadow root; actual options stay in light DOM. Use compatible `PlacementController`, trigger-press, and dismissible-stack helpers where their contracts fit. Do not compose `swc-popover` or automatically promote combobox-specific logic into a new core resource.

Recommended integration: derive actual `open` and `aria-expanded` from the same lifecycle, including native `toggle`/light-dismissal events; coordinate <kbd>Escape</kbd> with the top dismissible so a close does not also clear text or close an ancestor. Preserve input focus on pointer selection and do not close before the intended option commit. Observe option/group changes and reconnects, release observers/positioning/dismissal registration on disconnect, and clear stale active references on close/removal/filter changes.

### Accessibility semantics notes (gen2)

The [accessibility specification](./component-accessibility-specification.md) remains the separate-workstream input. Do not recreate or silently rewrite it here.

| Requirement | Planned application |
| --- | --- |
| Role ownership | Roleless host, native input with `role="combobox"`, same-root internal `role="listbox"`, real option/group hosts owning their roles. |
| Naming and descriptions | Existing field mixins resolve external name, explicit accessible label, then visible label. One writer on input; appropriately name listbox without a second conflicting mechanism. Preserve disabled-state names. |
| Active descendant | Same-root input/listbox `aria-controls`; outward `ariaActiveDescendantElement` points at the real active option, including nested groups, never the group. Clear on close/caret movement. |
| Selection | `aria-selected` means committed selection only. `LiveSelectionController` single mode enforces child selection; combobox separately synchronizes requested key/text and active traversal. Respect cancellation/microtask ordering. |
| Trigger | Pointer affordance, no second tab stop or competing interactive announcement. Existing `swc-infield-button` is not automatically suitable just because it has `tabindex="-1"`. |
| Keyboard | Input-only DOM focus, bounded traversal, disabled skipping, visible active state distinct from selection, IME precedence, native caret editing. No roving-tabindex focusgroup controller. |
| Language/reflow | Preserve authored option `lang`/`dir` and selected-input language behavior already repaired in gen1. Full accessible labels, usable long text, forced colors, zoom/reflow and text spacing remain required. |
| Warnings | Globally unique nonempty keys; distinct computed sibling labels, including distinguishing image/icon alternatives. Normal examples comply; isolate invalid examples in one warning story. |
| Loading | Apply focusable-busy, decorative delayed visual and correctly resolved field name when loading eventually ships. Deferral is not permission to ship an inaccessible busy approximation. |

Q13 must reconcile the specification's key-submission assumption with approved text submission, its unconditional pending checklist with the deferred feature, and its contradictory native-off versus input-purpose guidance with the RSP-backed native-off recommendation. The POC demonstrates the intended topology, not completion of the production AT matrix. Apply axe exclusions only after reproducing a false positive in the tested state, with local written reasons, never global disables.

---

## Architecture: core vs SWC split

> The 1st-gen component is a **reference only**; gen2 is built independently. Neither generation imports from the other.

Follow the [Badge migration reference](../../02_workstreams/02_gen2-component-migration/02_step-by-step/01_washing-machine-workflow.md#reference-badge-migration) as the concrete pattern for the core/SWC split.

| Layer | Path | Contains |
| --- | --- | --- |
| **Core** | `gen2/packages/core/components/combobox/` | `Combobox.base.ts`, `Combobox.types.ts`, index exports; extends `TextFieldBase`. Key/text synchronization, filtering, active traversal, validation/warnings, semantic option contracts, and reusable lifecycle rules. No rendering; no initial pending implementation. |
| **SWC** | `gen2/packages/swc/components/combobox/` | `Combobox.ts`, `combobox.css`, registration/index, stories, tests, component MDX and migration guide. S2 field/trigger/native-popup/listbox rendering and concrete element wiring. Element tag is `swc-combobox`, as specified by the accessibility workstream. |

Planned rendering shape:

- Core owns API normalization and warnings.
- SWC renders the label, field/control/input, non-competing inset chevron, invalid icon, supporting/error text, native popover surface, internal listbox with default slot, and non-option empty state.
- Reuse existing field label/description directives through the base; recommend existing `form-fields.css` for shared structural styling, pending Q12.
- Keep markup component-owned for now. A shared field render template would affect text-field ownership/options and requires separate explicit approval; none is proposed as an implicit prerequisite.
- Recommend no `global-combobox.css`: there is no native element equivalent for this composite widget. No `@global-exclude` fences or global-elements registration are needed unless review chooses a concrete global use case.

The existing base privately owns form internals and currently normalizes/submits/restores `value`. Add the smallest protected extension points needed for displayed text, submitted text, restoration state, and reset. Do not attach a second `ElementInternals` or form controller; do not bypass native input validity or expose private state merely for convenience. Exact hook signatures are implementation design, bounded by these contracts and text-field regression coverage, not approved public API.

---

## Migration checklist

### Preparation (this ticket)

- [x] 1st-gen API surface documented
- [x] Dependencies identified
- [x] Breaking changes documented
- [x] gen2 API decisions drafted
- [ ] Plan reviewed by at least one other engineer
- [ ] Full Figma Component-frame PNG and rendering/styling analysis incorporated
- [ ] Grouped proposed defaults and specification conflicts resolved
- [ ] Prerequisite owners/tickets identified and deferred tickets created under the epic

### Setup

- [ ] Create `gen2/packages/core/components/combobox/`
- [ ] Create `gen2/packages/swc/components/combobox/`
- [ ] Wire exports in both `package.json` files
- [x] Check out `spectrum-css` at `spectrum-two` branch as sibling directory

### API

#### Naming and public surface

- [ ] `Combobox.types.ts`: define suggestion modes and agreed option integration types without duplicating option-owned contracts
- [ ] `Combobox.base.ts`: retain approved freeform/key/text contracts and inherited field behavior
- [ ] Add narrow text-field lifecycle extension points with ordinary text-field regression coverage
- [ ] Implement requested-key resolution/cancellation, selected-option removal, and reserved empty key
- [ ] Implement agreed event boundary and form reset/restore contracts without duplicate option events

#### Alignment checks

- [ ] Reconcile text submission, pending scope, native autofill, and none/manual-list scope with the accessibility specification/planning ticket
- [ ] Confirm quiet/width/placement and supported content with full design inputs
- [ ] Approve existing shared field CSS reuse; do not extract a shared render template without explicit confirmation
- [ ] Agree option/group label, selected, disabled, mutation, and event contracts with their owners

### Styling

> Follow the [CSS style guide](../../../02_style-guide/01_css/README.md) as the source of truth for all styling work. Key references: [migration steps](../../../02_style-guide/01_css/04_spectrum-swc-migration.md), [custom properties](../../../02_style-guide/01_css/02_custom-properties.md), [anti-patterns](../../../02_style-guide/01_css/05_anti-patterns.md).

- [ ] Add `.swc-Combobox` to the internal field wrapper in `render()`; keep styling off `:host`. Use a wrapper because the semantic input cannot contain trigger/popup anatomy
- [ ] Copy S2 source from `spectrum-css` `spectrum-two` branch `index.css` (not `/dist`) into `combobox.css` as baseline

#### Visual model and regressions

- [ ] Verify i18n size modifiers (`:lang(ja)`, `:lang(ko)`, `:lang(zh)`) if present in S2 source
- [ ] Add `@cssprop` JSDoc tag to the primary SWC component class for every exposed `--swc-*` property
- [ ] Pass stylelint (property order, `no-descending-specificity`, token validation)
- [ ] Verify full approved matrix, long labels, viewport constraints, zoom/reflow, RTL, forced colors, and active/selected/focus distinctions

### Accessibility

#### Naming and semantics

- [ ] Roleless host; native combobox input, internal named listbox and real option/group roles
- [ ] Exactly one name writer; label/help/error associations, placeholder not used as name
- [ ] Same-root controls plus outward active-descendant reference to actual direct/grouped options
- [ ] Globally unique nonempty keys, distinct sibling labels, actionable shared dev warnings

#### State verification

- [ ] Collapsed/expanded state follows actual popup lifecycle
- [ ] Active state never commits selection; selection never moves DOM focus
- [ ] Disabled/readonly/invalid/required and fieldset disabling preserve correct names/behavior
- [ ] IME, caret editing, selection versus implicit submit, Escape and nested dismissal work together
- [ ] Loading checks remain attached to its follow-up; no pending semantics claimed for MVP

### Testing

- [ ] Port `1st-gen/packages/combobox/test/combobox.test.ts` coverage that still applies
- [ ] Add Playwright `combobox.a11y.spec.ts` with `toMatchAriaSnapshot`
- [ ] Port applicable mutation, reconnect, language and direction cases from `combobox.data.test.ts` and `combobox-a11y.test.ts`

#### Behavior

Use focused red/green tests for each changed contract. Assert observable state, events, FormData and focus, not just internal properties. Write the failing case before its implementation; retain still-applicable gen1 intent rather than copied assertions for duplicate DOM or selected/active conflation.

| Test group | Red case / expected green outcome |
| --- | --- |
| Key/text/form | Select red/Red: key is `red`, input and FormData are `Red`; typing Crimson clears key but submits Crimson; matching text alone never selects. |
| Programmatic precedence | Known key supplies label; text-only edit clears an old key; same-update valid assigned key wins; no user events. |
| Unresolved keys | Unknown key preserves text/no selection; arrival resolves; edit cancels; empty key never matches a row. |
| Removal versus filtering | Actual removal clears key/preserves text; reintroduction does not select; filtering alone retains selection. |
| Defaults/reset/restore | Approved initial key/text precedence, key-only deselection versus full user clearing, form reset, navigation restoration, omitted/disabled form entries and fieldset disabling; ordinary text-field unchanged. |
| Events | Exact input/change counts and synchronized values, identical-label distinct-key selections, native commit versus selection, cancellation and nested option-event isolation. |
| Suggestions | None unfiltered; list matches prefix not substring/key; explicit reopen after selected/custom text shows all; next edit filters; no matches preserves editable valid custom text. Empty message is not an option; polite empty-state feedback updates on state transitions rather than every no-match keystroke. |
| Navigation | Each opening origin, first/last enabled activation, skipped disabled/group labels, wrapping, empty/all-disabled termination, caret clears, scrolling active row into view; navigation and Tab never implicitly commit an option. |
| Focus/IME/form | Input remains active during pointer and keyboard selection; Enter selects or submits once, never both; composition Enter/Escape yields; Tab exits normally. |
| Lifecycle | Native light dismiss, topmost Escape, trigger press without immediate reopen, resize/reposition, option/group mutations, passive label refresh deferred during focus and canceled by editing, disconnect/reconnect cleanup and no stale active references. |
| Warnings | Missing/empty/duplicate keys, identical sibling labels including icon/image alternatives, wrong children, unsupported inherited settings including non-off autofill hints; native autocomplete remains off and ordinary examples have no warnings. |
| Cross-root accessibility | Actual named tree and direct/grouped active option exposure, one name mechanism, selected only on committed option, authored language/direction preserved. |

#### Visual regression

- [ ] Add dedicated VRT cases for approved sizes/states, top/side labels, prefix if approved, grouped/empty/long content, narrow viewport and RTL
- [ ] Add forced-colors coverage for input focus, active option, selected option and invalid/disabled distinctions
- [ ] Verify unclipped focus ring and popup bounds at zoom/reflow/text spacing
- [ ] Complete production manual checks across supported NVDA/JAWS/VoiceOver and Chromium/WebKit/Firefox pairings; record unsupported pairings explicitly rather than claiming every theoretical combination
- [ ] Prove any axe false positive before adding a local reasoned exclusion; POC/property assignment alone is not AT verification

### Documentation

#### General

- [ ] JSDoc on all public props, slots, and CSS custom properties
- [ ] Storybook stories for key/text, custom text, suggestion modes, opening/navigation, groups, constraints, field states, empty results and language/direction
- [ ] Per-component MDX explains one focus stop, separate active/selected state and distinct sibling labels
- [ ] Document deferred loading without showing nonfunctional pending controls

#### Breaking changes

- [ ] Consumer migration guide covers package/tag, value-to-inputValue migration, key binding, autocomplete rename, option rendering and field vocabulary
- [ ] Document text FormData explicitly and distinguish unresolved requests from actual selections
- [ ] Explain pending gap and visual/custom-property changes only after scope is confirmed
- [ ] Include before/after examples using distinct meaningful labels, unique nonempty keys and no obsolete private menu/overlay dependencies

### Review

- [ ] `yarn lint:gen2` passes (ESLint, Stylelint, Prettier)
- [ ] Status table in workstream doc updated
- [ ] PR created with description referencing Epic SWC-2452
- [ ] Peer engineer sign-off
- [ ] Finalization satisfies epic review, accessibility, coverage and changeset requirements; this draft does not claim them complete

---

## Blockers and open questions

During drafting, this section tracks active blockers and open questions. As each item resolves, move it out of these tables: settled **decisions** go to the [Decision log](#decision-log) (with their rationale), and **deferred** items with tickets go to the deferred-ticket table. In the final review-ready plan, these tables should contain only genuinely open items plus the deferred-ticket table.

Q1-Q6 course-setting decisions are logged below. Q7-Q9 retain their research identifiers; Q10-Q15 group the remaining work rather than creating further one-at-a-time approval questions. No row prevents opening a planning PR. The `Blocking?` column identifies the later activity that requires resolution; source-backed engineering recommendations receive ordinary PR review, not separate user approval prompts.

### Design

| # | Item | Blocking? | Status | Owner |
| --- | --- | --- | --- | --- |
| Q7 | Confirm whether quiet is removed. Recommend following Figma, not inferring deprecation from React absence while S2 CSS still supports it. | Visual contract/sign-off, not planning PR | Await full Figma Component frame or designer decision | Design + implementation |
| Q8 | Review the concrete empty-state recommendation: localized "No results", non-option popup content, and polite transition-only feedback. Keep the confirmed behavior; do not copy RAC's empty option-role wrapper. | No separate behavior blocker; verify AT and visual fidelity before shipping | RSP-backed visible treatment with explicit SWC semantic adaptation | Design + accessibility reviewer |
| Q9 | Supply full variant PNG and rendering/styling analysis; finalize sizes, prefix/rich layout, popup width/customization and reflow treatment. Use S2 bottom/start, flipping enabled and trigger-width matching as defaults, not invented public properties or copied pixel offsets. | Visual/customization finalization, not planning PR | Internal defaults sourced; full visual evidence still missing | Design + CSS reviewer |

### Architecture and behavior

| # | Item | Blocking? | Status | Owner |
| --- | --- | --- | --- | --- |
| Q10 | Review source-backed default/reset/label-refresh recommendations and explicitly identified SWC-specific restoration, mutation, event and collection adaptations. Preserve confirmed key/text and prefix behavior. | Ordinary API PR review; not a missing-input blocker or another user questionnaire | Concrete recommendations and evidence supplied in the behavior tables | Implementation + architecture reviewer |
| Q11 | Use native `autocomplete="off"` following verified `useComboBox` behavior. Diagnose unsupported authored non-off hints. Review the inherited API adaptation; reconcile contradictory spec wording under Q13. | No missing behavior recommendation; review before affected API work | RSP behavior verified; SWC diagnostics are a recommendation | Accessibility + field reviewer |
| Q12 | Confirm reuse of existing `form-fields.css`, component-owned field markup, no shared render-template extraction, and no global combobox stylesheet. | Shared-resource approval before affected implementation, not planning PR | Recommended, not assumed approved; React cannot settle SWC resource ownership | Architecture + CSS reviewer |

### Scope and prerequisites

| # | Item | Blocking? | Status | Owner |
| --- | --- | --- | --- | --- |
| Q13 | Reconcile source contracts: approved text FormData versus spec key submission; approved none/manual-list versus planning ticket's narrower wording; deferred loading versus unconditional pending checklist; RSP-backed native off versus inherited purpose-hint wording. Preserve all requirements for shipped functionality. | Source-workstream agreement before affected implementation; not planning PR | Behavioral recommendations exist; document-owner reconciliation remains, and this draft changes neither source | Planning ticket owner + accessibility reviewer |
| Q14 | Identify option/group prerequisite tickets, owners, agreed label/key/disabled/selected/event contracts and integration timing. | Integration/completion, not planning PR | Separate coordinated prerequisites confirmed; implementations absent in current tree | Component owners + ticket owner |
| Q15 | Create or link follow-ups under the epic with `deferred` label for retained deferred scope, avoiding duplicates; distinguish committed loading/manual-mode deferrals from optional React comparison ideas. | Planning-story acceptance, not planning PR | No tickets created; additive inventory is not a ticket-creation claim | Ticket owner |

No deferred-ticket rows are fabricated. Once real tickets exist, add `Ticket`, `Deferred item`, `Why deferred`, and `Related plan section` columns here, then remove the corresponding resolved drafting rows.

---

## Decision log

| Ref | Decision | Rationale / context |
| --- | --- | --- |
| Q1 | Extend `TextFieldBase` with necessary extension points. | User-confirmed December 2. Reuse shared field semantics; do not duplicate form ownership. Exact hook signatures and shared templates are not approved API. |
| Q2 | Separate selected/requested key `value` from editable `inputValue`; allow custom text; submit text under `name`. | User-confirmed December 2. Matches React's key/text separation and custom-value submission behavior. Deliberate change from gen1 label-valued `value`; spec reconciliation remains Q13. |
| Q2 | Known programmatic key supplies label; different text clears selection; conflicting valid key assignment in the same update wins. Programmatic changes emit no user events. | User-confirmed December 3. Retained old key does not override a text-only assignment; label equality never implies selection. |
| Q2 | Retain unknown requested keys; resolve when options arrive; editing cancels the request. | User-confirmed December 3. No false selected state, no key-as-display/submission fallback, no late overwrite of user typing. |
| Q2 | On selected-option removal clear key and preserve text; do not reselect on return. | User-confirmed December 3. Removal is not filtering. |
| Q2 | `value=""` represents no selected/requested key; empty option keys reserved. | User-confirmed December 3. Maintains string-valued base shape without conflating absent selection and custom text. Remaining defaults reviewed together in Q10. |
| Q3 | `autocompleteMode` / `autocomplete-mode`, `none` or manual `list`, default none; case-insensitive display-label prefix matching. | User-confirmed December 3. No automatic selection/inline completion, no key/substring matching. Locale detail grouped in Q10; native autofill in Q11. |
| Q4 | Combobox-owned native popup with same-root input/listbox and actual slotted options. | User-confirmed December 2. Avoid current popover's dialog role/separate shadow root; compatible utilities may be reused without approving new extraction. |
| Q5 | Option and option-group are separate coordinated prerequisites. | User-confirmed December 2. Agree APIs before integration; both required for completion. |
| Q6 | Loading is deferred until approved in-field progress treatment exists. | User-confirmed December 3. Do not block baseline migration or substitute an unapproved spinner; document the gen1 capability gap. |
| Q8 | Explicit reopening shows all options after either selected or custom text; next edit filters. | User-confirmed December 3. Browsing never clears text or automatically commits a choice. |
| Q8 | Keep open non-selectable empty results; no match alone does not invalidate custom text. | User-confirmed December 3. Wording/localization/visual/announcement review remains Q8. |
| Q8 | Pointer/typing/Alt+ArrowDown opening has no active row; ArrowDown/ArrowUp opening activates first/last enabled; empty/all-disabled activates none. | User-confirmed December 3. DOM focus stays input, active and selected remain separate. |

---

## References

- [Washing machine workflow](../../02_workstreams/02_gen2-component-migration/02_step-by-step/01_washing-machine-workflow.md)
- [gen2 migration status table](../../02_workstreams/02_gen2-component-migration/01_status.md): combobox completion remains unchecked
- [Component accessibility specification](./component-accessibility-specification.md): existing separate-workstream input; [SWC-2453](https://jira.corp.adobe.com/browse/SWC-2453) is Done as of December 3
- Rendering and styling migration analysis: missing; do not treat a nonexistent document as a verified reference
- [Text-field migration plan](../text-field/migration-plan.md), [current core base](../../../../gen2/packages/core/components/text-field/TextField.base.ts), [types](../../../../gen2/packages/core/components/text-field/TextField.types.ts), [SWC rendering](../../../../gen2/packages/swc/components/text-field/TextField.ts)
- [Option accessibility specification](../option/component-accessibility-specification.md), [option-group specification](../option-group/component-accessibility-specification.md)
- [Shared resources](../../../01_contributor-guides/16_gen2-shared-resources.md), [shared stylesheet policy](../../../02_style-guide/01_css/07_stylesheets.md), [rendering patterns](../../../02_style-guide/02_typescript/09_rendering-patterns.md)
- [CSS custom property exposure](../../../02_style-guide/01_css/02_custom-properties.md#component-custom-property-exposure), [selector conventions](../../../02_style-guide/01_css/02_custom-properties.md#selector-conventions)
- [1st-gen source](../../../../1st-gen/packages/combobox/src/Combobox.ts), [package metadata](../../../../1st-gen/packages/combobox/package.json), [inherited textfield source](../../../../1st-gen/packages/textfield/src/Textfield.ts)
- [1st-gen behavior tests](../../../../1st-gen/packages/combobox/test/combobox.test.ts), [data tests](../../../../1st-gen/packages/combobox/test/combobox.data.test.ts), [accessibility tests](../../../../1st-gen/packages/combobox/test/combobox-a11y.test.ts), [README](../../../../1st-gen/packages/combobox/README.md)
- [React Spectrum S2 ComboBox](https://react-spectrum.adobe.com/ComboBox), [React S2 source](https://github.com/adobe/react-spectrum/blob/main/packages/%40react-spectrum/s2/src/ComboBox.tsx)
- Verified RSP snapshot `77e02619d6a3ab0b4eaeb57a7836eb80c0782c62`: [S2 rendering and popup defaults](https://github.com/adobe/react-spectrum/blob/77e02619d6a3ab0b4eaeb57a7836eb80c0782c62/packages/%40react-spectrum/s2/src/ComboBox.tsx), [RAC form-value/filter integration](https://github.com/adobe/react-spectrum/blob/77e02619d6a3ab0b4eaeb57a7836eb80c0782c62/packages/react-aria-components/src/ComboBox.tsx), [React Stately state/defaults/label refresh](https://github.com/adobe/react-spectrum/blob/77e02619d6a3ab0b4eaeb57a7836eb80c0782c62/packages/react-stately/src/combobox/useComboBoxState.ts), [React Aria native-off/keyboard/reset behavior](https://github.com/adobe/react-spectrum/blob/77e02619d6a3ab0b4eaeb57a7836eb80c0782c62/packages/react-aria/src/combobox/useComboBox.ts), [RAC ListBox empty wrapper](https://github.com/adobe/react-spectrum/blob/77e02619d6a3ab0b4eaeb57a7836eb80c0782c62/packages/react-aria-components/src/ListBox.tsx)
- [Spectrum CSS source on spectrum-two](https://github.com/adobe/spectrum-css/blob/spectrum-two/components/combobox/index.css), [story template](https://github.com/adobe/spectrum-css/blob/spectrum-two/components/combobox/stories/template.js): sibling checkout reviewed read-only
- [User-supplied Figma node](https://www.figma.com/design/xHBWBBIe2eo5vwoCeNrC4Q/S2---Web?node-id=10101-88280), [epic-linked Component reference](https://www.figma.com/design/xHBWBBIe2eo5vwoCeNrC4Q/S2---Web?node-id=10101-81448): full frames not inspected; available crop does not establish variants
- [APG combobox pattern](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/), [manual list-autocomplete example](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/examples/combobox-autocomplete-list/), [grouped listbox example](https://www.w3.org/WAI/ARIA/apg/patterns/listbox/examples/listbox-grouped/)
- [Badge migration reference](../../02_workstreams/02_gen2-component-migration/02_step-by-step/01_washing-machine-workflow.md#reference-badge-migration)
- [Epic SWC-2452](https://jira.corp.adobe.com/browse/SWC-2452), [planning story SWC-2454](https://jira.corp.adobe.com/browse/SWC-2454): refreshed December 3, 2026; no Jira changes

### Breaking changes to verify

Review B1-B14 as a single migration contract. B2/B3/B6 and the confirmed behavior rows reflect user decisions; element-only collections, consolidated field vocabulary and accidental inherited-API disposition remain recommendations. Planning/implementation stories provide umbrella context, not proof every break has separate team sign-off. Confirm whether any break needs a dedicated ticket or additional review before plan approval.

### What is still provisional

Q7/Q9 remain design-evidence gaps. Q8/Q10/Q11 now have concrete source-backed recommendations, with SWC adaptations explicitly separated; review them in the PR rather than reopening the confirmed decisions. RSP does not settle shared CSS ownership (Q12), conflicting source documents (Q13), prerequisite ownership (Q14), or follow-up administration (Q15). No item prevents submitting the planning PR.

### What to provide next

1. Provide the full `S2 / Web` Component-frame PNG with variants and the rendering/styling analysis, or a designer-reviewed equivalent covering the missing matrix. This unlocks quiet, dimensions, content and popup-width decisions.
2. Use the planning PR for one review of the sourced recommendations, intentional RSP differences and source conflicts with field/accessibility and option/group owners. This is normal engineering review, not a requirement for further per-detail user decisions before opening the PR.
3. Identify existing prerequisite/follow-up tickets and create missing deferred items under Epic SWC-2452 with the `deferred` label. Replace drafting rows with real deferred-ticket references, obtain peer review, then complete Phase 1.
