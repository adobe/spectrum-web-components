---
description: Points to the component-accessibility-specification skill when a component accessibility specification document is being written or edited.
paths:
  - 'CONTRIBUTOR-DOCS/**/component-accessibility-specification.md'
excludeAgent: code-review
---

# Component accessibility specification documents

You're working on a component accessibility specification document for a migrated or new gen2 component, including the "analyze accessibility" migration step. A 1st-gen predecessor is not required.

Before you write or change content, load the `component-accessibility-specification` skill at `.ai/skills/component-accessibility-specification/SKILL.md`. It defines the required section order, the ARIA recommendations structure, Shadow DOM guidance, keyboard and focus conventions, and the testing table format.

For DSDS extraction or reconciliation, follow the skill's approved context-document exception instead of recreating the standalone template. Move "What it is", "When to use" / "When to use something else", and "What it is not" into public DSDS guidelines with stable IDs and original-source evidence; an entry description alone does not satisfy purpose coverage. Verify each migrated topic before removing the covered Markdown sections, then retain one ownership pointer and unique context, unresolved questions, and legacy evidence.
