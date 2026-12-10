<!-- Generated breadcrumbs - DO NOT EDIT -->

[CONTRIBUTOR-DOCS](../../README.md) / [Style guide](../README.md) / [Testing guide](README.md) / Avoiding flaky tests

<!-- Document title (editable) -->

# Avoiding flaky tests

<!-- Generated TOC - DO NOT EDIT -->

<details open>
<summary><strong>In this doc</strong></summary>

- [Wait for components to be ready](#wait-for-components-to-be-ready)
- [Avoid fixed timeouts](#avoid-fixed-timeouts)
- [Drive timers with a manual clock](#drive-timers-with-a-manual-clock)
- [Don't skip silently](#dont-skip-silently)
- [Don't depend on web fonts](#dont-depend-on-web-fonts)
- [Track flaky tests](#track-flaky-tests)
- [Handle race conditions](#handle-race-conditions)
- [Use deterministic content](#use-deterministic-content)
- [Isolate test state](#isolate-test-state)

</details>

<!-- Document content (editable) -->

Flaky tests fail sometimes and pass other times. They waste time and erode trust in the test suite. Here are common causes and fixes, drawn from real fixes in this repository.

## Wait for components to be ready

Never assert on a component before it finishes rendering. Use `getComponent` or `getComponents` (which call `updateComplete` internally) instead of raw `querySelector`:

```typescript
// Good: waits for the component to finish rendering
const badge = await getComponent<Badge>(canvasElement, 'swc-badge');

// Bad: component might not be ready yet
const badge = canvasElement.querySelector('swc-badge') as Badge;
```

## Avoid fixed timeouts

Do not use `setTimeout` or `sleep` to wait for things to happen. ESLint (`swc/no-test-sleep`) reports real-time waits in gen2 tests. Use deterministic waits:

```typescript
// Good: wait for a specific condition
await badge.updateComplete;

// Bad: arbitrary delay
await new Promise((r) => setTimeout(r, 500));
```

## Drive timers with a manual clock

Code that waits on a timer (hover delays, the pending delay, the drag-leave debounce, typeahead, transition fallbacks) reads a `Clock` from `@adobe/spectrum-wc-core/utils`. Tests replace it with `ManualClock` from `@swc-test-helpers/dom` and move time forward explicitly, using the exported constant rather than a copied number:

```typescript
import { DRAG_LEAVE_DEBOUNCE_MS } from '@adobe/spectrum-wc-core/controllers/drag-and-drop-controller';
import { useManualClock } from '@swc-test-helpers/dom';

const clock = useManualClock(dropzone);
dropzone.dispatchEvent(makeDragEvent('dragleave'));
clock.advance(DRAG_LEAVE_DEBOUNCE_MS - 1);
expect(dropzone.dragged).toBe(true);
clock.advance(1);
expect(dropzone.dragged).toBe(false);
```

To show that a timer was cancelled, assert `clock.pendingCount` instead of waiting past it. A wait would still pass if someone raised the constant. Controllers take the clock as an option (`new PendingController(host, { clock })`). `swc-tooltip`, `swc-menu`, `swc-dropzone`, `swc-text-field`, and `swc-upload-attachment` read a protected `clock` field that `useManualClock(element)` replaces. Elements whose controllers keep the default clock, such as the pending delay of `swc-button` or the placement of `swc-popover`, have no such field yet, and `useManualClock()` throws for them, so a test can't advance a clock that the element never reads. Wait for CSS transitions with `finishTransitions(element)` rather than their duration.

## Don't skip silently

A play function that returns early when a feature is missing reports "passed" with nothing checked. Call `skipTestIf(condition, reason)` from `@swc-test-helpers/dom`; Vitest then reports the test as skipped with the reason. Don't wrap an `expect` in an `if`: assert the expected value for each case.

## Don't depend on web fonts

Vitest runs don't load Adobe Fonts (`previewHead` in `.storybook/main.ts`), so `document.fonts.ready` doesn't wait on the network. Don't assert pixel sizes that only hold with the real font.

## Track flaky tests

`yarn report:flakes <folder>` reads JUnit files (Vitest writes `test-results/junit.xml` in `gen2/packages/swc` when `CI` is set) from repeated runs and lists tests that both passed and failed, with their failure rate. `--budget <rate>` exits non-zero above that rate. Fix the cause (shared state, unsettled layout, focus, timers); don't add retries.

## Handle race conditions

When waiting for async state changes, check the current state first, then wait for events. This pattern from the overlay flaky test fix prevents race conditions:

```typescript
// Good: check first, then wait
if (overlay.state === 'opened') {
  return Promise.resolve();
}

return await Promise.race([
  waitUntil(() => overlay.state === 'opened'),
  oneEvent(overlay, 'sp-opened'),
]);

// Bad: wait and check together (race condition)
return await waitUntil(
  () => overlay.state === 'opened' || oneEvent(overlay, 'sp-opened')
);
```

## Use deterministic content

Avoid random data, timestamps, or any content that changes between runs. This especially matters for VRT:

```typescript
// Good: static, predictable content
render: () => html`<swc-progress-circle progress="50" label="50% progress"></swc-progress-circle>`

// Bad: random content
render: () => html`<swc-progress-circle progress="${Math.random(100)}" label="In progress"></swc-progress-circle>`
```

## Isolate test state

Each test should be independent. Use `withWarningSpy` (which handles setup and teardown) rather than sharing state across tests. If you use `setupSwcWarningSpy` directly, always restore in a `finally` block.
