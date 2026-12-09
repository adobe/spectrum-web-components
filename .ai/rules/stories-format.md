---
description: Constraints for gen2 Storybook stories files that the validators don't check. Story prose lives in the per-unit MDX; the stories file holds definitions only.
paths:
  - 'gen2/packages/swc/components/*/stories/**'
  - 'gen2/packages/swc/patterns/*/*/stories/**'
  - 'gen2/packages/core/controllers/*/stories/**'
---

# Storybook stories files

These constraints apply when you edit a gen2 `.stories.ts` file. The full reference (file structure, meta configuration, layout and decorators, naming, tags, story types, and accessibility) is in the [`stories-format` skill](../skills/stories-format/SKILL.md). Load it when you write or review a stories file.

## Checked by validators

`yarn lint:ai` checks story tags against the allowed list in `.ai/scripts/validate-story-tags.js` and requires the `migrated` tag on the meta (except `*.internal.stories.ts`). `yarn lint:docs-pages` checks that every section-tagged story has a `<Canvas>` in the per-unit MDX. ESLint reports story-level JSDoc.

## Not checked: follow these by hand

- **No prose in the stories file.** Prose lives in the per-unit MDX. The only JSDoc in a stories file is the meta-level JSDoc above `const meta`, which renders as the docs-page description. This is the single source for that rule; other docs link here.
- **Meta:** `title`, `component`, `args`, `argTypes`, `render`, `parameters.docs.subtitle` (plain text, no links, not a repeat of the JSDoc), and `tags: ['migrated']` (or `'controller'` for controllers). The `title` is sentence case and has no single-component wrapper group.
- **Spread `...args`** into every template call in a custom `render`, so controls and Playground args still apply: `template({ ...args, size: 's' })`, not `template({ size: 's' })`. Use plain `args` when the default render is enough.
- **Tags:** tag each story by section (`anatomy`, `options`, `states`, `behaviors`, `a11y`; the full list is in `.ai/scripts/validate-story-tags.js`). The Playground uses `['dev']` when a per-unit MDX exists, not `['autodocs', 'dev']`, which creates a duplicate Docs entry. Don't use the retired `usage` or `description-only` tags or the `section-order` parameter.
- **Internal attributes:** an attribute the component writes with `setAttribute` (not a declared `@property`, for example Tooltip's `actual-placement`) is declared in `argTypes` as `{ table: { disable: true }, control: false }`, so the Storybook helper doesn't round-trip and clobber it.
- **Layout:** multi-item stories use `flexLayout: 'row-wrap'`. A static-color story uses the `staticColorsDemo` decorator with exactly two direct children.
- **Content:** accessible, meaningful content with required labels; no placeholder or lorem ipsum text; no inaccessible patterns.
- **Images:** checked-in local assets from `gen2/packages/swc/public/images/`, never a third-party image service.
- **Separators:** visual separator comments between sections, as in the skill's file structure.
