<!-- Generated breadcrumbs - DO NOT EDIT -->

[CONTRIBUTOR-DOCS](../../README.md) / [Style guide](../README.md) / [Testing guide](README.md) / Testing overview

<!-- Document title (editable) -->

# Testing overview

<!-- Generated TOC - DO NOT EDIT -->

<details open>
<summary><strong>In this doc</strong></summary>

- [What to test](#what-to-test)
- [Testing forms](#testing-forms)
- [What not to test](#what-not-to-test)
- [Excluding stories from tests](#excluding-stories-from-tests)
    - [Skipping only the aXe check](#skipping-only-the-axe-check)

</details>

<!-- Document content (editable) -->

Tests should be short, flat, and easy to read. When you look at a test, you should understand what it does right away. If a test feels complex, simplify it. Test behavior that users care about, not internal details.

> "Design your test for system 1 — when looking at test code it should _feel_ as easy as modifying an HTML document."
> — [JavaScript testing best practices](https://github.com/goldbergyoni/javascript-testing-best-practices#%EF%B8%8F-0-the-golden-rule-design-for-lean-testing)

## What to test

Test things that users and developers depend on:

- All public properties and their defaults
- All attributes, especially reflected ones
- All slots and slotted content
- All custom events
- All user interactions (click, keyboard)
- All accessibility features (ARIA roles, labels, properties, states)
- All variants and states
- Error handling and edge cases
- Dev mode warnings for invalid usage

## Testing forms

- **Component tests** cover value, validity, reset, disabled behavior, state restoration, and events. Keep them beside the component, even when they use `<form>` or `FormData`.
- **Integration tests** cover controls working together. The shared [Forms integration suite](../../../gen2/packages/swc/patterns/forms/test/forms.test.ts) checks combined submission, native and custom validation, reset, disabled groups, fields associated from outside the form, draft submitters that bypass native validation, and buttonless submission with multiple Text fields.

When adding a form component:

1. Add it to the shared [Forms playground](../../../gen2/packages/swc/patterns/forms/test/forms-playground.test.ts) so contributors can manually exercise it alongside other controls.
2. Test its own behavior locally and add it to relevant shared scenarios without duplicating local checks.
3. Add a focused scenario for new interactions between controls. Preserve specific assertions when moving tests.

Keep test fixtures independent of the pattern's example and its handlers. Native placeholders do not prove that future custom components work. Reuse existing DOM helpers and keep form operations and assertions visible.

In development Storybook, open **Patterns > Forms** for the manual **Playground** and automated **Tests**. Both are excluded from production builds.

Run the suite directly, or through `yarn test:gen2`:

```bash
yarn workspace @adobe/spectrum-wc exec vitest run patterns/forms/test/forms.test.ts --project storybook
```

Cover browser-enforced submission blocking without `novalidate` and application-controlled errors with it. With `novalidate`, submit events still fire, but `form.checkValidity()` must reflect every control.

Use [Playwright for trusted keyboard input](02_storybook-testing.md#native-dismissal-and-trusted-input); Storybook keyboard events are simulated. The shared [Forms keyboard tests](../../../gen2/packages/swc/patterns/forms/test/forms.a11y.spec.ts) verify buttonless submission with real browser input using independent fixtures:

```bash
yarn workspace @adobe/spectrum-wc exec playwright test patterns/forms/test/forms.a11y.spec.ts
```

## What not to test

- Internal implementation details (private methods, internal state)
- CSS class names or shadow DOM structure (use VRT instead)
- Framework internals (Lit rendering, Storybook internals)
- Third-party library behavior
- Every possible prop combination (test meaningful ones)

## Excluding stories from tests

The `'!test'` tag excludes a story from all three automated test runners at once:

- **Vitest play functions** — the story's `play` function is not executed
- **aXe WCAG compliance** (addon-a11y in Vitest, `yarn workspace @adobe/spectrum-wc test`) — axe does not analyze the story
- **Visual regression tests** — the story is not captured in VRT snapshots

Don't use `'!test'` to get around an axe finding. When axe gives a false positive for a story, exclude only the elements it misreads, and say why in `reasons`. A story that skips an axe check without a reason fails:

```typescript
export const NameSourcePrecedence: Story = {
  parameters: {
    a11y: {
      context: { exclude: ['#labelling-mixin-labelledby-host'] },
      reasons: {
        exclude:
          'axe-core cannot read the ariaLabelledByElements reflection that accessible-labelledby uses.',
      },
    },
  },
};
```

Turn one rule off for the whole story (`config: { rules: [{ id: 'color-contrast', enabled: false }] }`, with `reasons['color-contrast']`) only when it misreads the whole story. The axe scan runs after the story's play function, so a play function that opens an overlay or an invalid state gets that state scanned.

**Appropriate uses of `'!test'`:**

- A story is a pure animation or motion demo with no stable DOM state to assert against
- A story depends on a Storybook toolbar or global that the test runners don't set

**Inappropriate uses:**

- An axe rule gives a false positive — skip the rule with a reason instead
- The story is complex or hard to test — simplify or split it instead
- The story has a real accessibility issue — fix the issue rather than excluding the story
- The story simply lacks a `play` function — omitting `play` is fine; adding `!test` creates a gap in aXe and VRT coverage too

Every `'!test'` story is a blind spot across all three test layers. Add a `// test-exempt: <reason>` comment when you apply the tag (`swc/test-tag-requires-reason` enforces it).

### Skipping only the aXe check

axe fails a story on any WCAG 2.0, 2.1, or 2.2 A or AA violation (`parameters.a11y.test: 'error'` in `.storybook/preview.ts`). To keep a story's `play` function and VRT coverage but stop axe from failing it, set `a11y: { test: 'todo' }` in that story's `parameters`, with a one-line reason. Violations then show as warnings in the Accessibility panel and the Vitest output. Use it for deliberate negative fixtures (for example a story that omits an accessible name to test the dev-mode warning) and for elements rendered outside the context axe requires. To skip specific nodes instead of the whole story, use `a11y: { context: { exclude: ['#selector'] } }` with `reasons: { exclude: '…' }`; it skips those nodes for every rule.

The `'!dev'` tag is separate: it removes a story from the development Storybook sidebar without affecting any test runner.
