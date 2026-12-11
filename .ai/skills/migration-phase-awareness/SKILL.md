---
name: migration-phase-awareness
description: Keeps multi-phase migration obligations in context during a session. Emits Migration Checkpoint blocks at phase completion for cross-session continuity. Apply whenever any migration-* skill is active or migration files are being edited.
---

# Migration phase awareness

When working on any part of a 1st-gen to gen2 component migration, maintain explicit awareness of which phase is active, which phases are complete, and what obligations remain — even when the conversation drifts to other topics.

## When to use this skill

Apply any time:

- A migration-\* skill has been invoked in the current session
- You are editing files that are part of a gen2 component migration
- The user references a migration phase or a component being migrated

## How to invoke

- Active automatically for the duration of a session once any `migration-*` skill runs — no separate invocation needed
- Say "check migration phase status" or "what's left for this migration" to surface it explicitly mid-session

## Before declaring a phase complete

Before ending a response that declares a migration phase complete:

1. **Quality gate:** every item in the quality gate on the phase page linked from the active phase skill.
2. **Migration plan:** read `CONTRIBUTOR-DOCS/03_project-planning/03_components/[component]/migration-plan.md` and verify that the work matches what the plan specifies for this phase. If the plan is missing, note that as a risk. Call out drift explicitly; follow the [migration plan contract](../migration-prep/references/migration-plan-contract.md).
3. **Plan checklist:** mark completed items for this phase `[x]`, fill in resolved "to be determined" values, and leave incomplete items unchecked with a note. Changing a plan decision is different: do it only after the user confirms.
4. **Conformance:** from Phase 3 on, run the `conformance` skill on the files changed in this phase, or record in the checkpoint why it is deferred.
5. **Status table:** in Phase 8, update `CONTRIBUTOR-DOCS/03_project-planning/02_workstreams/02_gen2-component-migration/01_status.md` to reflect the completed phases.

Do not silently skip incomplete items. If something cannot be completed, say so and record it in the checkpoint.

## Emit a Migration Checkpoint at phase completion

When you complete a migration phase, end your response with a Migration Checkpoint block using this exact format:

```markdown
---
**Migration Checkpoint: [Component Name]**
Phase completed: [N] — [Phase Name]
Next phase: [N+1] — [Phase Name] (invoke `migration-[skill]`)
Plan checklist: [updated | not updated — reason]
Conformance: [done | not yet run | deferred: reason]
Phase blockers: [items from this phase that are incomplete or at risk; "none" if clean — do not include future-phase concerns]
---
```

**On phase blockers:** Only include items that are genuinely unresolved within the scope of the phase just completed — known failures, skipped checklist items, plan divergence. Do not populate this field with work that belongs to future phases; those will surface when those phases run.

This block is the cross-session handoff artifact. Because this is an open-source project with multiple engineers and concurrent migrations, no shared tracking file is used. Any engineer resuming this migration in a new session should paste the most recent checkpoint as context.

## When work drifts from the migration

If you are asked to make changes or complete tasks outside the immediate migration phase — for example, fixing a bug, adjusting a story, or updating configuration — complete the requested work, then end your response with a single-line resume prompt:

> Migration paused: to continue [Component Name], invoke `migration-[active-phase-skill]`.

Use the name of the skill that was active when the drift occurred. This gives the engineer an exact phrase to resume without needing to reconstruct context.

## The phase sequence for reference

| Phase | Skill                               |
| ----- | ----------------------------------- |
| 1     | migration-prep                      |
| 2     | migration-setup                     |
| 3     | migration-api                       |
| 4     | migration-a11y                      |
| 5     | migration-styling                   |
| 6     | migration-testing, then conformance |
| 7     | migration-documentation             |
| 8     | migration-review                    |

The conformance pass is the last step of Phase 6, before Phase 7 starts. It is not optional; if it was skipped, note it in the checkpoint.
