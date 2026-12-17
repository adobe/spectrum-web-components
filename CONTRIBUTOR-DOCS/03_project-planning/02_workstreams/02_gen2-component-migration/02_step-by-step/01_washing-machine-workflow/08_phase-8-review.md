<!-- Generated breadcrumbs - DO NOT EDIT -->

[CONTRIBUTOR-DOCS](../../../../../README.md) / [Project planning](../../../../README.md) / [Workstreams](../../../README.md) / [gen2 Component Migration](../../README.md) / Step By Step / [Washing machine: migrating an existing 1st-gen component to gen2](README.md) / Phase 8: Review

<!-- Document title (editable) -->

# Phase 8: Review

<!-- Generated TOC - DO NOT EDIT -->

<details open>
<summary><strong>In this doc</strong></summary>

- [What to do](#what-to-do)
- [Final checklist (copy and use)](#final-checklist-copy-and-use)
- [Quality gate](#quality-gate)

</details>

<!-- Document content (editable) -->

**Goal:** Final checks and PR readiness. Update the status of gen1 bugs and issues to reflect their resolution in the gen2 implementation, and regenerate the workstream status table so the team can see progress.

## What to do

1. **Run the full checklist** (copy below).
2. **Verify:** From the repo root, run `yarn verify`, the full gen2 gate. It covers lint (ESLint, Stylelint, Prettier), type-check, the Custom Elements Manifest, and tests. Use the [Verification table in the root `AGENTS.md`](../../../../../../AGENTS.md#verification) for which command proves which claim. A green `yarn build:gen2` is not type evidence: it uses esbuild and doesn't type-check, so `yarn type-check:gen2` must pass too.
3. **Run the conformance pass** with the `conformance` skill if Phase 6 didn't already.
4. **Storybook:** Load the component in Storybook; click through stories and variants.
5. **Review and close all resolved gen1 bugs:** Verify that all bugs documented in both the accessibility specification and the migration plan have been tested for and resolved.
6. **Update status:** run `yarn validate:status --write` to regenerate the [status table](../../01_status.md) from the filesystem. Don't edit the table by hand.
7. **Update shared resources:** if the component adds or newly uses a shared core controller, mixin, utility, or directive, update [gen2 shared resources](../../../../../01_contributor-guides/16_gen2-shared-resources.md) in the same PR.
8. **Choose the VRT label:** add `run_vrt` to the PR so Chromatic runs, or `skip_vrt` when the PR has no visual change. See [Visual regression testing](../../../../../02_style-guide/04_testing/04_visual-regresssion-testing.md#chromatic-labels).
9. **Create the PR** with a clear description: component name, breaking changes, and a link to this guide or the ticket.

## Final checklist (copy and use)

- [ ] Phase 1: Migration plan done; API and breaking changes understood.
- [ ] Phase 2: All files created; component importable.
- [ ] Phase 3: API in the base class; types in core; JSDoc and `@internal` set.
- [ ] Phase 4: WCAG pattern applied; keyboard and ARIA done; a11y tests pass.
- [ ] Phase 5: CSS follows the style guide; tokens and variants work; stylelint passes.
- [ ] Phase 6: Unit, a11y, and VRT tests pass; coverage is reasonable.
- [ ] Phase 7: JSDoc, MDX docs page, and stories complete; consumer migration guide if needed.
- [ ] Phase 8: `yarn type-check:gen2` passes; `yarn verify` passes (it includes `yarn validate`); public API changes have `yarn api:update` output and a changeset; Storybook verified; gen1 issues closed if fixed; status table regenerated; VRT label set; PR created.

## Quality gate

- [ ] Checklist complete; gen1 issues closed if fixed; status table regenerated; PR open; at least one reviewer assigned.
