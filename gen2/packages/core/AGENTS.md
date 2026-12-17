# core

`@adobe/spectrum-wc-core` — abstract base classes, mixins, types, and utilities shared by both 1st-gen and gen2. No rendering, no CSS, no element registration.

## Structure

```text
core/
├── element.ts     # Barrel for element/ (imported as `@adobe/spectrum-wc-core/element.js`)
├── element/       # SpectrumElement base class, defineElement, scoped registry helpers, version tracking
├── mixins/        # SizedMixin, PendingMixin, LinearProgressMixin
├── controllers/   # LanguageResolutionController, PlacementController, SlotPresenceController, SlotTextController, …
├── utils/         # capitalize, getLabelFromSlot
├── tools/         # build-time helpers, not built or published (icons/: shared icon generator helpers)
└── components/    # One folder per component, no barrel
    └── badge/
        ├── Badge.base.ts    # Abstract base class — logic only, no render()
        └── Badge.types.ts   # Const arrays, enums, TypeScript types
```

Folder barrels are sibling `<name>.ts` files, not `<name>/index.ts`, so every public import path ends in `.js` (for example `@adobe/spectrum-wc-core/mixins.js`). The `package.json` exports list each barrel explicitly; when you add a barrel, add a matching `./<path>.js` entry.

Components have no barrel. Import each component file directly, for example `@adobe/spectrum-wc-core/components/badge/Badge.base.js` for the base class and `@adobe/spectrum-wc-core/components/badge/Badge.types.js` for its types. The `./components/*.js` wildcard export covers every component file, and each file is a build entry, so a new component needs no `package.json` change.

Use [Badge](./components/badge/) as the reference implementation.

## Does NOT belong here

- `render()` — goes in the SWC concrete class
- CSS / `static get styles()` — goes in SWC
- `tagName`, `dependencies`, and registration calls (`define()`, `defineElement()`): go in the SWC concrete class and its `swc-<tag>.ts` file
- S2-only props — goes in SWC with a `@todo` to move to base once 1st-gen is removed

## Where to look next

- [`../swc/AGENTS.md`](../swc/AGENTS.md) — rendering layer
- [`../../AGENTS.md`](../../AGENTS.md) — gen2 overview
