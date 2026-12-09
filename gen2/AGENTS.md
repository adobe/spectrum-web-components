# gen2

**This is the future.** gen2 is the desired end state of Spectrum Web Components: cleaner conventions, stricter tooling, and a clear split between behavior (core) and rendering (swc). When gen1 and gen2 differ, follow gen2 conventions.

gen2 is independent of gen1. No gen1 package imports gen2 code, and gen2 doesn't import gen1 code.

## Structure

```text
gen2/
└── packages/
    ├── core/    # @adobe/spectrum-wc-core (internal): base classes, mixins, controllers, utils, directives, types
    ├── swc/     # @adobe/spectrum-wc: concrete components with render(), CSS, registration, stories, tests
    ├── icons/   # @adobe/spectrum-wc-icons: workflow icon SVG templates
    ├── ai/      # Agent skills published to consumers (`ai/skills/*`)
    └── tools/   # Build tooling: token PostCSS plugin, token data, VS Code token extension, global element CSS
```

**Dependency direction: core builds first, swc builds second.** TypeScript project references and the root `yarn build` script enforce this. Core never imports swc or icons, swc never reaches into core by relative path, and no gen2 package imports gen1; ESLint (`no-restricted-imports` and `swc/no-restricted-relative-imports` in `eslint.config.js`) reports each of these.

## Where code goes

Shared behavior, validation, and types go in the core base class. Rendering, CSS, and registration go in swc. The [`gen2-placement`](../.ai/rules/gen2-placement.md) rule has the full list and loads for every file in `core/` and `swc/`.

## Where to look next

- [`packages/core/AGENTS.md`](./packages/core/AGENTS.md): base classes, mixins, controllers, types
- [`packages/swc/AGENTS.md`](./packages/swc/AGENTS.md) — rendering, CSS, stories, tests
- [`formal/README.md`](./formal/README.md) — property tests, Z3 proofs, and the Quint models of the overlay protocols (`yarn test:formal`)
- [`1st-gen/AGENTS.md`](../1st-gen/AGENTS.md) — the generation being replaced
- [Migration workstream docs](../CONTRIBUTOR-DOCS/03_project-planning/02_workstreams/02_gen2-component-migration/README.md)
