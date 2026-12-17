---
description: Voice, tone, mechanics, and WCAG level checks for gen2 docs prose, story subtitles and meta JSDoc, and the published AI skills. Points to the content-authoring skill for the full guide.
paths:
  - 'gen2/packages/swc/**/*.mdx'
  - 'gen2/packages/core/**/*.mdx'
  - 'gen2/packages/swc/**/*.stories.ts'
  - 'gen2/packages/core/**/*.stories.ts'
  - 'gen2/packages/ai/skills/**/*.md'
---

# Content authoring

Check every sentence you write or review against this list. In `.stories.ts` files, it applies to `parameters.docs.subtitle`, meta-level JSDoc, and UI text in examples, not to code. The reasoning, the full mechanics table, and per-section guidance are in the `content-authoring` skill at `.ai/skills/content-authoring/SKILL.md`. Other writing rules must agree with this one. If you find a contradiction, fix the file that's wrong instead of choosing one.

## Checks

1. **Lead with the answer.** Plain words, short sentences. A description leads with what the thing is, in one to three sentences.
2. **Person:** "you" for directions; "we" only for the Spectrum Web Components team; never "I".
3. **Don'ts are directive:** write "Do not" or "Never", not "Don't", and keep every don't at should-not or must-not.
4. **No filler:** no "simply", "just", "basically", "obviously", or "it's worth noting".
5. **Sentence case** for headings, table headers, link text, and UI examples. Every sentence ends with a period.
6. **Component names are common nouns** in prose ("the action button"); element tags, tokens, custom properties, and attribute values go in code format exactly as code has them.
7. **"For example" or "such as"**, never "e.g." or "i.e.".
8. **Measurements in prose:** `8 px` with a space, `1.5×` with the multiplication sign, and spelled-out sizes ("extra-small", not "XS"). Code keeps code syntax.
9. **Current terms:** "accent" and "static color", not "call to action", "CTA", or "over background".
10. **Realistic UI text** in examples ("Share"), not "One", "Text", or lorem ipsum.
11. **Link text names the destination**, never "click here" or "this page".
12. **Key names:** Tab, Shift + Tab, Space or Enter, Esc (not "Escape").
13. **WCAG 2.2 Level AA** is the target. Cite criteria by number, name, and level, linked to the `WCAG22` Understanding page.
14. **Nothing is invented:** verify every attribute, slot, event, and ARIA claim against source, and keep internal references (Jira keys, wiki links) out of prose.
15. **No internal implementation details:** describe what consumers author and what users experience, not internal plumbing (CSS grid areas, `aria-hidden="true"` on decorative chrome, `ElementInternals`, `ariaLabelledByElements`, or internal design rationale). Keep those in code comments or contributor docs.

## Not required yet

Do not add or require When to use, How to use, or Content standards sections on component or pattern pages. They're pending a separate decision; the skill keeps their guidance in `.ai/skills/content-authoring/references/usage-sections.md`.
