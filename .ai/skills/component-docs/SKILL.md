---
name: component-docs
description: Looks up gen2 components' attributes, slots, CSS custom properties, and usage examples through the Storybook CLI. Use when asked about a component's API or usage, or before building UI that could reuse an existing component.
---

Run Storybook CLI commands from `gen2/packages/swc`, where Storybook 11 is installed.

Run `npx storybook skills component-docs` in a command of its own, before you read any component's source, and follow its output: it lists the `storybook tools docs` commands and when to use each. The props come from the Custom Elements Manifest, so run `yarn analyze` first when a component's API changed since the last build.
