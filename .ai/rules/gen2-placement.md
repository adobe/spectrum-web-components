---
description: Where gen2 code goes. Shared behavior, validation, and types go in the core base class; rendering, CSS, and registration go in swc; core/directives is the only rendering exception in core.
paths:
  - 'gen2/packages/core/**'
  - 'gen2/packages/swc/**'
---

# gen2 code placement: core vs swc

`@adobe/spectrum-wc-core` (`gen2/packages/core/`) is the behavior layer. `@adobe/spectrum-wc` (`gen2/packages/swc/`) is the rendering layer. Core is gen2-only and internal: gen1 doesn't import it, so there is no gen1 or S1 constraint on what goes in a base class.

## Goes in core

- Shared behavior, validation, lifecycle hooks, and controllers: in the component's `*.base.ts`, or in `controllers/`, `mixins/`, or `utils/` when more than one component uses it.
- Public properties, including properties that are new in Spectrum 2. Being Spectrum 2-only is not a reason to put a property in swc. The exception: when other components extend the same base, a migration plan can keep a component-specific visual property in the swc class so the other components don't inherit it.
- Types and const arrays: in `<Component>.types.ts`, or in `types/` when shared.
- `abstract` class definitions.
- Shared render helpers that more than one component uses: in `directives/`. This is the only place in core that may import `html` or return templates for components.
- Element infrastructure in `element/`: the `SpectrumElement` registration contract (`tagName`, `dependencies`, `define()`) that every concrete class inherits, and the scoped-registry compatibility probe, which renders a test template.
- Tests and demo stories for core controllers, mixins, utils, and `element/`, next to that code.

## Goes in swc

- `render()` and the template.
- CSS and `static get styles()`.
- `static tagName`, `static dependencies`, and registration (`define()`, `defineElement()`) in the concrete class and its `swc-<tag>.ts` file.
- `@cssprop` JSDoc for the public styling API.
- Stories, MDX docs pages, and tests for components.

## Never

- Core imports from `@adobe/spectrum-wc` or `gen2/packages/swc/`.
- `render()`, `static styles`, CSS imports, or a component's own `tagName` or `define()` call in `core/components/**`, `core/controllers/**`, `core/mixins/**`, or `core/utils/**`. Outside test and story files, `core/element/**` may hold only the shared registration contract and the compatibility probe above.
- A `@todo` that says to move an API to the base class "once gen1 is removed". Core doesn't depend on gen1, so put the API in the base class now.
- Type definitions, const arrays, or `abstract` classes in `swc/components/**`.
- A component module that imports another component's `swc-*.js` file. Import the class and list it in `static dependencies`.

If the component's migration plan has an "Architecture: core vs SWC split" section, follow it; see the `migration-plan-contract` reference in the `migration-prep` skill.
