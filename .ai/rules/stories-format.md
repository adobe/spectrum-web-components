---
description: Enforces consistent file structure, section separators, meta configuration, story tags, and layout parameters for gen2 Storybook stories files. Story prose lives in per-unit MDX; the stories file is definitions-only.
paths:
  - 'gen2/packages/swc/components/*/stories/**'
  - 'gen2/packages/swc/patterns/*/*/stories/**'
  - 'gen2/packages/core/controllers/*/stories/**'
---

# Storybook stories format standards

Enforce consistent formatting and technical structure for Storybook stories files in gen2 components, patterns, and controllers.

**See also**: `.ai/rules/stories-documentation.md` for guidance on WHAT to author in the per-unit MDX (content, patterns, examples).

This rule holds the constraints that apply whenever you edit a gen2 stories file. The full reference (file structure, meta configuration, layout and decorators, story naming and ordering, tags, story types, JSDoc, accessibility requirements, and image assets) lives in the `stories-format` skill at `.ai/skills/stories-format/SKILL.md`. Load it when you write or review a stories file.

## When to apply

- Authoring or reviewing a `.stories.ts` file for a gen2 component, pattern, or controller
- Loads automatically when you work on a file matching the paths below
- Adding a new story (Playground, Options, States, Behaviors, Accessibility, etc.) and needing the right tags, layout parameters, or naming convention

## Scope

Apply to all `.stories.ts` files in:

- `gen2/packages/swc/components/*/stories/` (components)
- `gen2/packages/swc/patterns/*/*/stories/` (patterns)
- `gen2/packages/core/controllers/*/stories/` (controllers)

## Source of truth: per-unit MDX, not JSDoc

Long-form documentation lives in a **per-unit MDX file** at the unit's root, not in JSDoc comments above story exports.

| Genre      | MDX location                                |
| ---------- | ------------------------------------------- |
| Component  | `swc/components/<name>/<name>.mdx`          |
| Internal   | `swc/components/<name>/<name>.internal.mdx` |
| Pattern    | `swc/patterns/<group>/<unit>/<unit>.mdx`    |
| Controller | `core/controllers/<name>/<name>.mdx`        |

The stories file contains story **definitions** (render, args, tags, parameters). It does **not** carry prose:

- **Meta-level JSDoc** (above `const meta: Meta = { ... }`) is the only retained JSDoc — it is rendered by the `<Description />` block at the top of the docs page.
- **Story-level JSDoc** (above each `export const Foo: Story = ...`) is **not** authored. Prose for each section and story lives in the per-unit MDX alongside an explicit `<Canvas of={Stories.Foo} />` reference.

Stories without a corresponding `<Canvas>` reference in the MDX do not appear on the docs page (subject to the `'!autodocs'` / `'!dev'` global tag exclusion in `preview.ts`).

Component-specific `.usage.mdx` files are no longer used. Units without a per-unit MDX fall back to `DocumentTemplate.mdx`, which renders sections from story tags via the `SpectrumStories` block.

## Key Principles

### How stories render

- **No `render`**: the story uses `renderFromArgs`, the default render in `preview.ts`: Storybook's built-in render of `meta.component` from args, which also leaves out `''` args and lets `false` turn off a default-true property. Playground and Overview use it, so every control works. In a file whose `meta` has a `render`, write `render: renderFromArgs` on those stories.
- **Explicit `render`**: every other story writes its elements in a Lit `html` template. Bind `args.<name>` where the story should follow `meta.args` and Controls, and write fixed values as literals. A render that reads no args is `render: () =>`.
- **`meta.render`**: leave it out, except where the built-in render can't produce the markup. It sets an arg as a property whenever the element has one, so a property that doesn't reflect (such as a color handle's `color`) loses its attribute. Keep an explicit `meta.render` too when stories share a wrapper or tests reuse `meta.render`.
- **A sibling element**, such as the trigger a popover's `for` points at: add it with a story decorator, so the story stays on `renderFromArgs`.
- **"None" options and clearable values**: a select control's empty option is `undefined`, not `''`. In an explicit `html` template, bind a value that can be cleared as `attr=${args.attr || nothing}`, so it never renders `attr=""`.

```typescript
// ✅ Built-in render from args
export const Overview: Story = {
  args: { size: 'm', 'default-slot': 'Example' },
  tags: ['overview'],
};

// ✅ Several instances: html template, binding the args it should follow
export const Variants: Story = {
  render: (args) => html`
    ${VARIANTS.map(
      (variant) => html`
        <swc-badge variant=${variant} size=${args.size}>
          ${variantLabels[variant]}
        </swc-badge>
      `
    )}
  `,
  tags: ['options'],
};
```

### Documentation sections (authored in MDX)

The per-unit MDX file (`<unit>.mdx`) is the source of truth for the docs page layout. Each section is authored as Markdown with an explicit `<Canvas of={Stories.MyStory} />` reference where a story should render:

- **Anatomy** — `## Anatomy` prose + `<Canvas of={Stories.Anatomy} />`
- **Options** — `## Options` heading; for each option story, `### <Story title>` + prose + `<Canvas of={Stories.Sizes} />`
- **States** — same pattern as Options
- **Behaviors** — same pattern as Options
- **Accessibility** — `## Accessibility` prose + `<Canvas of={Stories.Accessibility} />`
- **Upcoming features** — `## Upcoming features` + prose only (no `<Canvas>`); placed before the footer so it reads as forward-looking notes after the current API/behavior
- **API** — handled by `<DocsFooter />` (rendered automatically with `<ApiTable />` for components and patterns; omitted for controllers)

See the `stories-documentation` skill at `.ai/skills/stories-documentation/SKILL.md` for full per-section authoring patterns, and `.ai/rules/stories-documentation.md` for the file template, canonical section order, and genre-specific notes (component vs pattern vs controller vs internal).

**What you need to do**: tag each story by section (`anatomy`, `options`, `states`, `behaviors`, `a11y`), then reference it from the per-unit MDX via `<Canvas of={Stories.StoryName} />`.

### Sub-components of a parent

A component that is only valid inside another one (`swc-menu-item` and `swc-menu-separator` inside `swc-menu`) still gets its own folder, docs page, stories, and tests. Three things differ:

- **Nest it in the sidebar through the story `title`, not a nested directory.** The folder stays a direct child of `components/`, and the title carries the path: `title: 'Menu/Menu item'`. A VRT file needs the full path too (`'Menu/Menu item/Menu item VRT'`); the usual `'<Component>/<Component> VRT'` shape only nests correctly for a top-level component.
- **No Playground story.** A sub-component is not independently configurable, so its Playground would only duplicate the parent's. Keep the interactive Playground on the parent, which already renders the children.
- **Render every story inside the parent.** A bare sub-component renders as an unstyled fragment and reads as a bug. Use a local `renderInMenu`-style helper so each story mounts it in context.

## Quick reference

### ❌ Don't

- Add JSDoc above any individual story export (Playground, Overview, or any other)
- Use the `'usage'` tag for new units (deprecated)
- Use the `'description-only'` tag (retired — prose-only sections live in MDX)
- Use the `'section-order'` parameter (retired — section order is hand-authored in MDX)
- Use `tags: ['autodocs', 'dev']` on a unit that has a per-unit MDX file (creates a duplicate Docs entry — use `['dev']`)
- Omit `subtitle` in meta parameters
- Use placeholder text
- Demonstrate inaccessible patterns

### ✅ Do

- Tag stories correctly: `anatomy`, `options`, `states`, `behaviors`, `a11y`
- Use `flexLayout: 'row-wrap'` for multi-item stories
- Author all story prose in the per-unit MDX file (`<unit>.mdx`)
- Keep the meta-level JSDoc above `const meta` — it drives the `<Description />` block at the top of the docs page
- Use meaningful, realistic content
- Reference each tagged story from MDX via `<Canvas of={Stories.StoryName} />`

## Checklist

- [ ] Copyright header (current year)
- [ ] Visual separators between sections
- [ ] Meta: title, component, args, argTypes, render, `parameters.docs.subtitle`, `tags: ['migrated']` (or `'controller'`)
- [ ] Internal attributes the component manages via `setAttribute` (not declared `@property`) are declared in `argTypes` with `{ table: { disable: true }, control: false }` so the Storybook helper does not round-trip and clobber them
- [ ] `title` uses sentence case, no filename labels, group is not a single-component wrapper
- [ ] Meta JSDoc description above meta object (with component links if applicable)
- [ ] Subtitle is concise and non-repetitive (plain text only, no links)
- [ ] Playground: `['dev']` tag when an MDX exists (or `['autodocs', 'dev']` for template-only fallback), no JSDoc, common use case args. Omitted entirely for a sub-component of a parent (see "Sub-components of a parent")
- [ ] Overview: `['overview']` tag, common use case args, no JSDoc on story itself
- [ ] Anatomy: flat unordered list of parts (no subsections), slot names inline where needed, `['anatomy']` tag, `flexLayout: 'row-wrap'`
- [ ] Options: all uncovered attributes, `['options']` tag, `flexLayout: 'row-wrap'`
- [ ] States: consolidated states, `['states']` tag, `flexLayout: 'row-wrap'` (if applicable)
- [ ] Behaviors: `['behaviors']` tag (if applicable)
- [ ] Accessibility: `['a11y']` tag (prose lives in MDX)
- [ ] Static colors: single `StaticColors` story (flat or div-wrapped shape) with `staticColorsDemo` (if applicable)
- [ ] No story-level JSDoc comments above any `export const`
- [ ] No `section-order` parameter on any story
- [ ] No `description-only` tag on any story
- [ ] All stories accessible with meaningful content
- [ ] Image assets: use checked-in local assets (if applicable)
- [ ] Per-unit MDX file exists at the unit root and references each section-tagged story via `<Canvas of={Stories.StoryName} />` (see `.ai/rules/stories-documentation.md`)
