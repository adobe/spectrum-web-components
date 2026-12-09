---
description: Text formatting rules for documentation and tickets. Run yarn lint:prose for the mechanical rules; this file lists the judgment rules it can't check.
paths:
  - '**/*.md'
  - '**/*.txt'
  - '**/*.mdx'
---

# Text formatting

Run `yarn lint:prose` for the mechanical rules. It reports em dashes in running prose (also in changesets), `<kbd>` chords written as one tag, hard-wrapped prose, too much bold, story-level JSDoc, third-party placeholder images and lorem ipsum, and callouts that don't use the `> ⚠️ **Important:**` form. Fix what it reports; don't restate those rules here. Tables, lists, headings, and description lines such as `**Term** — description` may use em dashes.

These rules need judgment, so no linter checks them:

- **Headings:** sentence case. Keep the standard capitalization of proper nouns, acronyms, and product names (JavaScript, CSS, GitHub, Spectrum).
- **Tense and voice:** present tense, active voice. Changelog entries use the past tense ("Added", "Fixed").
- **Concision:** one idea per sentence. Cut filler and closing sentences that repeat what the reader just saw.
- **Lists:** start each item with a capital letter, end all items the same way (all with periods or none), and use the same grammatical form in every item.
- **Abbreviations:** define them on first use, except common ones (API, CSS, HTML, ARIA).
- **Code formatting:** backticks for code, file names, element names, attributes, and values. Bold the names of UI controls on first mention in a section (for example the **Network** tab).
- **Enum values in bold bullets:** when the bold lead-in is the literal value, backtick it too: ``- **`accent`**: new, beta``. When the label differs from the value, backtick only the value: ``- **Small (`s`)**: compact spaces``.
- **CSS classes in prose:** write "the `swc-Link` class" (no leading dot when the word "class" is present) or "add `.swc-Typography--emphasized`" (dot when the word is absent), never "the `.swc-Link` class".
- **WCAG references:** link a success criterion to its W3C Understanding page, for example [WCAG 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html).
- **Jira IDs:** allowed, for example `SWC-1234` or `@todo SWC-1234`. In consumer-facing docs, also say what the ticket is about, because readers outside the team can't open it.
