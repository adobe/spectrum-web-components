# Where code goes in core

> **Note:** 1st-gen and gen2 are **independent** — there is no runtime dependency between them. Code in gen2 core is for gen2 components only. 1st-gen has its own self-contained implementations.

When you build gen2 components (with gen1 as a reference), place files by type:

| Type                   | Location       | Examples                                                   |
| ---------------------- | -------------- | ---------------------------------------------------------- |
| Element infrastructure | `element/`     | `SpectrumElement`, `defineElement`                         |
| Mixins                 | `mixins/`      | `SizedMixin`, `PendingMixin`, `LabellingMixin`             |
| Reactive controllers   | `controllers/` | `SlotPresenceController`, `FocusgroupNavigationController` |
| Utility functions      | `utils/`       | `getLabelFromSlot`, `capitalize`, `validateEnum`, `warnIf` |
| Shared render helpers  | `directives/`  | `renderPendingSpinner`, `renderFieldLabel`                 |
| Shared types           | `types/`       | `FieldStatus`                                              |
| Component base classes | `components/`  | `Badge.base.ts`, `Asset.base.ts`                           |

`directives/` is the only place in core for code that renders templates. Behavior, validation, and types for a component go in its base class, including properties that are new in Spectrum 2.

## Naming

- Use kebab-case for all new files (for example `sized-mixin.ts`, `slot-presence-controller.ts`).

## Component-specific code

Component-specific mixins live with their component, unless more than one component depends on them:

- `mixins/` — when the behavior is generic
- `components/` — when specific to a component family
