# swc

`@adobe/spectrum-wc` — the rendering layer. Extends abstract base classes from `@adobe/spectrum-wc-core` and adds `render()`, CSS, element registration, Storybook stories, and tests.

## Structure

```text
swc/
├── components/        # One folder per component
│   └── badge/
│       ├── Badge.ts       # Concrete class — extends core base, adds render() and CSS
│       ├── badge.css      # Component styles (token-based)
│       ├── badge.mdx      # Per-unit docs page
│       ├── index.ts       # Re-exports the class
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

## Element registration

The concrete class declares `static tagName`. If it renders other SWC elements in its shadow root or needs child elements to work, it lists their classes in `static dependencies`. `swc-<tag>.ts` registers the class and its dependencies with `Component.define()`. Component modules never import another component's `swc-*.js` file; ESLint reports it. See [Element registration](../../../CONTRIBUTOR-DOCS/02_style-guide/02_typescript/01_file-organization.md#element-registration).

## Placement

Shared logic, validation, lifecycle, types, const arrays, and `abstract` classes go in core. The [`gen2-placement`](../../../.ai/rules/gen2-placement.md) rule has the full list.

## Where to look next

- [`../core/AGENTS.md`](../core/AGENTS.md) — base classes and types
- [`../../AGENTS.md`](../../AGENTS.md) — gen2 overview
