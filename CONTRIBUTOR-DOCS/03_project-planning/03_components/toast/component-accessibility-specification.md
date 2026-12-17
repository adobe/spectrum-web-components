<!-- Generated breadcrumbs - DO NOT EDIT -->

[CONTRIBUTOR-DOCS](../../../README.md) / [Project planning](../../README.md) / [Components](../README.md) / Toast / Toast component accessibility specification

<!-- Document title (editable) -->

# Toast component accessibility specification

<!-- Generated TOC - DO NOT EDIT -->

<details open>
<summary><strong>In this doc</strong></summary>

- [Overview](#overview)
    - [What a toast is](#what-a-toast-is)
    - [What it is not](#what-it-is-not)
    - [When to use something else](#when-to-use-something-else)
- [ARIA and WCAG context](#aria-and-wcag-context)
    - [Pattern in the APG](#pattern-in-the-apg)
    - [Guidelines that apply](#guidelines-that-apply)
- [Related 1st-gen accessibility (Jira)](#related-1st-gen-accessibility-jira)
- [Recommendations: `<swc-toast>`](#recommendations-swc-toast)
    - [ARIA roles, states, and properties](#aria-roles-states-and-properties)
    - [Shadow DOM and cross-root ARIA Issues](#shadow-dom-and-cross-root-aria-issues)
    - [Accessibility tree expectations](#accessibility-tree-expectations)
    - [Assistive technology, live regions](#assistive-technology-live-regions)
    - [Keyboard and focus](#keyboard-and-focus)
- [Known 1st-gen issues](#known-1st-gen-issues)
    - [Role placement and type](#role-placement-and-type)
    - [Timer pause incomplete](#timer-pause-incomplete)
    - [`aria-hidden` when closed](#aria-hidden-when-closed)
    - [Action button and auto-dismiss](#action-button-and-auto-dismiss)
    - [Documentation](#documentation)
- [Testing](#testing)
    - [Automated tests](#automated-tests)
    - [Manual screen reader testing](#manual-screen-reader-testing)
- [Summary checklist](#summary-checklist)
- [References](#references)

</details>

<!-- Document content (editable) -->

## Overview

This doc covers how `swc-toast` and `swc-toast-region` should work for accessibility. It targets WCAG 2.2 Level AA. Validate behavior against the gen2 source in `gen2/packages/swc/components/toast/`; `1st-gen/packages/toast/src/Toast.ts` (`<sp-toast>`) is a reference only.

### What a toast is

A temporary, non-modal notification that appears briefly on screen to communicate a status update without interrupting user flow. Toasts require minimal user attention and disappear automatically after a minimum of 6 seconds, or when the user dismisses them.

### What it is not

Not a replacement for critical error messaging or decisions requiring mandatory user response. `swc-toast` uses `role="alertdialog"` by design; this does not make it a general-purpose dialog. It may include one optional action button, but that action must never be required to complete a task or continue a flow. If a user must confirm, acknowledge, or act before continuing, use a dialog component instead.

### When to use something else

- Message requires user confirmation or action before the user can continue: use a dialog.
- Status must remain visible until explicitly dismissed: use an alert banner or inline message.
- Sequential log of updates (for example, a notification history): use a container with `role="log"`.
- Error that must be resolved before the user can proceed: use inline field validation or an error dialog.

---

## ARIA and WCAG context

### Pattern in the APG

- The [WAI-ARIA Authoring Practices Guide (APG)](https://www.w3.org/WAI/ARIA/apg/) does not define a dedicated "toast" pattern. The closest patterns are the [alert pattern](https://www.w3.org/WAI/ARIA/apg/patterns/alert/) and the guidance in [WCAG 4.1.3 Status Messages](https://www.w3.org/TR/WCAG22/#status-messages).
- React Aria and React Spectrum's Toast implementations use `role="alertdialog"` (`aria-modal="false"`) on the host, with an inner `role="alert"` (which implies `aria-live="assertive"`) live region for the announcement. This gives the toast interactive-dialog semantics for its close button and optional action, while still announcing its content assertively through the inner live region.
- WCAG 4.1.3 identifies `role="status"`, `role="alert"`, and `role="alertdialog"` as ways to satisfy the requirement that status messages be determinable programmatically without focus. For `swc-toast`, `role="alertdialog"` on the host with an inner `role="alert"` is the prescribed approach.

### Guidelines that apply

| Idea | Plain meaning |
|------|----------------|
| [Status Messages (WCAG 4.1.3)](https://www.w3.org/TR/WCAG22/#status-messages) | Status messages must be programmatically determinable without receiving focus. The inner `role="alert"` live region on the host's `role="alertdialog"` satisfies this requirement. |
| [Timing Adjustable (WCAG 2.2.1)](https://www.w3.org/TR/WCAG22/#timing-adjustable) | Auto-dismissing content must be visible long enough for users to read and interact with it. The minimum is 6 seconds; add 1 second per 120 words beyond the first 120. The timer must pause on focus and hover. React Spectrum's own S2 Toast floors its timeout at 5 seconds, not 6; gen2 keeps the 6-second floor (Q1 in `migration-plan.md`). |
| [Pause, Stop, Hide (WCAG 2.2.2)](https://www.w3.org/TR/WCAG22/#pause-stop-hide) | Moving or auto-updating content that lasts more than 5 seconds must be pausable by the user. Auto-dismiss timers apply. |
| [Content on Hover or Focus (WCAG 1.4.13)](https://www.w3.org/TR/WCAG22/#content-on-hover-or-focus) | Content that appears on hover or focus must be dismissible, hoverable (without dismissing), and persistent. For toast, the countdown timer must pause when the pointer is over the component. |
| [Use of Color (WCAG 1.4.1)](https://www.w3.org/TR/WCAG22/#use-of-color) | Variant meaning (negative, positive, informative) must not be conveyed by color alone. Icon labels or message text must carry the semantic meaning. |
| [Contrast (WCAG 1.4.3)](https://www.w3.org/TR/WCAG22/#contrast-minimum) | Text inside the toast must meet the 4.5:1 contrast ratio for normal text. |
| [Non-text Contrast (WCAG 1.4.11)](https://www.w3.org/TR/WCAG22/#non-text-contrast) | The close button and action button must meet 3:1 non-text contrast against their adjacent colors. |
| [Keyboard (WCAG 2.1.1)](https://www.w3.org/TR/WCAG22/#keyboard) | All interactive elements within the toast (close button, action button) must be keyboard accessible. |
| [Name, Role, Value (WCAG 4.1.2)](https://www.w3.org/TR/WCAG22/#name-role-value) | The close button and any action button must have accessible names. Toast hosts expose `alertdialog` while collapsed and `gridcell` in the expanded grid. |

**Bottom line:** While collapsed, `swc-toast` exposes `role="alertdialog"` on its host with an inner `role="alert"` live region and `aria-hidden="true"` when closed. The expanded native dialog is an `alertdialog` containing a grid of named toast cells. Previously announced toasts do not regain an alert when expanded; new arrivals retain the inner alert path. The auto-dismiss timer must pause on hover and focus. The close button and any action button must have accessible names. Color alone must not convey variant meaning.

---

## Related 1st-gen accessibility (Jira)

| Jira | Type | Status (snapshot) | Resolution (snapshot) | Summary |
|------|------|-------------------|-------------------------|---------|
| [SWC-281](https://jira.corp.adobe.com/browse/SWC-281) | Bug | Done | Fixed | A screen reader should announce a toast message when it is added to the DOM |
| [SWC-280](https://jira.corp.adobe.com/browse/SWC-280) | Bug | Done | Fixed | Toast should have API for overriding the icon's alt text |
| [SWC-610](https://jira.corp.adobe.com/browse/SWC-610) | Bug | To Do | Unresolved | [Bug/Research]: Toast timeout minimum differs from design docs |

---

## Recommendations: `<swc-toast>`

### ARIA roles, states, and properties

| Topic | What to do |
|-------|------------|
| **Collapsed host role: `role="alertdialog"`** | Prescribed on the collapsed host element. `role="alertdialog"` conveys that the toast is a non-modal notification that may contain interactive controls (close button, optional action button). Set `aria-modal="false"` so assistive technologies do not restrict browsing outside the toast. Set `tabindex="0"` on the host so it is a normal tab stop, but do not move focus to it when the toast opens; a non-modal notification should not steal focus from whatever the user is already doing. Do not allow authors to override this role. The expanded grid is an intentional region-managed exception: its toast hosts become `gridcell` elements without `aria-modal`, rather than repeating dialog semantics for every toast. |
| **Expanded grid** | The native modal dialog has `role="alertdialog"` and the notification count as its accessible name. It contains a `grid` with one `row` per toast and a named `gridcell` toast host. The grid has one toast host with `tabindex="0"`; the remaining hosts have `tabindex="-1"`. Retain each cell's message and variant label in its accessible name. |
| **Expanded announcements** | Remove the inner alert from previously announced toasts, including the front toast, when expanding. Their message and icon wrapper has `aria-hidden="true"` because the cell's accessible name already reads that content; keep action and close buttons exposed. New arrivals remain grid cells with an inner `role="alert"` and `aria-atomic="true"`, revealing their content after the empty alert is exposed. A later arrival silences the previous front toast. Expanding again must not recreate an alert for existing content. |
| **Inner `role="alert"` (live region)** | An inner shadow DOM element wraps the notification content and carries `role="alert"` with `aria-atomic="true"`. This creates an assertive live region that announces the full toast message when the component opens, without requiring the user to navigate to it. The `role="alertdialog"` on the host provides the interactive dialog semantics; the inner `role="alert"` handles the automatic announcement. Render the message content (icon and default slot) into it two frames after opening, not by toggling `aria-hidden` on content that is already present; Safari and Chrome need opposite things from the `aria-hidden` approach. This matches the React Spectrum structure: `<div role="alert" aria-atomic="true">` inside the alertdialog. |
| **`aria-labelledby` on host** | The `role="alertdialog"` host must have an accessible name. Align with React Spectrum: the host carries `aria-labelledby` referencing a stable ID on the content element. `swc-toast-region` creates the message wrapper and writes that ID with the shared `uniqueId()` utility; consumers submit message text through the queue and do not wrap it themselves. Because the notification text is in the default slot (light DOM), the ID is resolvable from the host without crossing a shadow boundary. There is no `aria-label` fallback for bare text. React Spectrum's actual implementation splits this further: `aria-labelledby` points at a separate title element and `aria-describedby` at a separate description element. This doc's single content ID is a deliberate simplification, since `swc-toast` has one default slot for message text rather than separate title/description slots. |
| **`aria-hidden` when closed** | When the toast is not open, set `aria-hidden="true"` on the host to suppress the alertdialog and its inner live region from the accessibility tree. Remove `aria-hidden` (or set `aria-hidden="false"`) when the toast opens. This is more reliable across browsers than relying on CSS `visibility: hidden` to suppress live region announcements, and prevents unexpected announcements when DOM content changes while the toast is hidden. |
| **Timer pause (hover and focus-within)** | The auto-dismiss timer must pause both when the pointer is over the component (`pointerenter`) and when focus is within the component (`focusin`). Resume the timer only when both conditions have ended (`pointerleave` and `focusout`). These two conditions are independent: if both are active simultaneously, the timer must not resume until both have cleared. Pausing on pointer hover satisfies WCAG 1.4.13; pausing on focus-within ensures keyboard and screen reader users have sufficient time to read and interact with the toast before it dismisses. The pause is region-wide: pointer or focus anywhere in the container region pauses the one running countdown, which belongs to the collapsed front toast only. |
| **Variant icon labels** | Semantic variant icons (`info`, `positive`, `negative`) have a default English label ("Information", "Success", "Error") so the variant is not conveyed by icon and color alone. The icon itself is decorative (`aria-hidden`), and the label is rendered as visually hidden text right after it, inside the live region content. Chrome and Edge with VoiceOver speak a labeled image's label twice inside a live region, even a native `<img alt>` in a plain `role="alert"` without Toast, while the same label as text is spoken once; Safari with VoiceOver speaks either once (see Q11 in the migration plan). Authors can set `icon-label` to a different value to override or localize it, or to an empty string to omit the label when the message already states the type and a label would be redundant. The `neutral` variant has no icon, so `icon-label` is ignored. The status label also leads the host's accessible name ("Success File saved"), because focusing the toast reads its name, not the live region, so the variant would otherwise be missed in focus mode. The host's `aria-labelledby` attribute cannot reference the shadow label, so Toast names itself through `ElementInternals.ariaLabelledByElements` (`[status label, message]`). A host `aria-labelledby` attribute overrides it, so the attribute is used only when there is no status label (an empty `icon-label`, the `neutral` variant); the name is then the message alone. When the browser does not support element reflection on `ElementInternals`, or the engine drops the shadow-DOM label from the relationship (WebKit does; Toast checks the read-back), the host gets an `aria-label` made of the status label followed by the message text, for example "Information File saved", so the focus reading matches. Toast keeps that `aria-label` in sync with the status label and the message text, removes it when there is no status label, and never replaces or removes an `aria-label` the author set. Playwright ARIA snapshots and other name computations that ignore `ElementInternals` show a host named through it as unnamed, so check the name in the browser's accessibility tree. Unit tests ask the engine whether it keeps shadow name parts, so they expect the name through `ElementInternals` in Chromium and Firefox and the `aria-label` in WebKit. Verified with VoiceOver in Chrome 159, Edge 154, and Safari 27 (macOS 27.0.1): each arrival reads the status label once, and focusing the toast reads it as the start of the name. NVDA has not been re-tested since this change. Localizing the defaults through `LanguageResolutionController` is a follow-up once a runtime i18n solution exists. |
| **Close button** | Must have an accessible name ("Close"). 1st-gen uses `label="Close"` on `sp-close-button`. gen2 should use `swc-close-button` with `accessible-label="Close"`. The name is on the close button itself; no cross-root ARIA concern. The default is English; `close-label` on `swc-toast` (or `closeLabel` on a queue entry) overrides it for localization. |
| **Action button** | Design allows a maximum of one action button per toast. There is no `action` slot: the queue's `actionLabel` makes Toast render one `swc-button`, so authors must provide a descriptive label (for example, "Undo file deletion" rather than just "Undo"). Docs must state the one-action limit explicitly. |
| **`variant` and color** | `variant` is visual-only. Do not auto-map `variant` to `aria-invalid`, `aria-relevant`, or other ARIA properties. The icon label and message text carry semantic meaning; color is supplementary and must not be the only differentiator. |
| **Docs** | Document the `role="alertdialog"` + inner `role="alert"` pattern and why it is used. Document the 6-second minimum, the hover-and-focus pause behavior, and the one-action limit. Do not claim `variant` sets ARIA states. |
| **Consumer docs (timing formula)** | The consumer migration guide must include the following timing guidance verbatim: "Auto-dismissing content must be visible long enough for users to read and interact with it. The minimum is 6 seconds; add 1 second per 120 words beyond the first 120. The timer must pause on focus and hover." This is a WCAG 2.2.1 requirement; it must not be omitted or paraphrased into vagueness. |

### Shadow DOM and cross-root ARIA Issues

The `aria-labelledby` on the host (`role="alertdialog"`) must reference an ID that resolves from the host's perspective. Notification text lives in the default slot, which is light DOM created by `swc-toast-region`. Because the ID is on a light DOM element, no shadow boundary is crossed. If the component attempts to use `aria-labelledby` to reference an ID on an element inside the shadow root, that reference will not resolve for the host element — this is the standard cross-root ARIA limitation for non-`aria-owns` relationships. The implementation avoids this by referencing the light DOM ID on the container-created message wrapper.

The inner `role="alert"` element and its contents are entirely within the shadow DOM. The `aria-atomic` attribute and the live region behavior of that element do not require any cross-shadow ID references. However, the announcement will only fire reliably if the element is already present, empty, in the accessibility tree before its content is set: setting the message text in the same step that creates or reveals the node is unreliable and can be silently skipped.

The action button is rendered inside the toast's shadow DOM as `swc-button`; its accessible name comes from `actionLabel` and does not require cross-root ARIA.

The close button (`swc-close-button`) is a web component in shadow DOM; its accessible name is set via `accessible-label` and does not require cross-root ARIA.

### Accessibility tree expectations

The structure below follows the React Spectrum Toast pattern.

**Toast (closed)**

```
host [aria-hidden="true"]
  (not in accessibility tree)
```

**Toast with text only (open)**

```
host [role="alertdialog", aria-modal="false", tabindex="0", aria-labelledby="[content-id]" (or, with a status label, ElementInternals ariaLabelledByElements = [status label, message])]
  └── (shadow) alert [role="alert", aria-atomic="true"]
        └── [text content from default slot, id="[content-id]"]
  └── (shadow) close button: "Close"
```

Screen reader announces assertively when toast opens: "[message text]". Focus does not move.

**Toast with icon + text (open)**

```
host [role="alertdialog", aria-modal="false", tabindex="0", aria-labelledby="[content-id]" (or, with a status label, ElementInternals ariaLabelledByElements = [status label, message])]
  └── (shadow) alert [role="alert", aria-atomic="true"]
        └── icon [decorative, aria-hidden="true"; no icon for neutral]
        └── status label [visually hidden text: the variant default, or the icon-label override; omitted when icon-label is empty or for neutral]
        └── [text content from default slot, id="[content-id]"]
  └── (shadow) close button: "Close"
```

Screen reader announces assertively: "[message text]" — for example, "Error: Toast is burned!". For `info`, `positive`, and `negative`, the status label (the variant default or the `icon-label` override) is announced once before the message text unless `icon-label` is empty.

**Toast with action button (open)**

```
host [role="alertdialog", aria-modal="false", tabindex="0", aria-labelledby="[content-id]" (or, with a status label, ElementInternals ariaLabelledByElements = [status label, message])]
  └── (shadow) alert [role="alert", aria-atomic="true"]
        └── icon [decorative, aria-hidden="true"; no icon for neutral]
        └── status label [visually hidden text: the variant default, or the icon-label override; omitted when icon-label is empty or for neutral]
        └── [text content from default slot, id="[content-id]"]
  └── (shadow) action button: [actionLabel]
  └── (shadow) close button: "Close"
```

Screen reader announces the full alert content when the toast opens. Focus does not move. <kbd>Tab</kbd> reaches the alertdialog host first (`tabindex="0"`), then the action button, then the close button.

### Assistive technology, live regions

**Toast region:** `swc-toast` ships alongside a first-party container component. The React Spectrum approach provides a `ToastQueue` that manages a `role="region"` wrapper labeled with the live notification count (for example, `aria-label="2 notifications."`), renders toasts in an ordered list, manages focus across toasts on dismiss, and handles live region coordination for the group. The individual `swc-toast` component alone cannot fully replicate this behavior, which is why a container ships with it rather than being left for consumers to compose on their own.

The collapsed `swc-toast-region` renders one real toast and empty decorative layers:

```html
<div role="region" tabindex="-1" aria-label="2 notifications.">
  <div role="presentation"></div>
  <swc-toast role="alertdialog" aria-modal="false" tabindex="0" aria-labelledby="[id]"> … </swc-toast>
</div>
```

**Assertive inner alert:** The inner `role="alert"` element uses assertive semantics by definition. This is appropriate because each toast is already scoped as an `alertdialog` — the announcement is bounded to a single dialog unit, reducing the interruption risk compared to a page-level assertive live region. Docs should still warn against stacking many toasts simultaneously and recommend batching updates (a single summary toast, or a progress bar) for bulk operations.

**Container region and landmark navigation:** The `role="region"` wrapper, with a dynamic `aria-label` (for example, `"2 notifications."`), makes the toast area discoverable through screen reader landmark navigation. The container also handles F6 and Shift+F6 itself, moving focus into the region and back, as React Aria's toast region does.

**Peek stack (decorative stacking):** When more than one toast is queued, only the front toast is a real, interactive `alertdialog`; toasts stacked behind it render as `role="presentation"` layers with no text content, hidden from the accessibility tree entirely. AT users are not told stacked toasts exist until the list is expanded; docs must state this explicitly rather than implying every queued toast is independently announced.

**Expanding into a full list:** Clicking the stack, or Show all once two or more toasts are queued, opens every toast in a scrollable grid inside a native modal `alertdialog`. Each toast is a named `gridcell` in a `row`, not a separate dialog. Focus moves to the front toast. The page behind the dialog is inert; retain native dialog behavior without adding a custom <kbd>Tab</kbd> loop. Previously announced content loses its inner alert and is hidden inside the cell, whose name already includes it; new arrivals use the inner `role="alert"` path. Action and close controls stay exposed. <kbd>Esc</kbd>, the scrim, or Collapse closes the view and moves focus to the container region. The view collapses automatically once the queue empties.

**Actionable toasts and timing:** When an action button is present, auto-dismiss is disabled and a dev warning fires if `timeout` is also set. A screen reader user who hears the alert announcement and moves focus to the toast (via Tab or the live region) needs sufficient time to activate the action. The docs must warn against combining `timeout` with an action.

### Keyboard and focus

Focus placement: Opening a toast does not move focus. `tabindex="0"` on the `role="alertdialog"` host makes it a normal tab stop, reachable like any other focusable element, and gives it somewhere to receive focus when a control on the toast itself disappears (for example, an expand control that vanishes after activation hands focus to the host it lived on, rather than losing it). This matches React Spectrum's actual implementation: the toast host has `tabIndex: 0`, but nothing in that implementation autofocuses a newly opened toast.

While collapsed:

- Tab moves focus from the alertdialog host to the action button (if present), then to the close button.
- Shift+Tab reverses that order.
- Enter or Space activates the focused button.
- Arrow keys do not navigate the decorative stack.

While expanded:

- The grid has one toast host in the <kbd>Tab</kbd> sequence. Focusing a toast or one of its buttons makes that toast the Tab stop.
- <kbd>ArrowUp</kbd> and <kbd>ArrowDown</kbd> move between toast hosts in visual order and wrap at the ends. Top placement reverses the queue-order direction compared with bottom placement.
- Arrow keys inside a toast button do not move between toasts.
- <kbd>Tab</kbd> reaches the current toast's action button (if present), close button, then Clear all and Collapse. <kbd>Shift</kbd> + <kbd>Tab</kbd> reverses that order. No additional custom wrap is implemented.
- Removing the grid's Tab-stop toast gives the front toast `tabindex="0"`. Collapsing restores the front toast's non-modal `alertdialog` role and `tabindex="0"`.

Focus management on dismiss:

- When a focused toast closes, whether by close button, action button, or auto-dismiss, the `close` event fires and the container moves focus to the next toast in the list, or returns focus to the triggering element when the last toast dismisses.

Timer pause (hover and focus-within): The auto-dismiss timer must pause both when the pointer enters the toast (`pointerenter`) and when focus moves inside the toast (`focusin`). The timer resumes only when both conditions have ended — `pointerleave` and `focusout`. If a user is both hovering and has focus inside simultaneously, the timer must not resume until both have cleared. The 1st-gen already pauses on `focusin`; gen2 must additionally pause on `pointerenter` to satisfy WCAG 1.4.13 for pointing-device users.

---

## Known 1st-gen issues

Gaps in `sp-toast` that `swc-toast` should fix and cover with tests.

### Role placement and type

The 1st-gen places `role="alert"` directly on the inner shadow DOM `.body` div with no outer dialog semantics. This exposes a flat live region with no interactive dialog identity — the toast announces its content but does not signal to AT that it is a dismissible, potentially actionable notification. The gen2 should use `role="alertdialog"` (with `aria-modal="false"` and `tabindex="0"`) on the host for the dialog semantics, and retain `role="alert"` with `aria-atomic="true"` on an inner shadow DOM element for the live region announcement. This aligns with the React Spectrum implementation and properly represents the component's interactive nature. The migration guide should document both the structural change and the rationale.

### Timer pause incomplete

The 1st-gen pauses the countdown timer on `focusin` and resumes on `focusout`, but does not pause on hover. WCAG 1.4.13 requires that content appearing on pointer hover can be kept visible while the pointer is over it. For auto-dismissing toasts, pausing on hover lets sighted users with pointing devices read the content without racing the timer.

The gen2 must pause the timer on both `pointerenter` and `focusin`, and resume only when both conditions have cleared (`pointerleave` and `focusout`). If the pointer is over the toast while focus is also inside it, the timer must not resume until both have ended.

### `aria-hidden` when closed

The 1st-gen controls visibility via CSS (`visibility: hidden; opacity: 0` when not open) but does not set `aria-hidden` on the host. The inner `role="alert"` div remains in the accessibility tree when the toast is closed, which can cause unexpected announcements in some browsers when DOM content changes while the toast is hidden. The gen2 should set `aria-hidden="true"` on the host when `open` is false.

### Action button and auto-dismiss

The 1st-gen has no documentation or guardrails preventing auto-dismiss from triggering when an action button is in the slot. A user relying on a screen reader may hear the toast announcement and then try to Tab to the action button, only to have the toast dismiss before they get there. The gen2 docs should strongly advise against combining `timeout` with the `action` slot, and a dev warning should fire when both are set simultaneously.

### Documentation

The 1st-gen README mentions the minimum timeout and the `role="region"` container recommendation, but does not address hover pause, does not explain why `role="alert"` is not recommended for application use, and does not warn about the action-button-plus-auto-dismiss hazard.

---

## Testing

### Automated tests

| Kind of test | What to check |
|--------------|----------------|
| **Unit** | Host has `role="alertdialog"`, `aria-modal="false"`, `tabindex="0"`. Inner shadow element has `role="alert"` and `aria-atomic="true"`. Host has `aria-hidden="true"` when `open` is false. Countdown pauses on `focusin` and `pointerenter`; resumes on `focusout` and `pointerleave`. Close button has accessible name "Close". Timeout below 6000ms is raised to 6000ms. Variant icons are always decorative. Semantic variants render a visually hidden status label in the live region: the default label when `icon-label` is omitted, the override when it is nonempty, and none when it is empty. |
| **aXe + Storybook** | Run WCAG 2.x rules on all toast stories: default (no variant), positive, negative, info; with and without action button; closed state. |
| **Playwright ARIA snapshots** | `toast.a11y.spec.ts` covers collapsed toast semantics and control names. `toast-region.a11y.spec.ts` covers the decorative peek stack and the expanded modal `alertdialog` with a grid of row-wrapped cells. Previously announced cell content is hidden and no inner alert remains; new arrivals retain their inner alert and exposed content. Host names supplied through `ElementInternals` require browser accessibility-tree inspection because Playwright snapshots do not include them. |
| **Color contrast** | Verify text contrast (4.5:1) and close button non-text contrast (3:1) for all variants. Check forced-colors (high-contrast) mode. |

### Manual screen reader testing

Automated tests can verify ARIA attributes but cannot verify that the live region announcement actually fires or that the announced text is correct. The following scenarios require manual testing with a screen reader:

1. **Live region announcement:** Open a toast while a screen reader is active and verify the full message (text content, plus the icon label when set) is announced automatically without requiring focus.
2. **Tab navigation:** While a toast is open, Tab into it and verify the action button (if present) and close button are reachable and their labels are announced correctly.
3. **Dismiss and focus return:** Activate the close button from keyboard focus and verify the toast closes; confirm where focus goes and whether the application returns it to an appropriate location.
4. **Auto-dismiss:** Verify that the auto-dismiss timer fires and that no announcement repeats after the toast closes.
5. **Multiple toasts and peek stack:** Queue several toasts and verify only the front toast is announced; layers behind it are silent and not reachable by Tab.
6. **Expand and collapse:** Activate Show all and verify the modal alertdialog contains named grid cells, previously announced messages do not repeat, and arrow keys reach toast hosts in visual order. Verify Tab and Shift + Tab reach the current toast's controls and the view's controls without an added custom loop. Add a toast while expanded and verify its inner alert announces the arrival without moving focus. Collapsing via Collapse or <kbd>Esc</kbd> moves focus to the container region.

See the gen2 Storybook [Screen reader testing](../../../../gen2/packages/swc/.storybook/guides/accessibility-guides/screen_reader_testing.mdx) guide for browser and screen reader combinations to use.

---

## Summary checklist

- [ ] Collapsed host carries `role="alertdialog"`, `aria-modal="false"`, and `tabindex="0"`.
- [ ] An arriving toast's inner shadow DOM element carries `role="alert"` and `aria-atomic="true"`; previously announced expanded cells have no inner alert.
- [ ] Host carries `aria-labelledby` referencing the ID of the container-created message wrapper (light DOM); there is no `aria-label` fallback.
- [ ] `aria-hidden="true"` is set on the host when `open` is false; removed when `open` is true.
- [ ] Opening a toast does not move focus; `tabindex="0"` on the host makes it reachable via <kbd>Tab</kbd> and serves as a refocus target when a control on it disappears.
- [ ] Tab reaches a toast's action button (if present) and close button. Expanded arrow navigation moves between toast hosts in visual order and wraps, without moving focus from toast buttons.
- [ ] Auto-dismiss timer enforces a minimum of 6000ms.
- [ ] Countdown pauses on both `focusin` and `pointerenter`; resumes on `focusout` and `pointerleave`.
- [ ] Close button has an accessible name ("Close" by default).
- [ ] Semantic variant icons are decorative and are followed by a visually hidden status label with a default per-variant text; a nonempty `icon-label` overrides it and an empty `icon-label` omits it (a `warning` variant is deprecated and not part of gen2's four variants).
- [ ] Only one action is supported; docs state this limit explicitly.
- [ ] Docs warn against using `timeout` together with an action.
- [ ] Docs include the `role="region"` container pattern (with `aria-label` and notification count).
- [ ] Peek-stack layers behind the front toast use `role="presentation"` and are not independently announced.
- [ ] Expanded view is a native modal `alertdialog` with row-wrapped named `gridcell` toasts and one toast host Tab stop. Previously announced messages do not repeat. Native dialog behavior is retained without a custom Tab loop; collapsing moves focus to the region and restores collapsed semantics; an empty queue collapses automatically.
- [ ] Docs do not claim `variant` sets ARIA states; color alone does not convey variant meaning.
- [ ] Dev warning fires when `timeout` and an action are both set.
- [ ] aXe (WCAG 2.x) runs on all toast stories.
- [ ] ARIA snapshot tests cover collapsed `alertdialog` and inner alert semantics, the decorative peek stack, and the expanded grid without repeated alerts; new arrivals while expanded retain the inner alert path.
- [ ] Manual screen reader testing verifies the live region announcement fires without moving focus, and interactive elements are reachable per the [Storybook screen reader testing guide](../../../../gen2/packages/swc/.storybook/guides/accessibility-guides/screen_reader_testing.mdx).

---

## References

- [WAI-ARIA 1.2: `alertdialog` role](https://www.w3.org/TR/wai-aria-1.2/#alertdialog)
- [WAI-ARIA 1.2: `alert` role](https://www.w3.org/TR/wai-aria-1.2/#alert)
- [WCAG 2.2: 4.1.3 Status Messages](https://www.w3.org/TR/WCAG22/#status-messages)
- [WCAG 2.2: 2.2.1 Timing Adjustable](https://www.w3.org/TR/WCAG22/#timing-adjustable)
- [WCAG 2.2: 2.2.2 Pause, Stop, Hide](https://www.w3.org/TR/WCAG22/#pause-stop-hide)
- [WCAG 2.2: 1.4.13 Content on Hover or Focus](https://www.w3.org/TR/WCAG22/#content-on-hover-or-focus)
- [WCAG 2.2: 1.4.1 Use of Color](https://www.w3.org/TR/WCAG22/#use-of-color)
- [WCAG 2.2: 4.1.2 Name, Role, Value](https://www.w3.org/TR/WCAG22/#name-role-value)
- [Using ARIA (read this first)](https://www.w3.org/WAI/ARIA/apg/practices/read-me-first/)
- [APG: Alert pattern](https://www.w3.org/WAI/ARIA/apg/patterns/alert/)
- [Scott O'Hara: A toast to (better) accessibility](https://www.scottohara.me/blog/2019/07/08/a-toast-to-a11y-toasts.html)
- [Sheri Byrne-Haber: Designing toast messages for accessibility](https://sheribyrnehaber.medium.com/designing-toast-messages-for-accessibility-fb610ac364be)
- [USWDS: Accessible notifications discussion](https://github.com/uswds/uswds/discussions/5770)
- [React Spectrum: Toast](https://react-spectrum.adobe.com/react-spectrum/Toast.html)
- [React Aria: Toast](https://react-aria.adobe.com/Toast)
- [gen2 Storybook: Screen reader testing](../../../../gen2/packages/swc/.storybook/guides/accessibility-guides/screen_reader_testing.mdx)
