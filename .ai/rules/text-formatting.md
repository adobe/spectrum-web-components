---
description: Text formatting and capitalization rules for documentation and tickets
paths:
  - '**/*.md'
  - '**/*.txt'
  - '**/*.mdx'
---

# Text formatting conventions

For gen2 docs pages and published AI skills, the `content-authoring` rule and skill set voice, tone, and mechanics. This rule must agree with them. If you find a contradiction, fix the file that's wrong instead of choosing one.

## When to apply

- Writing or editing any `.md`, `.txt`, or `.mdx` content; loads automatically when you work on a matching file
- Drafting prose for PR descriptions, Jira tickets, component docs, or per-unit MDX pages
- Reviewing existing prose for heading case, em dashes, `<kbd>` formatting, or Jira ticket references

## Capitalization rules

- Use sentence case for all headings and section titles (capitalize first word only)
  - Correct: "Getting started with components"
  - Incorrect: "Getting Started With Components"
- Exceptions: Proper nouns, acronyms, and technical terms should maintain their standard capitalization (for example, JavaScript, CSS, HTML, GitHub)
- Never use all caps except for:
  - Established acronyms (for example, API, HTML, CSS)
  - Severity levels (for example, SEV1, SEV2)

## Markdown formatting

- Use backticks (`) for:
  - Code snippets
  - File names
  - Element tag names, such as `<swc-button>`
  - Token names, custom properties, and attribute values, exactly as code has them
  - Technical terms
- In prose, write component names as common nouns without backticks: "the action button", "a text field", not "the Action Button"
- Use bold (\*\*) for:
  - Section headers in structured content
  - Important terms on first use
  - UI element names
- Use italics (\*) sparingly, only for:
  - Term definitions
  - Emphasis in technical explanations

### CSS class names in prose

When mentioning a CSS class in documentation:

| Context                                                         | Form                           | Example                              |
| --------------------------------------------------------------- | ------------------------------ | ------------------------------------ |
| The word "class" (or "base class" / "modifier class") is stated | Backticks, **no** leading `.`  | apply the `swc-Link` base class      |
| Class token alone (no "class" in the sentence)                  | Backticks **with** leading `.` | add `.swc-Typography--emphasized`    |
| HTML `class` attribute values                                   | Backticks, **no** leading `.`  | `<ul class="swc-Typography--links">` |
| Class column in an API / reference table                        | Backticks, **no** leading `.`  | `swc-Link--standalone`               |

Do not write "the `.swc-Link` class" — the leading `.` and the word "class" are redundant. Pick one signal.

```markdown
<!-- ❌ Bad -->

apply the `.swc-Link` class
add `swc-Typography--emphasized`

<!-- ✅ Good -->

apply the `swc-Link` class
add `.swc-Typography--emphasized`
```

## Keyboard keys

Wrap individual key names in `<kbd>` tags, including in bulleted lists and table cells: `<kbd>Tab</kbd>`, `<kbd>Enter</kbd>`, `<kbd>Home</kbd>`, `<kbd>End</kbd>`, `<kbd>Esc</kbd>`. Write "Esc", not "Escape". For chords, wrap each key separately and join with `+`: `<kbd>Shift</kbd> + <kbd>Tab</kbd>` (not `Shift+Tab` as plain text). For alternatives, join with "or": `<kbd>Space</kbd> or <kbd>Enter</kbd>`.

## Attribute and variant values in bulleted definitions

When the bolded lead-in of a bullet **is itself** the literal attribute/enum value (not a CSS class — see the CSS class table above), wrap it in backticks even though the bullet already bolds it. This applies to Options-style enumerations (semantic/non-semantic variant names, alignment or positioning keywords, static-color values):

```markdown
<!-- ❌ Bad -->

- **accent**: new, beta, prototype, draft
- **start** (default): Buttons align to the inline start

<!-- ✅ Good -->

- **`accent`**: new, beta, prototype, draft
- **`start`** (default): Buttons align to the inline start
```

When the bolded lead-in is a human-readable label that is _distinct_ from the code value (for example, a size name where the value is a single-letter code), backtick only the code, not the label:

```markdown
<!-- ❌ Bad -->

- **Small (s)**: default size; compact spaces

<!-- ✅ Good -->

- **Small (`s`)**: default size; compact spaces
```

Property names, slot names, event names, and state labels (for example, `label`, `icon slot`, `change`, **Default**, **Disabled**) are documented elsewhere with their own established conventions and are **not** in scope for this rule — do not add backticks to those.

## UI element names

Bold the names of UI elements being referenced (Storybook panel/tab names, OS settings, menu items) on first mention within a section, such as the **Network** tab, **System Settings**, **Keyboard navigation** toggle. Do not bold generic nouns that aren't a specific named control.

## Callouts

Use the `⚠️ **Important:**` blockquote form for callouts the reader must not skip, replacing plain `> **Important**:` blockquotes:

```markdown
<!-- ❌ Bad -->

> **Important**: The outline style is only valid for semantic variants.

<!-- ✅ Good -->

> ⚠️ **Important:** The outline style is only valid for semantic variants.
```

## WCAG references

The target is WCAG 2.2 Level AA. Cite criteria by their WCAG 2.2 number, such as 2.1.1, and link to the `WCAG22` Understanding pages.

Link bare WCAG success-criterion mentions to the W3C Understanding page for that criterion instead of leaving them as plain text:

```markdown
<!-- ❌ Bad -->

Ensure sufficient contrast between link text and surrounding content (WCAG 1.4.3)

<!-- ✅ Good -->

Ensure sufficient contrast between link text and surrounding content ([WCAG 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html))
```

## Lists and bullets

- Start each bullet point with a capital letter
- End every bullet that is a full sentence with a period; keep fragment-only lists consistent (all without periods)
- Use parallel structure in lists (all items should be same grammatical form)

## Technical writing style

- Use present tense
- Active and passive voice are both fine; active sounds more directive, so prefer it for directions
- Be concise and direct
- Avoid jargon unless technically necessary
- Define abbreviations on first use
- Write "for example" or "such as", never "e.g." or "i.e."

## Punctuation

### Em dashes

Do not use em dashes (`—`) in documentation prose or code comments. Replace them with the punctuation that matches the sentence's intent:

| Em dash usage                         | Replace with                  |
| ------------------------------------- | ----------------------------- |
| Clause separator                      | Semicolon (`;`)               |
| Introducing elaboration or an example | Colon (`:`) or a new sentence |
| Parenthetical aside                   | Comma or parentheses          |

```markdown
<!-- ❌ Bad -->

appearance — disabled colors and an animated spinner
fill-only — fill-style="outline" is not supported

<!-- ✅ Good -->

appearance: disabled colors and an animated spinner
fill-only; fill-style="outline" is not supported
```

## Internal references

### No Jira ticket references in documentation

Do not include Jira ticket numbers (for example, `SWC-1139`, `SWC-2034`) in documentation files, JSDoc comments, or MDX guides. They are internal tracking IDs that add no value to readers outside the team and become stale or inaccessible over time. Describe the factual constraint or behavior instead.

**Exception:** the "Related 1st-gen accessibility (Jira)" table in a component accessibility specification (`CONTRIBUTOR-DOCS/**/component-accessibility-specification.md`) lists Jira keys as plain, unlinked text, such as `SWC-1234`. Keep keys out of the rest of those docs.

```markdown
<!-- ❌ Bad -->

verify contrast on hover (SWC-1139)
tracked for a future release (SWC-2035)

<!-- ✅ Good -->

verify that the background color maintains sufficient contrast on hover
not part of the initial gen2 Button scope
```
