---
description: Points to the consumer-migration-guide skill when a gen2 component consumer migration guide is being written or edited.
paths:
  - 'gen2/packages/swc/components/*/migration-guide.mdx'
excludeAgent: code-review
---

# Consumer migration guides

You're working on a consumer migration guide that helps application developers move from 1st-gen Spectrum Web Components to gen2.

Before you write or change content, load the `consumer-migration-guide` skill at `.ai/skills/consumer-migration-guide/SKILL.md`. It defines the verified source inputs, the template, and the review checklist.

Every migration guide follows these rules:

1. **Lead with the outcome.** One sentence under the H1, then **For**, **Time**, **Journey** (Migrate from Gen1, phase 5 of 8), and a linked **Before you start**. No installation section.
2. **Summarize breaking changes first.** `## Review breaking changes` is one `What changed | Before | After | Action` table, and every Action starts with a verb.
3. **Show the migration once.** `## Update your code` is one `html` block with `<!-- Before -->` and `<!-- After -->`.
4. **Link, do not repeat.** No checklist, full custom property list, or inline-styled callouts. Link to the component docs page instead.
5. **End with one next step.** The last section is `## Next step`, linking back to Migrate from Gen1.

Mechanics follow `.ai/rules/text-formatting.md`. Never hard-wrap prose.
