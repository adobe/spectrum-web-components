<!-- Generated breadcrumbs - DO NOT EDIT -->

[CONTRIBUTOR-DOCS](../../../../../README.md) / [Project planning](../../../../README.md) / [Workstreams](../../../README.md) / [gen2 Component Migration](../../README.md) / Step By Step / [Washing machine: migrating an existing 1st-gen component to gen2](README.md) / Phase 3: API migration

<!-- Document title (editable) -->

# Phase 3: API migration

<!-- Generated TOC - DO NOT EDIT -->

<details open>
<summary><strong>In this doc</strong></summary>

- [What to do](#what-to-do)
- [Property migration scenarios](#property-migration-scenarios)
- [API patterns (statics and warnings)](#api-patterns-statics-and-warnings)
- [Form participation (form fields only)](#form-participation-form-fields-only)
- [What to check](#what-to-check)
- [Common problems and solutions](#common-problems-and-solutions)
- [Quality gate](#quality-gate)

</details>

<!-- Document content (editable) -->

**Goal:** Define properties, methods, and types in gen2 (using gen1 as reference); keep a clear public API.

## What to do

1. **List the public API** from gen1 (attributes, properties, slots, events).
2. **Define types** in `Component.types.ts`. Put the API, including properties that are new in Spectrum 2, in the base class in core. The concrete SWC class adds rendering only (see the [`gen2-placement`](../../../../../../.ai/rules/gen2-placement.md) rule).
3. **Mark internal API** with JSDoc `@internal`; add JSDoc for public props/slots.
4. **Implement static readonly arrays and debug warnings** — follow [API patterns (statics and warnings)](#api-patterns-statics-and-warnings) below; reference implementation: gen2 Badge (`Badge.base.ts`, `Badge.ts`).
5. **Apply dev-warning validation for every applicable category**: union/enum values, required properties, conditionally required properties, mutually exclusive/no-effect property combinations, required slots, and allowed children. Use the shared helpers in `@adobe/spectrum-wc-core/utils.js` (`validateEnum`, `warnIf`, `validateRequiredSlot`, `validateAllowedChildren`) rather than hand-rolled `window.__swc.warn()` checks. See [Debug and validation](../../../../../02_style-guide/02_typescript/17_debug-validation.md#reusable-validation-helpers).

## Property migration scenarios

| Scenario | Where it goes | Action |
| ---------- | --------------- | -------- |
| **Same in gen1 and Spectrum 2** | Base (core) | Carry over from the gen1 reference. |
| **Renamed in Spectrum 2** | Base (core) with the new name | Use the new name directly. Don't keep the old name in gen2. |
| **Removed in Spectrum 2** | Don't migrate | Document the removal in the consumer migration guide. |
| **New in Spectrum 2** | Base (core) | Put it in the base class. Only rendering (template, CSS) goes in SWC. |

See [Step 4](../04_formalize-spectrum-data-model.md) and [Step 5](../05_implement-gen2-component.md) for types, base vs SWC API, and native input handling (Checkbox).

## API patterns (statics and warnings)

Follow the [TypeScript style guide](../../../../../02_style-guide/02_typescript/README.md) for naming and structure; use Badge as the concrete reference.

**Static `readonly` arrays (`VARIANTS`, `VARIANTS_COLOR`, `VALID_SIZES`, `FIXED_VALUES`, etc.)**

- Declare option lists in `Component.types.ts` as const arrays. The base class initializes typed `static readonly` fields from them (for example `static readonly VARIANTS: readonly BadgeVariant[] = BADGE_VARIANTS`). Validation reads `constructorOf(this, Base).VARIANTS` at runtime, so a subclass that narrows the set still validates against its own values. Pass it to `validateEnum(this, { property: 'variant', valid, url: docsUrl('<docs-id>') })`; TypeScript checks that `valid` holds values of that property's type.
- Use them for: **runtime validation** (e.g. in `update()` or setters—check value is in the list), **Storybook** `argTypes` `options`, and **tests** (assert against the same source of truth).
- See `gen2/packages/core/components/badge/Badge.base.ts` and `gen2/packages/swc/components/badge/Badge.ts`.

> **When to skip class statics:** If the concrete class is a leaf that is not intended to be subclassed with different valid values, adding `static readonly VARIANTS = BUTTON_VARIANTS` to the class would simply re-point a module-level constant. In that case, referencing the module constant directly in debug/validation code is simpler, and avoids the `constructorOf(this, Base).VARIANTS` lookup entirely. See `swc-button` (`Button.ts`) as an example: its `update()` references `BUTTON_VARIANTS` and `BUTTON_FILL_STYLES` directly rather than hoisting them as statics.

**Dev-mode warnings (debug-only)**

- Warn on invalid API combinations (for example `outline` with a non-semantic variant) so developers catch mistakes without affecting production. See `Badge.base.ts` (`update()` with `validateEnum` and `warnIf`). gen2 source never calls `window.__swc.warn()` directly; ESLint reports it.
- Build the docs link with `docsUrl('<storybook-docs-id>')` or `componentDocsHref(this)`, never a literal URL. Declare `static readonly docsSlug` when the element's docs page isn't `components-<tag without swc->`. `yarn validate:docs-urls` checks both.

**Dev-warning validation categories (use the shared helpers)**

Do not write `includes()` + `window.__swc.warn()` checks by hand. Import the shared helpers from `@adobe/spectrum-wc-core/utils.js` instead (`validateEnum`, `warnIf`, `validateRequiredSlot`, `validateAllowedChildren`). Check every component against each applicable category:

| Category | Helper | Example |
| --- | --- | --- |
| Union types / enum values | `validateEnum` | `variant`, `size` |
| Required properties | `warnIf` | `accessibleLabel` with no accessible name available |
| Conditionally required properties | `warnIf` | `accessibleLabel` required only when no label slot content is provided |
| Mutually exclusive / no-effect combinations | `warnIf` | `outline` has no effect without a semantic `variant` |
| Required slots | `validateRequiredSlot` | a slot that must have assigned content |
| Allowed children | `validateAllowedChildren` | a heading slot that only accepts `<h2>`-`<h6>` |
| Component-specific quirks | `warnIf` (called directly, no dedicated helper) | anything that doesn't fit the categories above |

Full worked examples for each category are in [Reusable validation helpers](../../../../../02_style-guide/02_typescript/17_debug-validation.md#reusable-validation-helpers) and [Slot validation](../../../../../02_style-guide/02_typescript/17_debug-validation.md#slot-validation).

**Deprecating gen1 APIs during migration**

When the gen2 API diverges from gen1 (a renamed attribute, a removed prop, a replaced export), mark the gen1 surface as deprecated so consumers have a clear migration path before gen1 is retired.

Convention: **all gen1 deprecations introduced as part of a gen2 migration must surface a runtime notice through the swc warn system** (`window.__swc.warn()` with `level: 'deprecation'`). A `@deprecated` JSDoc tag alone is not enough: types and IDE tooling pick it up, but consumers building against compiled output won't see it. The warn system fires once per element/type/level in dev mode, is silent in production, and routes through the existing `ignoreWarning*` filters so consumers can opt out.

Apply this to:

- **Renamed or replaced attributes/properties** — fire the warning from the setter when the deprecated value is assigned.
- **Type and const exports** — prefer statics on the custom element class (`Component.VARIANTS`, etc.) over package-level exports; deprecate the standalone exports and document migration to inference from the element (e.g. `typeof Badge.prototype.variant`, `typeof Badge.FIXED_VALUES`). See `@deprecated` JSDoc on exports in `1st-gen/packages/badge/src/Badge.ts`.
- **Removed APIs** — warn from the getter/setter or method body (e.g. `update()`, `connectedCallback()`, or other instance methods) before falling back to the new behavior.

**Example: `over-background` → `static-color="white"` on `sp-progress-bar`**

`1st-gen/packages/progress-bar/src/ProgressBar.ts`:

```ts
/**
 * @deprecated Use "static-color='white'" instead.
 */
@property({ type: Boolean, attribute: 'over-background' })
public get overBackground(): boolean {
    return this._overBackground ? true : false;
}

public set overBackground(overBackground: boolean) {
    if (overBackground === true) {
        this.removeAttribute('over-background');
        this.staticColor = 'white';

        if (window.__swc?.DEBUG) {
            window.__swc.warn(
                this,
                `The "over-background" attribute on <${this.localName}> has been deprecated and will be removed in a future release. Use "static-color='white'" instead.`,
                'https://opensource.adobe.com/spectrum-web-components/components/progress-bar/#variants',
                {
                    level: 'deprecation',
                }
            );
        }
    }
}
```

Notes on the pattern:

- `@deprecated` JSDoc on the property documents the deprecation for IDEs and the CEM.
- The setter forwards to the new API (`this.staticColor = 'white'`) so behavior is preserved.
- The warn is gated on `window.__swc?.DEBUG` so production bundles are unaffected.
- The message names the element (`<${this.localName}>`), states what is deprecated, and points at the replacement.
- The URL links to the component docs section that describes the new API.
- `level: 'deprecation'` sorts the warning under the deprecation channel and lets consumers silence the whole class via `window.__swc.ignoreWarningLevels.deprecation = true`.

## Form participation (form fields only)

Applies when the component is a **form field** (text field, checkbox, radio, picker, combobox). Skip this for non-form components.

Wire the field per the approved [forms strategy](../../../../05_strategies/forms-strategy-rfc.md): form participation through the **ElementInternals / form-associated custom element (FACE)** API (not a nested light-DOM `<input>`) and the form lifecycle callbacks.

Adopt the shared [`FieldAssociationController`](../../../../../../gen2/packages/core/controllers/field-association-controller/src/field-association-controller.ts) rather than hand-wiring `ElementInternals`. Keep `static formAssociated = true`, `attachInternals()`, and `setValidity()` on the element (the platform requires them there), then hand the internals to the controller and delegate the rest:

- Push the value with `setValue()`; pass `null` to exclude the field from `FormData` (unchecked, unselected, or disabled).
- Restore `defaultValue` from the element's `formResetCallback`.
- Forward the element's `formDisabledCallback` to the controller for the ancestor form / `<fieldset disabled>` cascade.
- Pass `getStatus: () => this.fieldStatus` and `host: this` to the controller, then read `fieldAssoc.disabled` for effective disabled from the authored status and the cascade. Never read a host `disabled` attribute; fields do not reflect one ([forms strategy §3.7](../../../../05_strategies/forms-strategy-rfc.md#37-field-status-and-validation-sources)).
- Write validity from one private `syncValidity()` that calls `setValidity()`, per [forms strategy §3.7](../../../../05_strategies/forms-strategy-rfc.md#37-field-status-and-validation-sources).

`swc-text-field` is the reference adoption. Name the public API from its [naming table](../../../../05_strategies/forms-strategy-rfc.md#4-naming-table) so property, slot, and event names match; do not invent per-component names, and align text-like fields and pickers to the same table.

## What to check

- [ ] All relevant gen1 props have a gen2 home in the base class (or are documented as removed).
- [ ] Types are in core and used by SWC.
- [ ] Internal helpers are marked `@internal`.
- [ ] Static `readonly` arrays match types; used for validation, Storybook, and tests where applicable.
- [ ] Invalid prop combinations warn through `warnIf()` in dev mode (where the component has combination rules).
- [ ] Every applicable dev-warning category is covered: enum values, required properties, conditionally required properties, mutually exclusive/no-effect combinations, required slots, allowed children.
- [ ] Dev-warning checks use the shared helpers (`validateEnum`, `warnIf`, `validateRequiredSlot`, `validateAllowedChildren`) rather than hand-rolled `includes()` + `warn()` code.
- [ ] **Form fields:** the field adopts `FieldAssociationController` for form participation (value with `null` exclusion, `defaultValue` reset, and the disabled cascade) rather than hand-wiring `ElementInternals`; `static formAssociated = true`, `attachInternals()`, and `setValidity()` stay on the element; the controller receives `getStatus: () => this.fieldStatus` and `host: this`, and effective disabled is `fieldAssoc.disabled`; validity is written by a private `syncValidity()` per the forms strategy; and property, slot, and event names match the forms strategy naming table.

- [ ] `yarn api:update` ran, `gen2/packages/swc/api/swc.api.json` is committed, and a changeset describes the API. `yarn validate:api-report` passes.
- [ ] `yarn report:plan-api <component> --strict` shows no difference between the plan's API table and the element.
- [ ] `yarn validate:gen1-parity` passes: each changed default is intended, and each gen1 `@deprecated` member warns.

## Common problems and solutions

| Problem | Solution |
| -------- | ---------- |
| Different options from gen1 | Define the Spectrum 2 const arrays in the types file and initialize the base statics from them. See Badge. |
| Complex getter/setter | Use only for attribute sync or validation; otherwise `@property`. |
| Native `<input>` (Checkbox) | See `Checkbox.base.ts` and `Checkbox.ts` for abstract `inputElement`, `handleChange`, `delegatesFocus`. |

<details>
<summary>**Stop and ask:** Breaking API changes</summary>

If you are renaming or removing a public prop or attribute, confirm with the team and plan deprecation or a migration path for consumers.
</details>

## Quality gate

- [ ] Public API is documented; types are in core; base holds behavior; SWC holds rendering.
- [ ] Static readonly pattern, debug warnings, and gen1 deprecation notices align with Badge (or equivalent) and TypeScript conventions.
- [ ] Dev-warning validation uses the shared `core/utils` helpers for every applicable category (see table above), not hand-rolled checks.
