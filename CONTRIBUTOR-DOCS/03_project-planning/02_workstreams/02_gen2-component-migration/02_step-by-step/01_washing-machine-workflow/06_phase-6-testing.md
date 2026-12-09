<!-- Generated breadcrumbs - DO NOT EDIT -->

[CONTRIBUTOR-DOCS](../../../../../README.md) / [Project planning](../../../../README.md) / [Workstreams](../../../README.md) / [gen2 Component Migration](../../README.md) / Step By Step / [Washing machine: migrating an existing 1st-gen component to gen2](README.md) / Phase 6: Testing

<!-- Document title (editable) -->

# Phase 6: Testing

<!-- Generated TOC - DO NOT EDIT -->

<details open>
<summary><strong>In this doc</strong></summary>

- [What to do](#what-to-do)
- [What to check](#what-to-check)
- [Common problems and solutions](#common-problems-and-solutions)
- [Quality gate](#quality-gate)

</details>

<!-- Document content (editable) -->

**Goal:** Automated tests for behavior and accessibility.

## What to do

1. **Unit tests (Vitest):** Defaults, props, slots, key interactions. Use test helpers (e.g. `fixture`).
2. **A11y tests (Playwright):** Run a11y checks in Storybook; use `gotoStory` and `toMatchAriaSnapshot`.
3. **Storybook play functions:** Add play functions for defaults, variants, keyboard.
4. **Visual regression stories:** Add dedicated `test/vrt/*.vrt.ts` stories for dense visual coverage. See [Visual regression testing](../../../../../02_style-guide/04_testing/04_visual-regresssion-testing.md).
5. **Coverage:** Main props, variants, user actions, visual states, global styles, and public custom properties when applicable.
6. **Dev-warning tests:** For every dev-warning check added in Phase 3/4, add a pair of test cases (fires for the invalid/missing case, silent for the valid case) using `withWarningSpy` from `@swc-test-helpers/dom`. See the **Testing deprecation warnings** pattern in [Debug and validation](../../../../../02_style-guide/02_typescript/17_debug-validation.md#testing-deprecation-warnings), which applies to all warning categories, not just deprecations.

7. **Run the tests:** `yarn test:gen2`. The tests need the Custom Elements Manifest; see the [Verification table in the root `AGENTS.md`](../../../../../../AGENTS.md#verification).
8. **Conformance pass:** as the last step of this phase, run the `conformance` skill on the changed files. It runs the linters and the type-check first, then checks the items that no linter covers.

Follow the two-file layout (`test/<component>.test.ts`, `test/<component>.a11y.spec.ts`). See the [gen2 testing conventions](../../../../../01_contributor-guides/11_gen2_testing.md) and reference implementations in `link/test/`, `checkbox/test/`, `badge/test/`, etc.

## What to check

- [ ] `test/<component>.test.ts` and `test/<component>.a11y.spec.ts` are present and follow the structure described above (test stories under *Component/Tests*, a11y spec with `gotoStory` and `toMatchAriaSnapshot`).
- [ ] `test/vrt/*.vrt.ts` covers the component's important visual matrix without bloating docs stories.
- [ ] Unit tests pass; a11y tests pass.
- [ ] Critical paths (render, props, slots, events) are covered.
- [ ] Tests follow the project [testing conventions](../../../../../01_contributor-guides/11_gen2_testing.md).
- [ ] Every dev-warning check has a fires/does-not-fire test pair via `withWarningSpy`.

## Common problems and solutions

| Problem | Solution |
| -------- | ---------- |
| Async timing | Use `await nextFrame()` or `element.updateComplete` as needed. |
| Shadow DOM | Use `shadowRoot.querySelector` and the test utils the repo provides. |
| A11y rules too strict | Tune rules in the a11y config if needed; do not disable without team agreement. |
| VRT file is too large | Split by concern: permutations, global styles, custom properties. Keep reusable mechanics in `.storybook/helpers`. |
| Native dismissal (Escape, outside/backdrop click) won't fire | `@storybook/test`'s `userEvent` is synthetic (`isTrusted === false`); browser-native `popover`/`<dialog>` light-dismiss ignores it. Test the native path in the Playwright a11y spec (`test/<component>.a11y.spec.ts`) with trusted input, not in a play function (`vitest/browser` throws in the dev Storybook). See [Native dismissal and trusted input](../../../../../02_style-guide/04_testing/02_storybook-testing.md#native-dismissal-and-trusted-input). |

## Quality gate

- [ ] All new tests pass; dedicated VRT stories build; no unnecessary skipped tests; testing style guide followed.
- [ ] Conformance pass done; findings fixed or listed for the PR description.
