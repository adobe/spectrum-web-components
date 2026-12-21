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

1. **Core:** Create `gen2/packages/core/components/<name>/` with `Component.base.ts` and `Component.types.ts`. Core components have no barrel: the SWC class imports each file directly, for example `@adobe/spectrum-wc-core/components/<name>/Component.base.js`.
2. **SWC:** Create `gen2/packages/swc/components/<name>/` with `Component.ts`, `component.css`, `swc-<tag>.ts`, `stories/`, `test/`.
   - `Component.ts`: declares `public static override readonly tagName = 'swc-<tag>'` as its first member. If the component renders other SWC elements in its shadow root or needs child elements to work, it imports their classes and lists them in `static dependencies`.
   - `gen2/packages/swc/components/<name>.ts`: the barrel, next to the folder. Class re-export only (`export * from './<name>/Component.js'`). No registration, no `HTMLElementTagNameMap`.
   - `swc-<tag>.ts`: registration file that declares the `HTMLElementTagNameMap` augmentation and calls `Component.define()`. Use `gen2/packages/swc/components/badge/swc-badge.ts` as the reference.
3. **Check exports.** The SWC wildcard exports already make the side-effect file importable as `@adobe/spectrum-wc/components/<name>/swc-<tag>.js` and the barrel importable as `@adobe/spectrum-wc/components/<name>.js`. The core `./components/*.js` wildcard export already covers every core component file, so neither `package.json` needs a change.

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
| Package not exporting | The SWC `./components/*.js` wildcard export covers `swc-<tag>.js`. Check that the build emits `dist/components/<name>/swc-<tag>.js`. |
| Registration in the barrel | Move it to `swc-<tag>.ts`; the `<name>.ts` barrel should only re-export the class. |
| `define()` throws "must declare its own static tagName" | Add `public static override readonly tagName = 'swc-<tag>'` to the concrete class. Base classes in core don't declare it. |
| ESLint `no-restricted-imports` error on a `swc-*.js` import | Import the class instead and add it to `dependencies`. For a workflow icon, render its `Icon_*` SVG function inside `<swc-icon>` and add `Icon` to `dependencies`. |
| An element in the shadow root doesn't upgrade | Add its class to `dependencies`. |

## Quality gate

- [ ] All files exist, including `swc-<tag>.ts`; `yarn type-check:gen2` and `yarn build:gen2` succeed.
- [ ] `import '@adobe/spectrum-wc/components/<name>/swc-<tag>.js'` registers the element and its dependencies; `import { Class } from '@adobe/spectrum-wc/components/<name>.js'` registers nothing.
- [ ] ESLint passes; component modules don't import any `swc-*.js` file.
