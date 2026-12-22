<!-- Generated breadcrumbs - DO NOT EDIT -->

[CONTRIBUTOR-DOCS](../../../README.md) / [Project planning](../../README.md) / [Workstreams](../README.md) / [gen2 Component Migration](README.md) / Migration project planning (Epics and tickets)

<!-- Document title (editable) -->

# Migration project planning (Epics and tickets)

<!-- Generated TOC - DO NOT EDIT -->

<details open>
<summary><strong>In this doc</strong></summary>

- [TODO: Greenfield gen2 contributor guide](#todo-greenfield-gen2-contributor-guide)
- [Epics and tickets](#epics-and-tickets)
    - [Rationale](#rationale)
    - [Epic template](#epic-template)
    - [Ticket list](#ticket-list)
    - [Mapping: tickets to phases](#mapping-tickets-to-phases)
    - [Badge example](#badge-example)
    - [When to split or combine tickets](#when-to-split-or-combine-tickets)
    - [Tracking recommendation](#tracking-recommendation)
    - [Quality gate checklist (for Epic closure)](#quality-gate-checklist-for-epic-closure)

</details>

<!-- Document content (editable) -->

This doc is **project-management guidance** for tracking a component migration in Jira (or similar). For the technical sequence, quality gates, and phase checklists, use the [washing machine workflow](02_step-by-step/01_washing-machine-workflow/README.md).

## TODO: Greenfield gen2 contributor guide

> **Planned:** A separate contributor guide for **new** gen2 components **without** a gen1 counterpart is not written yet (Rise outlined this track). The [washing machine workflow](02_step-by-step/01_washing-machine-workflow/README.md) applies only when a gen1 package exists or is the migration target. **Add the Jira epic or ticket link here** when it is filed.

---

## Epics and tickets

Use one **Epic** per component migration and create **standard tickets** aligned to the 8 washing machine phases. This keeps scope clear, makes progress visible, and gives a consistent structure for planning and review.

- **One feature branch per Epic** (e.g. `gen2/migrate-<component>`). All migration work lands there first—not on `main` until the Epic is finished.
- **Tickets 1–5:** Each ticket is delivered as a **PR merged into that feature branch**. Close the ticket when the PR is merged; the branch should always carry the integrated result of completed phases.
- **Ticket 6 (Phase 8: Review):** After **all seven** prior phase PRs are merged into the feature branch, run **final Q&A** on the full integration (`yarn lint:gen2`, `yarn type-check:gen2`, Storybook, checklist, regenerated status table; see [Phase 8](02_step-by-step/01_washing-machine-workflow/08_phase-8-review.md)). Then **merge the feature branch to `main`** (or your repo’s default integration branch). Phase 8 is the last gate before that merge.

### Rationale

- **One Epic per component:** One migration = one Epic. All phase-level work is linked under it, so backlogs and boards stay easy to filter and report on. Follow-up work outside of the MVP scope should be added into a separate epic (use the Gen 2 migration epic). 
- **Tickets aligned to phases:** Each phase becomes a ticket (or a small set). Acceptance criteria map to the phase’s “What to do” and quality gate in the [washing machine workflow](02_step-by-step/01_washing-machine-workflow/README.md), so the guide and the tickets stay in sync.
- **Consistent naming:** Same ticket titles across components (e.g. “Migrate [Component] — API”) so teams know what to expect and can reuse templates.

### Epic template

**Title:** `[Migration] gen2 [Component]`

- Branching: use a **dedicated feature branch** for this Epic; **tickets 1–5** merge via PR into that branch; **ticket 6** is final QA on the integrated branch, then **merge the feature branch to `main`**.

- Migrate [Component] from gen1 to gen2 following the [washing machine workflow](02_step-by-step/01_washing-machine-workflow/README.md).
- Scope: core base + types, SWC component, styles, a11y, tests, stories, and PR.
- Branching: use a **dedicated feature branch** for this Epic; **tickets 1–5** merge via PR into that branch; **ticket 6** is final Q&A on the integrated branch, then **merge the feature branch to `main`**.
- Reference: gen2 Badge (`gen2/packages/core/components/badge/`, `gen2/packages/swc/components/badge/`).

**Child issues:** Link the phase tickets (or combined tickets) as subtasks or “is blocked by” / “blocks” as appropriate. The last ticket should depend on all previous tickets being merged into the feature branch.

### Ticket list

Create one ticket per phase (or combine where it makes sense; see guidance below). Treat **each ticket as one PR** that merges into the Epic’s **feature branch**—except that **ticket 6** is the **final Q&A on that branch** and ends with **merging the feature branch to `main`**. 

Note that as of 8 May 2026, tickets correspond to multiple phases.

| Ticket | Phase | Key deliverables |
|--------|--------|-------------------|
| Migration plan | 1 | Migration plan; component analysis read or created; breaking changes listed. |
| File structure, API, Typescript, and accessibility | 2 | Core and SWC folders and files created; build passes; component importable. |
| File structure, API, Typescript, and accessibility | 3 | Types in core; base and SWC API; JSDoc and @internal. |
| File structure, API, Typescript, and accessibility | 4 | APG pattern applied; ARIA and keyboard; a11y tests. |
| Full visual fidelity | 5 | CSS migrated; tokens and variants; render() with classMap. |
| Code style conformance and testing | 6 | Unit and a11y tests pass; coverage in place. |
| Documentation and consumer migration guide | 7 | Per-component MDX docs page; finalized stories file (drop `'autodocs'`, complete Accessibility story); public-API JSDoc on `Component.ts`; consumer migration guide if needed. |
| Review & PR | 8 | Final Q&A on feature branch with phases 1–7 merged; checklist and status table done; **feature branch merged to `main`**. |

Copy the corresponding phase’s “What to do,” “What to check,” and “Quality gate” from the [washing machine workflow](02_step-by-step/01_washing-machine-workflow/README.md) into each ticket’s description or acceptance criteria.

### Mapping: tickets to phases

| Ticket | Phase | Key deliverables |
|--------|--------|-------------------|
| Preparation | 1 | Migration plan; component analysis read or created; breaking changes listed. |
| Setup | 2 | Core and SWC folders and files created; build passes; component importable. |
| API migration | 3 | Types in core; base and SWC API; JSDoc and @internal. |
| Accessibility | 4 | APG pattern applied; ARIA and keyboard; a11y tests. |
| Styling | 5 | CSS migrated; tokens and variants; render() with classMap. |
| Testing | 6 | Unit and a11y tests pass; coverage in place. |
| Documentation | 7 | Per-component MDX docs page; finalized stories file (drop `'autodocs'`, complete Accessibility story); public-API JSDoc on `Component.ts`; consumer migration guide if needed. |
| Review & PR | 8 | Final Q&A on feature branch with phases 1–7 merged; checklist and status table done; **feature branch merged to `main`**. |

### Badge example

- **Epic:** `[Migration] gen2 Badge`
- **Tickets:** “Migrate Badge — Preparation,” “Migrate Badge — Setup,” … “Migrate Badge — Review & PR.”
- Link each ticket to the [washing machine workflow](02_step-by-step/01_washing-machine-workflow/README.md) and to the Badge paths (core and SWC). Use the [Reference: Badge migration](02_step-by-step/01_washing-machine-workflow/README.md#reference-badge-migration) table in that guide as an acceptance-criteria reference.

### When to split or combine tickets

- **Split a phase** when the work is large or done by different people (e.g. “Migrate [Component] — Styling (tokens)” and “Migrate [Component] — Styling (variants & render)”). Link the sub-tickets to the same phase in the guide and keep the phase quality gate as the overall exit condition.
- **Combine phases** only when scope is small and one ticket is clearer (e.g. “Migrate [Component] — Documentation & review” for a trivial component). In the combined ticket, list acceptance criteria from both phases and still run both quality gates before closing.
- **Keep Preparation and Review separate:** Do not merge Phase 1 or Phase 8 into others; they bookend the migration and should stay visible.

### Tracking recommendation

- **Board/view:** Filter by the migration Epic so all phase tickets for one component appear together.
- **Status:** The [status table](01_status.md) is generated from the filesystem with `yarn validate:status --write`; don't edit it by hand. Use ticket status for phase-level “To Do / In progress / Done.”
- **Done definition:** For **tickets 1–7**, the ticket is done when its quality gate in the [washing machine workflow](02_step-by-step/01_washing-machine-workflow/README.md) is met and the **PR is merged into the migration feature branch**. For **ticket 8**, done when **final Q&A** on that branch is complete and the **feature branch is merged to `main`** (or in the same PR as the following phase when phases are combined: still land on the feature branch first until the final merge to `main`).

### Quality gate checklist (for Epic closure)

Before closing the migration Epic, confirm:

- [ ] Tickets 1–5 are done: each phase’s PR merged into the **migration feature branch**.
- [ ] Phase 8 (Review) is complete: **final Q&A** on the integrated feature branch; **feature branch merged to `main`**.
- [ ] The [status table](01_status.md) is regenerated with `yarn validate:status --write`.
- [ ] No open blocking issues or follow-ups that belong to the same migration.
