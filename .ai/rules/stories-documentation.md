---
description: Constraints for the per-unit MDX docs page of gen2 components, internal components, patterns, and controllers that the docs-page validator doesn't check. Story prose lives in MDX, and gen1 differences live in the consumer migration guide.
paths:
  - 'gen2/packages/swc/components/*/*.mdx'
  - 'gen2/packages/swc/patterns/*/*/*.mdx'
  - 'gen2/packages/core/controllers/*/*.mdx'
---

# Per-unit MDX docs pages

These constraints apply when you edit a per-unit MDX docs page (`<unit>.mdx` or `<unit>.internal.mdx`), not a `migration-guide.mdx`. The full procedure (section patterns, the Helpers section, verification against source, and writing guidelines) is in the [`stories-documentation` skill](../../.ai/skills/stories-documentation/SKILL.md). Load it when you write or review a docs page.

## Checked by `yarn lint:docs-pages`

Run `yarn lint:docs-pages` while you author. It runs in `yarn lint:ai` and CI, and reports:

- a missing or duplicate `<Meta of={...} />`, and a missing `<DocsFooter />`
- unknown or out-of-order `##` section headings for the unit's genre
- section-tagged stories with no `<Canvas of={Stories.X} />`, and `<Canvas>` references to exports that don't exist
- `###`/`####` headings and the stories `title` that aren't sentence case (components and internal components)

The allowed `##` sections and their order are defined in `scripts/validate-docs-pages.js` (shared with the story tag validator through `.ai/facts.json`). For components, internal components, and patterns: Anatomy, Usage, Options, States, Behaviors, Accessibility, Full pattern, Upcoming features, API, Appendix, Feedback. For controllers: What it does, Basic usage, Usage, Options, States, Behaviors, Accessibility, Upcoming features, API, Appendix, Feedback. Skip sections that don't apply.

## Not checked: follow these by hand

- **Blocks import path:** components and internal components import `DocsHeader` and `DocsFooter` from `'../../.storybook/blocks'`, patterns from `'../../../.storybook/blocks'`, controllers from `'../../../swc/.storybook/blocks'`. Put `<DocsHeader />` right after `<Meta>`.
- **Story titles:** a per-story `### Title` matches the story's rendered name exactly. Multi-word exports need a sentence-case `.storyName` override (for example `TextWrapping.storyName = 'Text wrapping'`).
- **Single-story sections:** when a section has one story whose rendered name equals the `##` heading, don't repeat it as a `###` heading.
- **Untagged stories:** don't add a `<Canvas>` for a story without a section tag. The section tags are listed in `.ai/facts.json`.
- **Heading levels:** prose inside a section starts at `###`; `##` is only for sections.
- **Anatomy:** a flat, unordered list of parts with no `###`/`####` subsections. Name slots inline only where composition needs it. Controllers have no Anatomy section.
- **Upcoming features:** prose only, no `<Canvas>`, placed before the footer.
- **Controllers:** a hand-authored `## API` section before `<DocsFooter />`, and `meta.tags` contains `'controller'` so the footer omits `<ApiTable />`.
- **Accuracy:** every attribute, slot, event, method, and ARIA claim exists in the source. Follow the Verification and accuracy steps in the skill before you document one.
- **Coverage:** document every option, state, method, event, and automatic behavior, and an Accessibility section with features and best practices.
- **gen2 only:** no gen1 comparisons, "new in gen2" notes, or migration callouts. They belong in the consumer migration guide.
- **Examples:** accessible, meaningful content, with no placeholder text.
- **Prose:** stories files carry no prose; see the `stories-format` rule. Run `yarn lint:prose` for the mechanical writing rules.
