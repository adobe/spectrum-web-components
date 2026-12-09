# core

`@adobe/spectrum-wc-core` is the gen2 behavior layer: abstract base classes, mixins, controllers, utilities, directives, and types. Only gen2 uses it. gen1 has its own copies, so a fix here doesn't fix gen1.

Core is internal, not public API. `@adobe/spectrum-wc` and `@adobe/spectrum-wc-icons` consume it, so keep its `exports` correct and complete (they're generated: run `yarn validate:exports --write` after adding a module), but don't document its subpaths for consumers. It may become a first-party package later.

## Structure

```text
core/
├── element/       # SpectrumElement, defineElement, scoped registry helpers, version tracking
├── mixins/        # FieldDescriptionMixin, LabellingMixin, LinearProgressMixin, PendingMixin, SizedMixin
├── controllers/   # One folder per controller (FieldAssociationController, PlacementController, SlotPresenceController, …), plus language-resolution.ts
├── utils/         # Pure helpers: dev validation (validateEnum, warnIf), docsUrl, uniqueId, constructorOf, focus and dismissal helpers, …
├── directives/    # Shared render helpers: pending-spinner, render-field-description, render-label
├── types/         # Shared types, such as FieldStatus and the form-field label values
├── tools/         # Build-time helpers, not built or published (entries.js: build entries and generated exports; icons/: icon generator helpers)
└── components/    # One folder per component
    └── badge/
        ├── Badge.base.ts    # Abstract base class: behavior and validation, no render()
        ├── Badge.types.ts   # Const arrays and TypeScript types
        └── index.ts
```

Use [Badge](./components/badge/) as the reference implementation. Check [gen2 shared resources](../../../CONTRIBUTOR-DOCS/01_contributor-guides/16_gen2-shared-resources.md) before you write a new controller, mixin, utility, or directive.

## Placement

Shared behavior, validation, and types go in the core base class. `render()`, CSS, and registration go in swc. `directives/` is the only place in core that renders templates. The [`gen2-placement`](../../../.ai/rules/gen2-placement.md) rule has the full list.

## Where to look next

- [`../swc/AGENTS.md`](../swc/AGENTS.md) — rendering layer
- [`../../AGENTS.md`](../../AGENTS.md) — gen2 overview
