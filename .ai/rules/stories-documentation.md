---
description: Authoring guide for the per-unit MDX docs page for gen2 components, internal components, patterns, and controllers. Covers section content, accessible examples, and checking 1st-gen for missing content. Story prose lives in MDX, not in JSDoc above story exports.
paths:
  - 'gen2/packages/swc/components/*/*.mdx'
  - 'gen2/packages/swc/patterns/*/*/*.mdx'
  - 'gen2/packages/core/controllers/*/*.mdx'
---

# Per-unit MDX authoring standards

Authoring guide for the per-unit MDX file that powers each Storybook Docs page. Applies to all four gen2 genres: components, internal components, patterns, and controllers.

**See also**: `.ai/rules/stories-format.md` for the stories file (`.stories.ts`) structure and conventions.

This rule holds the constraints that apply whenever you edit a per-unit MDX docs page, excluding any `migration-guide.mdx`. The full procedure (documentation structure, the Helpers section, section patterns, checking 1st-gen for missing content, verification and accuracy, and general guidelines) lives in the `stories-documentation` skill at `.ai/skills/stories-documentation/SKILL.md`. Load it when you write or review a docs page, and always follow its **Verification and accuracy** steps before you document an attribute, slot, event, or ARIA behavior.

## When to apply

- Authoring or reviewing a per-unit `<unit>.mdx` docs page for a gen2 component, internal component, pattern, or controller
- Loads automatically when you work on a file matching the paths below
- Verifying documentation prose against the component's actual implementation to avoid hallucinated attributes, slots, or ARIA claims

## Scope

Apply to per-unit MDX files in:

- `gen2/packages/swc/components/<name>/<name>.mdx` (components)
- `gen2/packages/swc/components/<name>/<name>.internal.mdx` (internal components — production builds exclude these)
- `gen2/packages/swc/patterns/<group>/<unit>/<unit>.mdx` (patterns)
- `gen2/packages/core/controllers/<name>/<name>.mdx` (controllers)

## Authoring surface: per-unit MDX

Long-form documentation lives in the per-unit MDX file at the unit's root, not in JSDoc above story exports. The MDX file is the source of truth for the Docs page layout and prose.

### File template

```mdx
import { Canvas, Meta } from '@storybook/addon-docs/blocks';
import { DocsFooter, DocsHeader } from '../../.storybook/blocks'; // components
// or '../../../.storybook/blocks' for patterns
// or '../../../swc/.storybook/blocks' for controllers

import * as Stories from './stories/<unit>.stories';

<Meta of={Stories} />

<DocsHeader />

## Anatomy

...prose...

<Canvas of={Stories.Anatomy} />

## Options

### Sizes

...prose...

<Canvas of={Stories.Sizes} />

## States

...prose (single-story section whose story name matches the heading — no `### States`; see "Single-story sections")...

<Canvas of={Stories.States} />

## Behaviors

### Text wrapping

...prose...

<Canvas of={Stories.TextWrapping} />

## Accessibility

...prose with `### Features` and `### Best practices` subheadings...

<Canvas of={Stories.Accessibility} />

## Upcoming features

...prose only, no Canvas...

<DocsFooter />
```

### Canonical section order

`DocumentTemplate.mdx` (the fallback template for units without a per-unit MDX) renders sections in this same order, so converted units and unconverted units sit side-by-side without surprises:

1. **Anatomy** — `hideTitle` semantics: no per-story `###` heading
2. **Usage** — `hideTitle` semantics (controllers; describes how to instantiate)
3. **Options** — per-story `### Title` headings appear
4. **States** — per-story `### Title` headings appear
5. **Behaviors** — per-story `### Title` headings appear
6. **Accessibility** — `hideTitle` semantics
7. **Full pattern** — per-story `### Title` headings appear (patterns only)
8. **Upcoming features** — `hideTitle` semantics; prose-only sections allowed (no `<Canvas>`). Positioned before the footer so it reads as forward-looking notes after the current API/behavior, not as a preamble before Options.
9. **API** — rendered by `<DocsFooter />`. Controllers ship a hand-authored `## API` ahead of `<DocsFooter />` with a Methods/Events/Options table; `<DocsFooter />` omits `<ApiTable />` when `meta.tags` contains `'controller'`.
10. **Appendix** — `hideTitle` semantics; prose-only.
11. **Feedback** — rendered by `<DocsFooter />`.

### Genre-specific notes

| Topic                                | Component                   | Internal                          | Pattern                        | Controller                                           |
| ------------------------------------ | --------------------------- | --------------------------------- | ------------------------------ | ---------------------------------------------------- |
| MDX path                             | `components/<n>/<n>.mdx`    | `components/<n>/<n>.internal.mdx` | `patterns/<g>/<n>/<n>.mdx`     | `controllers/<n>/<n>.mdx`                            |
| Blocks import path                   | `'../../.storybook/blocks'` | `'../../.storybook/blocks'`       | `'../../../.storybook/blocks'` | `'../../../swc/.storybook/blocks'`                   |
| Meta tag for `DocsFooter` API branch | `'migrated'`                | n/a                               | n/a                            | `'controller'` (omits `<ApiTable />`)                |
| Anatomy section                      | required (DOM-bearing)      | required if applicable            | required (DOM-bearing)         | omitted (controllers have no DOM)                    |
| Production build inclusion           | yes                         | no (`.internal.mdx` excluded)     | yes                            | yes (dev) — core docs excluded from production build |

### Per-story title rules

Per-story `### Title` headings (in sections with `hideTitle=false`: Options, States, Behaviors, Full pattern) must match the story's rendered name exactly, and that rendered name must be sentence case (see "Documentation style" below):

- If the story has an explicit `<Story>.storyName = '...'` override, use that exact string.
- Otherwise, use the export name as rendered by Storybook. This only produces a valid title for single-word exports, where the default rendering is already sentence case (`Sizes` → `Sizes`). For multi-word exports, Storybook's default PascalCase → Title Case conversion capitalizes every word, which is **not** sentence case — add a `.storyName` override (see stories-format.md's story-naming pattern) so the rendered title is sentence case.

Examples:

| Export name                                                       | Rendered title          |
| ----------------------------------------------------------------- | ----------------------- |
| `Sizes`                                                           | `Sizes`                 |
| `TextWrapping` with `.storyName = 'Text wrapping'`                | `Text wrapping`         |
| `InActionButton` with `.storyName = 'In action button'`           | `In action button`      |
| `ActivationModes` with `.storyName = 'Activation modes'`          | `Activation modes`      |
| `SemanticVariants` with `.storyName = 'Semantic variants'`        | `Semantic variants`     |
| `NonSemanticVariants` with `.storyName = 'Non-semantic variants'` | `Non-semantic variants` |

### Single-story sections

When a section has only one story, and that story's rendered name is identical to the `## Section` heading (for example, a single `States` story named `States`), omit the `### Title` subheading. Author the prose directly under `## Section`, with the `<Canvas>` reference immediately below it. A `## States` heading followed immediately by a `### States` subheading is redundant; collapse it to one heading. (`button.mdx`, `color-handle.mdx`.)

If a single-story section's rendered name _differs_ from the `## Section` heading (for example, a `## Behaviors` section whose only story renders as "Toggle behavior"), keep the `### Title` subheading. It's adding real information there, not repeating the section title.

### Untagged stories do not appear

Stories without any section tag (`anatomy`, `options`, `states`, `behaviors`, `a11y`, `upcoming`, `appendix`, `full-pattern`, `api`) are not surfaced on the Docs page (subject to the global `'!autodocs'` / `'!dev'` exclusion in `preview.ts`). Do not author a `<Canvas of={...}>` for an untagged story in MDX; that would surface content production does not render.

### Self-check with `yarn lint:docs-pages`

Run `yarn lint:docs-pages` during authoring to confirm a per-unit MDX file satisfies the structural rules above. The check walks every in-scope MDX file and reports:

- Missing or duplicate `<Meta of={...} />` declarations
- Unknown or out-of-order `##` section headings
- Section-tagged stories that have no `<Canvas of={Stories.X} />` reference in the MDX
- `<Canvas>` references that point to a story export that does not exist

The same checks run inside `yarn lint:ai` and in CI, so a green run locally means the docs page conforms to the published rules.

## Checklist

When creating or updating documentation:

### Stories file (`<unit>.stories.ts`)

- [ ] Overview story with common use case (tag: `'overview'`)
- [ ] Meta-level JSDoc above `const meta` (explains unit purpose, links to related units)
- [ ] `parameters.docs.subtitle` is concise and non-repetitive (plain text, no links)
- [ ] Helpers section for shared label mappings and utilities (if applicable)
- [ ] Proper story tags for all sections (`anatomy`, `options`, `states`, `behaviors`, `a11y`, `upcoming` as applicable; `controller` on meta for controllers)
- [ ] Playground uses `tags: ['dev']` (not `['autodocs', 'dev']`) when a per-unit MDX exists
- [ ] No story-level JSDoc comments above any `export const`
- [ ] No `section-order` parameter; no `description-only` tag

### Per-unit MDX (`<unit>.mdx`)

- [ ] File exists at the unit root with the correct relative import path for `DocsHeader` / `DocsFooter`
- [ ] `<Meta of={Stories} />` declared exactly once
- [ ] `<DocsHeader />` at the top, `<DocsFooter />` at the bottom
- [ ] Sections appear in the canonical order (Anatomy → Usage → Options → States → Behaviors → Accessibility → Full pattern → Upcoming features → API → Appendix → Feedback) — skip sections that do not apply
- [ ] Every section-tagged story is referenced via `<Canvas of={Stories.StoryName} />`
- [ ] Per-story `### Title` headings match Storybook's rendered story names and are sentence case (single-word exports render as-is; multi-word exports need an explicit `.storyName` override — see "Per-story title rules")
- [ ] No `<Canvas>` references to untagged stories
- [ ] Controllers: hand-authored `## API` section ahead of `<DocsFooter />`; `meta.tags` contains `'controller'` so `<ApiTable />` is omitted
- [ ] Anatomy: parts listed as a flat, unordered list with no `###`/`####` subsections (components and patterns)
- [ ] Slot names called out inline in the Anatomy list only where needed for composition clarity (not a separate slot inventory)
- [ ] All configuration options documented
- [ ] All states documented
- [ ] Methods documented (if applicable)
- [ ] Events documented (if applicable)
- [ ] Automatic behaviors explained
- [ ] Comprehensive accessibility section with features and best practices
- [ ] All examples use accessible, meaningful content

### Cross-checks

- [ ] **Checked 1st-gen README.md for missing content or differences**
- [ ] **No 1st-gen differences or migration notes on the page; record them in the consumer migration guide**
- [ ] **Verified against component implementation** (no hallucinations)
- [ ] All slots verified in component source
- [ ] All properties verified with `@property` decorators
- [ ] ARIA attributes verified in component code
- [ ] Methods and events verified in implementation
- [ ] Docs page renders cleanly in Storybook with no console errors and all sections in the canonical order
