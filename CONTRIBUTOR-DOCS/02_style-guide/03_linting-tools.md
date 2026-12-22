<!-- Generated breadcrumbs - DO NOT EDIT -->

[CONTRIBUTOR-DOCS](../README.md) / [Style guide](README.md) / Linting tools

<!-- Document title (editable) -->

# Linting tools

<!-- Generated TOC - DO NOT EDIT -->

<details open>
<summary><strong>In this doc</strong></summary>

- [Overview](#overview)
- [Tools and configuration](#tools-and-configuration)
    - [Tooling inventory](#tooling-inventory)
    - [ESLint plugins](#eslint-plugins)
    - [Stylelint plugins](#stylelint-plugins)
- [Running linters](#running-linters)
    - [Available commands](#available-commands)
    - [From the command line](#from-the-command-line)
    - [Linting a specific directory](#linting-a-specific-directory)
    - [Custom property exposure report](#custom-property-exposure-report)
    - [Pre-commit hooks](#pre-commit-hooks)
- [IDE setup](#ide-setup)
    - [VS Code / Cursor](#vs-code--cursor)
    - [Troubleshooting IDE issues](#troubleshooting-ide-issues)
- [Generation-specific notes](#generation-specific-notes)
    - [gen2](#gen2)
    - [1st-gen](#1st-gen)
- [Common rules and conventions](#common-rules-and-conventions)
    - [Copyright headers](#copyright-headers)
    - [Import sorting](#import-sorting)
    - [CSS property ordering](#css-property-ordering)
    - [Design tokens (gen2 only)](#design-tokens-gen2-only)
    - [Stylelint rules for gen2 CSS](#stylelint-rules-for-gen2-css)
    - [Accessibility (lit-a11y)](#accessibility-lit-a11y)
- [Disabling rules](#disabling-rules)
    - [ESLint](#eslint)
    - [Stylelint](#stylelint)
    - [Suppressions baseline](#suppressions-baseline)
    - [When to disable rules](#when-to-disable-rules)
- [Performance tips](#performance-tips)
- [Version policy](#version-policy)

</details>

<!-- Document content (editable) -->

This guide covers the linting tools used in the repository and how to work with them as a contributor.

## Overview

All linting is centralized at the repo root with a single configuration for each tool:

- **ESLint** — JavaScript/TypeScript linting with flat config (`eslint.config.js`)
- **Stylelint** — CSS linting (`stylelint.config.js`)
- **Prettier** — Code formatting (`.prettierrc.yaml`)

Pre-commit hooks via `lint-staged` run linting and formatting on staged files automatically.

## Tools and configuration

### Tooling inventory

| Tool      | Config location       | Notes                              |
| --------- | --------------------- | ---------------------------------- |
| ESLint    | `eslint.config.js`    | Flat config at root                |
| Stylelint | `stylelint.config.js` | With custom `swc/header` plugin    |
| Prettier  | `.prettierrc.yaml`    | Separate formatter (not in ESLint) |
| lit-analyzer | `ts-lit-plugin` entry in `gen2/tsconfig.json`, run by `scripts/lint-lit.js` | Lit template bindings in gen2 core and swc |

### ESLint plugins

| Plugin                             | Purpose                         |
| ---------------------------------- | ------------------------------- |
| `@typescript-eslint/eslint-plugin` | TypeScript rules                |
| `eslint-plugin-lit`                | Lit-specific linting            |
| `eslint-plugin-lit-a11y`           | Accessibility for Lit templates |
| `eslint-plugin-wc`                 | Web Component best practices    |
| `eslint-plugin-jsdoc`              | JSDoc consistency               |
| `eslint-plugin-import`             | Import validation               |
| `eslint-plugin-simple-import-sort` | Import sorting                  |
| `eslint-plugin-mdx`                | Markdown and MDX linting        |
| `eslint-plugin-jsonc`              | JSON file linting               |
| `eslint-plugin-notice`             | Header comment enforcement      |
| `eslint-plugin-storybook`          | Storybook best practices        |

The local `@spectrum-web-components/eslint-plugin` also provides `swc/no-duplicate-cssprop`. This rule warns when a CSS custom property, CSS part, slot, or CSS state appears more than once within a JSDoc block or across leading JSDoc blocks on the same class. It recognizes the aliases `@cssprop`/`@cssproperty`, `@csspart`/`@part`, and `@cssstate`/`@cssState`, as well as named and default `@slot` tags. Each category has its own namespace, and different classes can document the same name independently. Duplicate tags produce duplicate rows in the Custom Elements Manifest and Storybook API tables. Keep one tag per entry and merge any useful description details manually; the rule does not autofix conflicting descriptions. Warnings appear in the IDE through the ESLint extension and in `yarn lint:eslint` output.

The plugin also enforces gen2 architecture, conventions, and test quality. Every rule is an error:

| Rule | What it reports |
| --- | --- |
| `swc/no-restricted-relative-imports` | Relative imports across package boundaries (swc into core, gen2 into gen1) |
| `swc/no-legacy-spectrum-names` | `sp-*` elements and `--spectrum-*`/`--mod-*` properties in gen2 source, strings, and JSDoc |
| `swc/no-direct-dev-warning` | `window.__swc.warn` and `window.__swc.DEBUG` in gen2 source; use `warnIf()`, `validateEnum()`, or `isDebug()` |
| `swc/require-element-example` | A concrete swc element without an `@example` in its class JSDoc |
| `swc/no-story-jsdoc` | JSDoc on an individual story (the meta keeps its JSDoc) |
| `swc/no-external-resources` | Stories and tests that load images, fonts, or scripts from external hosts |
| `swc/play-requires-assertion`, `swc/no-early-return-in-play`, `swc/no-conditional-expect-in-play` | Play functions that can pass without asserting (a call to a helper in the same file that asserts counts) |
| `swc/no-test-sleep` | Real-time sleeps (`setTimeout` promises, `wait(n)`) in gen2 tests |
| `swc/test-tag-requires-reason` | A `'!test'` tag without a `// test-exempt: <reason>` comment |
| `swc/chromatic-only-in-vrt` | `parameters.chromatic` outside `*.vrt.ts` files |
| `swc/require-disable-description` | An `eslint-disable` comment without a `-- <reason>` |

`eslint.config.js` also bans imports that break the dependency direction: core and icons never import swc, core source never imports rendering APIs from `lit` or registers elements (except `core/directives/` and the registration code in `core/element/`), and no gen2 package imports `@spectrum-web-components/*`. These rules apply to gen2 files only.

The rule uses the same `comment-parser` version as the Custom Elements Manifest analyzer to handle type annotations and optional names consistently. Like the analyzer, it ignores any JSDoc block containing `@typedef`.

The local plugin keeps rule implementations in `linters/eslint-plugin/rules/`, supporting utilities in `utils/`, and tests in `test/`. Its `index.js` only registers the rules. Add new rules and their tests to the corresponding folders.

Run the custom rule tests with `yarn test:linters` or `yarn workspace @spectrum-web-components/eslint-plugin test`. They also run through `yarn test` and the Lint CI workflow.

### Stylelint plugins

| Plugin                                             | Purpose                                 |
| -------------------------------------------------- | --------------------------------------- |
| `stylelint-config-standard`                        | Baseline CSS rules                      |
| `stylelint-order`                                  | Logical order property ordering         |
| `stylelint-declaration-strict-value`               | Design token enforcement (gen2 only) |
| `@spectrum-web-components/stylelint-header-plugin` | Custom header comment rule              |
| `linters/stylelint-swc-component-plugin.js`        | gen2 style guide rules (see below)      |

## Running linters

### Available commands

| Command                | Description                               |
| ---------------------- | ----------------------------------------- |
| `yarn lint`            | Check all (ESLint, Stylelint, Prettier)   |
| `yarn lint:1st-gen`    | Check all on 1st-gen only                 |
| `yarn lint:gen2`    | Check all on gen2 only                 |
| `yarn lint:eslint`     | Check JavaScript/TypeScript only          |
| `yarn lint:styles`     | Check CSS only                            |
| `yarn lint:prettier`   | Check formatting only                     |
| `yarn lint:lit`        | Check gen2 Lit templates with lit-analyzer |
| `yarn format`          | Fix all (ESLint, Stylelint, Prettier)     |
| `yarn format:eslint`   | Fix JavaScript/TypeScript only            |
| `yarn format:styles`   | Fix CSS only                              |
| `yarn format:prettier` | Fix formatting only                       |

### From the command line

```bash
# Check all files (runs sequentially)
yarn lint

# Fix all files (runs sequentially)
yarn format

# Check specific tool only
yarn lint:eslint
yarn lint:styles
yarn lint:prettier

# Fix with specific tool only
yarn format:eslint
yarn format:styles
yarn format:prettier
```

### Linting a specific directory

Set the `LINT_PATH` environment variable to limit lint or format to a single directory. Omit it to run over the whole repo.

```bash
# Lint one package or directory
LINT_PATH=1st-gen/packages/checkbox yarn lint
LINT_PATH=gen2/packages/swc yarn lint

# Format one package or directory
LINT_PATH=1st-gen/packages/checkbox yarn format

# Same for individual tools
LINT_PATH=1st-gen/packages/checkbox yarn lint:eslint
LINT_PATH=1st-gen/packages/checkbox yarn lint:styles
LINT_PATH=1st-gen/packages/checkbox yarn format:styles
```

`LINT_PATH` is a directory path only (e.g. a package folder). All three tools (ESLint, Stylelint, Prettier) use that path when set.

For generation-wide linting without a path, you can also use:

- `yarn lint:1st-gen` — Runs all linters on `1st-gen` only
- `yarn lint:gen2` — Runs all linters on `gen2` only

### Custom property exposure report

Some custom property guidance needs judgment, so Stylelint doesn't enforce it. For review, `yarn css:exposure gen2/packages/swc/components/[component]` flags items worth a second look, such as an exposed property the component never changes or one only set on internal elements, then lists each exposed and private custom property with where it's set and read. Add `--summary` to print only the flags. A flag is a prompt to check the [custom properties guide](01_css/02_custom-properties.md), not an error.

### Pre-commit hooks

Linting runs automatically on staged files when you commit via `lint-staged`. The pre-commit hook runs:

- **CSS files**: Stylelint with autofix, then Prettier
- **TypeScript and JavaScript files** (including `.tsx`): ESLint with autofix, then Prettier
- **Other files**: Prettier only

If the pre-commit hook fails, fix the reported issues and commit again.

`yarn lint:lit` checks all of gen2, because a template can break when another element's API changes. It takes a few seconds, so it runs before a push (when gen2 core or swc TypeScript changed) and in CI, not at commit.

## IDE setup

### VS Code / Cursor

Install these extensions:

- **ESLint** (`dbaeumer.vscode-eslint`)
- **Stylelint** (`stylelint.vscode-stylelint`)
- **Prettier** (`esbenp.prettier-vscode`)

The workspace settings in `.vscode/settings.json` are configured to:

- Use Prettier as the default formatter
- Run ESLint and Stylelint on save
- Apply autofixes on save

### Troubleshooting IDE issues

If linting isn't working in your IDE:

1. **Reload the window** — `Cmd+Shift+P` → "Developer: Reload Window"
2. **Check Output panel** — Select "ESLint" or "Stylelint" from the dropdown to see errors
3. **Verify extensions are enabled** — Check the Extensions panel for any disabled extensions

## Generation-specific notes

### gen2

- Uses root `eslint.config.js` with gen2 specific overrides
- Import sorting via `simple-import-sort` with custom groups
- Accessibility linting via `eslint-plugin-lit-a11y` with targeted allow-lists
- Stylelint enforces design tokens via `stylelint-declaration-strict-value`
- `yarn type-check:gen2` covers every tracked gen2 TypeScript file: the core, icons, and swc packages, plus `core/tsconfig.test.json` (core tests, stories, and demo hosts), `icons/tsconfig.test.json`, `swc/tsconfig.src.json`, `swc/.storybook/tsconfig.json`, and `tools/tsconfig.json`. `yarn validate:tsc-coverage` fails when a tracked file is in none of them. Core and swc compile with `exactOptionalPropertyTypes` (an optional property that may be set to `undefined` declares `| undefined`). Core source and swc source (`tsconfig.src.json`) also use `noUncheckedIndexedAccess` and `noPropertyAccessFromIndexSignature`; tests and stories don't yet
- Type-aware typescript-eslint rules run on `gen2/packages/{core,swc}`: each file is linted with the program from `yarn type-check:gen2` that checks it. `await-thenable`, `no-misused-promises`, `no-unnecessary-type-assertion`, `switch-exhaustiveness-check`, and `ban-ts-comment` (a `@ts-expect-error` needs a description; `@ts-ignore` is banned) apply to source, tests, and stories, but not to `swc/.storybook/**`; `no-floating-promises` applies to source only, because Storybook's `expect` matchers are typed as promises. Mark an intentional fire-and-forget call with `void`. `no-unnecessary-condition` is off: most of its findings are guards for DOM and global types that are wrong before an element connects
- `yarn lint:lit` (`scripts/lint-lit.js`) runs lit-analyzer in strict mode on gen2 core and swc, with the rules in the `ts-lit-plugin` entry of `gen2/tsconfig.json`. Unknown tags, attributes, properties, and slots, and binding values of the wrong type, are errors. The wrapper teaches lit-analyzer 2.0.3 Lit 3's `nothing` and newer HTML data. It knows elements from `HTMLElementTagNameMap` and `@property` decorators, so a demo host declares its properties with `@property`, not `static properties`. To skip one template node on purpose, such as a test that passes an invalid value, put `<!-- @ts-ignore: <reason> -->` before it, without a backtick in the reason

### 1st-gen

- Uses root `eslint.config.js` with 1st-gen specific overrides for legacy patterns
- Import sorting via `simple-import-sort` (migrated from `sort-imports`)
- Accessibility linting via `eslint-plugin-lit-a11y` with allow-list for click events on specific components
- Stylelint uses root config (no token enforcement)

## Common rules and conventions

### Copyright headers

All source files must include the Adobe copyright header. This is enforced by:

- **ESLint** — `eslint-plugin-notice` for `.ts`, `.js` files
- **Stylelint** — Custom `swc/header` plugin for `.css` files

The header is automatically added when you run `yarn format`.

### Import sorting

Imports are automatically sorted by `eslint-plugin-simple-import-sort`. Run `yarn format:eslint` to sort imports.

Import groups are ordered as:

1. Side-effect imports (e.g., `import './styles.css'`)
2. External packages (e.g., `import { html } from 'lit'`)
3. Internal packages (e.g., `import { Button } from '@spectrum-web-components/button'`)
4. Relative imports (e.g., `import { helper } from './utils.js'`)

### CSS property ordering

CSS properties are sorted in a custom logical order by `stylelint-order`, defined in [`stylelint-property-order.js`](../../linters/stylelint-property-order.js). Run `yarn format:styles` to sort properties.

### Design tokens (gen2 only)

In gen2 CSS files, use design tokens (CSS custom properties) instead of hardcoded values for:

- `color`, `background-color`, `border-color`
- `fill`, `stroke`
- `font-family`, `font-size`, `font-weight`, `line-height`

This is enforced as an error by `stylelint-declaration-strict-value`.

### Stylelint rules for gen2 CSS

[`stylelint-swc-component-plugin.js`](../../linters/stylelint-swc-component-plugin.js) checks the parts of the [CSS style guide](01_css/README.md) that can be verified mechanically. The rules apply to component, pattern, and `_lit-styles` stylesheets, and all report errors. Each message links to the guidance it enforces.

| Rule | Checks |
| --- | --- |
| `swc/valid-token` | `token()` names exist; names the replacement for renamed tokens |
| `swc/no-spectrum-css-artifacts` | No `--mod-*`, `--spectrum-*`, `--highcontrast-*`, or `.spectrum-*` |
| `swc/no-private-property-on-host` | `--_swc-*` properties aren't declared on `:host` |
| `swc/component-rule-order` | `:host` first, the `*` reset next, forced colors last |
| `swc/section-banner` | Section banners use the single-line or multi-line form |
| `swc/no-slot-styles` | No rule styles a `slot` element |
| `swc/no-size-suffixed-property` | No size-specific custom property names |
| `swc/no-focus-outline-removal` | No `outline: none` on `:focus` |
| `swc/important-only-on-slotted` | `!important` only in `::slotted()` resets, and for `display: none` in `:host([hidden])` |
| `swc/reduced-motion` | Every element with movement or a repeating animation is stopped in the reduced-motion block, which uses `transition-duration: 0ms` |
| `swc/no-condition-after-host` | Conditions go inside `:host()`, not after it |
| `swc/no-nested-host-pseudo` | No `&:pseudo` nested directly in a `:host()` rule |
| `swc/slotted-box-sizing` | Sized `::slotted()` rules set `box-sizing` |
| `swc/compound-class-where` | Chained classes on one element use `:where()` |
| `swc/size-variant-sets-custom-properties` | `:host([size])` and `:host([variant])` rules set custom properties, not visual properties |
| `swc/exposed-property-on-host` | A component's own exposed properties are set from `:host()`, not on internal elements, so consumer overrides win |
| `swc/no-single-use-private-property` | No private property that only passes along one value read once, outside `calc()` |
| `swc/host-hidden` | A stylesheet whose `:host` sets `display` also has `:host([hidden]) { display: none; }` after the `*` reset, outside any at-rule, and no `:host(...)` rule beats it. Also applies to the icons package |
| `swc/no-invalid-attribute-selector` | No `[.class]` or `[#id]` attribute selectors, which never match. Also applies to the icons package |

`yarn format:styles` and the pre-commit hook fix four of these automatically: `swc/host-hidden` adds the missing `:host([hidden])` rule, `swc/reduced-motion` replaces `transition: none` with `transition-duration: 0ms`, `swc/compound-class-where` wraps extra classes in `:where()`, and `swc/section-banner` rewrites a malformed banner as a single-line banner. A banner label's case still needs a person, since a fixer can't tell an acronym from an ALL CAPS label. `yarn tokens:fix` updates renamed and deleted tokens for `swc/valid-token`. The other rules need a manual fix; each message says what to change.

The plugin also disallows `cursor: pointer`. When a rule flags a deliberate exception, disable it for those lines with a reason, as described in [Disabling rules](#stylelint).

The gen2 config also requires the `--swc-*` and `--_swc-*` custom property prefix, `swc-` keyframe names, and `.swc-Name`, `.swc-Name-part`, `.swc-Name--modifier`, `is-*`, and `has-*` class names. It reports disable comments without a `-- reason`, disables that aren't needed, and disables for rules that don't apply to the file.

### Accessibility (lit-a11y)

The `eslint-plugin-lit-a11y` plugin enforces accessibility best practices in Lit templates. Some rules have allow-lists for components that handle accessibility internally.

#### Click events allow-list

The `lit-a11y/click-events-have-key-events` rule requires keyboard event handlers alongside click handlers. The following components are exempt because they handle keyboard events internally:

| Component          | Reason                                      |
| ------------------ | ------------------------------------------- |
| `sp-button`        | Built-in keyboard support                   |
| `sp-action-button` | Built-in keyboard support                   |
| `sp-checkbox`      | Built-in keyboard support                   |
| `sp-radio`         | Built-in keyboard support                   |
| `sp-switch`        | Built-in keyboard support                   |
| `sp-menu-item`     | Built-in keyboard support                   |
| `sp-clear-button`  | Built-in keyboard support                   |
| `sp-underlay`      | Overlay dismiss handling                    |

If you need to add a component to this list, update the `clickEventsAllowList` in `eslint.config.js`.

#### Rules disabled in tests and stories

The following lit-a11y rules are disabled in test and story files:

- `lit-a11y/no-autofocus` — Tests may need to set autofocus for testing
- `lit-a11y/tabindex-no-positive` — Tests may need positive tabindex for testing

## Disabling rules

### ESLint

```typescript
// Disable for a single line
// eslint-disable-next-line rule-name
const x = something();

// Disable for a block
/* eslint-disable rule-name */
// ... code ...
/* eslint-enable rule-name */
```

### Stylelint

```css
/* stylelint-disable rule-name */
.selector {
    /* ... */
}
/* stylelint-enable rule-name */

/* Disable for a single declaration */
.selector {
    property: value; /* stylelint-disable-line rule-name */
}
```

### Suppressions baseline

Violations that predate a rule are frozen in `eslint-suppressions.json` at the repository root. ESLint applies it automatically. The file can only shrink: when you fix a suppressed violation, run `npx eslint <paths> --prune-suppressions` and commit the file, because a stale entry fails the lint. Never add entries for new code.

### When to disable rules

- **Prefer fixing the issue** over disabling the rule
- **Add a reason** after `--` (`// eslint-disable-next-line rule-name -- why`); ESLint and Stylelint report disables without one, and unused disables
- **Use the most specific disable** (single line > block > file)
- **Re-enable rules** as soon as possible

## Performance tips

- All lint commands use `--cache` by default for faster subsequent runs
- Use `LINT_PATH=path/to/package yarn lint` to lint only the directory you are changing
- Use specific commands (`yarn lint:eslint`) instead of `yarn lint` during development
- Let `lint-staged` handle pre-commit linting automatically
- Full linting runs in CI as the final gate

## Version policy

All linting packages are pinned to exact versions (no caret ranges) for security and reproducibility. Version updates are audited and tested before merging.

Current versions are listed in the root `package.json` under `devDependencies`.
