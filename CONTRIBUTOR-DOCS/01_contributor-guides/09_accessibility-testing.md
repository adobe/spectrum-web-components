<!-- Generated breadcrumbs - DO NOT EDIT -->

[CONTRIBUTOR-DOCS](../README.md) / [Contributor guides](README.md) / Accessibility testing

<!-- Document title (editable) -->

# Accessibility testing

<!-- Generated TOC - DO NOT EDIT -->

<details open>
<summary><strong>In this doc</strong></summary>

- [About this guide](#about-this-guide)
- [Why manual testing is necessary](#why-manual-testing-is-necessary)
- [Quick start](#quick-start)
- [What we test](#what-we-test)
    - [1. ARIA snapshots](#1-aria-snapshots)
    - [2. aXe-core validation](#2-axe-core-validation)
    - [3. Keyboard contracts](#3-keyboard-contracts)
    - [4. Dynamic children](#4-dynamic-children)
    - [5. Cross-component integration](#5-cross-component-integration)
    - [6. gen1 parity](#6-gen1-parity)
- [Adding tests to a component](#adding-tests-to-a-component)
    - [1st generation components](#1st-generation-components)
    - [gen2 components](#gen2-components)
- [Test helper reference](#test-helper-reference)
    - [`gotoStory(page, storyId, elementSelector)`](#gotostorypage-storyid-elementselector)
    - [`waitForCustomElement(page, tagName)`](#waitforcustomelementpage-tagname)
- [Finding story IDs](#finding-story-ids)
- [Running tests](#running-tests)
    - [From project root](#from-project-root)
    - [From generation directories](#from-generation-directories)
    - [Updating snapshots](#updating-snapshots)
- [Test results](#test-results)
    - [ARIA snapshot files](#aria-snapshot-files)
    - [aXe violations](#axe-violations)
- [Best practices](#best-practices)
    - [Test coverage](#test-coverage)
    - [When tests fail](#when-tests-fail)
    - [Tips](#tips)
- [Configuration](#configuration)
    - [Playwright config](#playwright-config)
    - [Auto-starting Storybook](#auto-starting-storybook)
- [File structure](#file-structure)
- [Manual testing required for PRs](#manual-testing-required-for-prs)
    - [Keyboard testing](#keyboard-testing)
    - [Screen reader testing](#screen-reader-testing)
- [Resources](#resources)
- [Benefits](#benefits)

</details>

<!-- Document content (editable) -->

## About this guide

This guide covers automated accessibility testing for Spectrum Web Components using Playwright. You'll learn how to write, run, and maintain accessibility tests for both 1st-gen and gen2 components.

## Why manual testing is necessary

Automated accessibility testing (ARIA snapshots, aXe-core) catches many issues but **cannot capture everything**. Manual testing is required because:

- **Keyboard behavior** — Focus order, tab stops, arrow-key patterns, and whether focus is visible or trapped must be verified by actually using the keyboard. Tools can detect some keyboard-related rules but not the full interaction flow.
- **Screen reader behavior** — How a component is announced (role, name, state), the order of announcements, and whether state changes are communicated depend on real assistive technology. Automated checks cannot replicate this.
- **Context and UX** — Whether an interaction makes sense for keyboard-only or screen reader users often requires human judgment.

For every PR that affects interactive components, you must perform **manual keyboard and screen reader testing** and document your steps in the [pull request template](https://github.com/adobe/spectrum-web-components/blob/main/.github/PULL_REQUEST_TEMPLATE.md#accessibility-testing-checklist). Reviewers use this to ensure accessibility is validated during the review process.

## Quick start

```bash
# From project root, 1st-gen, or gen2 directory
yarn test:a11y              # Run all tests (both generations)
yarn test:a11y:1st          # Run only 1st generation tests
yarn test:a11y:gen2          # Run only gen2 tests
yarn test:a11y:parity       # Compare gen1 and gen2 behavior
yarn test:a11y:ui           # Interactive UI mode (great for debugging)
```

Tests automatically start the required Storybook instances. ARIA snapshots run in Chromium; keyboard contracts and the integration suite also run in Firefox and WebKit (`--project=gen2`, `gen2-firefox`, or `gen2-webkit` picks one).
`yarn test:a11y:gen2` starts only the gen2 Storybook server.

To run against prebuilt Storybooks, which is faster and what CI does, build them and set `SWC_STORYBOOK_STATIC=1`. Build gen2 with `NODE_ENV=development`: the specs fail when the dev-mode story checks are missing. Set `SWC_GEN2_STORYBOOK_PORT` or `SWC_GEN1_STORYBOOK_PORT` when another checkout already uses port 6006 or 8080:

```bash
NODE_ENV=development SWC_STORYBOOK_MODE=ci-a11y yarn workspace @adobe/spectrum-wc storybook:build
SWC_STORYBOOK_STATIC=1 yarn test:a11y:gen2

# Parity also needs the gen1 Storybook.
yarn workspace @spectrum-web-components/1st-gen build:ts
yarn workspace @spectrum-web-components/1st-gen prestorybook:build
yarn workspace @spectrum-web-components/1st-gen storybook:build
SWC_STORYBOOK_STATIC=1 yarn test:a11y:parity
```

## What we test

Complementary approaches:

### 1. ARIA snapshots

Captures the accessibility tree structure and compares it to a baseline. Detects unintentional changes to:

- ARIA roles
- ARIA attributes
- Text content
- Accessibility tree structure

**Coverage:** ~40% of accessibility issues

### 2. aXe-core validation

Automatically checks ~50+ WCAG 2.0, 2.1, and 2.2 Level A/AA rules:

- Color contrast
- Keyboard navigation
- ARIA validity
- Semantic HTML
- Focus management

**Coverage:** ~50% of accessibility issues

For gen2, addon-a11y scans every story with axe in the Storybook Vitest project (`yarn workspace @adobe/spectrum-wc test`). It scans after the story's play function, so a story whose play function opens a tooltip, a menu, or an invalid state is scanned in that state. Don't use the `'!test'` tag to skip a rule. Turn the rule off for the story (`config.rules`) or exclude the elements it misreads (`context.exclude`), and say why in `reasons`. A story that skips an axe check without a reason fails (`.storybook/helpers/a11y-exceptions.ts`):

```typescript
parameters: {
    a11y: {
        context: { exclude: ['#my-field'] },
        reasons: {
            exclude: 'axe-core cannot read ariaLabelledByElements, so it reports a missing label that browsers resolve.',
        },
    },
},
```

For a rule, key the reason by its ID: `config: { rules: [{ id: 'color-contrast', enabled: false }] }` needs `reasons['color-contrast']`.

### 3. Keyboard contracts

Composite widgets (tabs, radio group, action group, accordion, menu, and anything else built on the focus group controller) have a table-driven keyboard contract in `test/<component>.keyboard.a11y.spec.ts`. Each case mounts fixture markup, optionally changes it after the first render (adds, removes, disables, or hides an item), and presses real keys. After every key it checks the focused element and the committed public state, such as `selected` or `open`, not only events. Every case runs in left-to-right and right-to-left text: write the steps for left-to-right, and the harness swaps `ArrowLeft` and `ArrowRight`.

```typescript
import { describeKeyboardContract } from '@swc-test-helpers/playwright';

describeKeyboardContract({
    component: 'Tabs',
    storyId: 'components-tabs--overview', // a story that defines the elements
    readySelector: 'swc-tabs',
    cases: [
        {
            name: 'arrows wrap and selection follows focus',
            html: `<swc-tabs id="tabs" selected="1">…</swc-tabs>`,
            steps: [
                { press: 'Tab', focus: 't1', state: { tabs: { selected: '1' } } },
                { press: 'ArrowRight', focus: 't2', state: { tabs: { selected: '2' } } },
            ],
        },
    ],
});
```

The harness wraps the fixture in a `#before` and an `#after` button, so `Tab` and `Shift+Tab` have somewhere to go. Mark a case that exposes a known bug with `knownFailure`, naming the bug or the pull request that fixes it; the test then fails when the bug is fixed, so the mark can't go stale.

### 4. Dynamic children

`gen2/packages/swc/test/conformance/dynamic-children.a11y.spec.ts` changes the slotted children of each covered component after the first render and checks the result like a first render: the ARIA snapshot, exactly one roving tab stop, selection, and slot-dependent state. To cover another component, add an entry to its `SUITES` table.

### 5. Cross-component integration

`gen2/packages/swc/test/integration/` holds compositions (`integration.stories.ts`) and specs for behavior that crosses components: a tooltip above a popover, a menu inside a popover, a toolbar of icon-only action buttons with tooltips, the close-path contract that popover, menu, and tooltip share (events in order, placement styles cleared, focus returned), and every element rendered in a scoped custom element registry. The scoped registry spec skips browsers without scoped registries.

### 6. gen1 parity

`gen2/packages/swc/test/parity/` mounts equivalent markup in the gen1 and gen2 Storybooks and compares the ARIA snapshot, the Chromium accessibility tree properties (value ranges, orientation, focusability), and a keyboard trace. Every difference must be listed in `parity.allowlist.json` with both outputs, a reason, and the migration plan (or migration guide) and change ID, such as `B5`, that records it. A failure prints the entry to add. To cover another migrated component, add it to `PARITY` in `parity-cases.ts`.

**Together:** These catch the most common accessibility issues early in development.

## Adding tests to a component

### 1st generation components

Create `<component>.a11y.spec.ts` in your component's `test/` directory:

```typescript
// 1st-gen/packages/badge/test/badge.a11y.spec.ts

import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { gotoStory } from '../../../test/a11y-helpers.js';

test.describe('Badge - ARIA Snapshots', () => {
    test('should have correct accessibility tree', async ({ page }) => {
        const badge = await gotoStory(page, 'badge--default', 'sp-badge');
        await expect(badge).toMatchAriaSnapshot();
    });
});

test.describe('Badge - aXe Validation', () => {
    test('should not have accessibility violations', async ({ page }) => {
        await gotoStory(page, 'badge--default', 'sp-badge');

        const results = await new AxeBuilder({ page })
            .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
            .analyze();

        expect(results.violations).toEqual([]);
    });
});
```

**Key details:**

- Story ID: `'badge--default'` (check Storybook URL at `localhost:8080`)
- Element name: `'sp-badge'` (the custom element tag name)
- Helper import: `'../../../test/a11y-helpers.js'` (1st-gen test helpers)

### gen2 components

Same pattern, different details:

```typescript
// gen2/packages/swc/components/badge/test/badge.a11y.spec.ts

import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { gotoStory } from '@swc-test-helpers/playwright';

test.describe('Badge - ARIA Snapshots', () => {
    test('should have correct accessibility tree', async ({ page }) => {
        const badge = await gotoStory(
            page,
            'components-badge--default', // gen2 story ID format
            'swc-badge' // gen2 element name
        );
        await expect(badge).toMatchAriaSnapshot();
    });
});

test.describe('Badge - aXe Validation', () => {
    test('should not have accessibility violations', async ({ page }) => {
        await gotoStory(page, 'components-badge--default', 'swc-badge');

        const results = await new AxeBuilder({ page })
            .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
            .analyze();

        expect(results.violations).toEqual([]);
    });
});
```

**Key differences:**

- Story ID: `'components-badge--default'` (check Storybook URL at `localhost:6006`)
- Element name: `'swc-badge'` (instead of `sp-badge`)
- Helper import: `'@swc-test-helpers/playwright'` (from shared gen2 test helpers)
- Storybook port: 6006 (vs 8080 for 1st gen) - automatically handled by Playwright

## Test helper reference

Test helpers are available in each generation:

- 1st gen: `1st-gen/test/a11y-helpers.ts`
- gen2: `gen2/test/helpers/playwright/index.ts`, imported as `@swc-test-helpers/playwright`

### `gotoStory(page, storyId, elementSelector)`

Navigate to a Storybook story and wait deterministically for the component to be ready.

**Parameters:**

- `page`: Playwright Page object
- `storyId`: Storybook story ID (from the URL)
- `elementSelector`: CSS selector for the component (usually the custom element name)

**Returns:** Playwright `Locator` for the component

**Example:**

```typescript
// Wait for component to be fully ready
const badge = await gotoStory(page, 'badge--default', 'sp-badge');

// Now safe to test
await expect(badge).toMatchAriaSnapshot();
```

**How it works:**

1. Navigates to story URL
2. Waits for Storybook to render content
3. Waits for element visibility
4. If the element is a custom element, waits for it to be defined in the registry

This eliminates flaky tests caused by testing components before they're ready.

### `waitForCustomElement(page, tagName)`

Wait for a custom element to be defined in the registry.

```typescript
await waitForCustomElement(page, 'sp-badge');
```

## Finding story IDs

Open Storybook and navigate to your component. The story ID is in the URL:

**1st gen** (`localhost:8080`):

```
http://localhost:8080/?path=/story/badge--default
                                     ^^^^^^^^^^^^^
                                     Story ID
```

**gen2** (`localhost:6006`):

```
http://localhost:6006/?path=/story/components-badge--default
                                     ^^^^^^^^^^^^^^^^^^^^^^^^
                                     Story ID
```

## Running tests

### From project root

```bash
yarn test:a11y              # All tests (both generations)
yarn test:a11y:1st          # Only 1st generation
yarn test:a11y:gen2          # Only gen2
yarn test:a11y:ui           # Interactive UI mode
```

### From generation directories

```bash
# From 1st-gen
cd 1st-gen
yarn test:a11y                           # All tests (both generations)
yarn test:a11y badge                     # Specific component
yarn test:a11y:1st                       # Only 1st gen
yarn test:a11y:gen2                       # Only gen2
yarn test:a11y badge --update-snapshots  # Update ARIA baselines
yarn test:a11y:ui                        # UI mode

# From gen2 (new home for shared infrastructure)
cd gen2
yarn test:a11y                           # All tests (both generations)
yarn test:a11y:1st                       # Only 1st gen
yarn test:a11y:gen2                       # Only gen2
yarn test:a11y:ui                        # UI mode
```

### Updating snapshots

When you intentionally change a component's accessibility tree:

```bash
yarn test:a11y <component> --update-snapshots
```

This updates the baseline ARIA snapshots in `<component>.a11y.spec.ts-snapshots/`.

## Test results

### ARIA snapshot files

ARIA snapshots are saved as YAML files in `<test-file>-snapshots/`:

```yaml
# Example: Badge default variant
- text: 'Default'
```

These files are:

- ✅ **Committed to git** - They're the baseline
- ✅ **Updated with** `--update-snapshots`
- ✅ **Compared on every run** - Detect regressions

**When snapshots fail:**

1. Review the diff in the test output
2. If the change is intentional, update snapshots
3. If unexpected, fix the component

### aXe violations

When aXe finds violations, it reports:

- **What's wrong** - Rule that failed
- **Where it is** - Element selector
- **How to fix it** - Link to documentation

**Example:**

```
Expected: []
Received: [
  {
    id: "color-contrast",
    impact: "serious",
    description: "Ensures the contrast between foreground and background colors meets WCAG 2 AA",
    help: "Elements must have sufficient color contrast",
    helpUrl: "https://dequeuniversity.com/rules/axe/4.4/color-contrast",
    nodes: [...]
  }
]
```

## Best practices

### Test coverage

**Do test:**

- Default state
- All semantic variants (positive, negative, info, etc.)
- Size variants (s, m, l, xl)
- Interactive states (disabled, selected, focused)
- With different content (text, icons, numbers)

**Don't need to test:**

- Every color combination
- Every possible prop combination
- Styling details (use visual regression for that)

### When tests fail

**ARIA snapshot failures:**

1. Review the diff - is this intentional?
2. If yes: Update snapshots with `--update-snapshots`
3. If no: Fix the component to restore expected structure

**aXe violations:**

1. Read the violation message and linked docs
2. Fix the component to address the issue
3. Re-run tests to verify

**Test timeout/hanging:**

- Check that Storybook is running
- Verify the story ID is correct
- Ensure the element selector matches

### Tips

- **Start with ARIA snapshots** - They're fast to write and catch structural changes
- **Add aXe tests for critical paths** - Form controls, navigation, overlays
- **Use UI mode for debugging** - `yarn test:a11y:ui` shows live browser
- **Test variants separately** - One test per story keeps failures focused
- **Commit ARIA snapshots** - They're living documentation

## Configuration

### Playwright config

The root config `playwright.a11y.config.ts` defines two projects:

```typescript
projects: [
    {
        name: '1st-gen',
        testMatch: '**/packages/*/test/**/*.a11y.spec.ts',
        use: { baseURL: 'http://localhost:8080' },
    },
    {
        name: 'gen2',
        testMatch: '**/packages/swc/components/*/test/**/*.a11y.spec.ts',
        use: { baseURL: 'http://localhost:6006' },
    },
];
```

This allows both generations to run against their respective Storybook instances.
For gen2-only runs, `playwright.a11y.gen2.config.ts` is used by
`yarn test:a11y:gen2`.

### Auto-starting Storybook

Tests automatically start Storybook when needed:

```typescript
webServer: [
    {
        command: 'cd ../1st-gen && yarn storybook',
        port: 8080,
        reuseExistingServer: !process.env.CI,
    },
    {
        command: 'cd packages/swc && yarn storybook',
        port: 6006,
        reuseExistingServer: !process.env.CI,
    },
];
```

The gen2-only config starts only the gen2 Storybook server:

```typescript
webServer: {
        command: 'cd gen2/packages/swc && SWC_STORYBOOK_MODE=ci-a11y yarn storybook',
    port: 6006,
    reuseExistingServer: !process.env.CI,
};
```

## File structure

```
spectrum-web-components/
├── playwright.a11y.config.ts              # Playwright config (both gens)
├── playwright.a11y.gen2.config.ts       # Playwright config (gen2 only)
├── playwright.a11y.parity.config.ts     # Playwright config (gen1 and gen2 parity)
├── playwright.a11y.shared.config.ts     # Projects and servers the configs share
├── CONTRIBUTOR-DOCS/
│   └── 01_contributor-guides/
│       └── 09_accessibility-testing.md    # This guide
├── 1st-gen/
│   ├── package.json                       # Test scripts (points to root config)
│   ├── test/
│   │   └── a11y-helpers.ts                # 1st gen test helpers
│   └── packages/
│       ├── badge/test/
│       │   ├── badge.a11y.spec.ts         # Tests
│       │   └── badge.a11y.spec.ts-snapshots/  # ARIA baselines
│       └── status-light/test/
│           ├── status-light.a11y.spec.ts
│           └── status-light.a11y.spec.ts-snapshots/
└── gen2/
    ├── package.json                       # Test scripts (points to root config)
    ├── test/helpers/playwright/           # gen2 helpers (@swc-test-helpers/playwright)
    └── packages/swc/
        ├── test/
        │   ├── conformance/               # Dynamic children
        │   ├── integration/               # Cross-component suite and stories
        │   └── parity/                    # gen1 parity cases and allowlist
        └── components/
            ├── badge/test/
            │   ├── badge.a11y.spec.ts
            │   └── badge.a11y.spec.ts-snapshots/
            ├── tabs/test/
            │   └── tabs.keyboard.a11y.spec.ts  # Keyboard contract
            └── status-light/test/
                ├── status-light.a11y.spec.ts
                └── status-light.a11y.spec.ts-snapshots/
```

## Manual testing required for PRs

In addition to automated tests, contributors must complete the **Accessibility testing checklist** in the pull request template and document their **keyboard** and **screen reader** testing steps. The following resources help you perform and document that testing.

### Keyboard testing

When testing with the keyboard, verify and document:

1. **Tab order** — <kbd>Tab</kbd> moves focus into and through the component in a logical order; no focus traps.
2. **Activation** — <kbd>Enter</kbd> and/or <kbd>Space</kbd> activate buttons, links, and controls as expected.
3. **Arrow keys** — For components that use arrow keys (tabs, menus, sliders, listboxes, etc.), <kbd>↑</kbd> <kbd>↓</kbd> <kbd>←</kbd> <kbd>→</kbd> move focus or change value as per the [WAI-ARIA keyboard interface](https://www.w3.org/WAI/ARIA/apg/practices/keyboard-interface/).
4. **Escape** — <kbd>Escape</kbd> dismisses overlays, popovers, or menus when applicable.
5. **Focus visibility** — Focus indicator is clearly visible and not obscured.

**Reference:** [WAI-ARIA Authoring Practices Guide — Keyboard interface](https://www.w3.org/WAI/ARIA/apg/practices/keyboard-interface/) and [APG patterns](https://www.w3.org/WAI/ARIA/apg/patterns/) for component-specific keyboard patterns.

In the PR template, fill in: where you tested (e.g. Storybook URL), what you did (e.g. "Tabbed to the menu, used arrow keys to move between items"), and the expected result.

### Screen reader testing

When testing with a screen reader, verify and document:

1. **Role and name** — The component is announced with the correct role and an understandable name (or label).
2. **State** — States such as expanded/collapsed, selected, checked, and disabled are announced when they change.
3. **Relationships** — Labels, descriptions, and group relationships are announced so the structure is clear.
4. **No clutter** — There are no unnecessary or duplicate announcements.

**Tools:** Test with at least one screen reader, for example:

- **Windows:** [NVDA](https://www.nvaccess.org/) (free) or [JAWS](https://www.freedomscientific.com/products/jaws/)
- **macOS:** VoiceOver (built-in; <kbd>Cmd</kbd>+<kbd>F5</kbd> to toggle)
- **Mobile:** VoiceOver (iOS), TalkBack (Android)

In the PR template, document where you tested, what you did (e.g. "Navigated to the menu with VO and arrow keys, opened it with VO+Space"), and the expected announcements or result.

## Resources

- [Playwright accessibility testing](https://playwright.dev/docs/accessibility-testing)
- [Playwright ARIA snapshots](https://playwright.dev/docs/aria-snapshots)
- [aXe-core rules](https://github.com/dequelabs/axe-core/blob/develop/doc/rule-descriptions.md)
- [WCAG 2.1 quick reference](https://www.w3.org/WAI/WCAG21/quickref/)

## Benefits

**For developers:**

- Catch issues in seconds, not days
- Clear, actionable failure messages
- No manual testing needed for basic checks

**For the project:**

- Scalable to all components
- CI-ready (runs on every PR)
- Complements manual testing
