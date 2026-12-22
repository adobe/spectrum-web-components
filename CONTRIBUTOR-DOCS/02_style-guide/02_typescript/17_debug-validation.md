<!-- Generated breadcrumbs - DO NOT EDIT -->

[CONTRIBUTOR-DOCS](../../README.md) / [Style guide](../README.md) / [gen2 TypeScript](README.md) / Debug and validation

<!-- Document title (editable) -->

# Debug and validation

<!-- Generated TOC - DO NOT EDIT -->

<details open>
<summary><strong>In this doc</strong></summary>

- [Debug mode API](#debug-mode-api)
- [Reusable validation helpers](#reusable-validation-helpers)
    - [validateEnum(): Union types and enum values](#validateenum-union-types-and-enum-values)
    - [warnIf(): Required, conditionally required, mutually exclusive, and one-off checks](#warnif-required-conditionally-required-mutually-exclusive-and-one-off-checks)
- [Validation by lifecycle hook](#validation-by-lifecycle-hook)
    - [update(): Pre-render validation](#update-pre-render-validation)
    - [firstUpdated(): One-time setup validation](#firstupdated-one-time-setup-validation)
    - [updated(): Post-render validation](#updated-post-render-validation)
    - [connectedCallback(): Environment validation](#connectedcallback-environment-validation)
- [Slot validation](#slot-validation)
    - [validateRequiredSlot(): Required slots](#validaterequiredslot-required-slots)
    - [validateAllowedChildren(): Allowed children](#validateallowedchildren-allowed-children)
- [Deprecation warnings](#deprecation-warnings)
    - [Deprecation warning structure](#deprecation-warning-structure)
    - [Where to place the warning](#where-to-place-the-warning)
    - [Referencing a replacement in the message](#referencing-a-replacement-in-the-message)
    - [Testing deprecation warnings](#testing-deprecation-warnings)
- [Warning message format](#warning-message-format)
- [Known limitations](#known-limitations)

</details>

<!-- Document content (editable) -->

This guide covers debug-mode validation patterns for gen2 components. Debug validation helps developers catch configuration errors during development without impacting production performance.

## Debug mode API

The `window.__swc` object provides debug utilities:

```ts
interface SWCDebug {
  DEBUG: boolean;
  warn(
    element: HTMLElement,
    message: string,
    url?: string,
    options?: {
      type?: string;
      level?: 'default' | 'low' | 'medium' | 'high' | 'deprecation';
      issues?: string[];
      code?: string;
      subject?: string;
    }
  ): void;
  onWarning?(handler: (warning: SWCWarning) => void): () => void;
  monitor?: boolean;
}
```

**Warning codes:** every gen2 warning has a stable `code` from `SWCWarningCode` (`core/utils/warning-codes.ts`), such as `SWC-ENUM-INVALID`. The code, not the message, is the warning's identity: the dedup key is the tag name, the code, and the optional `subject` (for example the attribute name, when one element can raise the same code for more than one reason). Pick the code that names the class of problem. To add a code, add it to `SWCWarningCode` and add a `### <CODE>` section to the consumer [dev mode warnings guide](../../../gen2/packages/swc/.storybook/guides/dev-mode/dev-mode-warnings.mdx); `yarn validate:warning-codes` checks that the two match. Never rename or reuse a code.

**Initialization:** The `window.__swc` object is automatically created when the first Spectrum Web Component loads, in core's development build (the `*.dev.js` files that the `development` export condition selects). Core's production build replaces `process.env.NODE_ENV` with `'production'` and drops the setup. Settings that the page puts on `window.__swc` before that, including `DEBUG: false`, are kept. The initialization lives in `gen2/packages/core/element/spectrum-element.ts`. In production builds, `window.__swc` is not created, so all debug checks short-circuit via the optional chaining pattern (`window.__swc?.DEBUG`).

Debug mode is enabled by default in development builds. To disable it, set `window.__swc.DEBUG = false` before components load. In production builds, debug checks are either stripped or short-circuit when `DEBUG` is false.

**Basic usage:**

```ts
if (window.__swc?.DEBUG) {
  // Debug-only validation code
}
```

## Reusable validation helpers

`@adobe/spectrum-wc-core/utils.js` exports four helpers that wrap `window.__swc.warn` for the most common validation shapes. **Use these instead of hand-writing an `includes()` + `warn()` check.** Doing so keeps message wording and the `DEBUG` gate consistent across components. Internally all four defer the actual gate-and-emit step to one private `emitWarning` primitive, so that is the single place that needs to change if the underlying warning engine is ever reworked.

```ts
import {
  validateAllowedChildren,
  validateEnum,
  validateRequiredSlot,
  warnIf,
} from '@adobe/spectrum-wc-core/utils.js';
```

None of the four require an outer `if (window.__swc?.DEBUG)` check. They gate on `DEBUG` internally. Wrap every call in `if (process.env.NODE_ENV !== 'production') { ... }`, or return early with `if (process.env.NODE_ENV === 'production') { return; }` at the top of the method, so the production build drops the call and its message text. ESLint `swc/require-dev-guard` enforces this, and `yarn test:packages` fails when a production file contains a warning code. **They do not manage lifecycle timing for you.** Calling the right helper from the wrong place can check stale data (a property that hasn't updated yet) or DOM that doesn't exist yet (slot content before it's assigned). Which hook to call each helper from:

| Helper / check | Call from | Why |
| --- | --- | --- |
| `validateEnum` | `update()`, before `super.update()` | Runs on every property change, before render commits; see [update()](#update-pre-render-validation). |
| `warnIf`: required property | `firstUpdated()` | One-time check once the DOM exists; see [firstUpdated()](#firstupdated-one-time-setup-validation). |
| `warnIf`: conditionally required property (depends on slot content) | `updated()` | Needs both the current property value _and_ rendered/slotted DOM to check against; see [updated()](#updated-post-render-validation). |
| `warnIf`: mutually exclusive / no-effect combination | `update()`, before `super.update()` | Same as enum checks: pure property-to-property comparison, no DOM needed. |
| `warnIf`: ancestor/context requirement | `connectedCallback()` | Needs the element attached to the tree to call `closest()`/traverse context; see [connectedCallback()](#connectedcallback-environment-validation). |
| `validateRequiredSlot`, `validateAllowedChildren` | The slot's own `slotchange` handler | Not a Lit lifecycle hook at all: slot assignment is a separate DOM event. See [Slot validation](#slot-validation). |

Never call any of these from the constructor: no property values have been set and there's no rendered DOM yet, so every check would run against placeholder/undefined state.

**Re-firing across renders is expected and handled for you.** `update()`/ `updated()` run on every reactive update, so a `validateEnum`/`warnIf` call placed there re-evaluates its condition every time; that's correct, not a bug to guard against with a `changedProperties.has(...)` check (unless the check is expensive; the existing `Indeterminate` example above guards for that reason, not to avoid re-firing). Repeated warnings for the _same_ underlying issue don't spam the console: `window.__swc.warn`'s `localName:type:level:message` dedup (see [Known limitations](#known-limitations) for the one remaining collision case, across multiple instances of the same component) suppresses repeat fires within a session regardless of how many times the lifecycle hook re-runs.

### validateEnum(): Union types and enum values

```ts
protected override update(changedProperties: PropertyValues): void {
  if (process.env.NODE_ENV !== 'production') {
    validateEnum(this, {
      property: 'variant',
      valid: BadgeBase.VARIANTS,
      url: docsUrl('components-badge'),
    });
  }
  super.update(changedProperties);
}
```

`validateEnum` also accepts numeric enums, such as a numeric `size` or a heading `level`.

`property` must be a public property of the element, and `valid` must be an array of that property's type, so TypeScript rejects a misspelled property or a list for another property. The warning names the attribute that Lit derives from the property's declaration. The check reads `this[property]` unless you pass `value`, for example `value: parseNumericText(this.level)` or a private backing field.

Give a reflected numeric property the `numberAttribute(whenRemoved)` converter from the same utils module. Lit's default `Number` converter parses `size="banana"` to `NaN`, and because a property with a default value has already queued a write to its attribute, the first update then writes `size="NaN"` over the consumer's markup. `numberAttribute` keeps non-numeric text as a string, so that write puts back what the consumer wrote, and it sets `whenRemoved` when the attribute is removed. Give a reflected string property with a default the `stringAttribute(whenRemoved)` converter, so removing its attribute resets it instead of leaving `null` for validation to warn about.

A numeric property can also hold numeric text: frameworks such as React 19 and Vue set custom element properties directly, so `level="4"` in JSX assigns the string `"4"`. Read the property through `parseNumericText` before passing it to `validateEnum`, `resolveEnum`, or any math, so `"4"` behaves like `4`.

#### Rendering the default for an invalid value

A warning is the only thing an invalid value triggers. Keep the value the consumer set on the property and the attribute, and render the default instead:

- **In CSS:** let the value match no `:host([attr="…"])` selector so the stylesheet's default applies.
- **In TypeScript:** resolve the value at the point of use with `resolveEnum`, exported from the same utils module.

```ts
protected get resolvedDirection(): TabsDirection {
  return resolveEnum(this.direction, TABS_DIRECTIONS, TABS_DEFAULT_DIRECTION);
}
```

Don't reassign the property, call `setAttribute` or `removeAttribute` on it, or return a different value from its getter.

### warnIf(): Required, conditionally required, mutually exclusive, and one-off checks

`warnIf(element, condition, message, url, options)` is the general-purpose primitive: it warns when `condition` is `true`. It covers every validation shape that isn't an enum or a slot check. `options.code` is required. The examples below leave out the `process.env.NODE_ENV` guard for brevity.

**Required property:**

```ts
protected override firstUpdated(changed: PropertyValues): void {
  super.firstUpdated(changed);
  warnIf(
    this,
    !this.accessibleLabel,
    `<${this.localName}> requires an "accessible-label" attribute to provide an accessible name for the tablist.`,
    docsUrl('components-tabs'),
    { type: 'accessibility', level: 'high', code: 'SWC-ACCESSIBLE-NAME-MISSING' }
  );
}
```

**Conditionally required property** (e.g. `accessibleLabel` is only required when no label content is slotted):

```ts
protected override updated(changed: PropertyValues<this>): void {
  super.updated(changed);
  const hasLabelSlotContent = this.labelSlot?.assignedNodes().length ?? 0;
  warnIf(
    this,
    !this.accessibleLabel && !hasLabelSlotContent,
    `<${this.localName}> requires either slotted label content or an "accessible-label" attribute.`,
    docsUrl('components-tabs'),
    { type: 'accessibility', level: 'high', code: 'SWC-ACCESSIBLE-NAME-MISSING' }
  );
}
```

**Mutually exclusive / no-effect combination** (e.g. `outline` has no effect unless `variant` is semantic):

```ts
warnIf(
  this,
  this.outline && !BadgeBase.VARIANTS_SEMANTIC.includes(this.variant),
  `Outline styling requires a semantic variant. Current variant "${this.variant}" is not semantic.`,
  docsUrl('components-badge'),
  {
    issues: [`outline + variant="${this.variant}"`],
    code: 'SWC-ATTRIBUTE-CONFLICT',
    subject: 'outline',
  }
);
```

**Component-specific quirk** (for anything that doesn't fit the shapes above, call `warnIf` directly with whatever predicate the component needs; there is no separate "quirks" API):

```ts
warnIf(
  this,
  this.indeterminate && this.value !== undefined,
  `Indeterminate progress should not have a value. The value will be ignored.`,
  docsUrl('components-progress-circle'),
  { issues: ['indeterminate + value'], code: 'SWC-ATTRIBUTE-CONFLICT' }
);
```

## Validation by lifecycle hook

Different validation concerns belong in different lifecycle methods. Choose based on when the validation is relevant and what information is available.

The examples below show the underlying `window.__swc.warn` shape each helper in [Reusable validation helpers](#reusable-validation-helpers) is built on. gen2 source must call `validateEnum()` or `warnIf()` instead of `window.__swc.warn()` (ESLint `swc/no-direct-dev-warning` reports direct calls outside `core/element` and `dev-validation.ts`), but the lifecycle-hook guidance (which method to override, and why) still applies regardless of which call you make inside it.

### update(): Pre-render validation

**What to validate:**

- Property values against allowed values (variant, size, etc.)
- Property combinations that are invalid together
- Required properties that affect rendering

**Why `update()` (and where to put your code):**

Lit’s [`update()`](https://lit.dev/docs/components/lifecycle/#update) “reflects property values to attributes and calls `render()` to update the component’s internal DOM.” In `LitElement`, that happens **inside** `super.update()` when your class extends Lit. So:

- If you call `super.update()` **first** and then run DEBUG code, that code runs **after** `render()` has run for this cycle (still before Lit calls [`updated()`](https://lit.dev/docs/components/lifecycle/#updated)).
- For DEBUG that should fire **before** `render()` and DOM commit, run it **before** `super.update()` in your override, or use [`willUpdate()`](https://lit.dev/docs/components/lifecycle/#willupdate) (Lit calls it before `update()`).

The [reactive update cycle](https://lit.dev/docs/components/lifecycle/#reactive-update-cycle) runs at microtask timing, generally before the browser paints the next frame, but “before paint” is not the same as “before `render()`” inside your component.

**References (Lit):**

- [Lifecycle: `update()`](https://lit.dev/docs/components/lifecycle/#update)
- [Lifecycle: `willUpdate()`](https://lit.dev/docs/components/lifecycle/#willupdate)
- [Lifecycle: `updated()`](https://lit.dev/docs/components/lifecycle/#updated)
- [Reactive update cycle](https://lit.dev/docs/components/lifecycle/#reactive-update-cycle)

**Implementation note:** This repo’s `lit-element` version is the source of truth for exact ordering inside `LitElement.prototype.update` (e.g. `render()` then `super.update()` on `ReactiveElement`, then committing the template). See the `update(changedProperties)` method in the installed `lit-element` package under `node_modules`.

**Example from Badge.base.ts:**

```ts
protected override update(changedProperties: PropertyValues): void {
  const constructor = constructorOf(this, BadgeBase);
  // Validate the variant value
  validateEnum(this, {
    property: 'variant',
    valid: constructor.VARIANTS,
    url: docsUrl('components-badge'),
  });
  // Validate a property combination
  warnIf(
        this,
    this.outline && !constructor.VARIANTS_SEMANTIC.includes(this.variant),
    `<${this.localName}> element only supports the outline styling if the variant is a semantic color variant.`,
    docsUrl('components-badge'),
    { issues: [...constructor.VARIANTS_SEMANTIC] }
      );
  super.update(changedProperties);
}
```

### firstUpdated(): One-time setup validation

**What to validate:**

- Required attributes that must be present at initialization
- Attributes that should not change (roles, static configuration)
- Dependencies on external elements (labelled-by targets)

**Why firstUpdated():**

- Runs only once after first render
- DOM is available for attribute checks
- Good for "did you forget to configure X?" warnings

**Example:**

```ts
protected override firstUpdated(changed: PropertyValues): void {
  super.firstUpdated(changed);
  if (window.__swc?.DEBUG) {
    // Warn if no accessible label is provided
    if (!this.label && !this.hasAttribute('aria-label') && !this.hasAttribute('aria-labelledby')) {
      window.__swc.warn(
        this,
        `Missing accessible label. Provide a "label" attribute or "aria-label".`,
        'https://spectrum-web-components.adobe.com/?path=/docs/components-progress-circle--docs',
        { issues: ['accessibility'] }
      );
    }
  }
}
```

### updated(): Post-render validation

**What to validate:**

- ARIA state consistency after property changes
- DOM structure requirements (slotted content validation)
- Computed style or layout issues

**Why updated():**

- Lit’s [`updated()`](https://lit.dev/docs/components/lifecycle/#updated) runs after the element’s DOM has been updated and rendered for this cycle.
- DOM reflects current state; you can check rendered output and slot assignments.
- Good for “the current state is problematic” warnings.

**Example:**

```ts
protected override updated(changed: PropertyValues<this>): void {
  super.updated(changed);
  if (window.__swc?.DEBUG) {
    // Warn if indeterminate but has a value
    if (changed.has('indeterminate') && this.indeterminate && this.value !== undefined) {
      window.__swc.warn(
        this,
        `Indeterminate progress should not have a value. The value will be ignored.`,
        'https://spectrum-web-components.adobe.com/?path=/docs/components-progress-circle--docs',
        { issues: ['indeterminate + value'] }
      );
    }
  }
}
```

### connectedCallback(): Environment validation

**What to validate:**

- Required ancestor elements (form, menu, etc.)
- Context providers availability
- Environment capabilities (CSS features, browser support)

**Why connectedCallback():**

- Runs when element is added to DOM tree
- Can traverse ancestors and check context
- Good for "you put this in the wrong place" warnings

**Example:**

```ts
public override connectedCallback(): void {
  super.connectedCallback();
  if (window.__swc?.DEBUG) {
    // Warn if not inside a form
    if (!this.closest('form')) {
      window.__swc.warn(
        this,
        `This component should be used inside a <form> element.`,
        componentDocsHref(this),
        { issues: ['missing form ancestor'] }
      );
    }
  }
}
```

## Slot validation

Slot content can't be checked until it's actually assigned, so both helpers below are wired to the slot's `slotchange` event rather than a Lit lifecycle hook. Wiring is manual (there is no base-class magic that auto-attaches these): add a `@slotchange=${this.handleXSlotChange}` on the `<slot>` in `render()` and call the helper from that handler.

### validateRequiredSlot(): Required slots

```ts
protected override render(): TemplateResult {
  return html`
    <slot name="label" @slotchange=${this.handleLabelSlotChange}></slot>
  `;
}

protected handleLabelSlotChange(event: Event): void {
  validateRequiredSlot(
    this,
    event.target as HTMLSlotElement,
    'label',
    'https://spectrum-web-components.adobe.com/?path=/docs/components-tabs--docs'
  );
}
```

### validateAllowedChildren(): Allowed children

Generalizes the pattern IllustratedMessage's heading slot already uses (previously a one-off `['H2','H3','H4','H5','H6']` allowlist inline in the component):

```ts
protected handleHeadingSlotChange(event: Event): void {
  validateAllowedChildren(
    this,
    event.target as HTMLSlotElement,
    ['h2', 'h3', 'h4', 'h5', 'h6'],
    'heading',
    'https://spectrum-web-components.adobe.com/?path=/docs/components-illustrated-message--docs'
  );
}
```

## Deprecation warnings

Use `{ level: 'deprecation' }` when a property or attribute has been superseded by a new API. This signals to consumers that they need to migrate, not just fix a configuration error.

Every deprecated API needs a runtime warning, not only a `@deprecated` JSDoc tag. TypeScript and IDE tooling read the JSDoc, but consumers building against compiled output never see it. Pair each `@deprecated` tag with a `warnIf(...)` call using `{ level: 'deprecation' }` so the deprecation also surfaces at runtime in development.

**When to use deprecation warnings:**

- A property is being replaced by a slot (consumer-owned HTML)
- A property value is being renamed (e.g. `variant="cta"` → `variant="accent"`)
- An attribute is being removed, or replaced by a different attribute

### Deprecation warning structure

The key difference from other warnings is `{ level: 'deprecation' }` instead of `{ issues: [...] }`.

```ts
warnIf(
  this,
  this.oldProp !== undefined,
  `The "oldProp" property on <${this.localName}> has been deprecated and will be removed in a future release. Use "newProp" instead.`,
  'https://spectrum-web-components.adobe.com/?path=/docs/components-your-component--docs',
  { level: 'deprecation' }
);
```

### Where to place the warning

Place the warning where the deprecated API is actually used, guarded so it fires only when a consumer sets the deprecated value — never on default initialization.

- **Property with a setter** — put the warning inside the setter, so it fires when the value is assigned:

```ts
public set overBackground(value: boolean) {
  // ...existing setter work...
  warnIf(
    this,
    value,
    `The "over-background" attribute on <${this.localName}> has been deprecated and will be removed in a future release. Use "static-color='white'" instead.`,
    'https://spectrum-web-components.adobe.com/?path=/docs/components-progress-bar--docs',
    { level: 'deprecation' }
  );
}
```

- **Plain `@property` field without a setter** — do not add a setter just to host the warning. Warn from the existing `updated()` lifecycle method, guarded by both a `changes.has()` check and a non-default value check so property initialization does not trigger a false positive:

```ts
protected override updated(changes: PropertyValues): void {
  super.updated(changes);
  warnIf(
    this,
    changes.has('progress') && this.progress !== 0,
    `The "progress" property on <${this.localName}> has been deprecated and will be removed in a future release. Use the "value" attribute instead.`,
    'https://spectrum-web-components.adobe.com/?path=/docs/components-progress-bar--docs',
    { level: 'deprecation' }
  );
}
```

The non-default guard (`this.progress !== 0`) is what keeps the warning honest: without it, the warning fires at construction on every instance, including consumers who never touched the deprecated property.

#### Exception: attribute-preserving property renames

The `changes.has()` + non-default-value guard above assumes the _only_ way the property's value changes is a consumer setting it directly. That assumption breaks when the rename is JS-property-only and the HTML attribute is unchanged and still valid (for example `isDragged` → `dragged`, where the `dragged` attribute name and behavior stay the same and only the JS property name changes). In that shape:

- Lit's attribute-to-property sync fires the same property setter a direct JS assignment would, so a consumer who never touches the deprecated JS property (only the still-valid attribute, or a Lit template's `?attr=` binding) still triggers the "warning."
- If the component also sets the property internally as part of its own normal operation (e.g. a drag-and-drop component setting `dragged` on every native `dragover`), the warning fires continuously during ordinary use, not just when the deprecated JS API is used.

Neither the `changes.has()` guard nor a non-default-value check can distinguish "a consumer wrote `element.oldProp = x`" from "the attribute was parsed/reflected" or "the component set it internally," because both paths call the same reactive-property setter Lit itself observes. There is no general fix available today: `ReactiveElement`'s attribute-to-property sync is internal by the time `updated()` runs, so the two paths aren't observably different from a component's own `updated()` override.

**When you hit this shape, skip the runtime warning and keep the `@deprecated` JSDoc only.** Note in a comment near the property why there's no paired warning, so a future reader doesn't assume it was forgotten. See `1st-gen/packages/dropzone/src/Dropzone.ts`'s `isDragged`/`isFilled` properties for a worked example and rationale comment.

### Referencing a replacement in the message

- Include `Use "newProp" instead.` at the end of the message only when the replacement API ships in the same package the consumer already has. If there is no same-package alternative, omit the "Use" clause and end with `...will be removed in a future release.`
- Do not point a runtime warning at an API from a different package or a newer major generation. A warning should only name a replacement that is available in the build that emitted it.

### Testing deprecation warnings

Write separate test cases that verify:

1. The warning fires when the deprecated API is used
2. The warning does **not** fire when the recommended API is used

```ts
it('warns when deprecated "heading" property is used', async () => {
  const el = await fixture(html`
    <sp-illustrated-message heading="Title"></sp-illustrated-message>
  `);
  await elementUpdated(el);
  expect(consoleWarnStub.called).to.be.true;
  expect(consoleWarnStub.getCall(0).args[0]).to.include('heading');
});

it('does not warn when slot-based API is used', async () => {
  await fixture(html`
    <sp-illustrated-message>
      <h2 slot="heading">Title</h2>
    </sp-illustrated-message>
  `);
  expect(consoleWarnStub.called).to.be.false;
});
```

## Warning message format

Warnings should be clear, actionable, and include helpful context. Follow this format:

**Include:**

1. What is invalid
2. What values are valid (if applicable)
3. A link to documentation
4. An issues array for diagnostic tools

**Example:**

```ts
window.__swc.warn(
  this,
  `Invalid variant "${this.variant}". Valid variants: ${constructor.VARIANTS.join(', ')}.`,
  'https://spectrum-web-components.adobe.com/?path=/docs/components-badge--docs',
  { issues: [`variant="${this.variant}"`] }
);
```

**Writing good warning messages:**

```ts
// ✅ Good: specific, actionable
`Invalid variant "${this.variant}". Valid variants: positive, negative, informative, notice, neutral.`
// ❌ Bad: vague
`Invalid variant.`
// ✅ Good: explains the constraint
`Outline styling requires a semantic variant. Current variant "${this.variant}" is not semantic.`
// ❌ Bad: doesn't explain why
`Cannot use outline with this variant.`;
```

**URL format:**

Never write a docs URL by hand. Use the helpers from `@adobe/spectrum-wc-core/utils.js`:

```ts
// A named page, by its Storybook docs id (without `--docs`)
docsUrl('components-badge');
// The element's own page, in code that more than one element uses
componentDocsHref(this);
```

`componentDocsHref(this)` uses the class's static `docsSlug` when it declares one, and otherwise `components-<tag name without swc->`. The page ID comes from the story title, not from the tag name, so declare `static readonly docsSlug` on every element whose page doesn't follow that rule. For example, `<swc-dropzone>` declares `docsSlug = 'components-drop-zone'`. `yarn validate:docs-urls` fails on a literal docs URL, a slug that names no docs page, and an element whose derived page doesn't exist.

## Known limitations

**Dedup is per-code, not per-instance.** Warnings are deduplicated on `${localName}:${code}:${subject}` in one global `Set` (`window.__swc.issuedWarnings`); a warning without a code (gen1) falls back to `${localName}:${type}:${level}:${message}`. Two distinct problems on the same component each warn, but multiple instances with the _same_ problem collapse to a single warning: ten `<swc-badge>` elements set to the same invalid `variant` log once, not ten. Set `window.__swc.verbose = true` before components load to skip dedup and log every occurrence.

**Production stripping happens in the packages' builds.** Core and swc each build twice: the production files (the `import` condition) replace `process.env.NODE_ENV` with `"production"`, so the guarded call sites, the helpers, and the dev-mode engine are dropped; the `*.dev.js` files (the `development` condition) keep them. Neither build references `process`, so a raw `<script type="module">` import works.

For how each bundler picks a build, see the ["Only in development"](https://github.com/adobe/spectrum-web-components/blob/main/gen2/packages/swc/.storybook/guides/dev-mode/dev-mode-warnings.mdx) section of the consumer guide.
