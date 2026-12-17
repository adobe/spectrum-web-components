---
name: test-stories
description: Runs gen2 Storybook story tests, with their axe accessibility checks, for chosen story files or for the stories a change affects. Use when verifying a component or story change before committing.
---

Run Storybook CLI commands from `gen2/packages/swc`, where Storybook 11 is installed.

Run `npx storybook skills test-stories` in a command of its own, without `head` or `tail`, and follow its output: how `npx storybook tools test run` selects story files or `--changed` stories, and how to read its result.

`yarn test` runs every story, as CI does. Use `tools test run` for the targeted run while you work, then `yarn test` before you push.
