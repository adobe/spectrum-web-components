---
name: migration-api
description: Phase 3 of 1st-gen to gen2 component migration. Use to move properties, methods, and types from 1st-gen to gen2 while maintaining a clear public API.
---

# Migration API (Phase 3)

Phase 3 of the gen1 → gen2 component migration. The goal is to migrate properties, methods, and types from gen1 to gen2: keeping the public API clear, types in core, and internal helpers marked appropriately.

## Mindset

You are defining a contract, not writing logic. Every property and type you place here is a public commitment. Put the API, including properties that are new in Spectrum 2, in the core base class; the SWC class adds rendering only (see the [`gen2-placement`](../../rules/gen2-placement.md) rule). If you are unsure where something belongs, ask the user, and/or use the `ask-questions-if-underspecified` skill.

Before implementing new behavior, check [gen2 shared resources](../../../CONTRIBUTOR-DOCS/01_contributor-guides/16_gen2-shared-resources.md) — a controller, mixin, or utility may already exist for it (trigger resolution, positioning, slot observation, busy state, locale formatting, dev-mode validation, etc.).

Start with the [migration plan contract](../migration-prep/references/migration-plan-contract.md). The plan is the baseline for names, deprecations, breaking changes, and consumer migration paths.

The plan's architecture sections decide where each property and type lands. A placement that Phase 2 settled holds in Phase 3, even if a checklist item implies otherwise (see the contract's precedence rules).

**Form fields:** if the component is form-associated, follow [forms strategy RFC §3.7](../../../CONTRIBUTOR-DOCS/03_project-planning/05_strategies/forms-strategy-rfc.md#37-field-status-and-validation-sources) for `field-status`, validity sources, and barring, the implementation names in [§4](../../../CONTRIBUTOR-DOCS/03_project-planning/05_strategies/forms-strategy-rfc.md#4-naming-table), and [§3.8](../../../CONTRIBUTOR-DOCS/03_project-planning/05_strategies/forms-strategy-rfc.md#38-shared-and-per-component-responsibilities) for what shared code already owns before writing per-component logic.

**Deferred items are out of scope.** The plan may explicitly defer features to follow-up tickets (e.g. form-associated behavior, cross-root ARIA). Do not implement deferred items in Phase 3 even if they appear in the API section of the plan — mark them as skipped and note the tracking ticket.

**For each breaking change in the migration plan, you must add both `@deprecated` JSDoc and a `window.__swc.warn()` call to the 1st-gen file.** JSDoc alone is not enough — types and IDE tooling pick it up, but consumers building against compiled output won't see it. Restrict 1st-gen changes to these two things only: do not add new backing types, do not convert plain properties to getter/setter patterns, do not add new private fields.

For where the warn goes — inside an existing setter, or in the `updated()` lifecycle method with a `changes.has()` guard and a non-default value check for a setter-less `@property` — follow the [Where to place the warning](../../../CONTRIBUTOR-DOCS/02_style-guide/02_typescript/17_debug-validation.md#where-to-place-the-warning) section of the debug and validation guide. The setter-less pattern matters here because Phase 3 does not allow converting a plain `@property` into a getter/setter just to host the warn, so `updated()` is its only home.

In gen2 source, use `validateEnum` and `warnIf` from `@adobe/spectrum-wc-core/utils.js`, never `window.__swc.warn()` directly (ESLint reports it), and build docs links with `docsUrl('<storybook-docs-id>')` or `componentDocsHref(this)`. When the public API is done, run `yarn api:update`, commit `gen2/packages/swc/api/swc.api.json`, and add a changeset (`yarn changeset:gen2`); `yarn validate:api-report` fails otherwise. `yarn validate:gen1-parity` checks that every gen1 `@deprecated` member has a deprecation warning.

After writing the deprecation notices, scan every `@deprecated` tag in the 1st-gen file and confirm a `__swc.warn()` call exists for each one before closing Phase 3. TypeScript TS6385 hints that arise from deprecated types referencing each other internally are an accepted side effect and do not require structural fixes.

**`@deprecated` JSDoc message format**: the Phase 3 page section on "Deprecating gen1 type and const exports" says to document migration to class-level inference (e.g. `typeof Badge.prototype.variant`, `typeof Badge.FIXED_VALUES`) when a class static already exists in gen1. Apply this as follows:

- If the 1st-gen class **already** exposes a corresponding static (e.g. `Button.VARIANTS`), use: "The `X` export is deprecated... If needed, you can access the internal `Button.X` property from the constructor."
- If **no** such static exists, omit the "if needed" clause entirely: "The `X` export is deprecated and will be removed in a future release."
- Do not add new class statics to 1st-gen just to provide this alternative — that is a refactor and out of scope.
- For **renames**, note the new name in the JSDoc: "...will be replaced by `newName` in a future release."

For the `window.__swc.warn()` call format, the `{ level: 'deprecation' }` option, and the rules on referencing a replacement in the message, follow the **[Deprecation warnings](../../../CONTRIBUTOR-DOCS/02_style-guide/02_typescript/17_debug-validation.md#deprecation-warnings)** section of the debug and validation guide. Applying its replacement-reference rule to migration: reference the 1st-gen replacement if one exists, otherwise omit the "Use" clause — and never point a 1st-gen runtime warn at a gen2 API, since consumers on the 1st-gen build cannot use it.

## When to use this skill

- Phase 2 (migration-setup) is complete and the file structure exists
- The user asks to "migrate the API" or "move properties/types" for a component
- The user asks to implement static arrays, debug warnings, or 1st-gen deprecations
- The user refers to "Phase 3" of the gen2 component migration workstream

## When NOT to use

- Phase 2 is not complete — the core/SWC file structure must exist first
- You are implementing `render()` or styles — those are later phases

## How to invoke

- "Migrate the API for [component]"
- "Move properties and types for [component]"
- "Phase 3 for [component] migration"

---

## Workflow

Before implementing anything:

1. **Re-read the plan's architectural sections** established in Phase 2 — "Architecture: core vs SWC split", "Shared semantics reuse", and any equivalent section. These decisions are binding: they determine which file each property, method, and type goes into.
2. **Identify deferred items** in the plan (look for a "Deferred" or "Blockers and open questions" section, or checklist items that reference follow-up tickets). Exclude these from Phase 3 scope entirely.
3. **Identify contradictions** between the API checklist and architectural decisions. Architectural decisions govern; flag the contradiction per the contract before you write code.

Then follow **[Phase 3: API migration](../../../CONTRIBUTOR-DOCS/03_project-planning/02_workstreams/02_gen2-component-migration/02_step-by-step/01_washing-machine-workflow/03_phase-3-api-migration.md)**. It covers what to do, what to check, common problems, and the quality gate.
