<!-- Generated breadcrumbs - DO NOT EDIT -->

[CONTRIBUTOR-DOCS](../../README.md) / [Style guide](../README.md) / [Testing guide](README.md) / Testing utilities

<!-- Document title (editable) -->

# Testing utilities

<!-- Generated TOC - DO NOT EDIT -->

<details open>
<summary><strong>In this doc</strong></summary>

- [`ensureDocumentHasFocus(canvasElement)`](#ensuredocumenthasfocuscanvaselement)
- [`getComponent<T>(canvasElement, selector)`](#getcomponenttcanvaselement-selector)
- [`getComponents<T>(canvasElement, selector)`](#getcomponentstcanvaselement-selector)
- [`fixture<T>(template)`](#fixturettemplate)
- [`withWarningSpy(callback)`](#withwarningspycallback)
- [`setupSwcWarningSpy()`](#setupswcwarningspy)
- [Story checks](#story-checks)
- [`takeStoryProblems()`](#takestoryproblems)
- [`test` and `expect` (Playwright)](#test-and-expect-playwright)
- [`gotoStory(page, storyId, elementSelector)`](#gotostorypage-storyid-elementselector)
- [`waitForCustomElement(page, tagName)`](#waitforcustomelementpage-tagname)

</details>

<!-- Document content (editable) -->

Shared test utilities live in [`gen2/test/helpers/`](../../../gen2/test/helpers/), with one file per helper and barrel exports for each entry point. Import DOM helpers from `@swc-test-helpers/dom` and Playwright helpers from `@swc-test-helpers/playwright`.

Keep reusable helpers here and component- or controller-specific setup beside its tests. Test helpers are not a public component API.

Run `yarn test:helper` to verify helper imports and editor discovery. These checks also run before `yarn test:gen2`.

## `ensureDocumentHasFocus(canvasElement)`

Activate the element's owning document before a focus-dependent interaction:

```typescript
import { userEvent } from '@storybook/test';
import { ensureDocumentHasFocus } from '@swc-test-helpers/dom';

ensureDocumentHasFocus(canvasElement);
await userEvent.tab();
```

The helper focuses the document's window once and throws if the document has no window or `document.hasFocus()` is still false. It does not retry, focus a particular element, or establish keyboard modality. Keep interaction and focus assertions in the test; document activation does not prevent subsequent focus loss.

Use it in iframe-based tests that need an active document before simulated keyboard navigation or programmatic element focus. Do not apply it globally or in tests that intentionally exercise an unfocused document.

## `getComponent<T>(canvasElement, selector)`

Query a single component and await its `updateComplete`:

```typescript
import { getComponent } from '@swc-test-helpers/dom';

const badge = await getComponent<Badge>(canvasElement, 'swc-badge');
```

This replaces the manual pattern:

```typescript
const badge = canvasElement.querySelector('swc-badge') as Badge;
await badge.updateComplete;
```

## `getComponents<T>(canvasElement, selector)`

Query multiple components and await all their updates:

```typescript
import { getComponents } from '@swc-test-helpers/dom';

const badges = await getComponents<Badge>(canvasElement, 'swc-badge');
```

You can pass more specific selectors:

```typescript
const staticCircles = await getComponents<ProgressCircle>(
  canvasElement,
  'swc-progress-circle[static-color]'
);
```

## `fixture<T>(template)`

Render a Lit template and return the first element. Useful for standalone tests outside of Storybook stories:

```typescript
import { fixture } from '@swc-test-helpers/dom';

const badge = await fixture<Badge>(html`<swc-badge>Label</swc-badge>`);
```

## `withWarningSpy(callback)`

Enable DEBUG mode, capture warning calls, and automatically restore state:

```typescript
import { withWarningSpy } from '@swc-test-helpers/dom';

await withWarningSpy(async (warnCalls) => {
  badge.variant = 'invalid' as Badge['variant'];
  await badge.updateComplete;
  expect(warnCalls.length, 'warning count for invalid variant').toBeGreaterThan(0);
});
```

## `setupSwcWarningSpy()`

Lower-level warning spy when you need direct access to `swcGlobals`. Remember to call `restore()` in a `finally` block:

```typescript
import { setupSwcWarningSpy } from '@swc-test-helpers/dom';

const { warnCalls, restore } = setupSwcWarningSpy();
try {
  badge.variant = 'invalid' as Badge['variant'];
  await badge.updateComplete;
  expect(warnCalls.length, 'warning count for invalid variant').toBeGreaterThan(0);
} finally {
  restore();
}
```

Prefer `withWarningSpy` in most cases — it handles the try/finally for you.

## Story checks

Every story and test fails on a dev-mode warning that it doesn't expect and on a broken dev-mode invariant (see the [dev mode warnings guide](../../../gen2/packages/swc/.storybook/guides/dev-mode/dev-mode-warnings.mdx) for the codes). The project-level `beforeEach` in `.storybook/preview.ts` starts the checks; Vitest fails in `afterEach`, and the Playwright `test` from `@swc-test-helpers/playwright` fails after each spec. A warning that a test captures with `withWarningSpy` or `setupSwcWarningSpy` doesn't reach the checks.

Declare the warnings a story triggers on purpose, and opt out of an invariant with a reason:

```typescript
export const InvalidSizeTest: Story = {
  parameters: {
    expectedWarnings: ['SWC-ENUM-INVALID'],
    invariants: {
      disable: { 'INV-IDREF': 'Tests an ID reference that resolves to nothing.' },
    },
  },
  // ...
};
```

## `takeStoryProblems()`

Returns the problems that the story checks found so far and clears them. Use it only to test the checks themselves:

```typescript
import { takeStoryProblems } from '@swc-test-helpers/dom';

expect(await takeStoryProblems()).toEqual([]);
```

## `test` and `expect` (Playwright)

Import `test` and `expect` from `@swc-test-helpers/playwright`, not from `@playwright/test`, so each spec runs the story checks after its interactions:

```typescript
import { expect, gotoStory, test } from '@swc-test-helpers/playwright';
```

When a spec's own markup triggers a warning on purpose, declare its code with `test.use({ expectedWarnings: ['SWC-SELECTION-CONFLICT'] })`. The checks wait for a timer task, so a spec that pauses `page.clock` calls `page.clock.resume()` before it ends.

## `gotoStory(page, storyId, elementSelector)`

Navigate to a Storybook story and wait for the component to be ready (Playwright only):

```typescript
import { gotoStory } from '@swc-test-helpers/playwright';

const badge = await gotoStory(page, 'components-badge--default', 'swc-badge');
```

How it works:

1. Navigates to the story URL
2. Waits for Storybook to render content
3. Waits for element visibility
4. If the element is a custom element, waits for it to be defined in the registry

This eliminates flaky tests caused by testing components before they are ready.

## `waitForCustomElement(page, tagName)`

Wait for a custom element to be defined in the registry (Playwright only):

```typescript
import { waitForCustomElement } from '@swc-test-helpers/playwright';

await waitForCustomElement(page, 'swc-badge');
```
