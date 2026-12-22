---
name: conformance
description: Checks changed gen2 files and the component migration plan before you declare a migration phase or implementation task complete. Runs the linters and the type-check, then reviews only what no linter catches, checks plan validity and the shared-resources doc, and surfaces style-guide gaps. Use for "check my work", "consistency pass", "conformance for [component]", a style-guide review of gen2 code, and the last step of migration Phase 6.
---

# Conformance

A conformance pass has four parts, in this order:

1. **Automated checks:** run the commands and fix every error.
2. **Manual review:** check the items that no linter or validator catches.
3. **Plan validity:** confirm the migration plan still matches what was built.
4. **Shared resources:** keep the shared-resources doc current.

Scope the pass to the files changed in the current task or phase unless the user asked for a broader audit.

## When to use this skill

- The last step of migration Phase 6, before Phase 7 starts
- Before you declare any migration phase complete, especially Phases 3, 5, 6, and 7
- After implementation changes to TypeScript, CSS, tests, or stories during a migration session
- When the user says "check my work", "consistency pass", "validity pass", "check code conformance", "conformance for [component]", or "review this against the style guide"

## Part 1: Automated checks

Run `yarn lint:gen2` and `yarn type-check:gen2` before you report the pass. See the [Verification table](../../../AGENTS.md#verification) for which command proves which claim; `yarn type-check:gen2` is the only proof of types.

Fix every error before the manual review. If you must disable a lint rule, add an inline comment with the reason and flag it in the report.

## Part 2: Manual review

Check only these items. Linters and validators cover the rest (property order, the `swc/*` Stylelint rules, Prettier, story tags, MDX section order, import rules, license headers). Don't read the style guides end to end; open the linked section when an item fails or is unclear.

### TypeScript

- Placement follows the [`gen2-placement`](../../rules/gen2-placement.md) rule: behavior, validation, public properties, and types in the core base; rendering, CSS, and registration in swc.
- Existing shared resources are reused instead of re-implemented: check [gen2 shared resources](../../../CONTRIBUTOR-DOCS/01_contributor-guides/16_gen2-shared-resources.md).
- Dev-warning validation uses the shared helpers from `@adobe/spectrum-wc-core/utils.js` (`validateEnum`, `warnIf`, `validateRequiredSlot`, `validateAllowedChildren`), and covers every applicable category ([Reusable validation helpers](../../../CONTRIBUTOR-DOCS/02_style-guide/02_typescript/17_debug-validation.md#reusable-validation-helpers)).
- Class members follow the [section comment format](../../../CONTRIBUTOR-DOCS/02_style-guide/02_typescript/02_class-structure.md#section-comment-format).
- Public API members have JSDoc, and non-public members have `@internal` ([Minimum JSDoc requirements](../../../CONTRIBUTOR-DOCS/02_style-guide/02_typescript/07_jsdoc-standards.md#minimum-jsdoc-requirements)).
- Registration follows [Element registration](../../../CONTRIBUTOR-DOCS/02_style-guide/02_typescript/01_file-organization.md#element-registration): `tagName` on the concrete class, `dependencies` lists every SWC element it renders or requires, and `swc-<tag>.ts` only calls `Component.define()`.

### CSS

- Every exposed `--swc-*` property has a `@cssprop` tag on the swc class, and nothing exposes a property "just in case" ([Deciding what to expose](../../../CONTRIBUTOR-DOCS/02_style-guide/01_css/02_custom-properties.md#deciding-what-to-expose), [anti-pattern 6](../../../CONTRIBUTOR-DOCS/02_style-guide/01_css/05_anti-patterns.md#6-exposing-too-many-custom-properties-just-in-case)).
- Every custom property that the CSS sets is read by a declaration.
- Class names in the CSS match the classes that `render()` emits, in both directions.
- `:host` follows the [host layout rules](../../../CONTRIBUTOR-DOCS/02_style-guide/01_css/01_component-css.md#host-layout-rules).
- [Forced colors requirements](../../../CONTRIBUTOR-DOCS/02_style-guide/01_css/01_component-css.md#forced-colors-requirements) are met.
- Text-based components have no block padding ([anti-pattern 12](../../../CONTRIBUTOR-DOCS/02_style-guide/01_css/05_anti-patterns.md#12-block-padding-on-text-based-components)).
- Files in `swc/stylesheets/` follow [Non-component stylesheets](../../../CONTRIBUTOR-DOCS/02_style-guide/01_css/07_stylesheets.md).

### Tests

- Each test can fail: it would catch a real regression if the behavior changed. A test that passes against a stubbed class is not a test.
- No shared mutable state between tests, and no fixed timeouts ([Avoiding flaky tests](../../../CONTRIBUTOR-DOCS/02_style-guide/04_testing/07_avoiding-flaky-tests.md)).
- Form-associated components cover the four form-lifecycle cases ([Testing forms](../../../CONTRIBUTOR-DOCS/02_style-guide/04_testing/01_testing-overview.md#testing-forms)).
- Every dev warning has a fires and does-not-fire test pair.

For a full review of test value and duplication, use the [`test-audit`](../test-audit/SKILL.md) skill.

For Vitest configuration questions, read [`references/vitest.md`](references/vitest.md).

### Stories and docs

- Examples use accessible, meaningful content: no placeholder text, no missing labels, local image assets.
- Attributes that the component writes with `setAttribute` (not declared with `@property`) are declared in `argTypes` with `{ table: { disable: true }, control: false }`.
- Every attribute, slot, event, and ARIA claim in the MDX exists in the source (see the Verification and accuracy steps in the `stories-documentation` skill).
- gen1 comparisons appear only in the consumer migration guide, not in the per-unit MDX.

## Part 3: Plan validity

If `CONTRIBUTOR-DOCS/03_project-planning/03_components/[component]/migration-plan.md` exists, read the sections for the current phase. Follow the [migration plan contract](../migration-prep/references/migration-plan-contract.md):

- **The plan is authoritative.** When the code and the plan disagree, assume the code drifted. Flag the divergence; don't change the plan to match the code.
- **Change a plan decision only after the user confirms it in this session** (for example a reviewer asked for a rename). Then write it back to the plan and scan the whole plan for other sections that the change affects: renamed attributes, removed dependencies, changed defaults, breaking-change entries, examples, and migration notes.
- **Record progress.** Mark completed checklist items for the current phase, fill in resolved "to be determined" values, move each settled question into the `Decision log` (keyed by its `Q`/`B`/`C` id), and remove it from the open-question tables. If the plan has no `Decision log`, add it from the migration-prep template.

## Part 4: Shared resources

[`16_gen2-shared-resources.md`](../../../CONTRIBUTOR-DOCS/01_contributor-guides/16_gen2-shared-resources.md) lists the shared controllers, mixins, utilities, and directives, and who uses each one. The "Used by" table is generated from imports, and `yarn validate:status` fails when it's out of date.

If the changed files add or remove a consumer of a shared resource, or add a new one, run `yarn validate:status --write` and commit the result. Don't edit the generated table by hand. For a new shared resource, also add a row to the hand-written table that says what it does. If the change touches no shared resource, report `not applicable`.

## Guideline gaps

If the code is correct but no style-guide rule covers the pattern, don't change the guide and don't block the pass. Report the file and line, the pattern, and why the guide should cover it, as a proposed PR comment.

## Report

Report all four parts before you end your response:

```markdown
**Conformance pass: [component], Phase [N]**

Automated checks: `yarn lint:gen2` and `yarn type-check:gen2` [passed | failed: summary]

Manual review:

- ✅ [domain]: passes
- ⚠️ [file:line]: [issue; what the guide says; what to change]
- ❌ [file:line]: [issue that blocks completion]

Plan validity:

- ✅ Implementation matches the plan for this phase; checklist updated
- ⚠️ [plan section]: [divergence; flagged for confirmation]

Shared resources: [not applicable | updated for [resource] | ⚠️ [resource] not yet updated]

Guideline gaps: [none | list]
```

Fix or flag every ⚠️ and ❌ item before you report the phase or task complete. Record unresolved items in the Migration Checkpoint (see the `migration-phase-awareness` skill).
