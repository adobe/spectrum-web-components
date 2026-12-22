<!-- Generated breadcrumbs - DO NOT EDIT -->

[CONTRIBUTOR-DOCS](../../README.md) / [Style guide](../README.md) / [Testing guide](README.md) / Avoiding flaky tests

<!-- Document title (editable) -->

# Avoiding flaky tests

<!-- Generated TOC - DO NOT EDIT -->

<details open>
<summary><strong>In this doc</strong></summary>

- [Wait for components to be ready](#wait-for-components-to-be-ready)
- [Avoid fixed timeouts](#avoid-fixed-timeouts)
- [Test timers with fake timers or events](#test-timers-with-fake-timers-or-events)
- [Don't skip silently](#dont-skip-silently)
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

## Test timers with fake timers or events

Elapsed time that is part of the behavior (hover delays, the pending delay, the drag-leave debounce, typeahead, transition fallbacks) belongs in the Node `core-unit` project, which drives the real controller with Vitest fake timers. Advance to the boundary and assert on both sides:

```typescript
vi.useFakeTimers();
host.pending = true;
vi.advanceTimersByTime(delay - 1);
expect(host.pendingActive).toBe(false);
vi.advanceTimersByTime(1);
expect(host.pendingActive).toBe(true);
vi.useRealTimers();
```

In browser play tests, wait for the result rather than for a duration: `waitFor(() => expect(...))` for a state, `waitForEvent()` from `@swc-test-helpers/dom` for an event. To show that a timer was cancelled, start a fresh one and count events once it fires: a cancelled timer that still ran fires first. Wait for CSS transitions with `finishTransitions(element)` rather than their duration.

## Don't skip silently

A play function that returns early when a feature is missing reports "passed" with nothing checked. Call `skipTestIf(condition, reason)` from `@swc-test-helpers/dom`; Vitest then reports the test as skipped with the reason. Don't wrap an `expect` in an `if`: assert the expected value for each case.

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
