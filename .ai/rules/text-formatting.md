---
description: Text formatting rules for documentation and tickets. Run yarn lint:prose for the mechanical rules; this file lists the judgment rules it can't check.
paths:
  - '**/*.md'
  - '**/*.txt'
  - '**/*.mdx'
---

# Text formatting

For gen2 docs pages and published AI skills, the `content-authoring` rule and skill set voice, tone, and mechanics. This rule must agree with them. If you find a contradiction, fix the file that's wrong instead of choosing one.

Run `yarn lint:prose` for the mechanical rules. It reports em dashes in running prose (also in changesets), `<kbd>` chords written as one tag, hard-wrapped prose, too much bold, third-party placeholder images and lorem ipsum, and callouts that don't use the `> ⚠️ **Important:**` form. Fix what it reports; don't restate those rules here. Tables, lists, headings, and description lines such as `**Term** — description` may use em dashes.

These rules need judgment, so no linter checks them:

- **Headings:** sentence case. Keep the standard capitalization of proper nouns, acronyms, and product names (JavaScript, CSS, GitHub, Spectrum).
- **Tense and voice:** present tense. Active and passive voice are both fine; prefer active for directions. Changelog entries use the past tense ("Added", "Fixed").
- **Concision:** one idea per sentence. Cut filler and closing sentences that repeat what the reader just saw. Write "for example" or "such as", never "e.g." or "i.e.".
- **Lists:** start each item with a capital letter, end every full-sentence item with a period (keep fragment-only lists without), and use the same grammatical form in every item.
- **Abbreviations:** define them on first use, except common ones (API, CSS, HTML, ARIA).
- **Code formatting:** backticks for code, file names, element tags (`<swc-button>`), tokens, custom properties, attributes, and values. Component names in prose are common nouns without backticks ("the action button"). Bold the names of UI controls on first mention in a section (for example the **Network** tab).
- **Keys:** wrap each key in `<kbd>` and join chords with `+` (`<kbd>Shift</kbd> + <kbd>Tab</kbd>`) and alternatives with "or". Write "Esc", not "Escape".
- **Enum values in bold bullets:** when the bold lead-in is the literal value, backtick it too: ``- **`accent`**: new, beta``. When the label differs from the value, backtick only the value: ``- **Small (`s`)**: compact spaces``.
- **CSS classes in prose:** write "the `swc-Link` class" (no leading dot when the word "class" is present) or "add `.swc-Typography--emphasized`" (dot when the word is absent), never "the `.swc-Link` class".
- **WCAG references:** the target is WCAG 2.2 Level AA. Link a success criterion to its `WCAG22` Understanding page, for example [WCAG 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html).
- **Jira IDs:** allowed as plain, unlinked text in code, code comments, CONTRIBUTOR-DOCS, migration plans, and component accessibility specifications (for example `SWC-1234` or `@todo SWC-1234`). Keep them out of consumer-facing gen2 docs (per-unit MDX pages, migration guides, guide pages, story subtitles and meta JSDoc, changesets); there, describe the constraint or behavior instead.
