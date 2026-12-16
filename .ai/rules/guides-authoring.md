---
description: Authoring standard for gen2 Storybook guide pages in learn-about-swc, guides, and resources. Points to the guides-authoring skill for page templates, examples, and the review checklist.
paths:
  - 'gen2/packages/swc/.storybook/learn-about-swc/**/*.mdx'
  - 'gen2/packages/swc/.storybook/guides/**/*.mdx'
  - 'gen2/packages/swc/.storybook/resources/**/*.mdx'
---

# Guide pages

You're working on a gen2 Storybook guide page. Before you write, rewrite, or review it, load the `guides-authoring` skill at `.ai/skills/guides-authoring/SKILL.md`. It holds the page templates, before-and-after examples, and the review checklist.

Every guide page follows these rules:

1. **Declare the page type.** Put `{/* page-type: tutorial | how-to | reference | explanation */}` after `<Meta />`, and follow that type's template.
2. **Lead with the outcome.** One sentence under the H1 names what the reader gets, followed by **For**, **Time** (tutorials and how-tos), and linked **Before you start** items. No preamble.
3. **One action per step, one check per section (tutorials and how-tos).** Numbered steps start with a verb, and each section of steps ends with one `You should see` sentence. A phase holds steps; a step never holds other steps. Reference and explanation pages have no steps.
4. **Restate position in a journey.** Single-page sequences group numbered steps into `## Phase N: <verb phrase>` sections, and **Time** says "across N phases." Multi-page journeys add `**Journey:** <name>, phase N of M` to the lead.
5. **Keep it scannable.** Use one H1 for the title, then H2 and H3 only. Keep five authored list items or fewer per group, use tables for comparisons, three sentences or fewer per paragraph, and 25 words or fewer per sentence.
6. **Cut tangents and repetition.** Move background to an explanation page, and link to a fact's home page instead of restating it.
7. **Troubleshoot as symptom, cause, and fix.** Title each item with what the reader sees.
8. **End with one next step.** The last section is `## Next step` with one link. Section entry pages may end with a `## Choose your path` table instead, and reference pages with no next action, such as Changelog, may omit it.

Mechanics such as sentence case, no em dashes, `<kbd>`, and callouts follow `.ai/rules/text-formatting.md`. Voice and wording follow the [`content-authoring`](../skills/content-authoring/SKILL.md) skill. If this rule and `content-authoring` disagree on wording, `content-authoring` wins. Never hard-wrap prose.
