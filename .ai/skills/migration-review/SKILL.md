---
name: migration-review
description: Phase 8 of gen1 to gen2 component migration. Use to run final checks (lint, type-check, tests, Storybook), regenerate the workstream status table, and open a PR.
---

# Migration review (Phase 8)

Phase 8 of the gen1 to gen2 component migration. The goal is final checks, then regenerating the workstream status table and opening a PR.

Start with the [migration plan contract](../migration-prep/references/migration-plan-contract.md). Review against the plan: verify that the implemented API, behavior, breaking changes, docs, and tests still match it, and treat undocumented drift as a review issue.

## Mindset

You are a gatekeeper, not a rubber stamp. Passing checks are the minimum. Read the diff as a reviewer who did not write this code: look for missing edge cases, inconsistent conventions, and anything the automated checks can't catch.

## When to use this skill

- All previous phases are complete
- The user asks to "review [component]", "finalize [component]", or "open a PR for [component]"
- The user refers to "Phase 8" of the gen2 component migration workstream

## When NOT to use

- Phase 7 is not complete — documentation and stories should be finalized before review
- You are resolving a lint, test, or build failure that belongs to an earlier phase (for example stylelint errors belong to Phase 5, failing tests to Phase 6)

## How to invoke

- "Review [component] migration"
- "PR review for [component]"
- "Phase 8 for [component] migration"

---

## Workflow

Follow **[Phase 8: Review](../../../CONTRIBUTOR-DOCS/03_project-planning/02_workstreams/02_gen2-component-migration/02_step-by-step/01_washing-machine-workflow/08_phase-8-review.md)**. It has the commands, the final checklist, and the quality gate. Use the [Verification table](../../../AGENTS.md#verification) to choose the command that proves each claim, and report each command with its result. `yarn type-check:gen2` must pass; a green build is not type evidence.

Also verify that:

- Implemented API and behavior match the approved migration plan
- Breaking changes in code are documented in the plan and reflected in the docs and the consumer migration guide
- Any drift from the plan is corrected or called out for review
- Open questions were not silently decided in code
- Any new or newly consumed shared core resource (controller, mixin, utility, directive) is in [`16_gen2-shared-resources.md`](../../../CONTRIBUTOR-DOCS/01_contributor-guides/16_gen2-shared-resources.md). This is the last gate before merge, so treat it as blocking.
- The status table is regenerated with `yarn validate:status --write`, not edited by hand
- The PR has the `run_vrt` label (or `skip_vrt` when nothing visual changed), so Chromatic runs
