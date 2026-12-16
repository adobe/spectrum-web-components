<!-- Generated breadcrumbs - DO NOT EDIT -->

[CONTRIBUTOR-DOCS](../../../README.md) / [Project planning](../../README.md) / [Components](../README.md) / Combobox / Combobox component accessibility specification

<!-- Document title (editable) -->

# Combobox component accessibility specification

<!-- Generated TOC - DO NOT EDIT -->

<details open>
<summary><strong>In this doc</strong></summary>

- [Overview](#overview)
    - [Also read](#also-read)
    - [What it is](#what-it-is)
    - [When to use something else](#when-to-use-something-else)
    - [What it is not](#what-it-is-not)
    - [Related](#related)
- [ARIA and WCAG context](#aria-and-wcag-context)
    - [Pattern in the APG](#pattern-in-the-apg)
    - [Guidelines that apply](#guidelines-that-apply)
- [Related 1st-gen accessibility (Jira)](#related-1st-gen-accessibility-jira)
- [Recommendations: `<swc-combobox>`](#recommendations-swc-combobox)
    - [ARIA roles, states, and properties](#aria-roles-states-and-properties)
    - [Shadow DOM and cross-root ARIA Issues](#shadow-dom-and-cross-root-aria-issues)
    - [Accessibility tree expectations](#accessibility-tree-expectations)
    - [Keyboard and focus](#keyboard-and-focus)
- [Testing](#testing)
    - [Automated tests](#automated-tests)
- [Summary checklist](#summary-checklist)
- [References](#references)

</details>

<!-- Document content (editable) -->

## Overview

This doc tells you how **`swc-combobox`** should work for **accessibility**. It matches the goal of **WCAG 2.2 Level AA**. `swc-combobox` is the gen2 replacement for 1st-gen `sp-combobox`: a single-line text input paired with a filterable listbox of options, where the user can type a value, pick a suggestion, or both.

A combobox is a text field with a popup listbox bolted on, and 1st-gen models that literally — `Combobox` extends `Textfield`. So the label, help text, error message, and form-participation guidance for `swc-combobox` is the **same** as [`swc-text-field`](../text-field/component-accessibility-specification.md)'s, driven by the same shared controllers. This doc does not re-derive that shared guidance; it references the text-field doc and concentrates on what a combobox adds on top of a text field: the `combobox`/`listbox`/`option` role trio, the expanded/active-descendant states, the cross-root wiring between the input and its options, filtering/autocomplete behavior, and the keyboard model for moving through suggestions.

Several of the gen2 decisions below are motivated by concrete limitations consumers reported using the 1st-gen combobox in search-filter UI (internal design discussion, Slack — SSO-gated): (1) **no way to separate the key from the displayed text**, so duplicate display text cannot be disambiguated — addressed by giving each [`swc-option`](../option/component-accessibility-specification.md) a `value` distinct from its label, plus the distinct-sibling-label dev warning; (2) **long option values force the popup very wide with no way to customize** — an a11y-adjacent reflow/readability concern captured below and deferred to the rendering doc for the width API; and (3) **placeholder text that reliably works** — inherited from the text-field placeholder handling (placeholder is supported but is never the accessible name).

### Also read

- [Text field component accessibility specification](../text-field/component-accessibility-specification.md) — the base component `sp-combobox` extends. Its label, help-text, error, placeholder, `autocomplete`/`inputmode`, validation-icon, and form-association guidance apply to `swc-combobox` unchanged and are not repeated here.
- [Forms strategy: gen2 proposal](../../05_strategies/forms-strategy-rfc.md) — the canonical direction for form participation (ElementInternals/FACE), role placement, the `accessible-label`/`accessible-labelledby`/`accessible-describedby` naming table, and the axe-core policy this doc follows.
- A combobox rendering-and-styling migration analysis is forthcoming; layout, CSS, and DOM-structure changes belong there, not here.

### What it is

- An **editable combobox with a list-autocomplete popup**: a real `<input role="combobox">` in the component's shadow root, a `listbox` of `option`s that filters as the user types, and a trigger button that toggles the popup. The value-bearing role (`combobox`) is supplied by the inner `<input>`, exactly as `swc-text-field`'s `textbox` role is — `swc-combobox` does not set a host-level ARIA role (see [ARIA roles, states, and properties](#aria-roles-states-and-properties)).
- `LabellingMixin` renders its label and owns accessible-name wiring; `FieldDescriptionMixin` renders help/error text and owns accessible-description wiring inside `swc-combobox`'s own shadow root, matching `swc-text-field` rather than externally associating `swc-field-label`/`swc-help-text`.
- Its options are author-supplied [`swc-option`](../option/component-accessibility-specification.md) elements — a new gen2 component that owns `role="option"` on its own host, rather than the `sp-menu-item` (`role="menuitem"`) 1st-gen borrows. Options may sit directly in the combobox or be grouped under a labeled [`swc-option-group`](../option-group/component-accessibility-specification.md) (`role="group"`), implementing the APG [grouped listbox](https://www.w3.org/WAI/ARIA/apg/patterns/listbox/examples/listbox-grouped/) pattern.
- The `listbox` is an **internal element the combobox renders in its own shadow DOM**, not a separate reusable component. It is deliberately **not** a shared `swc-listbox`: a standalone listbox and a picker's listbox **set focus** on their options (roving `tabindex`), whereas a combobox's listbox never takes focus (the input keeps it; the active option is tracked with `aria-activedescendant`). Those are different keyboard models, so the combobox owns its own listbox; only visual styles might later be shared. The options and option groups the author slots into `swc-combobox` are projected into that internal listbox. Because the input and the listbox share the combobox's shadow root while the options remain light-DOM elements, only the input-to-active-option relationship is cross-root; see [Shadow DOM and cross-root ARIA Issues](#shadow-dom-and-cross-root-aria-issues).
- Each option carries a **`value`** that is separate from its displayed label. Every option's `value` must be unique across the combobox, and sibling options must have distinct labels; the combobox **dev-warns** otherwise (see [ARIA roles, states, and properties](#aria-roles-states-and-properties)).

### When to use something else

- A closed set of choices where **freeform typing is not wanted** — use a picker (`select`-like) rather than a combobox. A combobox is specifically for "type **or** pick"; if custom text can never be valid, the extra textbox affordance is a liability, not a feature.
- A short, always-visible set of mutually exclusive choices — use a radio group.
- Plain open-ended text with no suggestions — use [`swc-text-field`](../text-field/component-accessibility-specification.md). Note that `swc-text-field` deliberately does **not** carry combobox behavior: its `autocomplete` property must not be widened to the combobox-only `'list'`/`'none'` tokens 1st-gen shares between the two.

### What it is not

- Not a menu or a menu button. A combobox's popup is a `listbox` of selectable values that fills a form field, not a `menu` of commands that perform actions. Do not reach for menu semantics (`role="menu"`/`menuitem`) to build the popup even though 1st-gen composes it from `sp-menu`/`sp-menu-item` internally; gen2 uses [`swc-option`](../option/component-accessibility-specification.md) (`role="option"`) for the rows instead.
- Not a multi-select control. `swc-combobox` selects a single value. Multi-value entry (token/tag input) is a different pattern and out of scope for this migration.

### Related

- [`swc-text-field`](../text-field/component-accessibility-specification.md) — the base class; shared label/help/error/form guidance lives there.
- This component composes `LabellingMixin` for labels/names, `FieldDescriptionMixin` for descriptions/errors, and `FieldAssociationController` for form participation, matching `swc-text-field`. It also uses [`LiveSelectionController`](../../../../gen2/packages/core/controllers/live-selection-controller/live-selection-controller.mdx) for single-selection enforcement (see [Recommendations](#recommendations-swc-combobox)). It does **not** use [`FocusgroupNavigationController`](../../../../gen2/packages/core/controllers/focusgroup-navigation-controller/focusgroup-navigation-controller.mdx): that controller moves DOM focus between items using roving `tabindex`, whereas a combobox keeps DOM focus on the input and moves only the *active descendant*. Combobox owns that active-option traversal itself (see [Keyboard and focus](#keyboard-and-focus)).
- [`swc-option`](../option/component-accessibility-specification.md) — the new gen2 `role="option"` element that replaces `sp-menu-item` as the combobox's row, letting the combobox own the option role and reference the author's real element across shadow roots.
- [`swc-option-group`](../option-group/component-accessibility-specification.md) — the labeled `role="group"` container for grouping options (APG grouped listbox); the combobox's other accepted child.
- 1st-gen `sp-combobox` renders its options a second time inside its own shadow root (see [Shadow DOM and cross-root ARIA Issues](#shadow-dom-and-cross-root-aria-issues)); the duplicate-rendering hack is a direct cause of option-announcement bugs such as SWC-592.

---

## ARIA and WCAG context

### Pattern in the APG

- The APG **does** name this widget: the [combobox pattern](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/), specifically the [editable combobox with list autocomplete](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/examples/combobox-autocomplete-list/) example. Unlike `swc-text-field` (which has no named APG pattern because a native `<input>` covers it), a combobox is a genuine composite widget: a `combobox` role on the input, a `listbox` popup it controls via `aria-controls`, and `option` children whose active one is pointed at by `aria-activedescendant`. There is no single native HTML element that supplies all of this, so the ARIA wiring is real work, not a native-semantics fallback.
- Even so, the base of the widget is still a native `<input>`. Keep it: the input supplies the editable text, the caret, text selection, IME composition, and the `combobox` role by way of the explicit `role="combobox"` on a real text input. `swc-combobox` layers `aria-expanded`, `aria-controls`, `aria-activedescendant`, and `aria-autocomplete` on top of that native input rather than reconstructing a textbox from a non-editable element.
- **Single host role holds.** The combobox exposes exactly one host-facing role, `combobox`, and it lives on the inner input — never conditionally swapped, never set on the host. The `listbox` and `option` roles belong to *different elements* (the popup and its children), not to alternate configurations of one host, so the project's single-host-role policy is satisfied without a dual-role decision. The composition — an internal `role="listbox"` element in the combobox's shadow DOM, with `swc-option`/`swc-option-group` children projected into it — is settled in [Shadow DOM and cross-root ARIA Issues](#shadow-dom-and-cross-root-aria-issues); it does not change the host's role.

### Guidelines that apply

| Idea | Plain meaning |
| --- | --- |
| [Info and relationships (1.3.1)](https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships.html) | The `combobox`/`listbox`/`option` relationships (`aria-controls`, `aria-activedescendant`, `aria-selected`) must be real programmatic associations, not just visual adjacency — and they must resolve even when the options are in a different shadow root than the input (see [Shadow DOM and cross-root ARIA Issues](#shadow-dom-and-cross-root-aria-issues)). |
| [Name, role, value (4.1.2)](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value.html) | Every state the widget can be in — collapsed/expanded, which option is active, what the current value is, disabled, invalid — must be exposed to AT, not conveyed visually alone. 1st-gen has an open sev1 here (SWC-1195: missing accessible name in the disabled state). |
| [Labels or instructions (3.3.2)](https://www.w3.org/WAI/WCAG22/Understanding/labels-or-instructions.html) and [Label in name (2.5.3)](https://www.w3.org/WAI/WCAG22/Understanding/label-in-name.html) | The field needs one real, stable accessible name — the same requirement as `swc-text-field`. 1st-gen has an open issue here (SWC-1152), made worse by its double-labelling (see [ARIA roles, states, and properties](#aria-roles-states-and-properties)). |
| [Use of color (1.4.1)](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html) | Disabled and invalid states must not be signalled by color alone. 1st-gen has an open sev2 here (SWC-1127). |
| [Error identification (3.3.1)](https://www.w3.org/WAI/WCAG22/Understanding/error-identification.html) | When `invalid`, the error text must be visible and exposed via `aria-describedby`/`aria-errormessage` — inherited unchanged from the text-field guidance. |
| [Language of parts (3.1.2)](https://www.w3.org/WAI/WCAG22/Understanding/language-of-parts.html) | When an option's text is in a different language than the surrounding page, its `lang` must be exposed on the option element so AT pronounces it correctly. 1st-gen loses this today because it re-renders options as shadow-DOM copies that do not carry the author's `lang` (SWC-2359); using the real author elements as the options (see [Shadow DOM and cross-root ARIA Issues](#shadow-dom-and-cross-root-aria-issues)) fixes it structurally. |
| [Focus visible (2.4.7)](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html) | DOM focus stays on the input the entire time the popup is open; the "focused" option is indicated by `aria-activedescendant`, not by moving focus. The active option needs a visible active-style indicator distinct from the input's own focus ring. |
| [Status messages (4.1.3)](https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html) | Result-count and pending/loading changes happen without the user moving focus. Any announcement of "N results" or "loading" must be measured, not a flood — see [ARIA roles, states, and properties](#aria-roles-states-and-properties); do not default help text or the listbox to an assertive live region. |

**Bottom line:** the text-field layer (label, help, error, form participation, native input behavior) is already solved by the shared controllers and documented in the text-field doc. The combobox-specific accessibility work is (1) getting the `combobox`/`listbox`/`option` roles and their `aria-controls`/`aria-activedescendant`/`aria-expanded`/`aria-selected` wiring correct, (2) making that wiring resolve **across shadow roots** so options can be the author's real elements instead of shadow-DOM duplicates, and (3) keeping DOM focus on the input while the combobox itself moves which option is *active* (an active-descendant model, not a roving-`tabindex` one).

---

## Related 1st-gen accessibility (Jira)

| Jira | Type | Status (snapshot) | Resolution (snapshot) | Summary |
| --- | --- | --- | --- | --- |
| SWC-1195 | Bug | Blocked | Unresolved | Form field is missing an accessible name — `sp-combobox` (disabled tab) ([WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value.html)), sev1 |
| SWC-1152 | Bug | To Do | Unresolved | Accessible name missing — `sp-combobox` (disabled, invalid tab) ([WCAG 2.5.3](https://www.w3.org/WAI/WCAG22/Understanding/label-in-name.html)) |
| SWC-1127 | Bug | To Do | Unresolved | Color alone conveys the state of a control — `sp-combobox` (disabled, invalid) ([WCAG 1.4.1](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html)) |
| SWC-592 | Bug | To Do | Unresolved | Combobox a11y issues speaking the options |
| SWC-2359 | Bug | In Progress | Unresolved | Combobox should support `lang` on menu item ([WCAG 3.1.2](https://www.w3.org/WAI/WCAG22/Understanding/language-of-parts.html)) |
| SWC-874 | Epic | Blocked | Unresolved | Refactor combobox (accessibility) |
| SWC-710 | Story | To Do | Unresolved | Refactor `sp-combobox` for accessibility |
| SWC-711 | Story | To Do | Unresolved | Fix CSS in the refactored combobox PR, sev1 |
| SWC-712 | Story | To Do | Unresolved | Update unit tests as needed based on the WAI-ARIA APG, sev1 |
| SWC-616 | Story | Done | Fixed | RFC: combobox — refactor for accessibility |
| SWC-1045 | Story | Done | Fixed | Migrate combobox to `FormFieldMixin`, adding a `placeholder` property |
| SWC-1320 | Story | Done | Fixed | Align slotted field-label CSS with the standalone field-label component |
| SWC-1255 | Bug | Done | Fixed | Pending-state controller uses a semantically incorrect progress circle with accessibility issues |
| SWC-534 | Story | Done | Fixed | Extend `ComboboxOption` to support the disabled state of menu items |
| SWC-23 | Story | To Do | Unresolved | `sp-combobox` value is not equivalent to the currently selected menu item |
| SWC-634 | Bug | Done | Cannot Reproduce | Escape/delete key doesn't work in Japanese (IME) input |
| SWC-1373 | Story | To Do | Unresolved | Spike: compare semantics across menu, action menu, combobox, and picker |
| SWC-1346 | Epic | Done | Deferred | Implement `FormFieldMixin` across components |
| SWC-772 | Story | Done | Fixed | RFC: form element patterns |
| SWC-320 | Story | Done | Deferred | Improve form association for input elements |
| SWC-196 | Epic | Done | Duplicate | Loosening the API for form input elements |
| SWC-48 | Epic | Done | Deferred | RFC: recommendations for form-associated custom elements (`ElementInternals`) |
| SWC-372 | Story | Done | Fixed | docs(combobox): documentation audit |
| SWC-123 | Story | Done | Deferred | test(combobox): refactor test structure |

---

## Recommendations: `<swc-combobox>`

Component tag may change until API freeze. Shared label/help/error/form-association guidance is inherited from [`swc-text-field`](../text-field/component-accessibility-specification.md#recommendations-swc-text-field) and is not repeated in full here; the rows below cover what a combobox adds or changes.

### ARIA roles, states, and properties

| Topic | What to do |
| --- | --- |
| **Host role** | None. The host element sets no `role`. The inner, real `<input>` carries an explicit `role="combobox"`, which is the widget's single value-bearing role — placed on the shadow-DOM control for the same reason `swc-text-field`'s `textbox` role is: a combobox exposes a **live value** and an expanded state to AT, and per the [forms strategy §3.2](../../05_strategies/forms-strategy-rfc.md#32-where-aria-roles-live) a value-bearing role must live on the same node as its value, so it stays on the inner control rather than being hoisted to the host via `ElementInternals`. Do not add a `role` to the host. |
| **Accessible name — one writer** | Same three-source model as `swc-text-field`, wired by the **`LabellingMixin`**: `accessible-labelledby` (highest precedence) → `accessible-label` → slotted visible label. Fix 1st-gen's **double-labelling bug** in the process: 1st-gen sets both `aria-label` **and** `aria-labelledby` on the same input (`aria-labelledby="label applied-label pending-label"` alongside `aria-label`), which is a conflicting, two-writer setup and a direct contributor to SWC-1152/SWC-1195. gen2 must set exactly one naming mechanism, from one render pass. The same name is applied to the `listbox` (via `aria-labelledby`/`aria-label` in the same root as the listbox) so the popup is named too. |
| **`aria-expanded`** | Set `aria-expanded="true"` on the input when the listbox is open and `"false"` when closed. This is the collapsed/expanded state and must always be present (both values), unlike `aria-invalid` which is only set when true. 1st-gen already does this; keep it, but drive it from the same `open` state the popup visibility uses so they can never disagree. |
| **`aria-controls` → the listbox** | The input's `aria-controls` references the combobox's internal `role="listbox"` element. Because the combobox renders that listbox in **its own shadow root** (the same root as the input), this is a **same-root IDREF** — a plain, well-supported relationship, and a benefit of keeping the listbox as a shadow-DOM child rather than a separately-rooted popup. 1st-gen also uses a same-root IDREF (`aria-controls="listbox-menu"`) but only while open; keep the reference stable and drive its presence from the `open` state. |
| **`aria-activedescendant` → the active option** | While the popup is open and the user arrows through options, the input's `aria-activedescendant` points at the currently active `option`. DOM focus never leaves the input. Set this through the single-element reflection property **`ariaActiveDescendantElement`** (not the pluralized name; `aria-activedescendant` references exactly one element) so it resolves to the real option element even across a shadow boundary. This is the linchpin of the hybrid approach and replaces 1st-gen's shadow-DOM-`id` lookup (`shadowRoot.getElementById(activeDescendant.value)`). Clear it (no active option) when the caret moves within the text (<kbd>Home</kbd>/<kbd>End</kbd>/<kbd>ArrowLeft</kbd>/<kbd>ArrowRight</kbd>) or the popup closes. |
| **`aria-autocomplete`** | Set `aria-autocomplete="list"` when the popup offers filtered suggestions and `"none"` when it does not, on the input. Keep this decoupled from the native `autocomplete` attribute (which must be `off` on the input so the browser's own autofill/history UI does not compete with the listbox). This mirrors 1st-gen's split but should use a combobox-owned property type, not the widened text-field type. |
| **Options: `swc-option`, `role="option"` + `aria-selected`** | Rows are [`swc-option`](../option/component-accessibility-specification.md) elements, each exposing `role="option"` on its own host (owned by the component, not re-rendered as a shadow copy). The **selected** option (the one matching the field's value) carries `aria-selected="true"`; the **active** option (arrow-key focus) is indicated by `aria-activedescendant` from the input, not by `aria-selected`. 1st-gen conflates these — it writes `aria-selected` to track the *active* descendant during arrow navigation (`el.setAttribute('aria-selected', … === activeDescendant …)`), which mis-reports selection to AT. Keep the two concepts distinct: `aria-selected` = chosen value; `aria-activedescendant` = keyboard-active row. See the [`swc-option` doc](../option/component-accessibility-specification.md) for the option side. |
| **Option grouping** | The combobox also accepts [`swc-option-group`](../option-group/component-accessibility-specification.md) children (`role="group"` with a name), each wrapping a set of `swc-option`s — the APG [grouped listbox](https://www.w3.org/WAI/ARIA/apg/patterns/listbox/examples/listbox-grouped/) pattern. The active-descendant reference still targets the option, not the group; grouping is structural context AT reads around the options. |
| **Unique option `value` (dev warning)** | Every option's **`value`** must be unique across the entire combobox, including options nested in groups. `value` is decoupled from the displayed label — the key the combobox submits and keys selection on, so duplicate text can still be disambiguated. Dev-warn (using the project's shared validation/`window.__swc.warn` pattern) on a duplicate or missing `value`; a duplicate `value` makes selection ambiguous (SWC-23). |
| **Distinct sibling labels (dev warning)** | Sibling options — those sharing a parent (the combobox directly, or the same `swc-option-group`) — must have distinct computed labels, where the computed label is the option's text content **including the alt text of icons or images** that visually distinguish it. Identical siblings are indistinguishable to both screen reader and sighted users, so **dev-warn** when two siblings compute to the same label. Options in different groups may repeat a label because the group name disambiguates. Every story except the dedicated dev-warning story must satisfy this rule, and consumer docs must explain it. See [`swc-option`](../option/component-accessibility-specification.md#aria-roles-states-and-properties). |
| **Selection enforcement** | Use the **`LiveSelectionController`** in `'single'` mode: `swc-option`s own their own `selected` state and dispatch a change event, and the controller deselects the others when one becomes selected. This is the correct controller for option children that flip their own state, rather than a host-authoritative `SelectionController`. The field's value updates from the selected option's text/value on selection. |
| **Option traversal** | The combobox **owns active-descendant traversal itself** and does **not** use the `FocusgroupNavigationController` — see [Keyboard and focus](#keyboard-and-focus). That controller manages roving `tabindex`, which moves DOM focus onto each item; a combobox must keep DOM focus on the input so the user can keep typing, so it is the wrong tool here. Instead, the combobox's own arrow-key handling advances an active-option pointer over the current (filtered) option list, skips disabled options (matching 1st-gen's `do…while` over `disabled` options), wraps per design, and reflects the active option through `ariaActiveDescendantElement`. This is the same inline approach 1st-gen used (`activateNextDescendant` / `activatePreviousDescendant`), corrected to point the reference at the real option. |
| **Trigger button** | The chevron/picker button that toggles the popup is a pointer affordance only. It is **not** a separate tab stop (`tabindex="-1"`) and its state duplicates the input's, so it must not introduce a second, competing set of `aria-expanded`/`aria-controls` announcements the way 1st-gen's `sp-picker-button` does (it currently carries its own `aria-controls`, `aria-expanded`, `aria-label`, and `aria-labelledby`). Keep it out of the accessibility tree as an interactive control, or expose it only as a decorative toggle; the input is the combobox. |
| **Pending / loading** | Adopt the **shared pending model**, not a combobox-specific one: the [`PendingController`](../../../../gen2/packages/core/controllers/pending-controller/pending-controller.mdx) and [`PendingMixin`](../../../../gen2/packages/core/mixins/pending-mixin.ts) that [`swc-button`](../button/component-accessibility-specification.md) and `swc-action-button` already consume, and that [`swc-text-field`](../text-field/component-accessibility-specification.md) references as the same structural pattern (`renderPendingSpinner`). This gives every busy control one consistent behavior: (1) the host **stays focusable** while pending — the mixin never sets native `disabled`; it sets `aria-disabled="true"` and suppresses activation; (2) the busy state is exposed through the control's **own accessible name**, derived as `"<name>, busy"` (or an explicit `pending-label`), **not** through a live region — there is no `aria-live` and never `aria-live="assertive"`; (3) the spinner is **decorative** and adds no tree node; and (4) there is a **delay** before the busy visual appears so quick loads do not flash. Dev-warn if `pending` and `disabled` are set together (the mixin already does): use `pending` to stay focusable-but-busy, `disabled` to leave the tab order. While pending, the combobox must not open the listbox. This is the structural fix for 1st-gen SWC-1255 (its `sp-progress-circle` was semantically incorrect) and 1st-gen's ad-hoc visually-hidden `pending-label` span. Align the spinner's visual treatment and motion with Adobe's design **Loading animation discovery** (see [References](#references)) and the project's reduced-motion handling. |
| **Placeholder, `aria-invalid`, required, validation icon, `autocomplete`/`inputmode`** | Inherited unchanged from [`swc-text-field`](../text-field/component-accessibility-specification.md#aria-roles-states-and-properties): placeholder is never the accessible name (drop the placeholder→`aria-label` fallback and dev-warn instead); `aria-invalid` only when actually invalid; native `required` rather than `aria-required`; the validation icon stays `aria-hidden="true"` and is never the sole signal of invalid state (addresses SWC-1127); `autocomplete` keeps its input-purpose value and `inputmode` is added. |
| **Long option text / popup width** | Consumers report long option values forcing the popup very wide with no way to customize it. The width/customization API (compare [React Spectrum's `menuWidth`](https://react-spectrum.adobe.com/ComboBox)) belongs in the rendering-and-styling doc, but two a11y constraints apply here: option text that truncates must keep its full text available to AT (the option's accessible name is the full label, never the visually clipped string — same principle as the text field's truncated value), and the popup must still satisfy [reflow (1.4.10)](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html) and text-spacing without clipping content or forcing two-dimensional scrolling. |
| **Result count (optional, measured)** | If the design calls for announcing how many suggestions match, associate a concise, debounced status ("3 results") tied to the combobox — never an assertive region, and never per-keystroke without debouncing. Treat this as opt-in, not default, to avoid over-announcing under [WCAG 4.1.3](https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html). |

### Shadow DOM and cross-root ARIA Issues

**This is the defining accessibility problem for the combobox migration, and it is the opposite of the text field's.** `swc-text-field` resolves its cross-root concern by *removing* the boundary — label, input, and help text all render in one shadow root. `swc-combobox` cannot do that, because a combobox is inherently a **three-role, multi-element** widget: the `combobox` input, the `listbox`, and the `option`s. The APG's model, and every IDREF that connects these (`aria-controls`, `aria-activedescendant`, and the listbox's `aria-labelledby`), assumes all three share one DOM tree so the IDREFs resolve.

**1st-gen's workaround, and why it hurts.** To keep the IDREFs resolvable, 1st-gen renders the options **twice**: the author's slotted `sp-menu-item`s feed a hidden `<slot>` (read into `optionEls`), and a *second* copy is rendered inside the component's own shadow root via `repeat(availableOptions …)` with `id=option.value`. `aria-activedescendant` then points at those shadow-DOM copies, resolved with `shadowRoot.getElementById(...)`. This duplicate-rendering hack is a recurring source of real defects:

- The shadow copies do not carry the author's element state, so per-option `lang` is lost (SWC-2359, [WCAG 3.1.2](https://www.w3.org/WAI/WCAG22/Understanding/language-of-parts.html)).
- Two element sets representing one logical option list is a structural cause of the option-announcement bugs tracked in SWC-592.
- The `aria-selected` bookkeeping has to be mirrored across both copies, which is where 1st-gen conflates *active* and *selected* (see [ARIA roles, states, and properties](#aria-roles-states-and-properties)).

**gen2's fix: an internal shadow-DOM listbox with slotted options, and a single cross-root reference.** The `combobox` input and the combobox's own internal `role="listbox"` element both live in `swc-combobox`'s shadow root; the author's real [`swc-option`](../option/component-accessibility-specification.md) and [`swc-option-group`](../option-group/component-accessibility-specification.md) elements stay in the combobox's light DOM and are **projected into that listbox's default slot** rather than re-rendered. Using dedicated `swc-option`/`swc-option-group` elements that own their roles (`option`/`group`) on their own hosts, inside the combobox's own listbox element, is what makes this work: every element the combobox references is already correctly roled, and the flattened accessibility tree shows the listbox containing its options through slot projection — no shadow-DOM duplicate to keep in sync. The listbox is combobox-internal, not a shared `swc-listbox`, because its active-descendant keyboard model differs from a focus-setting standalone or picker listbox (see [What it is](#what-it-is)). This splits the widget's IDREF relationships into two cases:

- `aria-controls` (input → listbox): **same-root IDREF**. The input and the internal listbox element are both in the combobox's shadow root, so a plain IDREF resolves; no element-reference API is needed.
- `aria-activedescendant` (input → active option): **cross-root element reference**. The active option is a light-DOM `swc-option` (projected into the shadow listbox but still rooted in the document), so this uses the ARIA element-reflection property **`ariaActiveDescendantElement`** = `activeOptionElement` (single element; note the singular property name), which resolves across the shadow boundary — the "light DOM siblings via properties" half of the hybrid model in the [web-component form-strategy demos](https://nikkimk.github.io/web-component-form-strategy-demos/demo-hybrid.html).
- Where the listbox or an option needs a name from an element it does not own, use the same element-reference pattern (`ariaLabelledByElements`) rather than an IDREF string.

**Demonstrated by the grouped-combobox proof of concept (previously an open question).** Whether `ariaActiveDescendantElement` resolves to a slotted — and *nested* — option was the load-bearing assumption of this whole structure, and it is now shown to work by a running demo rather than assumed: the [hybrid grouped-combobox POC](https://nikkimk.github.io/web-component-form-strategy-demos/demo-hybrid.html). The reference points from the combobox `<input>` (inside `swc-combobox`'s shadow root) to a `swc-option` that lives in the light DOM and is *projected by slot* into the combobox's internal shadow-DOM listbox — and, when grouped, projected through a `role="group"` wrapper as well. The POC exercises exactly the two things that had to hold: (1) the element reference is **valid to set** — referencing outward from a shadow root to an element in a shadow-including ancestor tree is permitted by ARIA element reflection; and (2) the active-descendant relationship is **honored across the slot projection and the group nesting level**. In the demo the options slot mixes a flat option with two `role="group"` wrappers that each slot their own label and nested options (the APG grouped-listbox shape), and `ariaActiveDescendantElement` **always points at the active `option`, never at its group**, while arrow keys move through every option in document order and skip the group labels. This settles the role-ownership assumption `swc-option` and `swc-option-group` depend on; no `aria-owns` fallback is needed for the demonstrated cases. The remaining production step is confirmation across the full assistive-technology matrix (NVDA, JAWS, VoiceOver on Chromium, WebKit, and Firefox), since element-reflection support still varies — but the pattern itself is now demonstrated, not assumed.

Because these are element references, the active option can be the **author's own `swc-option`** — carrying its own `lang`, text, and host `role="option"` — with no shadow-DOM duplicate to keep in sync. This removes the double-render, fixes the `lang` loss structurally, and lets `aria-selected` be written once, on the real option. Element reflection is the same capability `swc-text-field` uses for `accessible-labelledby`/`accessible-describedby`; browser support baseline is the same (Chromium 135+, Safari 16.4+, Firefox 136+). Verify option and active-descendant exposure manually where support lags, per the [forms strategy §3.4 axe policy](../../05_strategies/forms-strategy-rfc.md#34-axe-core-policy).

**axe-core will report expected false positives here.** Two from the forms strategy's [known-false-positives list](../../05_strategies/forms-strategy-rfc.md#34-axe-core-policy) apply directly: `aria-required-children` fires on the `listbox` because axe does not traverse a slot or a cross-root reference to find the `option` children, and `label` fires on the roleless host. Add story- or test-level exclusions **with a written `// reason:` comment**, not a silent global disable, and lean on manual AT testing for the relationships axe cannot follow across roots.

### Accessibility tree expectations

- **Collapsed, labeled, empty:** role `combobox` on the input; name from `accessible-labelledby`/`accessible-label`/slotted label (one source); `aria-expanded="false"`; value empty; no `aria-activedescendant`. Description from same-root `aria-describedby` when help text is slotted.
- **Expanded, arrowing through options:** input still has role `combobox` and DOM focus; `aria-expanded="true"`; `aria-controls` resolves to the `listbox`; `aria-activedescendant` resolves to the active `option`. The listbox exposes role `listbox` with its own accessible name; each option exposes role `option`, its own text (and its own `lang` when set), and `aria-selected="true"` only on the option matching the field value — *not* on the merely-active option.
- **Value selected:** the input's value reflects the chosen option's text; the matching option is `aria-selected="true"`; the popup collapses (`aria-expanded="false"`) and `aria-activedescendant` is cleared. Exactly one option is selected (`LiveSelectionController`, single mode).
- **Pending / loading:** the input stays focusable with `aria-disabled="true"` and a `"<name>, busy"` accessible name (via the shared `PendingController`), so AT reads the busy state from the control's own name rather than a live region; the spinner adds no separate node (it is decorative); the listbox does not open while pending.
- **Invalid:** `aria-invalid="true"`; error text visible and reachable via `aria-describedby`/`aria-errormessage`; the alert icon stays `aria-hidden="true"` and is not the only signal of the state.
- **Disabled vs. readonly:** `disabled` removes the field from the tab order and the popup cannot open; `readonly` keeps the field focusable and its value selectable but non-editable and non-expandable. These must be programmatically distinct outcomes, not just CSS — and the disabled state must still expose the field's accessible name (the specific 1st-gen gap in SWC-1195).

### Keyboard and focus

DOM focus stays on the input for the entire interaction; this is an **active-descendant** widget, not a roving-tabindex one. That distinction is the single most important keyboard note for the migration, and it is why the combobox does **not** use the `FocusgroupNavigationController`: that controller's job is roving `tabindex`, which moves DOM focus between items. A combobox cannot move focus onto an option without taking focus off the text input the user is typing into, so it manages the active option itself and never delegates focus movement to a focusgroup controller.

- **One tab stop.** The input is the only Tab stop. Attach the shadow root with `delegatesFocus: true` so focus lands on the real `<input>`. The trigger button is `tabindex="-1"` and the options are never in the tab order.
- **Active option ≠ focused option.** As the user presses <kbd>ArrowDown</kbd>/<kbd>ArrowUp</kbd>, the combobox's own handler advances its active-option pointer over the current option list and reflects the new active option through `ariaActiveDescendantElement`. DOM focus never moves to the option; it stays on the input. This is the defining reason the combobox does not adopt a roving-`tabindex` controller: moving focus onto the option would break typing.
- **Keys** (matching the [APG list-autocomplete combobox](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/examples/combobox-autocomplete-list/) and preserving 1st-gen behavior where it already conforms):
  - <kbd>ArrowDown</kbd> — open the popup if closed and move the active option to the next (first, if none active); <kbd>Alt</kbd> + <kbd>ArrowDown</kbd> opens without moving.
  - <kbd>ArrowUp</kbd> — open the popup if closed and move the active option to the previous (last, if none active).
  - <kbd>Enter</kbd> — select the active option and close the popup; if no option is active, submit the enclosing form as a plain text field would.
  - <kbd>Escape</kbd> — close the popup if open; if already closed, clear the input value (preserve 1st-gen's behavior).
  - <kbd>Home</kbd> / <kbd>End</kbd> — move the caret to the start/end of the input text and clear the active option (do not treat these as first/last-option jumps; the caret takes priority in an editable combobox).
  - <kbd>ArrowLeft</kbd> / <kbd>ArrowRight</kbd> — move the caret and clear the active option.
  - Printable characters — type into the input and refilter the list; a new keystroke clears the active option (the user is typing, not choosing).
- **Disabled options.** The combobox's own arrow handling steps over disabled options (those with `aria-disabled="true"`), matching 1st-gen. Disabled options remain in the listbox for screen reader context but are not selectable or made the active descendant.
- **IME / composition.** Do not let <kbd>Escape</kbd> or <kbd>Enter</kbd> handling swallow composition events. 1st-gen has a related report (SWC-634, Cannot Reproduce) for Japanese input; when the combobox intercepts <kbd>Escape</kbd> to clear/close, it must yield to IME composition cancellation first, mirroring the text field's SWC-1870 concern.
- **Focus-visible on the active option.** The active option needs a visible active indicator that is distinct from the input's focus ring and from the *selected* option's styling, so sighted keyboard users can tell "the row I'm on" from "the value I've chosen."

---

## Testing

### Automated tests

| Kind of test | What to check |
| --- | --- |
| **Unit** | `aria-expanded` toggles with `open` and is always present (both `true`/`false`); `ariaControlsElements` resolves to the listbox and `ariaActiveDescendantElement` resolves to the active option element (not a stale shadow-DOM copy) across a shadow boundary; `aria-activedescendant` clears on caret-move keys and on close; `aria-selected="true"` appears only on the option matching the value, never on the merely-active option; `LiveSelectionController` keeps exactly one option selected in single mode; the combobox's own arrow traversal skips disabled options, wraps per design, and never moves DOM focus off the input (no `FocusgroupNavigationController`); exactly one accessible-name mechanism is set on the input (no `aria-label` + `aria-labelledby` together); `FieldAssociationController` submits the value, resets, and disables via an ancestor `<fieldset disabled>`. |
| **aXe + Storybook** | Stories for collapsed, expanded, selected, pending, invalid, disabled, and readonly. Document the expected `aria-required-children` and `label` false positives with `// reason:` exclusions per the [forms strategy axe policy](../../05_strategies/forms-strategy-rfc.md#34-axe-core-policy) rather than disabling axe globally. A per-option `lang` story asserting the author's `lang` survives onto the real option element (regression guard for SWC-2359). A no-accessible-name story that dev-warns rather than silently borrowing the placeholder. A grouped story with `swc-option-group`s. **Every story uses distinct sibling labels and globally-unique option `value`s;** exactly one dedicated dev-warning story pairs two identical sibling options (and a duplicate `value`) to assert the warning fires, and the consumer docs explain the requirement. |
| **Playwright ARIA snapshots** | `role=combobox` with the correct name, value, `expanded` state, and (when open) `controls`/`activedescendant`; the `listbox` with its name and `option` children carrying correct `selected` state; snapshots across top/side label positions and default/error/disabled/readonly/pending states from the design spec's state matrix. |
| **Manual screen reader** | Cross-root `aria-activedescendant`/`aria-controls` exposure verified in NVDA, JAWS, and VoiceOver — and specifically in **Firefox**, where `ElementInternals`/element-reflection ARIA is least consistent (per the forms strategy). The slotted-option topology (including the nested `swc-option-group` case) is already demonstrated by the [hybrid grouped-combobox POC](https://nikkimk.github.io/web-component-form-strategy-demos/demo-hybrid.html); this manual pass **confirms that demonstrated pattern across the full AT matrix** rather than treating it as unproven (see [Shadow DOM and cross-root ARIA Issues](#shadow-dom-and-cross-root-aria-issues)). Confirm: `ariaActiveDescendantElement` points at the active option and never its group; opening announces the listbox and count sensibly (without flooding); arrowing announces each option once, skipping group labels, including its `lang` and its group context; selecting announces the chosen value; the disabled field still announces its name. |

---

## Summary checklist

- [ ] Host sets no `role`; the inner `<input>` carries the single `combobox` role; no host-role hoist via `ElementInternals`.
- [ ] Exactly one accessible-name mechanism on the input — 1st-gen's simultaneous `aria-label` + `aria-labelledby` double-labelling is removed (addresses SWC-1152/SWC-1195).
- [ ] `aria-expanded` is always present and driven from the same `open` state as popup visibility.
- [ ] The `listbox` is an internal `role="listbox"` element the combobox renders in its own shadow DOM (not a shared `swc-listbox` component; a standalone/picker focus-setting listbox is separate); slotted `swc-option`/`swc-option-group` children are projected into it, not re-rendered.
- [ ] `aria-controls` (input → listbox) is a same-root IDREF; `aria-activedescendant` (input → active option) uses the `ariaActiveDescendantElement` element reference for the cross-root, light-DOM option.
- [ ] `ariaActiveDescendantElement` resolving to a slotted option — directly and nested inside an `swc-option-group` — is demonstrated by the [hybrid grouped-combobox POC](https://nikkimk.github.io/web-component-form-strategy-demos/demo-hybrid.html) (active descendant points at the option, never the group; arrows skip group labels); production confirms it across NVDA/JAWS/VoiceOver and Chromium/WebKit/Firefox.
- [ ] Options are author-supplied [`swc-option`](../option/component-accessibility-specification.md) elements that own `role="option"` on their host; per-option `lang` survives (fixes SWC-2359); no double-rendering into the input's shadow root.
- [ ] The combobox accepts [`swc-option-group`](../option-group/component-accessibility-specification.md) children (`role="group"` with a name) for the APG grouped-listbox pattern; the active-descendant reference still targets the option, not the group.
- [ ] Each option's `value` is decoupled from its label and unique across the combobox; sibling options have distinct computed labels (including image/icon alt); the combobox dev-warns on a duplicate/missing `value` or identical sibling labels.
- [ ] All stories satisfy the unique-value / distinct-sibling-label rule except one dedicated dev-warning story; consumer docs explain the rule.
- [ ] Truncated long option text keeps its full accessible name; popup width still satisfies [reflow (1.4.10)](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html) (width customization API tracked in the rendering doc).
- [ ] `aria-selected` marks the chosen value only; the keyboard-active option is conveyed by `aria-activedescendant`, not `aria-selected` (fixes 1st-gen's active/selected conflation).
- [ ] `LiveSelectionController` enforces single selection; the combobox **owns active-descendant traversal itself** (skips disabled options, wraps per design) and does **not** use the `FocusgroupNavigationController`, because DOM focus must stay on the input, never move to an option.
- [ ] DOM focus stays on the input throughout; one Tab stop with `delegatesFocus: true`; trigger button is `tabindex="-1"`.
- [ ] Keyboard model matches the APG list-autocomplete combobox; <kbd>Home</kbd>/<kbd>End</kbd>/arrow-left/right move the caret and clear the active option; <kbd>Escape</kbd> yields to IME composition before clearing/closing.
- [ ] Pending/loading uses the shared `PendingController`/`PendingMixin` (as `swc-button`/`swc-action-button` do, and `swc-text-field` references): focusable-while-busy with `aria-disabled` and a `"<name>, busy"` accessible name, decorative spinner, delayed visual, no live region, dev-warn on `pending`+`disabled`, listbox stays closed; spinner motion aligns with the design Loading animation discovery; addresses SWC-1255.
- [ ] Disabled vs. readonly are programmatically distinct; the disabled field still exposes its accessible name (fixes SWC-1195).
- [ ] Disabled/invalid state is not conveyed by color alone (fixes SWC-1127).
- [ ] Shares `LabellingMixin` for labels/names, `FieldDescriptionMixin` for descriptions/errors, and `FieldAssociationController` for form participation with `swc-text-field`, rather than reimplementing them.
- [ ] Expected axe false positives (`aria-required-children`, `label`) are excluded with written `// reason:` rationales, and cross-root exposure is verified by manual AT testing including Firefox.

## References

- [Web component form strategy demos](https://github.com/nikkimk/web-component-form-strategy-demos/tree/main) and the [hybrid demo](https://nikkimk.github.io/web-component-form-strategy-demos/demo-hybrid.html) — the cross-root element-reference model (`ariaControlsElements`, `ariaActiveDescendantElement`) this doc's listbox/option wiring follows.
- [Forms strategy: gen2 proposal (this repo)](../../05_strategies/forms-strategy-rfc.md) — role placement, the `accessible-label`/`accessible-labelledby`/`accessible-describedby` naming table, and the axe-core policy.
- [Text field component accessibility specification (this repo)](../text-field/component-accessibility-specification.md) — the base component; shared label/help/error/form guidance.
- [Option component accessibility specification (this repo)](../option/component-accessibility-specification.md) — the `swc-option` (`role="option"`) rows the combobox references.
- [Option group component accessibility specification (this repo)](../option-group/component-accessibility-specification.md) — the `swc-option-group` (`role="group"`) container for grouped options.
- [WAI-ARIA](https://www.w3.org/TR/wai-aria-1.2/), [WCAG 2.2](https://www.w3.org/TR/WCAG22/), [APG: read me first](https://www.w3.org/WAI/ARIA/apg/practices/read-me-first/)
- [APG: combobox pattern](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/), the [editable combobox with list autocomplete example](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/examples/combobox-autocomplete-list/), and the [grouped listbox example](https://www.w3.org/WAI/ARIA/apg/patterns/listbox/examples/listbox-grouped/)
- [`LiveSelectionController` (this repo)](../../../../gen2/packages/core/controllers/live-selection-controller/live-selection-controller.mdx) — single-selection enforcement over the options. (The combobox does **not** use the [`FocusgroupNavigationController`](../../../../gen2/packages/core/controllers/focusgroup-navigation-controller/focusgroup-navigation-controller.mdx); that is for roving-`tabindex` widgets that move DOM focus, which a combobox must not do.)
- [`PendingController` (this repo)](../../../../gen2/packages/core/controllers/pending-controller/pending-controller.mdx) and [`PendingMixin` (this repo)](../../../../gen2/packages/core/mixins/pending-mixin.ts) — the shared pending/busy model `swc-button` and `swc-action-button` use and `swc-text-field` references; combobox's pending state follows it.
- [Loading animation discovery (Figma)](https://www.figma.com/design/42VzvpW262EAUbYsadO4e8/Loading-animation-discovery) — Adobe design guidance for loading/busy visuals and motion the combobox's pending spinner should align with.
- [React Spectrum: ComboBox](https://react-spectrum.adobe.com/ComboBox) — S2 API reference (selection vs. input value, `menuTrigger`, loading state, sections).
- 1st-gen: [`sp-combobox`](../../../../1st-gen/packages/combobox/README.md), [`sp-textfield`](../../../../1st-gen/packages/textfield/README.md)
- Jira: SWC-2452 (gen2 combobox epic), SWC-2453 (this a11y analysis), SWC-2455 (file structure, API, TypeScript, accessibility), SWC-1888 (RFC: form field strategy for gen2 migration)
