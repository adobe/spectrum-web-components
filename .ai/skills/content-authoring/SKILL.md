---
name: content-authoring
description: >-
  Voice, tone, mechanics, requirement levels, and per-section writing guidance for gen2 documentation: per-unit MDX docs pages, Storybook guide pages, story subtitles and meta JSDoc, and the published AI skills in gen2/packages/ai. Adapted from Spectrum content strategy's documentation style guide. Use when writing, editing, or reviewing any gen2 docs prose, or when checking wording, capitalization, measurements, link text, key names, or WCAG citations.
---

# Content authoring

How to write gen2 documentation so it reads like one voice. The always-apply checks are in `.ai/rules/content-authoring.md`, which loads automatically for matching files. This skill holds the reasoning, the full mechanics table, and the per-section guidance.

## Scope and precedence

- **Covers:** prose in per-unit `<unit>.mdx` pages, guide pages under `gen2/packages/swc/.storybook/`, consumer migration guides, story `parameters.docs.subtitle` and meta-level JSDoc, and the published skills in `gen2/packages/ai/skills/`.
- **Agrees with other writing rules:** other rules and skills must not contradict this one on voice, tone, or mechanics. If you find a contradiction, fix the file that's wrong instead of choosing one.
- **Doesn't cover structure:** page structure stays with [`stories-documentation`](../stories-documentation/SKILL.md) (per-unit pages), [`guides-authoring`](../guides-authoring/SKILL.md) (guide pages), and [`consumer-migration-guide`](../consumer-migration-guide/SKILL.md) (migration guides). Markdown formatting, `<kbd>` markup, and CSS class conventions stay in `.ai/rules/text-formatting.md`.
- **Where this skill is silent,** follow AP style.

## 1. Ground rules

1. **Never invent content.** Every claim traces to the source code, the Spectrum design guidelines, or a person who confirmed it. Follow the **Verification and accuracy** steps in `stories-documentation` before you document an attribute, slot, event, or ARIA behavior. If nothing reliable exists, leave it out and say so in the pull request.
2. **Write it once, at the highest level it's true for.** Shared guidance lives on a guide page; a component page says only how that guidance applies to the component.
3. **Link shared wording instead of copying it.** When a WCAG criterion, state, or keyboard behavior works the way a shared guide describes, link the guide. Add a component note only to say what's different.
4. **Write everything so it could be published.** No Jira keys, wiki links, Slack threads, or other internal references in prose.

## 2. Voice and tone

1. **Write for product designers and engineers.** Assume they know product design and web development; explain a specialized term the first time it appears.
2. **Keep a straightforward, welcoming tone.** Technical can still be approachable.
3. **Lead with the answer, then the detail.** Plain words, short sentences.
4. **Use "you" for directions.** "We" means the Spectrum Web Components team; use it only to invite contact, describe a benefit, or make a strong point about intended use. Never write "I".
5. **Contractions sound conversational; the full form sounds directive.** Contractions are fine in explanations. In a guideline that tells people not to do something, write "Do not" or "Never", not "Don't".
6. **Active and passive voice are both fine.** Active sounds more directive, so prefer it for directions.
7. **No filler:** no "simply", "just", "basically", "obviously", or "it's worth noting".
8. **No internal jargon** when a plain word works: write "options", not "variant traits"; "custom property", not "mod hook".

## 3. Mechanics

| Rule                                                                                                   | Write                                                           | Not                                   |
| ------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------- | ------------------------------------- |
| Sentence case for titles, headings, table headers, links, and UI examples                              | Text field                                                      | Text Field                            |
| Component names in prose are common nouns; the element tag goes in code format                         | the quiet text field, a combobox, `<swc-text-field>`            | the Quiet Text Field                  |
| Colors, themes, and modes are common nouns                                                             | red, dark theme                                                 | Spectrum Red, Dark Theme              |
| "For example" or "such as"                                                                             | for example                                                     | e.g., i.e.                            |
| A space between a number and px in prose                                                               | 8 px                                                            | 8px                                   |
| The multiplication sign in prose                                                                       | 1.5×                                                            | 1.5x                                  |
| Tokens, custom properties, and attribute values exactly as code has them, in code format               | `accent-background-color-hover`, `--swc-button-height`, `quiet` | Accent background color hover         |
| Spell out t-shirt sizes in running text; abbreviations are fine in tables and code values              | extra-small, `size="xs"`                                        | XS                                    |
| Sentences end with a period                                                                            | Buttons start an action.                                        | Buttons start an action               |
| Use current terms                                                                                      | accent, static color                                            | call to action (CTA), over background |
| Realistic UI text in examples; a descriptive placeholder only when the item stands alone               | "Share", or "Tab 1" for a lone tab                              | "One", "Text", "Lorem ipsum"          |
| Links name the destination: the whole phrase for a standalone link, only the page name in running text | Learn more about the color system.                              | Click here                            |
| Key names                                                                                              | Tab, Shift + Tab, Space or Enter, Esc                           | Escape, Shift+Tab                     |

Code samples keep code syntax: `8px` and `size="xs"` are correct inside a code block or inline code. The prose rules apply to the words around them.

End a paragraph that leads to another page with a short, verb-led sentence, and keep the period outside the link.

## 4. Writing each section

These map the style guide's component parts to the sections in `stories-documentation`. Section order and required sections stay with that skill.

### Description

The meta-level JSDoc above `const meta` and `parameters.docs.subtitle`, which `<DocsHeader />` renders.

- **Lead with what it is,** then briefly what it's for. Write "Buttons start an action.", not "This component is used to…".
- **One to three sentences.** Detail belongs in later sections.

### Anatomy

- Name **every part**, using Spectrum's part names so tokens, design files, and docs line up.
- Give each part a short definition.
- Name a part that is itself a component after that component, such as "progress circle".

### Options

- Describe each option and each of its values.
- List the default value first and mark it "(default)".
- For an on-or-off option, say whether it's on or off by default.
- Options shared across components (size, variant, static color) use the same wording on every page. The component page lists only the values it offers.

### States

- Use Spectrum's state names: hover, keyboard focus, down, disabled, selected, dragged, required, read-only, invalid, open.
- A state that works the usual way needs no explanation. Add a note only when it works differently for this component.

### Behaviors

A behavior is how the component works out of the box, such as text wrapping or truncation. Keep it apart from usage advice, which is an opinion about using the component in a case.

### Keyboard interactions

- Name keys as in the mechanics table, wrapped in `<kbd>` per `.ai/rules/text-formatting.md`.
- Each key says what it does.
- Where keyboard content sits on the page is set by `stories-documentation`, which nests it under **Accessibility**.

### Accessibility

- The target is **WCAG 2.2 Level AA**.
- Cite each criterion by number, name, and level, and link its `WCAG22` Understanding page, such as [2.1.1 Keyboard](https://www.w3.org/WAI/WCAG22/Understanding/keyboard.html) (A).
- Link shared wording for what the criterion means. Write only how **this** component meets it.

### Implementation details

- Document the current gen2 elements (`swc-*`). Do not add 1st-gen differences or migration notes to docs pages or stories JSDoc; they belong only in the consumer migration guide.
- Omit internal implementation details and rationale (CSS grid area names, `aria-hidden="true"` on decorative elements, `ElementInternals`, `ariaLabelledByElements`, or why a slot is named a certain way) from consumer `.mdx` pages — describe only what consumers author and what users experience.
- Link to the API table instead of restating it.

### Guides and patterns

- **Guide pages:** a description, then guidance as headed sections in reading order. `guides-authoring` owns the page types and structure.
- **Pattern pages:** a description that leads with the task the pattern solves.

### When to use, How to use, and Content standards

The style guide also defines these usage sections. They're **pending a separate spike decision**. Do not add them to component or pattern pages yet. Their writing guidance is in [`references/usage-sections.md`](./references/usage-sections.md) for when the decision lands.

## 5. Requirement levels

Guidance uses the RFC 2119 levels. Pick the level, then use its wording.

| Level      | Means                                   | Write                    | Example                                         |
| ---------- | --------------------------------------- | ------------------------ | ----------------------------------------------- |
| must       | Required; no exceptions                 | "must", "always"         | Icon-only buttons must have an accessible name. |
| should     | Recommended; deviate only with a reason | "should", or a direction | Use common verbs for button labels.             |
| may        | Optional                                | "may", "can"             | You can pair a badge with an icon.              |
| should not | Avoid; deviate only with a reason       | "Do not", "Avoid"        | Do not stack alert banners.                     |
| must not   | Never                                   | "Never", "must not"      | Never use a close button for delete.            |

A don't is always should-not or must-not, never should.

## 6. Checklist

1. The description leads with what it is, in one to three sentences.
2. Every sentence ends with a period, and headings, table headers, and links are sentence case.
3. Component names are common nouns; tokens, custom properties, tags, and attribute values are in code format.
4. "For example" or "such as", never "e.g." or "i.e."; no filler words.
5. Prose measurements use `8 px`, `1.5×`, and spelled-out sizes.
6. Every don't reads "Do not" or "Never" and sits at should-not or must-not.
7. WCAG criteria are 2.2, numbered, levelled, and linked; the target is AA.
8. Shared wording is linked, not copied; nothing is invented.
