---
description: Constraints for gen2 Storybook stories files that the validators don't check. Story prose lives in the per-unit MDX; the stories file holds definitions only.
paths:
  - 'gen2/packages/swc/components/*/stories/**'
  - 'gen2/packages/swc/patterns/*/*/stories/**'
  - 'gen2/packages/core/controllers/*/stories/**'
---

# Storybook stories files

These constraints apply when you edit a gen2 `.stories.ts` file. The full reference (file structure, meta configuration, layout and decorators, naming, tags, story types, and accessibility) is in the [`stories-format` skill](../../.ai/skills/stories-format/SKILL.md). Load it when you write or review a stories file.

## Checked by validators

`yarn lint:ai` checks story tags against the allowed list in `.ai/scripts/validate-story-tags.js` and requires the `migrated` tag on the meta (except `*.internal.stories.ts`). `yarn lint:docs-pages` checks that every section-tagged story has a `<Canvas>` in the per-unit MDX.

## Not checked: follow these by hand

- **No prose in the stories file.** Prose lives in the per-unit MDX. The only JSDoc in a stories file is the meta-level JSDoc above `const meta`, which renders as the docs-page description. This is the single source for that rule; other docs link here.
- **Meta:** `title`, `component`, `args`, `argTypes`, `parameters.docs.subtitle` (plain text, no links, not a repeat of the JSDoc), and `tags: ['migrated']` (or `'controller'` for controllers). The `title` is sentence case and has no single-component wrapper group.
- **Render:** Playground and Overview have no `render`; they use `renderFromArgs`, the default render in `preview.ts` (write `render: renderFromArgs` when `meta` has a `render`). Every other story writes its elements in a Lit `html` template, binds `args.<name>` where it should follow Controls, and writes fixed values as literals. Leave out `meta.render` unless the built-in render can't produce the markup. Add a sibling element, such as a popover trigger, with a story decorator. Bind a clearable value as `attr=${args.attr || nothing}`.
- **Tags:** tag each story by section (`anatomy`, `options`, `states`, `behaviors`, `a11y`; the full list is in `.ai/scripts/validate-story-tags.js`). The Playground uses `['dev']` when a per-unit MDX exists, not `['autodocs', 'dev']`, which creates a duplicate Docs entry. Don't use the retired `usage` or `description-only` tags or the `section-order` parameter.
- **Internal attributes:** an attribute the component writes with `setAttribute` (not a declared `@property`, for example Tooltip's `actual-placement`) is declared in `argTypes` as `{ table: { disable: true }, control: false }`, so a stale arg never overwrites it.
- **Layout:** multi-item stories use `flexLayout: 'row-wrap'`. A static-color story uses the `staticColorsDemo` decorator with exactly two direct children.
- **Content:** accessible, meaningful content with required labels; no placeholder or lorem ipsum text; no inaccessible patterns.
- **Sub-components of a parent** (such as `swc-menu-item` in `swc-menu`): nest through the `title` (`'Menu/Menu item'`), no Playground, and render every story inside the parent. See the skill.
- **Images:** checked-in local assets from `gen2/packages/swc/public/images/`, never a third-party image service.
- **Separators:** visual separator comments between sections, as in the skill's file structure.
