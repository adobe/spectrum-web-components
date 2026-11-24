# Text field keyboard-focus research

## Summary

The reported bug reproduces with trusted browser input in Chromium, Firefox, and WebKit. The input receives focus on the first keyboard return from the description, but the component's `keyboard-focused` custom state remains absent. Leaving the component and returning restores that state and its visible outline.

The primary defect is a mismatch between where focus changes and where the component observes them. Focus moves between the supporting-text wrapper and the input inside the same shadow root. The host's `focusin` and `focusout` listeners do not receive that internal transition. A stale pointer flag can also occur, but it does not explain every reproduction, and clearing it alone cannot recalculate the missing outline state.

This is research only. No component implementation or repository regression tests change.

## Scope and baseline

- Research date: November 23, 2026.
- Checkout: `miwha/swc-2713-textfield-focus-ring`, commit `9a638b8f70`.
- This checkout does not contain the earlier text-field focus fix inspected at the beginning of the conversation.
- The existing, unrelated root research document remains unchanged.
- The investigation covers description and error-text clicks, initially focused and unfocused inputs, subsequent keyboard navigation, and pointer interaction with the input, label, control padding, and prefix.

## Original review and recording

The [original review comment on #6724](https://github.com/adobe/spectrum-web-components/pull/6724#discussion_r4361077739) reports the same sequence: click the description, press <kbd>Shift</kbd> + <kbd>Tab</kbd>, observe pointer-only styling, then leave and return to restore the keyboard ring.

The [follow-up reply](https://github.com/adobe/spectrum-web-components/pull/6724#discussion_r4363539432) confirms that the proposed changes did not resolve the issue and that other suggestions introduced side effects. The thread does not identify those side effects precisely enough to treat them as additional confirmed requirements.

Evidence: [pointer-cancels-keyboard-focus.mov](https://github.com/user-attachments/assets/d46f4a00-a8b2-4551-ac9c-a98e3b69b95a).

The original attachment downloads successfully and is also retained with the session's research artifacts under that filename. The downloaded file is an Apple QuickTime movie. The findings below come from independent browser traces, not an inference from the recording.

## How the component works

### Focus ownership and rendering

[`TextFieldBase`](./gen2/packages/core/components/text-field/TextField.base.ts) enables `delegatesFocus` on its shadow root. The native input is the editable control and normal sequential tab stop.

[`TextField`](./gen2/packages/swc/components/text-field/TextField.ts) renders the label, control wrapper, input, and supporting text. The control wrapper has a `pointerdown` handler that prevents the default action and focuses the input when a press lands outside the input itself. This preserves click-to-focus behavior for control padding and non-interactive prefix content.

The [label directive](./gen2/packages/core/directives/render-label/src/render-label.ts) renders a native `<label for="input">`, which supplies normal label activation.

### Supporting text is focusable, but not a tab stop

The [description directive](./gen2/packages/core/directives/render-field-description/src/render-field-description.ts) renders both description and error-text wrappers with `tabindex="-1"`. These wrappers are not sequential tab stops, but they can receive pointer focus.

In the observed sequence, clicking the slotted text focuses its shadow-root wrapper. `document.activeElement` is the text-field host, while `field.shadowRoot.activeElement` is `.swc-FormFieldDescription` or `.swc-FormFieldErrorText`. The input is not focused.

This distinction matters: describing the click as occurring on wholly non-focusable content misses the actual focus destination.

### Modality and outline state

The base class currently tracks interaction state with a private `#pointerFocus` flag and host event listeners:

| Event observed on the host | Current behavior                                                                       |
| -------------------------- | -------------------------------------------------------------------------------------- |
| Captured `pointerdown`     | Sets `#pointerFocus` to `true` and removes `keyboard-focused`                          |
| `focusin`                  | Adds or removes `keyboard-focused` according to the pointer flag, then clears the flag |
| `focusout`                 | Clears the pointer flag and removes `keyboard-focused`                                 |

There is no general keyboard-modality reset in that constructor. The input's existing `keydown` handler handles form submission on <kbd>Enter</kbd>, not focus-ring modality.

The [text-field stylesheet](./gen2/packages/swc/components/text-field/text-field.css) deliberately separates the two focus appearances:

- The control's `:focus-within` selectors provide its focused border.
- The host's `:state(keyboard-focused)` selector provides the keyboard outline.
- The native input has `outline: none`.

Consequently, a genuinely focused input can show its focused border without the keyboard outline. This is a state-observation problem, not evidence that the browser failed to focus the input or that the outline token is missing.

The [labelling mixin](./gen2/packages/core/mixins/labelling-mixin.ts) and [description mixin](./gen2/packages/core/mixins/field-description-mixin.ts) wire the accessible name and description to the input. Neither owns the modality flag or restores the keyboard-focused state.

## Observed focus lifecycle

The following sequence starts with an unfocused input. Events are logged at both the host and shadow root.

| Step                                          | Actual focus              | Host sees a focus transition? | `keyboard-focused` | Control outline        |
| --------------------------------------------- | ------------------------- | ----------------------------- | ------------------ | ---------------------- |
| Click description                             | Description wrapper       | Yes, entry into the host      | Absent             | `none`                 |
| Press <kbd>Shift</kbd> + <kbd>Tab</kbd>       | Native input              | No                            | Absent             | `none`                 |
| Press <kbd>Tab</kbd> to leave                 | Following external button | Yes, exit from the host       | Absent             | `none`                 |
| Press <kbd>Shift</kbd> + <kbd>Tab</kbd> again | Native input              | Yes, entry into the host      | Present            | `solid`, nonzero width |

On the first return, the shadow root receives the description wrapper's `focusout` and the input's `focusin`. The host receives neither focus event. The integrated-browser trace also observes this absence with capture-phase host listeners, so changing only the host listener's phase does not address the missing transition.

Both the focus target and related target retarget to the same host for this internal transition. The event path does not expose it as a transition into or out of the host. The state updater therefore never runs when it needs to.

### Why pointer-state cleanup alone is insufficient

When the input starts unfocused, the description click produces a host `focusin`. The existing handler consumes and clears `#pointerFocus` at that point. The subsequent keyboard return still fails because the internal input focus event does not reach that handler. A stale pointer flag is not required for this failure.

When the input starts focused, clicking the description moves focus internally. The host observes `pointerdown`, but not a corresponding host focus transition, so the pointer flag can remain set. This is an additional lifecycle weakness.

Clearing the flag on `pointerup` or `pointercancel` does not itself add `keyboard-focused`. Even a correctly cleared flag cannot help if the focus event that should consume it never reaches the state updater. This explains why pointer-release cleanup is not a sufficient standalone fix; it does not establish exactly which earlier implementation caused the side effects mentioned in review.

## Browser experiments

A session-local Playwright harness imports the current component source through the existing Vite server on port 6007. It supplies a controlled HTML fixture through a browser route, bypassing Storybook's broken story index without replacing or patching component code. The fixture contains external buttons before and after the field, its label, a non-interactive prefix, and description or error text.

The interaction sequences use browser-generated clicks and `page.keyboard.press()`. No synthetic `dispatchEvent()` calls or programmatic input focus produce the reported return sequence. The recorded first-return keyboard and focus events have `isTrusted: true`.

| Browser               | Message cases reproducing the bug | Pointer cases preserving baseline behavior |
| --------------------- | --------------------------------- | ------------------------------------------ |
| Chromium 156.0.8078.4 | 4 of 4                            | 8 of 8                                     |
| Firefox 157.0         | 4 of 4                            | 8 of 8                                     |
| WebKit 27.2           | 4 of 4                            | 8 of 8                                     |

The four message cases combine description/error text with initially focused/unfocused input. Every case verifies that the first keyboard return focuses the input without a ring, and that leaving and returning restores a solid outline with nonzero width.

The eight pointer cases combine input/label/control-padding/prefix clicks with initially focused/unfocused input. Every case focuses the input while leaving the keyboard outline absent. For the initially focused cases, the harness first enters using keyboard navigation and verifies the keyboard state before clicking.

Additional integrated Chromium experiments establish the following:

- Clicking the description, then clicking an external button and tabbing into the field, displays the ring normally. Exiting and re-entering the host differs from moving focus internally.
- Removing the description wrapper's `tabindex` at runtime makes a description click focus the input through focus delegation. That changes existing behavior and is not a neutral workaround.

The standalone harness completes successfully across all three engines. Its script and JSON observations remain in the session's persistent files directory for follow-up investigation.

## Existing tests and validation limits

The [keyboard-interaction tests](./gen2/packages/swc/components/text-field/test/text-field.a11y.spec.ts) already verify that clicking description or error text does not focus the input and does not leave an outline. Those cases stop before the keyboard return that exposes this bug.

The existing label, padding, and prefix test checks input focus after each click, but does not check preservation of pointer-only styling. The message tab-order test checks tab stops, not the keyboard outline after a message click.

The normal test-runner attempt uses this exact command:

```sh
yarn test:a11y:gen2 gen2/packages/swc/components/text-field/test/text-field.a11y.spec.ts --grep 'clicking description with input unfocused' --timeout=15000 --retries=0 --workers=1 --reporter=list
```

Result: failed before component assertions. `gotoStory()` times out waiting for the Storybook root to render. The existing Storybook servers return HTTP 500 for their story indexes, including CSF parsing and unresolved story-reference errors. This failure is an infrastructure blocker, not a result for the focus assertions.

The independent source-component harness establishes the browser behavior despite that blocker. It does not replace a permanent repository regression test or prove that the Storybook suite passes. No dependencies are installed or changed, and the pre-existing servers remain running.

## Acceptance-criteria assessment

| Criterion                                                                                  | Baseline evidence                                                                 |
| ------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------- |
| Description click followed by <kbd>Shift</kbd> + <kbd>Tab</kbd> immediately shows the ring | Fails in all three engines, with either initial focus state                       |
| Input, label, and control-padding clicks preserve pointer-focus styling                    | Preserved in the baseline matrix; prefix interaction is also covered              |
| Repeated keyboard navigation produces a consistent ring                                    | The first internal return fails; leaving the host and returning restores the ring |
| A trusted-input regression test covers the reported sequence                               | Research harness reproduces it; the repository suite lacks the complete sequence  |

The issue concerns keyboard focus visibility, including [WCAG 2.4.7: Focus visible](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html). This research does not constitute a full accessibility conformance audit or screen-reader assessment.

## Constraints established by the research

- Focus-ring state must reflect focus on the actual input, including transitions from supporting text inside the same shadow root.
- Pointer-origin state must not incorrectly determine a later keyboard-origin input focus.
- Pointer clicks on an already-focused input or its label, padding, and prefix must retain their current styling.
- Description and error-text clicks must remain distinct from input activation; supporting text must not become an extra sequential tab stop.
- Description selection, links, label activation, and normal form-submission behavior must remain intact.
- Validation must assert both actual input focus and the visible outline. Checking only one does not verify the reported requirement.

Implementation choices remain open for review. The evidence supports investigating input-level focus observation and modality ownership together, rather than treating pointer-release cleanup as the confirmed fix.

## Refined interaction requirements

The subsequent design discussion clarifies that the description itself should not be a focus destination or have custom interaction handlers. Its current pointer-focusable wrapper is observed baseline behavior, not a behavior that the fix must preserve.

| Interaction                               | Desired result                                                                            |
| ----------------------------------------- | ----------------------------------------------------------------------------------------- |
| Pointer activation of the label           | Focus the input and show its focused border, without the keyboard ring                    |
| Keyboard navigation into the input        | Focus the input and show both its focused border and keyboard ring                        |
| Pointer interaction with description text | Preserve ordinary text behavior, without focusing the description or activating the input |

Ordinary text can still receive native DOM events, and those events can bubble. The requirement concerns avoiding custom description interaction behavior and making the description non-focusable, not suppressing browser event dispatch. Text selection and any authored links must retain their native behavior.

This changes the earlier proposal's scope: observing input focus correctly is necessary, but it does not by itself remove the description's unintended focusability. The existing interaction between `delegatesFocus` and the description wrapper needs further examination. Removing only its `tabindex` is insufficient because the diagnostic experiment above makes description clicks focus the input instead.

The supplied screenshot additionally shows an outline around the description after pressing <kbd>Shift</kbd>. This sequence now reproduces in the integrated Chromium browser:

| Step                     | Description focused | Description matches `:focus-visible` | Description outline             | Host `keyboard-focused` |
| ------------------------ | ------------------- | ------------------------------------ | ------------------------------- | ----------------------- |
| Click description        | Yes                 | No                                   | `none`                          | Absent                  |
| Hold <kbd>Shift</kbd>    | Yes                 | Yes                                  | `rgb(229, 151, 0) auto 0.625px` | Absent                  |
| Release <kbd>Shift</kbd> | Yes                 | Yes                                  | `rgb(229, 151, 0) auto 0.625px` | Absent                  |

Pressing <kbd>Shift</kbd> changes the browser's focus-visible treatment without moving focus out of the description. The resulting box is the native focus outline on the focusable description wrapper, not the component's custom keyboard ring. Its observed orange color differs from the blue outline in the supplied screenshot; the underlying unwanted focus behavior is the same.

The refined acceptance criteria therefore also exclude description focus and outlines after clicking the description and pressing <kbd>Shift</kbd> alone. Suppressing the description's outline with CSS would conceal the symptom while leaving the unintended focus destination intact.

## Documented origin and rationale

Further investigation confirms that `delegatesFocus` is an explicit architectural choice, not incidental migration code:

- The [Text Field accessibility specification](./CONTRIBUTOR-DOCS/03_project-planning/03_components/text-field/component-accessibility-specification.md#keyboard-and-focus) explicitly requires `delegatesFocus: true` so focus reaches the native input without an intermediate host stop.
- Migration-plan item B14 and its [focus API decision](./CONTRIBUTOR-DOCS/03_project-planning/03_components/text-field/migration-plan.md#2nd-gen-api-decisions) explicitly select native delegation instead of host-level focus indirection.
- The [shared focus-management strategy](./CONTRIBUTOR-DOCS/03_project-planning/05_strategies/focus-management-strategy-rfc.md#42-delegatesfocus-true) uses native delegation to replace the old `Focusable` inheritance, manual routing, and tabindex bookkeeping. It recommends this for components with exactly one intended internal focus destination.
- The [contributor focus guide](./CONTRIBUTOR-DOCS/01_contributor-guides/14_focus-management.md#delegatesfocus-true) repeats that guidance and names text fields as a use case.
- The [forms strategy](./CONTRIBUTOR-DOCS/03_project-planning/05_strategies/forms-strategy-rfc.md#36-validation-timing-and-submit-behavior) relies on host focus reaching the validation anchor and identifies delegation as the text-field mechanism.

The migration decision log separately records B12: keyboard-only rings and JavaScript modality tracking were chosen during review to match React Spectrum. Native delegation and the custom ring policy are distinct decisions.

This provenance qualifies the earlier recommendation below. Removing delegation would be a deliberate exception to the documented gen2 architecture, not straightforward cleanup. The browser experiments establish a possible routing model and its tradeoffs, but do not by themselves establish that replacing native delegation is the best architectural choice. A final decision must reconcile neutral supporting text with the shared strategy and preserved native entry points.

## Candidate architectural direction, pending strategy review

The refined requirements favor a single focus owner: the native input. The earlier proposal to move focus-state observation to the input addresses the original ring failure, but does not by itself address unintended description focus.

The candidate direction is to remove broad shadow-root focus delegation from Text Field, make supporting-text wrappers ordinary non-focusable text, and route intentional activation to the input explicitly. This requires review against the documented strategy above before adoption.

### Separate activation, actual focus, and presentation

| Responsibility                                    | Owner                                                                         |
| ------------------------------------------------- | ----------------------------------------------------------------------------- |
| Editable focus and sequential keyboard navigation | Native input                                                                  |
| Visible-label association                         | Native label targeting the input                                              |
| Control-padding and prefix activation             | Explicit pointer-focus action                                                 |
| Public host `focus(options)`                      | Forwarding method targeting the input                                         |
| Keyboard-ring presentation                        | Input focus/blur handlers plus the explicit pointer-focus action              |
| Description and error-text presentation           | Non-focusable supporting markup, with accessible-description wiring preserved |

For focus-ring presentation, investigate eliminating the pending `#pointerFocus` flag altogether. An input focus event enables the ring by default, preserving the existing non-pointer/programmatic-focus policy. An intentional pointer activation focuses the input and suppresses the ring in the same synchronous action, including when the input was already focused. Input blur removes the ring.

This design does not leave a pointer marker waiting for an unrelated future focus event. It does not require pointer-release cleanup or a keyboard reset merely to consume stale pointer state. Native input selection and caret behavior must remain enabled; any prevention of default pointer behavior stays limited to the control surfaces that already require it.

The flag-free presentation path is a proposal, not a validated implementation. Its gesture ordering, native label activation, and text-selection behavior require trusted-input tests before adoption.

### Focus-routing experiment

A browser-only experimental subclass disables `delegatesFocus`, forwards public `focus(options)` to the native input, and removes the description wrapper's `tabindex` at runtime. It inherits the current modality implementation unchanged, so this experiment validates routing only, not the proposed ring implementation.

The integrated Chromium experiment confirms:

- Clicking the description and pressing <kbd>Shift</kbd> leaves both description and input unfocused, with no description outline.
- Pressing <kbd>Shift</kbd> + <kbd>Tab</kbd> after the description click reaches the input.
- Clicking the normal slotted label still focuses the input.
- Tabbing from an external preceding button reaches the input; the next tab reaches the following button.
- Public `focus({ preventScroll: true })` reaches the input through explicit forwarding.
- Public `blur()` still removes input focus in this experiment.

Explicit focus forwarding already has repository precedent in the [radio-group base](./gen2/packages/core/components/radio-group/RadioGroup.base.ts) and [tabs base](./gen2/packages/core/components/tabs/Tabs.base.ts).

### Compatibility constraint discovered during the experiment

A native external `<label for="field-id">` focuses the current component's input, but does not focus the experimental no-delegation component. Overriding JavaScript `focus()` does not intercept that browser-native activation path.

The recommendation is to preserve that existing behavior through an explicit host-activation path, distinct from clicks originating on supporting-text descendants. This must be designed and tested alongside the normal label/control activation paths, not added later after a regression. Native host `autofocus` and validation-driven focus also need compatibility checks before removing delegation.

The shared description directive also serves Radio Group and mixin demos. Changes to its wrappers must preserve accessible-description wiring, authored links, selection, and the behavior of those consumers. This is not a recommendation to remove focus delegation throughout the component library.

### Verification boundary

The proposed architecture must satisfy the complete interaction contract, not just the missing-ring reproduction: description/error-text neutrality, description click followed by <kbd>Shift</kbd>, first and repeated keyboard entry, pointer activation with either initial focus state, caret placement and text selection, native and slotted labels, public focus/blur, disabled/read-only behavior, and form-related focus.

No production prototype is applied. The routing evidence supports the direction; full compatibility and the flag-free ring path remain to be validated before implementation is accepted.

## Tradeoff discussion and confirmed product requirement

The user explicitly selects ordinary-text behavior for description clicks: never focus the description or activate the input, while allowing normal text selection and blur. Allowing a description click to focus the input through native delegation is not an acceptable substitute.

Three approaches are compared:

| Approach                                                  | Assessment                                                                                                                     |
| --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Keep delegation and remove supporting-text focusability   | Preserves native host activation, but fails the confirmed requirement because description clicks then focus the input          |
| Keep delegation and intercept description pointer events  | Requires description-specific behavior and risks disrupting normal text selection; does not meet the architectural goal        |
| Remove broad delegation and explicitly activate the input | Matches ordinary-text behavior by default, but requires deliberate preservation and testing of supported host activation paths |

Given that confirmed requirement, the recommended direction is a Text Field-specific exception to broad delegation. The component host contains both activating control surfaces and non-activating supporting content; treating that whole boundary as one activation surface conflicts with the product contract.

This does not justify restoring the old `Focusable` architecture. Native input focus, sequential tab navigation, editing, selection, and form semantics remain browser-owned. The custom-element layer supplies narrow public-focus and intentional-activation adapters, while supporting content remains ordinary markup.

Before adoption, preserve native external-label behavior explicitly, verify autofocus and validation-driven focus, validate the input-owned ring policy with trusted input, and record the intentional exception in the directly related migration and accessibility plans. Shared renderer consumers must also be checked. No production implementation is approved or applied by this requirements decision.

## Step 1 checkpoint: failing regressions established

The user approves proceeding step by step. This checkpoint completes only the valid-fixture and red-regression stage; compatibility work and production changes have not started.

### Valid Storybook fixture

A fresh minimal Storybook on isolated port 6017 indexes successfully and renders the real Anatomy story. The existing servers on ports 6006 and 6007 remain unchanged. No dependency installation, runtime replacement, or repository tooling change is necessary.

Startup command, run from the rendering package:

```sh
SWC_STORYBOOK_MODE=ci-a11y yarn exec storybook dev -p 6017 --exact-port --ci --no-open --disable-telemetry
```

A session-local Playwright configuration reuses the repository's gen2 configuration and project, points it to port 6017, disables automatic server startup and retries, and stores test output in the session directory. The dedicated server is stopped after the check.

Before editing the tests, all seven selected existing supporting-text and pointer tests pass against this fixture.

### Regression changes

Only the existing [text-field browser-test file](./gen2/packages/swc/components/text-field/test/text-field.a11y.spec.ts) changes:

- Four existing description/error-text cases now include the first keyboard return, actual input focus, a solid nonzero-width outline, and subsequent navigation away and back.
- Initially focused cases now enter the input using a trusted button click and keyboard navigation rather than programmatic input focus.
- Two new cases exercise description/error-text clicks followed by <kbd>Shift</kbd>, asserting no message outline, no message focus, and no input activation.

No component code, shared renderer, CSS, or migration-plan implementation changes are made.

### Observed red result

The selected run has six expected regression failures and three passing neighboring checks:

| Cases                                                                               | Observed result                                                                           |
| ----------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| First keyboard return, description/error text, initially focused/unfocused          | Four failures: the input is focused, but the control outline is `none` instead of `solid` |
| Supporting-text click followed by <kbd>Shift</kbd>                                  | Two failures: the message outline is `auto` instead of `none`                             |
| Message tab stops; label/padding/prefix activation; description selection and links | Three passes                                                                              |

These are component assertion failures, not Storybook startup errors. Assertions after each first-return failure, including repeated navigation, remain to be exercised successfully once implementation begins.

Executed regression command:

```sh
yarn playwright test --config=/Users/miwhabonini/.copilot/session-state/b594680c-c322-4b46-9701-4d9fb04c1e8c/files/textfield-step1.playwright.config.ts gen2/packages/swc/components/text-field/test/text-field.a11y.spec.ts --grep 'restores keyboard focus after clicking|clicking (description|error-text) then pressing Shift|messages do not add|label, control|description text remains'
```

Result: six expected failures and three passes. This repository-test checkpoint runs in Chromium; the earlier independent baseline investigation covers all three browser engines. The new repository regressions have not yet been run in Firefox or WebKit.

### Consistency and validity

- Code conformance: targeted ESLint and Prettier checks pass; the changes use the existing Playwright helper, trusted browser actions, auto-retrying assertions, and isolated per-test DOM setup.
- Type safety: `yarn type-check:gen2` passes.
- Plan validity: this is intentionally a red-test checkpoint for the agreed behavior. Production delegation and migration plans remain unchanged; their documented exception is implementation-stage work, not a completed migration phase.
- Shared resources: not applicable; no shared runtime resource is introduced, modified, or newly consumed.

The next step is the activation-compatibility checkpoint, before changing focus routing.

## Step 2 checkpoint: activation compatibility baselined

This checkpoint adds compatibility tests only. Component code, supporting-text rendering, CSS, dependencies, and migration plans remain unchanged. The isolated Storybook fixture uses port 6017 again; the dedicated server is stopped after validation.

### Behaviors protected before implementation

The existing [browser-test file](./gen2/packages/swc/components/text-field/test/text-field.a11y.spec.ts) now covers:

- Input, slotted label, control-padding, and prefix pointer activation, each from initially unfocused and keyboard-focused states.
- Native external label activation through the host's `id`.
- Public `focus({ preventScroll: true })`, ordinary `focus()`, and `blur()`, with a scrollable fixture and a positive scrolling control.
- Host `autofocus` after insertion.
- Both field and form `reportValidity()` focusing the invalid native input.
- Readonly keyboard access and selection without editing, ordinary typing, caret placement, and pointer-drag selection.
- Disabled public focus rejection and keyboard navigation past the field.
- Supporting-text tab order, drag selection, double-click selection, links, and trusted implicit submission.

All newly added activation compatibility cases pass in Chromium, Firefox, and WebKit. Autofocus and both validation-focus routes are supported baseline behavior, not optional features to discard when replacing broad delegation.

### Cross-browser results and baseline gaps

Across the 14 selected cases per engine, combining the initial runs and targeted reruns:

| Engine   | Passing cases | Remaining failure                                             |
| -------- | ------------- | ------------------------------------------------------------- |
| Chromium | 14 of 14      | None                                                          |
| Firefox  | 13 of 14      | Description double-click selection returns an empty selection |
| WebKit   | 14 of 14      | None                                                          |

Two initial failures require different treatment:

- WebKit does not focus a native button on pointer click in this environment. The disabled-field fixture now establishes its starting button focus explicitly, as the original test did, before testing public focus rejection and trusted keyboard navigation. The corrected test passes in all three engines.
- Firefox's existing description double-click assertion also fails in an isolated browser probe at the actual text bounds. Double-clicking an ordinary span outside the component selects the word; dragging over the description selects text successfully. The test retains the double-click assertion rather than weakening it or skipping Firefox. It now checks drag selection and link navigation before that assertion, so those behaviors are verified in all three engines. The exact cause of the double-click difference remains unconfirmed.

A separate pointer probe finds another baseline gap: clicking an external native label focuses the input but sets `keyboard-focused` and displays a solid keyboard ring in all three engines. The new external-label compatibility test protects activation, not that incorrect ring styling. Do not copy the existing external-label ring as desired behavior; add its explicit no-ring regression before changing that activation path or the ring policy.

The checkpoint therefore characterizes the compatibility baseline but does not establish an entirely green cross-browser suite. The remaining selection failure is visible and unskipped. Production work must preserve the passing activation paths and recheck both documented gaps rather than assume the architectural change resolves them.

### Validation commands and outcomes

Initial Chromium compatibility run: 14 passed.

```sh
yarn playwright test --config=/Users/miwhabonini/.copilot/session-state/b594680c-c322-4b46-9701-4d9fb04c1e8c/files/textfield-step2.playwright.config.ts gen2/packages/swc/components/text-field/test/text-field.a11y.spec.ts --project=gen2-chromium --grep 'pointer-focus styling|native external label|public focus|host autofocus|reportValidity focuses|readonly input|pointer clicks place|messages do not add|description text remains|trusted Enter submits|tab focus lands|typing into the focused|disabled field rejects'
```

Initial Firefox and WebKit compatibility run: 26 passed and two failed, as investigated above.

```sh
yarn playwright test --config=/Users/miwhabonini/.copilot/session-state/b594680c-c322-4b46-9701-4d9fb04c1e8c/files/textfield-step2.playwright.config.ts gen2/packages/swc/components/text-field/test/text-field.a11y.spec.ts --project=gen2-firefox --project=gen2-webkit --grep 'pointer-focus styling|native external label|public focus|host autofocus|reportValidity focuses|readonly input|pointer clicks place|messages do not add|description text remains|trusted Enter submits|tab focus lands|typing into the focused|disabled field rejects'
```

Focused rerun after fixture corrections: five passed and one failed, solely the retained Firefox description double-click assertion.

```sh
yarn playwright test --config=/Users/miwhabonini/.copilot/session-state/b594680c-c322-4b46-9701-4d9fb04c1e8c/files/textfield-step2.playwright.config.ts gen2/packages/swc/components/text-field/test/text-field.a11y.spec.ts --output=/Users/miwhabonini/.copilot/session-state/b594680c-c322-4b46-9701-4d9fb04c1e8c/files/textfield-step2-fixture-results --grep 'description text remains|disabled field rejects'
```

Original Step 1 regressions: all six still fail for their expected component assertions. Four cases focus the input without the solid control outline; two show the native message outline after <kbd>Shift</kbd>. No production fix has been introduced.

```sh
yarn playwright test --config=/Users/miwhabonini/.copilot/session-state/b594680c-c322-4b46-9701-4d9fb04c1e8c/files/textfield-step2.playwright.config.ts gen2/packages/swc/components/text-field/test/text-field.a11y.spec.ts --project=gen2-chromium --output=/Users/miwhabonini/.copilot/session-state/b594680c-c322-4b46-9701-4d9fb04c1e8c/files/textfield-step2-red-results --grep 'restores keyboard focus after clicking|clicking (description|error-text) then pressing Shift'
```

Static validation:

- `yarn eslint gen2/packages/swc/components/text-field/test/text-field.a11y.spec.ts`: passed.
- `yarn type-check:gen2`: passed after the final test changes.

### Consistency and validity

- Code conformance: targeted ESLint passes. Tests use existing helpers, isolated fixtures, real browser actions, and retrying assertions without arbitrary sleeps. The remaining Firefox selection assertion is a documented behavioral failure, not a suppressed check.
- Plan validity: this checkpoint records compatibility evidence without changing production behavior or rewriting the migration plans. The Text Field-specific focus-boundary exception remains implementation-stage work.
- Shared resources: not applicable; no shared runtime resource is introduced, modified, or newly consumed.

Pause here before Step 3. No production focus-routing or ring-policy changes are made at this checkpoint.

## External label preservation investigation

The user requests investigating external-label preservation before assessing the architecture further. This investigation changes no production code or repository tests. It uses browser-only subclasses of the real `TextField` rendering class, served by the isolated Storybook on port 6017.

### Method and verification boundary

The research compares the current component with an experimental subclass that disables delegation, forwards public focus and blur, removes supporting-wrapper focusability at runtime, and routes host-origin clicks to the native input. The original host modality listeners remain inherited: this isolates activation routing and does not implement the complete proposed focus-state replacement.

The final harness records 39 scenarios in Chromium 156.0.8078.4, 41 in Firefox 157.0, and 39 in WebKit 27.2. Firefox has two additional access-key scenarios validated against a native-input positive control. These are research observations with positive and negative assertions, not 119 passing production regression tests.

Evidence:

- [Browser-only experimental harness](/Users/miwhabonini/.copilot/session-state/b594680c-c322-4b46-9701-4d9fb04c1e8c/files/external-label-research.mjs).
- [Structured observations and event traces](/Users/miwhabonini/.copilot/session-state/b594680c-c322-4b46-9701-4d9fb04c1e8c/files/external-label-observations.json).

Executed command:

```sh
yarn node --input-type=module < /Users/miwhabonini/.copilot/session-state/b594680c-c322-4b46-9701-4d9fb04c1e8c/files/external-label-research.mjs
```

Result: exit code 0; the asserted activation results and expected metadata-policy limitations match the recorded observations in all three engines. No repository implementation is applied. Touch is browser-emulated, not a physical-device test.

### Finding 1: native label association can remain browser-owned

Clicking a native label generates a separate activation click whose original target is the associated custom-element host:

```text
External label receives the original pointer interaction
  -> browser resolves the label's current associated control
  -> browser dispatches an activation click on that host
  -> a host-local adapter can focus the internal input
```

The experimental adapter needs neither a document listener nor a registry of external labels. Its routing condition is `event.composedPath()[0] === host`. Checking only `event.target === host` would be insufficient because events from the internal input are retargeted to the host outside its shadow root.

The no-delegation adapter preserves these measured behaviors in all three engines:

- Explicit `for` association, with the input initially unfocused or keyboard-focused.
- A nested text span inside the external label and browser-emulated touch activation.
- An implicit wrapping label and a second label for the same field.
- Association when both label and field live inside a consumer's open shadow root.
- A label added after connection and a label dynamically reassigned to another field.
- No activation when the original label click is canceled.
- Continued activation when the label stops propagation without canceling its default action.
- Normal navigation, without field activation, for a link inside the label.
- No input focus for the authored disabled status.
- Programmatic `label.click()`.

The adapter does not cancel supporting-text events or attach listeners to descriptions. Ordinary description clicks followed by <kbd>Shift</kbd> leave the input unfocused. This result proves activation separation only; the inherited pending-pointer state is not a proposed final ring implementation.

### Finding 2: the forwarded click does not reliably identify pointer modality

The same trusted external-label pointer click produces different host-event metadata:

| Engine   | Forwarded host event   | `detail` | `pointerType` |
| -------- | ---------------------- | -------- | ------------- |
| Chromium | Trusted `PointerEvent` | `1`      | `mouse`       |
| Firefox  | Trusted `PointerEvent` | `1`      | `mouse`       |
| WebKit   | Trusted `PointerEvent` | `0`      | Empty string  |

WebKit's original label click still identifies the mouse; the forwarded host click loses that information. The emulated-touch case also reaches the input but has empty pointer metadata on WebKit's forwarded event.

A second browser-only policy suppresses the ring only when the forwarded event has a nonempty `pointerType`, otherwise retaining the ring. It produces the desired pointer result in Chromium and Firefox, but retains the ring after external-label pointer activation in WebKit. Programmatic label activation retains the ring in all three engines.

This experimentally rules out the tested event-metadata-only policy as a complete cross-browser solution. Neither a zero click count nor an empty pointer type proves keyboard input. See the definitions of [`UIEvent.detail`](https://developer.mozilla.org/en-US/docs/Web/API/UIEvent/detail) and [`PointerEvent.pointerType`](https://developer.mozilla.org/en-US/docs/Web/API/PointerEvent/pointerType).

For uniform keyboard-only rings, the implementation needs reliable interaction context beyond that forwarded host event, for example a shared modality source or observation of associated labels. The latter introduces association and listener-lifecycle work that the native activation adapter itself does not need. Retaining `delegatesFocus` does not solve this information gap: the current implementation already misclassifies external-label pointer activation.

### Finding 3: a click adapter is not a complete replacement for native focus behavior

Three additional observations qualify the apparently small adapter:

- Native host `autofocus` reaches the current input in all three engines, but not the no-delegation subclass. Each mode uses a fresh document, avoiding a misleading comparison after a document has already processed autofocus. A click handler cannot preserve a focus route that generates no click.
- Programmatic `host.click()` does not focus the current input, but the experimental host-click adapter makes it focus. Both this event and programmatic label activation have the same measured origin, trust, click-count, and pointer-type signals at the host. A production design must explicitly accept this change or investigate additional context rather than silently broaden behavior.
- Canceling the forwarded host click does not undo the current native label focus, which has already occurred. The first prototype's `defaultPrevented` guard changed that behavior. Removing that guard restores the measured result, while canceling the original label event still prevents activation because no host activation click is generated.

Firefox's native label access key, <kbd>Control</kbd> + <kbd>Alt</kbd> + <kbd>Y</kbd> in this environment, focuses both implementations. Its trusted forwarded click has zero detail and an empty pointer type, reinforcing why unknown modality must not be blindly classified as pointer input. None of the three tested key chords activates the native-input positive control in Chromium or WebKit, so keyboard access-key compatibility remains unverified there rather than being reported as a component failure.

### Finding 4: external activation and accessible naming are separate

The current documented naming API is a slotted label, `accessible-label`, or `accessible-labelledby`. Native external `for` association alone does not establish that the internal textbox receives the external accessible name.

In Chromium's native accessibility tree, an external-label-only field has an empty textbox name in both implementations. Adding `accessible-labelledby` transfers the name through the existing mixin and produces `External label` in that native tree. The element-reference property resolves correctly in all three engines.

The Playwright ARIA snapshot still reports an unnamed textbox after the element-reference assignment, including in Chromium where the native accessibility tree confirms the name. That snapshot is therefore not a sufficient oracle for this case. Firefox and WebKit native accessibility trees and real assistive technology are not verified by this investigation.

The existing API can express the two responsibilities separately:

```html
<label id="email-label" for="email-field">Email address</label>
<swc-text-field
  id="email-field"
  accessible-labelledby="email-label"
></swc-text-field>
```

Here `for` provides activation and `accessible-labelledby` provides the internal textbox's name. This uses the existing API; it is not a proposal to silently add automatic native-label naming to the shared mixin.

### Assessment and next decision boundary

External-label activation is feasible without manually reproducing label association or intercepting descriptions. The browser-owned association plus host-origin activation adapter is a credible routing building block.

It is not yet a complete drop-in replacement for delegation. The architecture must separately resolve:

1. The source of modality information needed for uniform keyboard-only rings, especially when WebKit's forwarded activation has no pointer metadata.
2. Preservation of native autofocus without stealing focus or changing browser timing.
3. Whether changing programmatic host-click focus behavior is acceptable, or requires another design.

Do not treat these as reasons to add unrelated pointer-release patches. They establish the cost of the intended architectural exception before production changes. Keeping broad delegation still conflicts with the confirmed ordinary-description behavior unless that activation is intercepted; removing it still needs the native focus contracts preserved.

Recommendation: retain external-label support as a hard requirement, keep association browser-owned, and do not approve the bare no-delegation click adapter as the final architecture. Resolve the modality source and autofocus contract before Step 3. Actual assistive-technology validation and the production regression suite remain required before shipping.

### Consistency and validity

- Code conformance: no repository TypeScript, CSS, or test implementation changes in this investigation. The browser prototypes are research-only and are not production-ready helpers.
- Plan validity: the existing migration plans remain unchanged. No delegation exception or new public behavior is silently written into the agreed design.
- Shared resources: not applicable; no shared runtime resource is introduced, modified, or newly consumed.

## Autofocus forwarding investigation

The user approves continuing experimentation. This checkpoint tests whether native input autofocus can replace host delegation without timers, imperative focus calls, or an autofocus scheduler. Production code and repository tests remain unchanged.

### Method

The actual-component harness compares four implementations:

1. A native light-DOM input as a browser positive control.
2. The current Text Field with host autofocus and `delegatesFocus`.
3. A browser-only no-delegation subclass whose real render template forwards the host's autofocus attribute to its input.
4. The same template forwarding plus observation of host autofocus changes, mirroring them onto an already-rendered input through `attributeChangedCallback`.

The template experiment modifies only the local browser response for the rendering module, inserting `?autofocus=${this.autofocus}` before the input is connected. It does not modify the source file on disk. The attribute-observing subclass retains the native host property; it does not introduce another stored autofocus state.

Each scenario gets a fresh document so document-level autofocus processing from an earlier scenario cannot invalidate the comparison. The harness waits for component updates and rendering frames rather than using fixed sleeps. It instruments the input's JavaScript `focus()` method and confirms that none of the observed autofocus results comes from an imperative input-focus call.

The matrix records 15 scenarios across four implementations and three engines: 180 actual-component/native-control observations. A second framework-free harness records 21 further observations using plain native inputs and a `div` shadow host, with different insertion order and delegation settings.

The final research commands both exit with code 0, meaning that their fixture controls and structural assertions hold and the experimental outcomes are recorded. This does not mean that the proposed forwarding implementations pass the compatibility requirement.

```sh
yarn node --input-type=module < /Users/miwhabonini/.copilot/session-state/b594680c-c322-4b46-9701-4d9fb04c1e8c/files/autofocus-research.mjs
yarn node --input-type=module < /Users/miwhabonini/.copilot/session-state/b594680c-c322-4b46-9701-4d9fb04c1e8c/files/autofocus-shadow-control.mjs
```

Evidence:

- [Actual-component autofocus harness](/Users/miwhabonini/.copilot/session-state/b594680c-c322-4b46-9701-4d9fb04c1e8c/files/autofocus-research.mjs).
- [Actual-component observations](/Users/miwhabonini/.copilot/session-state/b594680c-c322-4b46-9701-4d9fb04c1e8c/files/autofocus-observations.json).
- [Framework-free Shadow DOM controls](/Users/miwhabonini/.copilot/session-state/b594680c-c322-4b46-9701-4d9fb04c1e8c/files/autofocus-shadow-control.mjs).
- [Framework-free control observations](/Users/miwhabonini/.copilot/session-state/b594680c-c322-4b46-9701-4d9fb04c1e8c/files/autofocus-shadow-control.json).

### Finding 1: native input forwarding is not portable across the tested engines

For the basic, single eligible autofocus field:

| Implementation                           | Chromium 156.0.8078.4 | Firefox 157.0 | WebKit 27.2   |
| ---------------------------------------- | --------------------- | ------------- | ------------- |
| Native light-DOM input                   | Input focused         | Input focused | Input focused |
| Current host autofocus with delegation   | Input focused         | Input focused | Input focused |
| No delegation, input autofocus binding   | Input focused         | No focus      | No focus      |
| Input binding plus host-attribute bridge | Input focused         | No focus      | No focus      |

The failing inputs really have `autofocus`: this is not a missing binding or stale attribute in the initial case.

The framework-free controls reproduce the difference. Native input autofocus works in a plain shadow root in Chromium, but not in the tested Firefox and WebKit builds. This holds whether the input is placed in the shadow root before or after its host is connected, and whether the non-delegating host also has autofocus.

Conversely, an autofocus host with `delegatesFocus: true` focuses its native input in all three engines, even when the input itself has no autofocus attribute. Giving only the input autofocus, without host autofocus, does not produce focus in Firefox or WebKit even when that host delegates.

This rules out a complete cross-browser handoff through attribute forwarding alone. It does not prove that every possible no-delegation architecture is impossible, or establish behavior in other browser versions. It does establish that the simplest proposed native handoff cannot preserve the current contract in the installed engines.

### Finding 2: lifecycle forwarding is more than one template binding

The existing host autofocus property is inherited from `HTMLElement`; it is not a Lit reactive property. A render binding alone therefore does not reliably update an existing input when that host attribute changes.

The exact Step 2 compatibility sequence demonstrates the consequence:

```text
Render a field without autofocus
  -> remove the field
  -> set field.autofocus = true
  -> reinsert it
```

The current delegated implementation focuses the input in all three engines. Template-only forwarding leaves the existing input without its autofocus attribute and fails to focus it, including in Chromium.

The attribute bridge restores that Chromium result without calling focus. It also avoids a stale input autofocus attribute after the host attribute is removed. In Firefox the corresponding attributes update but the initial Shadow DOM autofocus limitation still prevents focus. In WebKit, immediate property-write snapshots do not show synchronous input mirroring, although the final attribute settles correctly; this experiment does not establish the cause of that callback timing difference.

These are separate issues: correcting attribute synchronization does not correct native focus support. See the [`HTMLElement.autofocus` property documentation](https://developer.mozilla.org/en-US/docs/Web/API/HTMLElement/autofocus): setting the property after insertion is not an imperative focus request.

### Finding 3: preserving the simple case does not preserve every browser-owned decision

The matrix also measures contextual behavior:

- **Existing focus:** the fixture confirms that its outside button is focused before inserting the autofocus candidate. Chromium and Firefox preserve that focus for the native and current component controls. WebKit's native input and current delegated component take focus instead. The no-delegation prototype staying on the button in WebKit is not evidence of a complete successful policy: its ordinary autofocus case fails too.
- **Competing candidates:** if a native autofocus input follows the Text Field in the same insertion, the current component wins, but input forwarding lets the native competitor win, including in Chromium. A later-created internal input enters native candidate processing differently from the already-inserted host. Multiple autofocus candidates in one scope are nonconforming author markup; this is a robustness/order observation, not an instruction to build a custom scheduler to support that markup.
- **Readonly:** native inputs and current fields autofocus in all three engines. Forwarding retains this in Chromium only.
- **Disabled and disabled-fieldset cases:** no native input is focused. The current delegated component instead focuses its supporting-text wrapper, whereas no-delegation forwarding leaves the body active. This exposes another consequence of the existing focusable supporting wrappers; it is not a new regression introduced by the experiment.
- **Dialogs:** with an earlier button inside the dialog, current host autofocus selects the input in Firefox and WebKit, while the forwarded input does not. Chromium selects the earlier button for the current host-only implementation but honors input autofocus in the forwarding implementation. The attribute bridge also fixes the measured Chromium enable/remove-before-opening cases. These differences prevent claiming that current native dialog behavior is uniform or that forwarding is behavior-neutral.
- **Popovers:** the native light-DOM control autofocuses in all three engines. Current component host autofocus works in Chromium and WebKit but not Firefox in this fixture. Neither forwarding variant focuses the field on opening in any of the three. These are measured scope differences, not a fully validated popover strategy.

### Updated architectural assessment

The autofocus gate has a substantive negative result: the cheapest no-delegation replacement, leaving autofocus entirely to the native internal input, does not preserve supported behavior across the tested engines. A small attribute bridge improves lifecycle handling but does not remove that blocker.

External-label activation is still a feasible host-local building block. The independent WebKit modality-information gap also remains. The new evidence changes the cost estimate, not the confirmed requirement that descriptions remain ordinary text.

The next architectural choice is between accepting a deliberately managed autofocus responsibility for the no-delegation design, or reconsidering which constraint could change in a delegation-preserving design. Keeping delegation would still need a solution to description activation; removing it would now require more than an attribute-forwarding adapter.

Do not silently add an imperative `focus()` call on connection or an arbitrary timer. Such a fallback would need its own explicit policy for eligibility, already-focused content, competing candidates, component readiness, and dialog/popover scopes. This checkpoint does not implement or approve that broader behavior.

Recommendation: do not approve the current minimal no-delegation proposal as a compatibility-preserving implementation. Review this newly demonstrated autofocus cost before choosing the next prototype. No previously confirmed ordinary-description requirement is relaxed.

### Consistency and validity

- Code conformance: no repository implementation or test changes. Prototypes remain session-local; research results distinguish positive controls from failed experimental behaviors.
- Plan validity: migration plans and production focus behavior remain unchanged. The earlier recommendation to investigate native autofocus forwarding is now evaluated rather than assumed feasible.
- Shared resources: not applicable; no shared runtime resource is introduced, modified, or newly consumed.
