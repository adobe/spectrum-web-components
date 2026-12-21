---
name: stories-format
description: >-
  Full reference for structuring gen2 Storybook stories files: file structure and section separators, meta configuration, layout and decorators, story naming and ordering, tags, story types (Playground, Overview, Anatomy, Options, States, Behaviors, Accessibility), JSDoc, accessibility requirements, and image assets. Use when writing, migrating, or reviewing a gen2 `.stories.ts` file.
---

# Storybook stories format reference

This skill holds the full procedure. The always-apply constraints are in `.ai/rules/stories-format.md`, which loads automatically for matching files.

## File structure

### Stories file (`.stories.ts`)

Required structure with visual separators between sections:

1. **Copyright header** (lines 1-11)
2. **Imports**
3. **METADATA** - Meta object with component configuration
4. **HELPERS** - Shared label mappings and utilities (if needed)
5. **PLAYGROUND STORY** - Playground story
6. **OVERVIEW STORY** - Emblematic default use case shown on the docs page
7. **ANATOMY STORIES** - Component structure (if applicable)
8. **OPTIONS STORIES** - Variants, sizes, styles
9. **STATES STORIES** - Component states (if applicable)
10. **BEHAVIORS STORIES** - Built-in functionality (if applicable)
11. **ACCESSIBILITY STORIES** - A11y demonstration

#### Visual separators

```typescript
// ────────────────
//    METADATA
// ────────────────

// ────────────────────
//    HELPERS
// ────────────────────

// ────────────────────
//    PLAYGROUND STORY
// ────────────────────

// ──────────────────────────
//    OVERVIEW STORY
// ──────────────────────────

// ──────────────────────────
//    ANATOMY STORIES
// ──────────────────────────

// ──────────────────────────
//    OPTIONS STORIES
// ──────────────────────────

// ──────────────────────────
//    STATES STORIES
// ──────────────────────────

// ──────────────────────────────
//    BEHAVIORS STORIES
// ──────────────────────────────

// ────────────────────────────────
//    ACCESSIBILITY STORIES
// ────────────────────────────────
```

## Meta configuration

### Required fields

```typescript
/**
 * Component description explaining its purpose and key features.
 *
 * This description is displayed in the Overview story. It should provide context about
 * what the component does and when to use it. If referencing other components, link to
 * their Storybook paths using relative URLs (e.g., `<swc-badge>` becomes
 * `[Badge](../?path=/docs/components-badge--docs)`).
 */
const meta: Meta = {
  title: 'Component name',
  component: 'swc-component-name',
  args: {
    size: 'm', // Starting values the stories read; see "Defaults" below
    'swc-change-event': fn(), // One fn() per event, so it shows in the Actions panel
  },
  parameters: {
    docs: {
      subtitle: `Component description`, // Required - displayed in Overview, cannot include links
    },
    design: { type: 'figma', url: 'https://www.figma.com/...' }, // Recommended
    stackblitz: { url: 'https://stackblitz.com/...' }, // Recommended
  },
  tags: ['migrated'],
};
```

**Important notes:**

- **Rendering**: stories without their own `render`, such as Playground and Overview, use `renderFromArgs`, the default render in `preview.ts`. It is Storybook's built-in render of `meta.component` from args (args the element has a property for as properties, other primitives as attributes, `default-slot` and `<name>-slot` args as children, `--*` keys as custom properties, and `<name>-event` functions as listeners), and it also leaves out `''` args and lets `false` turn off a default-true property such as `should-flip`. In a file whose `meta` has a `render`, write `render: renderFromArgs` on those stories. Add a sibling the component needs, such as a popover's trigger, with a story decorator. Every other story writes its elements in a Lit `html` template and binds the args it needs, for example `variant=${args.variant}`.
- **`meta.render`**: leave it out, except where the built-in render can't produce the markup. Because it sets a property whenever the element has one, a property that doesn't reflect (such as a color handle's `color`) loses its attribute; give `meta` an explicit `html` render then. Keep one too when stories share a wrapper or tests reuse `meta.render`.
- **Events**: for each event the component dispatches, add `'<event-name>-event': fn()` (`fn` from `storybook/test`) to `meta.args`; the built-in render adds it as a listener and the Actions panel logs each call. Use the core event-name constant in a computed key when one exists. `parameters.actions.handles` does nothing in this setup.
- **"None" options and clearable values**: a select control's empty option is `undefined`, not `''`. In an explicit `html` template, bind a value that can be cleared as `attr=${args.attr || nothing}`, so it never renders `attr=""`, which fails the component's value validation.
- **`argTypes`**: Storybook generates them from the manifest, so `meta.argTypes` holds only your overrides, keyed like Storybook's rows: attributes and properties by name, events, slots, and CSS parts with an `-event`, `-slot`, or `-part` suffix (`default-slot` for the default slot). Omit `argTypes` when there are no overrides.
- **JSDoc description above meta**: Displayed in the Overview story. Can include markdown links to other components.
- **`parameters.docs.subtitle`**: Displayed as the subtitle in the Overview story. Cannot include links (plain text only).
- **Avoid repetition**: The subtitle and JSDoc description should complement each other, not duplicate content. The subtitle is a brief summary; the JSDoc provides fuller context.
- **Component links**: When referencing other components in the JSDoc description, use relative Storybook paths: `[ComponentName](../?path=/docs/components-component-name--docs)`

### Controls and options come from the type; don't restate the union

For a property typed as a string-literal union (directly, or via a referenced alias such as `(typeof MY_CONST)[number]`), the select control and its options are generated automatically. The `@wc-toolkit/type-parser` CEM plugin expands the alias into `parsedType` in the manifest, and Storybook's docgen reads `parsedType` to build both the `select` control and the `options` list.

So do **not** hand-wire the option list just to make values appear in the control or the API table:

```typescript
// ❌ Redundant: the union already drives the control and the API table.
argTypes: {
  variant: { control: { type: 'select' }, options: MY_VARIANTS },
},
```

Only wire `argTypes.<prop>.options` when you need something the type does not express: a curated ordering, or a "none/clear" sentinel option (e.g. `['', ...MY_STATIC_COLORS]`) for an optional property. Union props that lack a `parsedType` in the generated manifest still need the manual wiring.

**Defaults.** The API table's Default column comes from the manifest, including properties exposed through a getter/setter pair, so don't restate a default in `argTypes.<prop>.table.defaultValue` just to make it show up: set it in the component instead. Starting `args` are separate: Storybook doesn't turn manifest defaults into args, so set in `meta.args` every starting value a story reads (for example `args.size` in a size row). The component applies its own default to anything left unset.

If a control or default is missing, treat it as a manifest bug rather than a story problem. Run `yarn workspace @adobe/spectrum-wc analyze` and read the summary: `cem.config.js` names every property whose type it could not expand into a select, and `CEM_VERBOSE=1 yarn workspace @adobe/spectrum-wc analyze` lists the raw type-parser bails behind it.

### Internal attributes: hide them from Controls

If a component manages an **internal DOM attribute directly** via `setAttribute`/`removeAttribute` (a CSS-only state attribute that is **not** a declared `@property` and not part of the public API, such as Tooltip's `actual-placement`), and the manifest lists it, hide its row so a Controls value can't overwrite the state the component works out:

```typescript
argTypes: {
  // Internal CSS-only attribute the component writes itself; not a public control.
  'internal-attribute': { table: { disable: true }, control: false },
},
```

### Title naming conventions

These rules apply to every `title` field in meta objects and every `<Meta title="..." />` in MDX files.

- **Use sentence case — including component names**, matching Spectrum's own docs (e.g. [Action bar](https://spectrum.adobe.com/page/action-bar/), [Color loupe](https://spectrum.adobe.com/page/color-loupe/)). Capitalize only the first word plus any proper nouns/acronyms: `'Action button'`, `'Illustrated message'`, `'Color loupe'`. Page labels, section names, and group names follow the same rule: `'Pattern overview'`, `'Migration guide'`.
- **No filename as label.** Never use a bare filename (`README`, `CHANGELOG`) as a Storybook title or page name. Use a descriptive label: `'Pattern overview'`, `'Migration guide'`.
- **Flatten single-component groups.** If a Storybook group contains only one component, do not nest it. Use a flat title (`'Color loupe'`) rather than a group path (`'Color components/Color loupe'`).

| ❌ Don't                         | ✅ Do                           |
| -------------------------------- | ------------------------------- |
| `'Color components/Color loupe'` | `'Color loupe'` (flattened)     |
| `'AI Toolkit/README'`            | `'AI Toolkit/Pattern overview'` |
| `'Badge/Migration Guide'`        | `'Badge/Migration guide'`       |
| `'Pattern Overview'`             | `'Pattern overview'`            |

## Layout and decorators

Use `flexLayout: 'row-wrap'` for stories displaying multiple items (sizes, variants, states). This applies flex layout with consistent spacing.

```typescript
export const Sizes: Story = {
  render: () => html`
    <swc-badge size="s">Small</swc-badge>
    <swc-badge size="m">Medium</swc-badge>
    <swc-badge size="l">Large</swc-badge>
    <swc-badge size="xl">Extra-large</swc-badge>
  `,
  parameters: { flexLayout: 'row-wrap' },
  tags: ['options'],
};
```

### Customizing layout

Extend with `parameters.styles` or use styles alone for custom layouts:

```typescript
export const Sizes: Story = {
  parameters: {
    flexLayout: 'row-wrap',
    styles: {
      'flex-wrap': 'wrap',
      'max-inline-size': '80ch',
    },
  },
};

// Or fully custom (no flex defaults):
export const GridLayout: Story = {
  parameters: {
    styles: {
      display: 'grid',
      'grid-template-columns': 'repeat(3, 1fr)',
    },
  },
};
```

### Static color decorator

For static color stories, use `staticColorsDemo: true`. The decorator displays two background zones: dark gradient for `static-color="white"` content, light gradient for `static-color="black"` content. See [Static color pattern](#static-color-pattern) below for the flat vs. div-wrapped story shapes and when to use `flexLayout` vs. structural `<div>` wrappers.

## Story naming

When the camelCase export name does not produce a readable display name — for example, `TextWrapping` for a story that should appear as "Text wrapping" — set the display name via `storyName` assigned after the export:

```typescript
export const TextWrapping: Story = {
  tags: ['behaviors'],
};
TextWrapping.storyName = 'Text wrapping';
```

## Story ordering

Section ordering is hand-authored in each component's per-component MDX file (`<component>.mdx` at the component root). Inside an MDX page, sections appear in the order they are written; story-level parameters do not control rendering order.

Do not use a `section-order` parameter on stories. The previous `section-order` workaround is retired now that MDX is the source of truth for documentation layout.

## Tags

The allowed tags live in `.ai/facts.json`, which the story tag validator reads. This section explains what each tag means. If the two disagree, the facts file wins; fix this section.

### Required tags

| Tag            | Usage                                                                                                                                                                         |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `'dev'`        | Playground story only. Drop `'autodocs'` when the unit has a per-unit MDX file (`<unit>.mdx`); the MDX is the docs page and `'autodocs'` would create a duplicate Docs entry. |
| `'overview'`   | Overview story                                                                                                                                                                |
| `'anatomy'`    | Anatomy stories                                                                                                                                                               |
| `'options'`    | Variant, size, and style stories                                                                                                                                              |
| `'states'`     | State demonstration stories                                                                                                                                                   |
| `'behaviors'`  | Method, event, and automatic behavior stories                                                                                                                                 |
| `'a11y'`       | Accessibility story                                                                                                                                                           |
| `'migrated'`   | On meta object (components and patterns)                                                                                                                                      |
| `'controller'` | On meta object (controllers; `DocsFooter` reads this to omit `<ApiTable />`)                                                                                                  |

### Optional tags

- `'upcoming'` - Story demonstrates a feature or variant that is not yet available
- `'utility'` - On the meta object, next to `'migrated'`, for utility units such as Typography

> The previous `'description-only'` tag is retired. Prose-only sections live in the per-component MDX (`<component>.mdx`) as Markdown without a `<Canvas>` reference, not as story exports.

### Exclusion tags

- `'!dev'` - Exclude from the development Storybook sidebar without affecting tests
- `'!test'` - Exclude from **all three** automated test runners simultaneously: Vitest play functions, aXe WCAG compliance, and VRT snapshots. Use only when testing would produce false positives due to context the test runner cannot see — the canonical case is static-color stories, where axe evaluates contrast against the page background rather than the decorator gradient. **When you apply `'!test'` to a story, you must add a corresponding test story with a custom render and `parameters: { staticColorsDemo: true }` to restore behavioral coverage.** Do not apply `'!test'` because a story is complex, has no `play` function, or has a real accessibility issue. See [Excluding stories from tests](../../../CONTRIBUTOR-DOCS/02_style-guide/04_testing/01_testing-overview.md#excluding-stories-from-tests).

## Story types

> Story prose lives in the per-unit MDX; see the `stories-format` rule.

### Playground

First story after meta. Set args to the most common use case, this appears as the Playground/Controls preview.

```typescript
export const Playground: Story = {
  args: {
    /* most common use case */
  },
  tags: ['dev'],
};
```

**Notes:**

- Use `args` directly (not `render`) when the default render is sufficient. Only use `render: (args) => html` when you need custom rendering.
- Use `tags: ['dev']` (without `'autodocs'`) when the unit has a per-unit MDX file. The MDX is the Docs page; `'autodocs'` would error with "duplicate docs entry".
- For units without an MDX (still rendering through `DocumentTemplate.mdx`), keep `tags: ['autodocs', 'dev']`.

### Overview

Quick introduction showing the component in its most common use case. Rendered into the docs page header by `<OverviewStory />` inside `<DocsHeader />`.

```typescript
export const Overview: Story = {
  args: {
    // Most common/representative configuration
  },
  tags: ['overview'],
};
```

**Note**: Use `args` directly when possible. Only use `render: (args) =>` if you need custom HTML structure around the component.

### Anatomy

Document the component's parts as a flat, unordered list. Call out a slot name inline in the list only where a reader needs to know content is passed as a slot rather than a property to compose it correctly. Don't enumerate every content-rendering property separately; that's the API table's job. Combine variations into one story.

**Important**: bind the args the story should follow (`size=${args.size}`), so it follows `meta.args` and Controls. A render that reads no args is `render: () =>`.

```typescript
export const Anatomy: Story = {
  render: (args) => html`
    <swc-component-name size=${args.size}>Text only</swc-component-name>
    <swc-component-name size=${args.size} accessible-label="Icon only">
      <swc-icon-checkmark slot="icon"></swc-icon-checkmark>
    </swc-component-name>
    <swc-component-name size=${args.size}>
      <swc-icon-checkmark slot="icon"></swc-icon-checkmark>
      Text and icon
    </swc-component-name>
  `,
  tags: ['anatomy'],
  parameters: { flexLayout: 'row-wrap' },
};
```

The corresponding MDX prose (in the per-unit MDX, not above this export) would read:

```mdx
## Anatomy

A component-name consists of:

- **Default slot**: primary content
- **Secondary element**, provided via the `icon` slot

<Canvas of={Stories.Anatomy} />
```

### Options

Document every attribute/property not covered in Anatomy, States, or Behaviors. Consolidate related options into single stories. The recommended canonical order, mirrored in the per-component MDX, is:

| Story                     | Content                                           |
| ------------------------- | ------------------------------------------------- |
| `Sizes`                   | All size variants                                 |
| `SemanticVariants`        | Positive, informative, negative, notice, neutral  |
| `NonSemanticVariants`     | Color-coded categories (seafoam, indigo, etc.)    |
| `Quiet/Subtle/Emphasized` | Quiet, subtle, emphasized variants                |
| `Outline`                 | Outline variants                                  |
| `StaticColors`            | Static color pattern (see below)                  |
| `Positioning`             | Positioning modifiers (fixed, absolute, relative) |

```typescript
export const Sizes: Story = {
  render: () => html`
    <swc-component-name size="s" label="Small"></swc-component-name>
    <swc-component-name size="m" label="Medium"></swc-component-name>
    <swc-component-name size="l" label="Large"></swc-component-name>
  `,
  tags: ['options'],
  parameters: { flexLayout: 'row-wrap' },
};

export const SemanticVariants: Story = {
  render: (args) => html`
    ${SEMANTIC_VARIANTS.map(
      (variant) => html`
        <swc-component-name variant=${variant} size=${args.size}>
          ${variantLabels[variant]}
        </swc-component-name>
      `
    )}
  `,
  tags: ['options'],
};

export const NonSemanticVariants: Story = {
  render: (args) => html`
    ${COLOR_VARIANTS.map(
      (variant) => html`
        <swc-component-name variant=${variant} size=${args.size}>
          ${variantLabels[variant]}
        </swc-component-name>
      `
    )}
  `,
  tags: ['options'],
};
```

Prose for each story (e.g. the description of size choices, semantic variant meanings) lives in the per-unit MDX under `### Sizes`, `### Semantic variants`, etc.

#### Static color pattern

Every component with a `static-color` option uses a single `StaticColors` story (not separate `StaticBlack`/`StaticWhite`/`StaticColors` stories). Pick whichever of these two shapes fits the component's visual surface:

**Flat shape**: use when the component has no other dimension to cross with color (the common case).

```typescript
export const StaticColors: Story = {
  render: (args) => html`
    ${['white', 'black'].map(
      (color) => html`
        <swc-component-name
          static-color=${color}
          size=${args.size}
        ></swc-component-name>
      `
    )}
  `,
  parameters: { flexLayout: false, staticColorsDemo: true },
  tags: ['options', '!test'],
};
```

**Div-wrapped shape**: use when the component has additional dimensions (e.g., fill styles) that are most clearly shown together in a single story. Use structural `<div>` wrappers instead of `flexLayout` here: the `staticColorsDemo` decorator targets `:first-child` and `:last-child` to apply the dark/light background zones, so the two color groups must be direct children of the render output.

```typescript
export const StaticColors: Story = {
  render: () => html`
    <div
      style="display: flex; gap: 16px; flex-wrap: wrap; justify-content: center;"
    >
      ${FILL_STYLES.map(
        (fillStyle) => html`
          <swc-component-name
            static-color="white"
            fill-style=${fillStyle}
          ></swc-component-name>
        `
      )}
    </div>
    <div
      style="display: flex; gap: 16px; flex-wrap: wrap; justify-content: center;"
    >
      ${FILL_STYLES.map(
        (fillStyle) => html`
          <swc-component-name
            static-color="black"
            fill-style=${fillStyle}
          ></swc-component-name>
        `
      )}
    </div>
  `,
  parameters: { staticColorsDemo: true },
  tags: ['options', '!test'],
};
```

In the flat shape, `staticColorsDemo: true` enables the background zone decorator and the first/last array items automatically land in the dark/light zones; no `flexLayout` is needed (`false`, not `'row-wrap'`). In the div-wrapped shape, use structural `<div>` children instead of `flexLayout` so the decorator's `:first-child`/`:last-child` zone targeting is preserved.

### States vs. Behaviors: which tag to use

Both tags cover things that aren't the component's core Options (size, variant, style), but they answer different questions:

- **`states`**: a condition the component can be _in_ at a point in time, usually driven by a boolean or enum attribute/property (`disabled`, `selected`, `invalid`, `pending`, `indeterminate`). If you can ask "is it currently X?" and get a yes/no or single-value answer, it's a state.
- **`behaviors`**: something the component _does_ over time or in response to interaction: automatic wrapping/truncation, focus management, methods, events, and multi-step interaction patterns. If describing it requires a verb phrase ("wraps text", "delegates focus", "emits an event"), it's a behavior.

A single attribute can look like either at first glance; use the test above rather than guessing per component. For example, `pending` is a `states` tag: it's a boolean condition the button is in, even though _entering_ pending has a time-delayed visual transition. The transition itself isn't documented as a separate behavior story; the condition is documented once, under States.

### States

Combine all states into one story when possible.

```typescript
export const States: Story = {
  render: (args) => html`
    <swc-component-name size=${args.size}>Default</swc-component-name>
    <swc-component-name size=${args.size} selected>Selected</swc-component-name>
    <swc-component-name size=${args.size} disabled>Disabled</swc-component-name>
  `,
  tags: ['states'],
  parameters: { flexLayout: 'row-wrap' },
};
```

Complex states (e.g., animated indeterminate) may warrant separate stories.

```typescript
export const Indeterminate: Story = {
  tags: ['states'],
  args: {
    indeterminate: true,
  },
};
```

### Behaviors

Document automatic (built-in) behaviors, like text-wrapping, as well as, all methods, and all events.

```typescript
export const TextWrapping: Story = {
  render: () => html`
    <swc-component-name style="max-inline-size: 120px">
      Long text that wraps to multiple lines
    </swc-component-name>
  `,
  tags: ['behaviors'],
};
```

### Accessibility

Required for every component. Document features and best practices in the per-unit MDX (`## Accessibility` section).

```typescript
export const Accessibility: Story = {
  tags: ['a11y'],
};
```

The Accessibility features list and best practices for the unit live in `## Accessibility` in the per-unit MDX, not above this story export.

## Sub-components of a parent

A component that is only valid inside another one (`swc-menu-item` and `swc-menu-separator` inside `swc-menu`) still gets its own folder, docs page, stories, and tests. Three things differ:

- **Nest it in the sidebar through the story `title`, not a nested directory.** The folder stays a direct child of `components/`, and the title carries the path: `title: 'Menu/Menu item'`. A VRT file needs the full path too (`'Menu/Menu item/Menu item VRT'`); the usual `'<Component>/<Component> VRT'` shape only nests correctly for a top-level component.
- **No Playground story.** A sub-component is not independently configurable, so its Playground would only duplicate the parent's. Keep the interactive Playground on the parent, which already renders the children.
- **Render every story inside the parent.** A bare sub-component renders as an unstyled fragment and reads as a bug. Use a local `renderInMenu`-style helper so each story mounts it in context.

## JSDoc requirements

Only the **meta-level JSDoc** above the `const meta: Meta = { ... }` declaration is authored. It is rendered by the `<Description />` block at the top of the docs page (inside `<DocsHeader />`). It should describe the component's purpose, primary use case, and link to related components.

```typescript
/**
 * A `<swc-badge>` is a non-interactive visual label that displays a status,
 * category, or attribute. For interactive labels, see
 * [Button](../?path=/docs/components-button--docs).
 */
const meta: Meta = {
  title: 'Badge',
  component: 'swc-badge',
  // ...
};
```

## Accessibility requirements

All stories must demonstrate accessible usage:

1. **Include required labels** - `label`, `aria-label`, or slot content as needed
2. **Use meaningful content** - No "Lorem ipsum" placeholder text
3. **Show proper ARIA usage** - Correct attributes when applicable
4. **Never show inaccessible patterns**

| Component type      | Required                     |
| ------------------- | ---------------------------- |
| Progress indicators | `label` attribute            |
| Buttons/actions     | Visible text or `aria-label` |
| Form fields         | `<label>` or `aria-label`    |
| Images/icons        | `alt` or `aria-label`        |

```typescript
// ✅ Good
export const Sizes: Story = {
  render: () => html`
    <swc-component-name size="s" label="Uploading file"></swc-component-name>
    <swc-component-name
      size="m"
      label="Processing request"
    ></swc-component-name>
  `,
};

// ❌ Bad - missing required label
export const Sizes: Story = {
  render: () => html`
    <swc-component-name size="s"></swc-component-name>
    <swc-component-name size="m"></swc-component-name>
  `,
};
```

## Image assets

Use checked-in local images, never a third-party image service. Remote images change, rate-limit, or disappear, which breaks visual regression snapshots and offline Storybook builds. Shared images live in `gen2/packages/swc/public/images/`, which Storybook serves at `./images/`.

```typescript
// ✅ Good - checked-in local asset with meaningful alt text
'default-slot': `<img src="./images/card-preview.jpg" alt="Preview of background" />`

// ❌ Bad - third-party image service
'default-slot': `<img src="https://images.example.com/avatar.jpg" alt="User avatar" />`
```

Reuse an existing image when one fits. Add a new image to `public/images/` only when no existing one works, and keep it small. See `asset.stories.ts` and `avatar.stories.ts` for examples.
