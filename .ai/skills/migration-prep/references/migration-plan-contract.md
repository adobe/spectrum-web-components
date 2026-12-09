# Migration plan contract

Every migration phase skill (Phases 2 to 8) starts here. Read this file once per session, then read the component's plan.

## Read the plan first

The migration plan lives at `CONTRIBUTOR-DOCS/03_project-planning/03_components/[component]/migration-plan.md`. Read it before you change any file in a phase. It is the baseline for names, API shape, breaking changes, architecture, accessibility, test scope, and docs.

## What later phases consume

- `Changes overview` for approved breaking changes, additive changes, and consumer migration impact
- `gen2 API decisions` for naming, public API shape, behavior decisions, and confidence levels
- `Architecture: core vs SWC split` for component boundaries and expected file layout
- `Migration checklist` for phase-specific expectations
- `Blockers and open questions` for unresolved items that must not be silently decided in code, or the deferred-ticket table in that section once the plan is final
- `Decision log` for settled decisions and their rationale (keyed by the original `Q`/`B`/`C` id); consult it before you re-open a question that looks unresolved elsewhere

## Precedence

1. **The plan overrides the phase page.** The washing machine phase pages describe the typical component; the plan describes this component. When they conflict, follow the plan.
2. **Architecture sections override the checklist.** If a checklist item contradicts `Architecture: core vs SWC split`, `Shared semantics reuse`, or a similar architecture section, the architecture section governs. Flag the contradiction and propose the checklist fix; change the plan only after the user confirms.
3. **Deferred items are out of scope.** Items the plan defers to follow-up tickets stay deferred, even if they appear in an API table.

## Drift rule

If implementation, tests, docs, or review findings need to deviate from the approved plan:

1. Do not silently proceed
2. Call out the drift explicitly
3. Recommend whether the plan or the code, docs, or tests should change.
4. Align with the user before you lock in the divergence. Change plan decisions only after the user confirms them in the current session; then scan the whole plan for sections the change affects.

Marking checklist items done and recording settled questions in the `Decision log` is progress tracking, not a plan change, and needs no confirmation.

## When the plan is missing or incomplete

The plan is the preferred baseline, not an automatic blocker. If it is missing, stale, or intentionally incomplete:

1. Gather the minimum context for the current phase directly from source material.
2. Say that the phase is proceeding without a complete approved plan.
3. Treat the resulting ambiguity or drift risk as an explicit caveat.
4. Pause only if the missing plan prevents a confident recommendation or would materially affect API, behavior, accessibility, test scope, documentation, or review outcomes.

## Review standard

- Treat undocumented drift from the plan as a review issue.
- Do not silently resolve open questions in code
- Keep docs and tests consistent with the approved plan.
