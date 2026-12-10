---
description: Points to the component-accessibility-specification skill when a component accessibility specification document is being written or edited.
paths:
  - 'CONTRIBUTOR-DOCS/**/component-accessibility-specification.md'
excludeAgent: code-review
---

# Component accessibility specification documents

You're working on a component accessibility specification document for a migrated or new gen2 component, including the "analyze accessibility" migration step. A 1st-gen predecessor is not required.

Before you write or change content, load the `component-accessibility-specification` skill at `.ai/skills/component-accessibility-specification/SKILL.md`. DSDS owns the component's purpose, usage, accessibility requirements, and verification plan; this Markdown document retains context only.

Use exactly four H2 sections, in this order: `Historical analysis`, `Open questions`, `Evidence limits`, and `Legacy Jira inventories`. Put one DSDS ownership link in Historical analysis; do not add Overview, References, Recommendations, Testing, or Summary checklist sections. Keep source links beside the historical analysis, question, or evidence limitation they support. If a category has no retained material, say so without inventing evidence or requirements.

Move "What it is", "When to use" / "When to use something else", and "What it is not" into public DSDS guidelines with stable IDs and original-source evidence; an entry description alone does not satisfy purpose coverage. Put semantic/interaction requirements in DSDS guidelines, verification expectations in DSDS steps, and foundational standards in DSDS references or evidence. Verify coverage before removing source content, preserve historical completion evidence and unread Jira snapshots, and do not infer passing tests or compliance. Apply this conversion only to requested components; do not rewrite unrelated accessibility documents.
