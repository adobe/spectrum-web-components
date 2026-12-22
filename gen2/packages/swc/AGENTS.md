# swc

`@adobe/spectrum-wc` — the rendering layer. Extends abstract base classes from `@adobe/spectrum-wc-core` and adds `render()`, CSS, element registration, Storybook stories, and tests.

## Structure

```text
swc/
├── components/        # One folder per component
│   ├── badge.ts       # Barrel: class and type re-exports; does not register the element
│   └── badge/
│       ├── Badge.ts       # Concrete class — extends core base, adds render() and CSS
│       ├── badge.css      # Component styles (token-based)
│       ├── badge.mdx      # Per-unit docs page
│       ├── swc-badge.ts   # Registers <swc-badge> and its dependencies
│       ├── stories/
│       └── test/
├── patterns/          # Composed patterns (forms, ai-toolkit)
├── registry/          # Scoped registry entry point
├── stylesheets/       # Design tokens, typography, global element CSS (generated files: don't edit by hand)
├── utils/             # test-setup.ts (Vitest setup); shared helpers such as uniqueId() live in core/utils
└── .storybook/        # Storybook config, decorators, blocks, guides
```

Use [Badge](./components/badge/) as the reference implementation.

The package uses wildcard subpath exports for class barrels, direct class files (for subclassing), and `swc-*.js` registration modules. Every import path ends in `.js`: use `@adobe/spectrum-wc/components/badge.js` for the barrel and `@adobe/spectrum-wc/components/badge/swc-badge.js` to register the element. Barrels are sibling `<name>.ts` files, not `<name>/index.ts`. The export map blocks CSS modules (`*.css.js`). Internal helper modules, such as `card/card-template.js`, may still resolve through these wildcards, but they are not supported import paths. The package root has no export.

## Element registration

The concrete class declares `static tagName`. If it renders other SWC elements in its shadow root or needs child elements to work, it lists their classes in `static dependencies`. `swc-<tag>.ts` registers the class and its dependencies with `Component.define()`. Component modules never import another component's `swc-*.js` file; ESLint reports it. See [Element registration](../../../CONTRIBUTOR-DOCS/02_style-guide/02_typescript/01_file-organization.md#element-registration).

## Component CSS

Run `yarn lint:styles` after editing component, pattern, or `_lit-styles` CSS. `yarn format:styles` fixes some rules automatically, and `yarn tokens:fix` updates renamed and deleted tokens. For each remaining `swc/*` error, apply the fix the message describes, using the guidance it links to. If it's an intentional exception, disable the rule for that line with a reason, and mention it to the user. See [Stylelint rules for gen2 CSS](../../../CONTRIBUTOR-DOCS/02_style-guide/03_linting-tools.md#stylelint-rules-for-gen2-css).

## Storybook

Storybook 11 runs from this package; run its CLI here.

- Before you change a component or story, look up the components you could reuse with the `component-docs` skill.
- Write stories with the `stories-format` skill, and test the ones a change affects with the `test-stories` skill.
- After a change people can see, tell the user they can check it in Storybook with the `ui-review` skill.

## Placement

Shared logic, validation, lifecycle, types, const arrays, and `abstract` classes go in core. The [`gen2-placement`](../../../.ai/rules/gen2-placement.md) rule has the full list.

## Where to look next

- [`../core/AGENTS.md`](../core/AGENTS.md) — base classes and types
- [`../../AGENTS.md`](../../AGENTS.md) — gen2 overview
