# @adobe/spectrum-wc-core

Abstract base classes and shared behavior for gen2 Spectrum Web Components.

This package is internal. It is not public API, and its import paths can change in any release without a deprecation period. Use the components in [`@adobe/spectrum-wc`](../swc/) instead. The package may become a supported first-party package later.

Only gen2 uses this package. `@adobe/spectrum-wc` and `@adobe/spectrum-wc-icons` depend on it. gen1 doesn't: it has its own forked copies of the files it needed.

For more information, visit the [Spectrum Web Components repository](https://github.com/adobe/spectrum-web-components).

## Folder structure

```text
core/
  element/      # SpectrumElement, defineElement, scoped registry helpers, version tracking
  mixins/       # DisabledMixin, FieldDescriptionMixin, LabellingMixin, LinearProgressMixin, PendingMixin, SizedMixin
  controllers/  # Reactive controllers (field association, focus group navigation, placement, slot presence and text, …)
  utils/        # Pure helpers (dev validation, label extraction, focus and dismissal helpers, …)
  directives/   # Shared Lit render helpers (pending spinner, field label, field description)
  types/        # Shared types (FieldStatus)
  tools/        # Build-time helpers; not built or published
  components/   # Component base classes and types
```

`directives/` is the only folder in core that renders templates. Everything else is behavior.

### Naming

All new folders and files in `core/` use kebab-case. Component base classes keep the `<Component>.base.ts` and `<Component>.types.ts` names.

### Imports

Inside this repository, import from the top-level barrels, for example `@adobe/spectrum-wc-core/element.js`, `@adobe/spectrum-wc-core/mixins.js`, `@adobe/spectrum-wc-core/controllers.js`, `@adobe/spectrum-wc-core/utils.js`, and `@adobe/spectrum-wc-core/directives.js`. Components have no barrel: import each file directly, such as `@adobe/spectrum-wc-core/components/badge/Badge.base.js`. A new barrel needs a matching entry in this package's `exports` map, because `@adobe/spectrum-wc` imports it through the published package; the `./components/*.js` wildcard already covers component files.

### Placement

See [`MIGRATION.md`](./MIGRATION.md) for where to put new or migrated code, and the [`gen2-placement`](../../../.ai/rules/gen2-placement.md) rule for what belongs in core and what belongs in `@adobe/spectrum-wc`.
