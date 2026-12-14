---
name: ui-review
description: Creates a Storybook review page that shows stories rendered, on the local dev server. Use when the user asks to see components, stories, or their states in Storybook, or to check a UI change visually.
---

Run the Storybook dev server and every Storybook CLI command from `gen2/packages/swc`, where Storybook 11 is installed.

Run `npx storybook skills ui-review` in a command of its own, without `head` or `tail`, and follow its output: how to find the stories a change affects, and how to create the review with `npx storybook tools review create`.

When you create a review, end your final answer with the three lines `review create` prints, unchanged, and mention the review link nowhere else in it.
