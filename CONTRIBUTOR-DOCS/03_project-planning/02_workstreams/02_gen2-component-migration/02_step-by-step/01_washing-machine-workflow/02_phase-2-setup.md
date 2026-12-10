<!-- Generated breadcrumbs - DO NOT EDIT -->

[CONTRIBUTOR-DOCS](../../../../../README.md) / [Project planning](../../../../README.md) / [Workstreams](../../../README.md) / [gen2 Component Migration](../../README.md) / Step By Step / [Washing machine: migrating an existing 1st-gen component to gen2](README.md) / Phase 2: Setup

<!-- Document title (editable) -->

# Phase 2: Setup

<!-- Generated TOC - DO NOT EDIT -->

<details open>
<summary><strong>In this doc</strong></summary>

- [What to do](#what-to-do)
- [What to check](#what-to-check)
- [Common problems and solutions](#common-problems-and-solutions)
- [Quality gate](#quality-gate)

</details>

<!-- Document content (editable) -->

**Goal:** Create the gen2 file and folder structure: the base class in core and the concrete class in SWC.

## What to do

1. **Core:** Create `gen2/packages/core/components/<name>/` with `Component.base.ts`, `Component.types.ts`, `index.ts`.
2. **SWC:** Create `gen2/packages/swc/components/<name>/` with `Component.ts`, `component.css`, `index.ts`, `swc-<tag>.ts`, `stories/`, `test/`.
   - `Component.ts`: declares `public static override readonly tagName = 'swc-<tag>'` as its first member. If the component renders other SWC elements in its shadow root or needs child elements to work, it imports their classes and lists them in `static dependencies`.
   - `index.ts`: class re-export only (`export * from './Component.js'`). No registration, no `HTMLElementTagNameMap`.
   - `swc-<tag>.ts`: registration file that declares the `HTMLElementTagNameMap` augmentation and calls `Component.define()`. Use `gen2/packages/swc/components/badge/swc-badge.ts` as the reference.
3. **Check exports.** The SWC `package.json` exports `./components/*.js` with a wildcard, so `@adobe/spectrum-wc/components/<name>/swc-<tag>.js` resolves without a new entry; don't add one. Core's `exports` are generated from its folders: after adding a module under `gen2/packages/core/`, run `yarn validate:exports --write` and commit the updated `package.json`. Don't edit core `exports` or add `typesVersions` by hand. SWC imports core through the published package, as `@adobe/spectrum-wc-core/components/<name>` or `@adobe/spectrum-wc-core/components/<name>/index.js`.

See [Element registration](../../../../../02_style-guide/02_typescript/01_file-organization.md#element-registration) for the `tagName` and `dependencies` rules.

See [Step 2](../02_factor-rendering-out-of-1st-gen-component.md) and [Step 3](../03_move-base-class-to-gen2-core.md) for directory layout, code structure, and reference implementations (Badge).

## What to check

- [ ] Core base class extends the right mixins (e.g. `SizedMixin`, `SpectrumElement`).
- [ ] SWC class extends the core base (e.g. `extends BadgeBase`).
- [ ] SWC class declares `tagName`, and `dependencies` lists every SWC element it renders or requires.
- [ ] Imports resolve; build passes with minimal or stub implementation.
- [ ] `yarn validate:exports` and `yarn validate:package-specifiers` pass.

## Common problems and solutions

| Problem | Solution |
| -------- | ---------- |
| Wrong base or mixin | See Badge and [Step 2](../02_factor-rendering-out-of-1st-gen-component.md). |
| CSS not applied | Add `static override get styles()` and import the CSS module. See Badge. |
| Package not exporting | SWC uses wildcard exports. For core, add the new module to the `exports` map in `gen2/packages/core/package.json`. |
| Registration in `index.ts` | Move it to `swc-<tag>.ts`; `index.ts` should only re-export the class. |
| `define()` throws "must declare its own static tagName" | Add `public static override readonly tagName = 'swc-<tag>'` to the concrete class. Base classes in core don't declare it. |
| ESLint `no-restricted-imports` error on a `swc-*.js` import | Import the class instead and add it to `dependencies`. For a workflow icon, render its `Icon_*` SVG function inside `<swc-icon>` and add `Icon` to `dependencies`. |
| An element in the shadow root doesn't upgrade | Add its class to `dependencies`. |

## Quality gate

- [ ] All files exist, including `swc-<tag>.ts`; `yarn type-check:gen2` and `yarn build:gen2` succeed.
- [ ] `import '@adobe/spectrum-wc/components/<name>/swc-<tag>.js'` registers the element and its dependencies; `import { Class } from '@adobe/spectrum-wc/<name>'` registers nothing.
- [ ] ESLint passes; component modules don't import any `swc-*.js` file.
