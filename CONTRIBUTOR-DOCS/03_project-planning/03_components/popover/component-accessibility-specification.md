<!-- Generated breadcrumbs - DO NOT EDIT -->

[CONTRIBUTOR-DOCS](../../../README.md) / [Project planning](../../README.md) / [Components](../README.md) / Popover / Popover component accessibility specification

<!-- Document title (editable) -->

# Popover component accessibility specification

<!-- Generated TOC - DO NOT EDIT -->

<details open>
<summary><strong>In this doc</strong></summary>

- [Overview](#overview)
    - [Also read](#also-read)
    - [What popover is (gen2)](#what-popover-is-gen2)
    - [When to use something else](#when-to-use-something-else)
    - [What it is not](#what-it-is-not)
    - [Related](#related)
- [gen2 design update (amends this analysis) — Q4](#gen2-design-update-amends-this-analysis--q4)
    - [Trigger-side ARIA the popover now owns](#trigger-side-aria-the-popover-now-owns)
    - [Keyboard, focus, and dismissal (by mode)](#keyboard-focus-and-dismissal-by-mode)
- [ARIA and WCAG context](#aria-and-wcag-context)
    - [Pattern in the APG](#pattern-in-the-apg)
    - [Guidelines that apply](#guidelines-that-apply)
- [Related 1st-gen accessibility (Jira)](#related-1st-gen-accessibility-jira)
- [Recommendations: `<swc-popover>`](#recommendations-swc-popover)
    - [ARIA roles, states, and properties](#aria-roles-states-and-properties)
    - [Shadow DOM and cross-root ARIA Issues](#shadow-dom-and-cross-root-aria-issues)
    - [Accessibility tree expectations](#accessibility-tree-expectations)
    - [Form-associated custom properties (labels, `ElementInternals`)](#form-associated-custom-properties-labels-elementinternals)
    - [Live regions, loading, and announcements](#live-regions-loading-and-announcements)
    - [Motion (dedicated recommendations subsection)](#motion-dedicated-recommendations-subsection)
    - [Keyboard and focus](#keyboard-and-focus)
- [Testing](#testing)
    - [Automated tests](#automated-tests)
    - [Playwright-only or host-only accessibility gates](#playwright-only-or-host-only-accessibility-gates)
    - [Manual and screen reader testing (mandatory, host alone)](#manual-and-screen-reader-testing-mandatory-host-alone)
- [Summary checklist](#summary-checklist)
- [References](#references)

</details>

<!-- Document content (editable) -->

## Overview

This document sets accessibility expectations for gen2 **Popover** in Spectrum Web Components: **shared popover styles** (visual layer only) and a **positioning host** (`swc-popover`, name TBD) for **anchor**-relative placement. **`swc-popover` is a container** for **listbox**, **menu**, **tooltip**, and similar **content**—**not** a **replacement** for those patterns. **ARIA** roles, states, and properties, **focus** management, and **keyboard** navigation are implemented by the **components that use** `swc-popover` (for example action menu, combobox, tooltip), not by the popover host. **Modal dialogs** use **shared popover styles** on the **dialog** **surface** when the design needs that **chrome**; they **do** **not** use the **`<swc-popover>`** **component** (that host is for **anchor**-positioned UI only: menus, combobox popups, tooltips, and similar). The target is **WCAG 2.2 Level AA**. Product alignment: [React Spectrum `Popover`](https://react-spectrum.adobe.com/Popover).

### Also read

[Popover migration roadmap](./rendering-and-styling-migration-analysis.md) for the 1st-gen / gen2 split (styles vs positioning), deprecation, and consumer migration ([SWC-2003](https://jira.corp.adobe.com/browse/SWC-2003)).

### What popover is (gen2)

- **Popover styles** are a shared Spectrum visual layer (for example border, drop shadow, tip). They do not set ARIA or keyboard behavior.
- **`swc-popover`** is a **positioning container**: it applies those styles and anchored placement (for example [CSS anchor positioning](https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_anchor_positioning) and/or [Floating UI](https://floating-ui.com/)) around slotted content. It is not a **menu**, **listbox**, or **tooltip** by itself—those are the components or markup patterns you host inside it.
- **Consumers** of `swc-popover` (action menu, combobox, tooltip, and similar) **own** ARIA roles, states, and properties, **plus** focus management and keyboard navigation for their pattern; the popover host does not implement those.

### When to use something else

- **Modal dialog** (focus trap, `role="dialog"`, `aria-modal`) — use the [APG dialog (modal) pattern](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/) on the appropriate nodes and any overlay or focus orchestration your stack provides. **Do** **not** use **`<swc-popover>`** for modals (no anchor-to-trigger placement). You **may** apply **shared** **popover** **styles** to the dialog **surface** when the design calls for that look.
- **Menu** or **combobox** popups — [APG menubutton](https://www.w3.org/WAI/ARIA/apg/patterns/menubutton/) or [APG combobox](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/); the popover is only a positioned box you style with popover styles or place inside `swc-popover`.

### What it is not

- **Not** a menu, listbox, tooltip, or other APG widget in one tag—`swc-popover` is only a **container** and positioning **shell**; the components or author markup **inside** provide semantics and interaction.
- **Not** a full “accessible overlay in one import”: inert backdrops, open state, and focus orchestration are separate (app or higher-level primitives) unless a future doc specifies otherwise.
- **Not** a wholesale drop-in for every 1st-gen [overlay](../../../../1st-gen/packages/overlay/README.md) use. **Tooltips** are expected to adopt `swc-popover`-style anchoring instead of overlay-driven tooltip placement. **Action menu** (dropdown) and **combobox** (listbox popup) are planned **`swc-popover` host** call sites. **Modals** and **dialogs** use **shared** **popover** **styles** on the dialog surface, **not** the **`swc-popover` host** (see [roadmap — Planned consumers](./rendering-and-styling-migration-analysis.md#planned-consumers-gen2) and [Overview](./rendering-and-styling-migration-analysis.md#overview)).

### Related

- 1st-gen [`sp-popover`](../../../../1st-gen/packages/popover/README.md) is primarily styling. Many call sites (for example Picker) set `role="presentation"` on the host and place ARIA on child content.
- gen2 (planned, [roadmap — Planned consumers](./rendering-and-styling-migration-analysis.md#planned-consumers-gen2)): **action menu** (dropdown), **combobox** (listbox), **tooltip** (replacing overlay-based positioning for that pattern). **Modal** / **dialog**: **shared** **popover** **styles** on the surface, **not** the **`swc-popover` host** (see [roadmap — Overview](./rendering-and-styling-migration-analysis.md#overview)).

---

## gen2 design update (amends this analysis) — Q4

> This section supersedes the original "role-free, no-behavior shell" framing and the "modals do not use the host" statements below, per the agreed [migration plan](./migration-plan.md). The original sections remain accurate for **default-mode surface semantics** (the popover surface carries no inherent role; slotted content owns its pattern's ARIA), but the popover is no longer behavior-free, and it now has a modal mode. Where the older text conflicts with the items here, this section wins.

> **Amendment (dialog surface, both modes).** The popover surface is now a **dialog in both modes**, not a roleless container in the default mode. The default-mode `<div popover="auto">` carries `role="dialog"`, forwards `accessible-label` as `aria-label`, is programmatically focusable (`tabindex="-1"`), and moves focus into itself on open (restoring to the trigger on close); the trigger carries `aria-haspopup="dialog"` in both modes; a missing accessible name is dev-warned in both modes. This supersedes the "no inherent role in default mode", "focus is consumer/pattern-managed", and "`aria-haspopup` only while modal" statements in the items below.
>
> **Why this is consistent with the primitive concern.** `<swc-popover>` is **not** the shared positioning host for `menu` / `listbox` / `combobox` content. Those components build directly on the shared **`PlacementController`** (the positioning engine) with their own roles and focus; they do **not** wrap the `<swc-popover>` component. The reusable primitive is the **controller**, not the surface. With no consumer needing the surface to be roleless, `<swc-popover>` owns being an accessible **dialog** (the surface for contextual help, coachmark, color editor, and similar), which is what makes a bare popover announce and seat focus for assistive technology. Menu/picker/combobox are tracked as `PlacementController` consumers, not host consumers.

The gen2 `<swc-popover>` is a **self-contained, opinionated** component, not a styles-only positioning shell. Two behavior modes, selected by the `modal` attribute:

- **Default (non-modal):** renders an internal `<div popover="auto" role="dialog">`, opened via `showPopover()`. The browser provides native top-layer rendering and light-dismiss (Escape, click-outside); the component adds dialog semantics (role, forwarded `accessible-label`, focus-in/restore) per the amendment above. Page behind stays interactive and scrollable.
- **Modal (`modal` attribute):** renders an internal `<dialog>`, opened via `showModal()`. The browser provides **`role="dialog"`, a focus trap, background inert, and Escape via the `cancel` event** natively; the component wires backdrop-click-to-close. **This replaces the original "modals do not use the host" guidance** — anchored modal popovers are now in scope for `<swc-popover>`.

### Trigger-side ARIA the popover now owns

When a trigger is resolved (via `for="<id>"` or the `trigger-element` setter), the popover wires ARIA **on the trigger** (or its inner focusable element discovered across an open shadow boundary), rather than leaving it entirely to consumers:

| Attribute | When | Justification |
| --- | --- | --- |
| `ariaControlsElements = [popover]` | Durably, as soon as the trigger resolves (not gated on open) | Communicates the controls relationship across shadow roots without string-ID fragility (element-reference IDL; mirrors the tooltip plan). WCAG 4.1.2. |
| `aria-expanded` | `"false"` on resolve; `"true"`/`"false"` on open/close | Disclosure-style state on the trigger so AT announces expanded/collapsed. WCAG 4.1.2; APG button-with-popup / disclosure. |
| `aria-haspopup="dialog"` | While a trigger is resolved, in **both** modes | Signals that activating the trigger opens a dialog. The surface is a dialog in both modes, so the trigger always advertises it. Removed when the trigger relationship is torn down. |

The surface carries `role="dialog"` in both modes (see the amendment above); this trigger-side wiring advertises that dialog to assistive technology from the control side.

### Keyboard, focus, and dismissal (by mode)

- **Default mode:** Escape and click-outside dismiss natively via `popover="auto"`. **No focus trap** (the page behind stays interactive), but focus **moves into** the dialog surface on open and **restores** to the trigger on close, like a non-modal dialog. The accessible name comes from `accessible-label` (forwarded as `aria-label`), required as in modal mode.
- **Modal mode:** native `<dialog>` focus trap and Escape (`cancel`); backdrop-click is wired by the component. The internal `<dialog>` lives in the popover's shadow root, so a host `aria-label` or `aria-labelledby` does **not** reach it. The component therefore exposes an **`accessible-label`** attribute (the project's standard `accessibleLabel` pattern) and forwards it as `aria-label` onto the internal `<dialog>`; consumers set that to name the dialog. A modal popover opened with no `accessible-label` is an authoring bug and is dev-warned (`window.__swc.warn`).
- **Cross-mechanism Escape coordination:** the component registers with a shared `dismissibleStack` on open and unregisters on close, so when multiple dismissibles of different mechanisms are open (e.g. a modal popover plus a tooltip), Escape resolves to the topmost.

`prefers-reduced-motion` still governs any open/close transitions (see [Guidelines that apply](#guidelines-that-apply)).

---

## ARIA and WCAG context

### Pattern in the APG

- The [APG “read me first”](https://www.w3.org/WAI/ARIA/apg/practices/read-me-first/) model does not define a “popover” widget. Overlay **surfaces** are exposed to assistive technology through **dialog**, **listbox** / **menu** / **grid** popup, and other patterns plus their controlling widgets (for example [combobox](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/)).
- **Name, role, and value** (WCAG 4.1.2) for the interactive experience come from slotted content and the trigger pattern, not from the unlabeled shell. See [Semantic HTML and ARIA (gen2 guide)](../../../../gen2/packages/swc/.storybook/guides/accessibility-guides/semantic_html_aria.mdx).

### Guidelines that apply

| Idea | Plain meaning |
| --- | --- |
| [Non-text contrast (1.4.11)](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast) | Shared popover **chrome** (border, tip, drop shadow) should be distinguishable on typical backgrounds. Do not reintroduce 1st-gen **placement** issues such as [SWC-917](https://jira.corp.adobe.com/browse/SWC-917) (RTL tip) in gen2. |
| [Focus order (2.4.3)](https://www.w3.org/WAI/WCAG22/Understanding/focus-order) and [focus visible (2.4.7)](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible) | The `swc-popover` host does not define tab order. **Modals and dialogs** (popover **styles** on the surface, no `swc-popover` host) and **combobox** / **menu** (with `swc-popover`) each follow their own **focus** pattern. |
| [Name, role, value (4.1.2)](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value) | Belongs in focusable, labeled content (listbox, menu, dialog body), not unlabeled chrome—whether that is the `swc-popover` host or a **modal** **surface** that only uses **shared** **popover** **styles**. |
| [Animation from interactions (2.3.3)](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions) (if open or placement transitions) | If the layer adds entry/exit motion, respect `prefers-reduced-motion` (or equivalent). |

**Bottom line:** Shared popover **styles** and the **`swc-popover` host** cover **presentation** and **anchor** placement for **anchored** UIs. **Modals and dialogs** use **popover** **styles** on the **dialog** **surface** but **not** the **`swc-popover` host**—they are not positioned **relative to a trigger** like a **menu** or **tooltip**. Accessibility comes from the **pattern** and **content**; use [Keyboard testing (gen2 guide)](../../../../gen2/packages/swc/.storybook/guides/accessibility-guides/keyboard_testing.mdx) for the pattern you ship.

---

## Related 1st-gen accessibility (Jira)

| Jira | Type | Status (snapshot) | Resolution (snapshot) | Summary |
| --- | --- | --- | --- | --- |
| [SWC-933](https://jira.corp.adobe.com/browse/SWC-933) / [SWC-932](https://jira.corp.adobe.com/browse/SWC-932) | Bug | Blocked / To Do | Unresolved | Picker: arrow navigation in list when popover is the overlay |
| [SWC-917](https://jira.corp.adobe.com/browse/SWC-917) | Bug | To Do | Unresolved | Popover: tip placement in RTL |
| [SWC-1227](https://jira.corp.adobe.com/browse/SWC-1227) | Story | To Do | Unresolved | docs: migration documentation (Popover, Picker, Combobox, Coach mark, etc.) |
| [SWC-1994](https://jira.corp.adobe.com/browse/SWC-1994) | Story | To Do | Unresolved | A11y(popover): recommendations for gen2 migration |

---

## Recommendations: `<swc-popover>`

Component tag may change until API freeze; this section describes the **positioning + styles** host, not 1st-gen `sp-popover` alone. `swc-popover` is a **container**, not a replacement for menu, listbox, or tooltip as full widgets—it wraps the **surface** those components render into. **ARIA**, **focus**, and **keyboard** are implemented by the **consumer** components that use this host (action menu, combobox, tooltip, and similar).

### ARIA roles, states, and properties

| Topic | What to do |
| --- | --- |
| **Consumer owns semantics and behavior** | Parent or consumer components (action menu, combobox, tooltip, and similar) set and maintain ARIA roles, states, and behaviors for their pattern on content **inside** or coordinated with `swc-popover`. The `swc-popover` host does **not** implement those patterns for you—it is **not** a substitute for a menu, listbox, or tooltip **component**. |
| **No default ARIA on host** | Do not set a default `role` or `aria-*` on `swc-popover` in the unstyled **geometry** story. **Shared popover** CSS also must not set ARIA. Align with the spirit of [React Spectrum `Popover` props](https://react-spectrum.adobe.com/Popover) (positioning, visual props), not a dialog in one tag. If a build ever exposes a host `role` for a special case, that must be a separate, documented API. |
| **Not a “semantic widget” host** | The host is not `dialog` or `menu` by default. If another role is required, that belongs in child markup (the dialog surface, the listbox container) or a different primitive, not a role override that pretends the box is a menu or dialog. |
| **Labels and ids** | `aria-labelledby`, `aria-describedby`, and `id` wiring for a dialog or combobox listbox live in the same document root as the labeled nodes (light DOM in typical Lit usage). Avoid `aria-*` that must resolve across **disconnected** shadow roots for the default `swc-popover` design. |
| **1st-gen pattern** | Call sites that used `sp-popover` with `role="presentation"` and ARIA on children (for example Picker) are the reference for **chrome vs content**; gen2 continues separating **anchored** **chrome** from **pattern** **ARIA**. |

### Shadow DOM and cross-root ARIA Issues

**Default mode:** none — the surface is a roleless container, so slotted/light-DOM content keeps its own `aria-labelledby` / `aria-describedby` wiring and there is nothing to name across the boundary.

**Modal mode:** the internal `<dialog>` is rendered in the popover's shadow root, so it _is_ separated from the consumer's light-DOM content. A host `aria-label`, or an `aria-labelledby` IDREF on the host, does not reach it. The component resolves this by owning the forwarding: the `accessible-label` attribute is reflected as `aria-label` onto the internal `<dialog>` (the standard `accessibleLabel` pattern). The trigger-side relationship (`ariaControlsElements`, `aria-expanded`, `aria-haspopup`) already uses the element-reference IDL to cross the boundary outward to the trigger.

> **Follow-up — cross-root naming/description parity with React Spectrum `Dialog`.** RSP's `Dialog` exposes `role` (`dialog` | `alertdialog`), `aria-label`, `aria-labelledby`, `aria-describedby`, and `aria-details`. `<swc-popover>` currently covers only the name, via `accessible-label` (→ `aria-label`). The IDREF-based props are blocked by the same shadow boundary as the name: a heading or description in the consumer's slotted light DOM cannot be referenced by an IDREF on the internal surface. The supported path is the element-reference IDL we already use outward for the trigger (`ariaControlsElements`) — here applied **inward**, setting `ariaLabelledByElements` / `ariaDescribedByElements` on the surface to resolved slotted elements, exposed through `labelledby` / `describedby` attributes that take ids in the host's own tree. Not built in this migration; add when a consumer needs heading-based naming or a described dialog. `alertdialog` is intentionally out of scope (it belongs in a separate `<swc-alert-dialog>`, not a popover variant); `aria-details` is deferred unless a concrete need appears.

### Accessibility tree expectations

- **Default `swc-popover` host:** no exposed role or accessible name; the **meaning** is in slotted or projected **children** and the **controlling** trigger.
- **When children implement a pattern** (for example a listbox, role `dialog` on an inner node), the tree for that pattern follows the APG for that content; the outer host remains a neutral shell unless a separate API explicitly adds a role.

### Form-associated custom properties (labels, `ElementInternals`)

**Does not apply.** `swc-popover` is not a [form-associated custom element](https://html.spec.whatwg.org/multipage/custom-elements.html#form-associated-custom-element) and is not a labeled control. Slotted form fields use normal [`<label>`](https://html.spec.whatwg.org/multipage/forms.html#the-label-element), `aria-labelledby`, and pattern-specific wiring documented on those controls—not host-level label association on the popover.

### Live regions, loading, and announcements

**Does not apply to the `swc-popover` host or to shared popover style modules.** The host does not establish `aria-live` regions, `role="status"` or `role="alert"`, or loading/announcement behavior. That belongs to **slotted** content and **parent** patterns (for example combobox or dialog). If a child uses a live region, follow that widget’s a11y doc; avoid `aria-live="assertive"` for routine progress, and use `polite` sparingly when many regions could update together and create noisy screen reader output.

**Optional skill subsection** `### Assistive technology, live regions` is not added separately: the same **product** answer is **no default live-region behavior** on the host, as stated in this **Live regions** block.

### Motion (dedicated recommendations subsection)

**Intentionally omitted.** This doc does not add a separate `### Motion` block under **Recommendations**. [WCAG 2.3.3](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions) and reduced-motion expectations for any open or placement transitions are **only** covered in [Guidelines that apply](#guidelines-that-apply), consistent with the component-accessibility-specification practice of keeping motion in the **Guidelines** table for components that are not **progress**-like (compare [Progress circle](../progress-circle/component-accessibility-specification.md), which also centralizes motion in the guidelines where that fits the component).

### Keyboard and focus

Focus management and keyboard navigation (Escape, arrow keys, roving tabindex, and the rest) are **owned by the consumer components** that use `swc-popover` (menu, listbox, tooltip, and similar), not by the popover host. The host does not implement dismissing with Escape, focus return, or focus trap by default. For **anchored** UIs, wire behavior from the pattern you are shipping ([menubutton](https://www.w3.org/WAI/ARIA/apg/patterns/menubutton/), [combobox](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/)) in those **parents**. For **modals and dialogs** (popover **styles** only, not this host), use the [dialog (modal) pattern](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/) and your app’s overlay and focus tools. The `swc-popover` host is not a prescribed “tab to the popover” target; focus belongs on triggers and interactive descendants per the pattern the **parent** component implements.

The template one-sentence *“Not focusable. Keyboard navigation should skip this component and move to the next focusable element.”* is for static decoration (for example [Divider](../divider/component-accessibility-specification.md)). It does not apply here: this host is a positioning shell; slotted controls are focusable when the composed pattern requires it—the guidance above replaces that boilerplate (no separate “Not focusable” subsection).

---

## Testing

### Automated tests

| Kind of test | What to check |
| --- | --- |
| **Unit** (when `swc-popover` exists) | No surprise default `role` or `aria-*` on the host. Placement + RTL does not make non-text chrome unperceivable (1.4.11). |
| **aXe + Storybook** | For **`swc-popover`**: assert ARIA on **slotted** children (combobox listbox, menu, etc.). For **modal** or **dialog** that only uses **shared popover styles** (not the `swc-popover` host): assert the dialog pattern (`role="dialog"` or `alertdialog`, `aria-modal`, focus)—the host is **inapplicable** there. |
| **E2E** (if the repo has them) | 1st-gen–relevant: nested overlay focus (see SWC-933 / SWC-932), RTL tip (SWC-917). |

### Playwright-only or host-only accessibility gates

**Does not apply** as a mandatory extra gate on the unstyled or lorem-only `swc-popover` story. Automated aXe on the host shell alone is of limited value; meaningful checks run on composed stories (for example [Playwright accessibility testing](../../../02_style-guide/04_testing/03_playwright-accessbility-testing.md) for **combobox** + `swc-popover`, and separately for **modal** / **dialog** stories that use **popover styles** without the `swc-popover` host).

### Manual and screen reader testing (mandatory, host alone)

**Does not apply** as a **required** [screen reader testing](../../../../gen2/packages/swc/.storybook/guides/accessibility-guides/screen_reader_testing.mdx) pass for the **host** with **no** real **content** (scaffold-only stories are not an end user task). Use the screen reader guide for **composed** patterns: `swc-popover` with menu or listbox; **modals** and **dialogs** use **popover** **styles** on the **surface** and a **separate** **modal** / **dialog** **pattern** (not the `swc-popover` host).

---

## Summary checklist

- [ ] Consumer guide and 1st-gen deprecation ([SWC-2003](https://jira.corp.adobe.com/browse/SWC-2003), [SWC-1227](https://jira.corp.adobe.com/browse/SWC-1227)) explain shared **popover styles** vs `swc-popover`, and what accessibility the product still owns.
- [ ] [SWC-1994](https://jira.corp.adobe.com/browse/SWC-1994) and Storybook ([SWC-2002](https://jira.corp.adobe.com/browse/SWC-2002) if used) state **no** default ARIA / focus / keyboard on `swc-popover`, and link to the [Semantic HTML and ARIA](../../../../gen2/packages/swc/.storybook/guides/accessibility-guides/semantic_html_aria.mdx) and APG-aligned **composed** examples.
- [ ] Visual and RTL **tip** placement (SWC-917) does not regress in gen2.

## References

- 1st-gen: [`sp-popover`](../../../../1st-gen/packages/popover/README.md), [overlay](../../../../1st-gen/packages/overlay/README.md)
- [APG: read me first](https://www.w3.org/WAI/ARIA/apg/practices/read-me-first/)
- [Web Content Accessibility Guidelines (WCAG) 2.2](https://www.w3.org/TR/WCAG22/)
- [APG: dialog (modal)](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/), [menubutton](https://www.w3.org/WAI/ARIA/apg/patterns/menubutton/), [combobox](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/)
- gen2: [Semantic HTML and ARIA](../../../../gen2/packages/swc/.storybook/guides/accessibility-guides/semantic_html_aria.mdx), [Keyboard testing](../../../../gen2/packages/swc/.storybook/guides/accessibility-guides/keyboard_testing.mdx), [Screen reader testing](../../../../gen2/packages/swc/.storybook/guides/accessibility-guides/screen_reader_testing.mdx)
- [React Spectrum: Popover](https://react-spectrum.adobe.com/Popover)
- [Popover migration roadmap (this repo)](./rendering-and-styling-migration-analysis.md)
