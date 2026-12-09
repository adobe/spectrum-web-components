<!-- Generated breadcrumbs - DO NOT EDIT -->

[CONTRIBUTOR-DOCS](../../README.md) / [Style guide](../README.md) / [Testing guide](README.md) / Running tests

<!-- Document title (editable) -->

# Running tests

<!-- Generated TOC - DO NOT EDIT -->

<details open>
<summary><strong>In this doc</strong></summary>

- [Troubleshooting](#troubleshooting)
    - [Test times out](#test-times-out)
    - [ARIA snapshot fails](#aria-snapshot-fails)
    - [aXe reports violations](#axe-reports-violations)
    - [Coverage below threshold](#coverage-below-threshold)
    - [A property or model test fails](#a-property-or-model-test-fails)
    - [Warning tests not capturing calls](#warning-tests-not-capturing-calls)

</details>

<!-- Document content (editable) -->

| Purpose | Command | Notes |
| --- | --- | --- |
| Run Storybook tests (headless) | `yarn workspace @adobe/spectrum-wc test` | Runs play function tests with browser |
| Run tests in UI mode | `yarn workspace @adobe/spectrum-wc test:ui` | Interactive Vitest UI for debugging |
| Run tests in visible browser | `yarn workspace @adobe/spectrum-wc test:browser` | Browser window for live debugging |
| Run tests with coverage | `yarn workspace @adobe/spectrum-wc test:coverage` | Generates a V8 coverage report, then checks `coverage-thresholds.json` (see [Code coverage](06_code-coverage.md)) |
| Run the core Node tests | `yarn workspace @adobe/spectrum-wc test:unit` | Property, model, and kernel tests in core `test/unit/` folders, in Node with happy-dom. Prints the fast-check seed; replay a failure with `FC_SEED=<seed>` |
| Run mutation testing | `yarn workspace @adobe/spectrum-wc test:mutation [module...]` | StrykerJS on the core Node tests; fails when a module scores below its `break` in `gen2/packages/swc/scripts/mutation-modules.json`. Writes HTML and JSON reports to `reports/mutation/` in `gen2/packages/swc` |
| Run the exhaustive contrast check | `SWC_EXHAUSTIVE=1 yarn workspace @adobe/spectrum-wc test:unit color-contrast` | All 2^24 sRGB colors, about 5 s |
| Report flaky tests | `yarn report:flakes <junit.xml or folder>... [--budget 0.02]` | Reads JUnit files from repeated runs and lists tests that both passed and failed |
| Run all a11y tests | `yarn test:a11y` | Both 1st-gen and gen2 |
| Run gen2 a11y tests | `yarn test:a11y:gen2` | gen2 only |
| Run a11y tests with UI | `yarn test:a11y:ui` | Interactive Playwright UI |
| Update ARIA snapshots | `yarn test:a11y <component> --update-snapshots` | After intentional a11y tree changes |

## Troubleshooting

### Test times out

- **Storybook not running** — Tests start Storybook automatically, but if it fails to start, check for port conflicts on 6006.
- **Wrong story ID** — Open Storybook and copy the story ID from the URL.
- **Wrong element selector** — Make sure the selector matches the custom element tag (e.g., `swc-badge`, not `sp-badge`).

### ARIA snapshot fails

1. Review the diff in the test output.
2. If the change is intentional, update snapshots with `--update-snapshots`.
3. If unexpected, fix the component.

### aXe reports violations

1. Read the violation message and the linked docs URL.
2. Fix the component to address the issue.
3. Re-run to verify.

### Coverage below threshold

1. Run `yarn workspace @adobe/spectrum-wc test:coverage` to see the report.
2. Look for uncovered lines, functions, or branches.
3. Add test stories that exercise the uncovered code paths.
4. Re-run coverage to confirm.

### A property or model test fails

fast-check prints the shrunk counterexample, the seed, and a replay path. The run's seed is also printed at the start (`[fast-check] core-unit: seed …`). Rerun with that seed to reproduce: `FC_SEED=<seed> yarn workspace @adobe/spectrum-wc test:unit <file>`. If the counterexample is a real bug, fix the code. If it is one of the known bugs the test marks (`it.fails` or a documented precondition), don't widen the exclusion: fix the bug, then remove the marker.

### Warning tests not capturing calls

- Make sure `withWarningSpy` wraps the entire block where you change properties.
- Call `await badge.updateComplete` after setting properties — warnings fire during the update cycle.
- If the warning is only issued once, clear `issuedWarnings` by using a fresh `withWarningSpy` scope.
