# Usage sections: When to use, How to use, Content standards

> ⚠️ **Important:** These sections are pending a separate spike decision. Do not add them to component or pattern pages, and do not flag their absence in review, until that decision lands. This file keeps the writing guidance ready.

## When to use

The first question the documentation answers: is this the right component at all?

- **Belongs here:** when to use it, when not to, and what to use instead. Examples: "Checkbox vs. radio button", "Use alert banners only for system-level messages", "Do not overuse dividers", "Use a tag field instead of a text field with a tag group".
- **Doesn't belong here:** how to use it well once chosen, such as options, sizing, placement, writing, or how many. Those go in How to use.
- **An item is never in both sections.** If an item is about choosing the component, move it to When to use.

### Recommending a different component

When another component fits a case better, say so here. Component accessibility specifications often record this as "when to use something else", so start there.

1. **Name the case, then the component:** "For a single on-or-off setting, use a switch."
2. **Link the alternative** as a common noun in running text, such as `use a [switch](...)`.
3. **Give the reason in one sentence,** usually the semantics or interaction that differs, such as a role, a keyboard pattern, or whether the choice is exclusive.
4. **Base it on a source:** Spectrum design guidance, the component's accessibility specification, or the ARIA Authoring Practices Guide. Do not invent alternatives.
5. **Recommend only components that exist in gen2.** If the better fit isn't available yet, describe the pattern without naming a component.

## How to use

How to use it well once it's the right choice. Each guideline has a title, a statement, and a level.

1. **Title:** starts with a verb, specific and positive. Write "Place rule below header", not "Placement".
2. **Statement:** builds on the title with one or two lines of detail and an example. For example: "Use common verbs for button labels. Most labels start with a verb and are no longer than 4 words in English: 'Sign up for updates', not 'Submit'."
3. **Level:** say how firm it is, using the requirement levels in [the skill](../SKILL.md). A don't is always should-not or must-not.
4. **Example** (optional, recommended): a story or an image. Give images alt text that says what the example shows.

Keep behaviors and usage apart. A behavior is how it works out of the box, such as text wrapping; it goes in Behaviors. A usage guideline is an opinion about using it in a case, best shown with do and don't examples.

## Content standards

How to write labels and other text in the component. Same title, statement, and level format as How to use. Recommended for components with text in the actions, inputs, feedback, navigation, and containers categories.

## Patterns

A pattern page would carry When to use, How to use, and Accessibility, with Content standards recommended.
