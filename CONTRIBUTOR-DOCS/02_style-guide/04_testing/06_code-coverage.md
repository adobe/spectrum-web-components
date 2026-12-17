<!-- Generated breadcrumbs - DO NOT EDIT -->

[CONTRIBUTOR-DOCS](../../README.md) / [Style guide](../README.md) / [Testing guide](README.md) / Code coverage

<!-- Document title (editable) -->

# Code coverage

<!-- Generated TOC - DO NOT EDIT -->

<details open>
<summary><strong>In this doc</strong></summary>

- [Coverage thresholds](#coverage-thresholds)
- [Checking coverage](#checking-coverage)

</details>

<!-- Document content (editable) -->

Coverage is collected by the Storybook Vitest project using the V8 provider, in Chromium, on every gen2 CI pipeline. It covers swc components and patterns, and core components, controllers, directives, element, mixins, and utils. Stories, tests, demo hosts in `stories/`, and type declarations are excluded, and so are the pure kernels and reducers that `yarn test:formal` checks in Node (see `gen2/formal/README.md`).

## Coverage thresholds

Thresholds live in `gen2/packages/swc/coverage-thresholds.json`. `vitest.config.js` reads the `globs` thresholds, and `gen2/packages/swc/scripts/check-coverage.mjs` reads the whole file after the run.

| Path pattern | Lines | Functions | Statements | Branches |
| --- | --- | --- | --- | --- |
| `components/**/*.{ts,js}` | 98 | 97 | 98 | 90 |
| `patterns/**/*.{ts,js}` | 94 | 97 | 94 | 83 |
| `../core/components/**/*.{ts,js}` | 95 | 95 | 95 | 85 |
| `../core/controllers/**/*.{ts,js}` | 90 | 95 | 90 | 81 |
| `../core/directives/**/*.{ts,js}` | 97 | 97 | 97 | 97 |
| `../core/element/*.{ts,js}` | 95 | 97 | 95 | 92 |
| `../core/mixins/*.{ts,js}` | 91 | 94 | 91 | 83 |
| `../core/utils/*.{ts,js}` | 89 | 93 | 89 | 83 |

Each threshold is the measured coverage minus two units of the area (two statements, branches, and so on), at least half a point and at most three points, rounded down. Code that only runs on some timings (for example a fallback timer that fires only when `transitionend` doesn't) moves coverage between runs by a unit or two, and in a small area one unit is more than a point.

`gen2/packages/swc/scripts/check-coverage.mjs` adds four checks that Vitest doesn't make:

- **Every glob matches a file.** Vitest passes a threshold whose glob matches nothing; the script fails it.
- **Every source file is measured.** A source file on disk that a threshold glob matches must be in the coverage summary. A file that no test loads isn't, so it would skip the per-file minimum. `perFile.below` can list it, with a reason.
- **Per-file minimum.** Every source file with statements needs at least 80% statements and 60% branches, so a new file without tests fails even when the area's total stays above its threshold. `perFile.below` lists the existing files below the minimum, each with a reason. The list can only shrink: an entry fails once its file passes.
- **Ratchet.** When an area's coverage supports a threshold 2 or more points above the committed one, the check fails and asks you to commit the higher threshold.

After coverage improves, run `node scripts/check-coverage.mjs --update` in `gen2/packages/swc` and commit `coverage-thresholds.json`.

## Checking coverage

```bash
yarn workspace @adobe/spectrum-wc test:coverage
```

This runs the Storybook tests with coverage, then `gen2/packages/swc/scripts/check-coverage.mjs`. Options after the script name go to Vitest, for example `--maxWorkers=3`. Review the HTML report in `gen2/packages/swc/coverage/`. If a threshold or the per-file minimum fails, add tests for the gap before merging.

Coverage doesn't include the Node `core-unit` tests (`yarn workspace @adobe/spectrum-wc test:unit`). Their strength is measured by mutation testing instead; see [Running tests](08_running-tests..md).
