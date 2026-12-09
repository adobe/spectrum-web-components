---
name: migration-setup
description: Phase 2 of 1st-gen to gen2 component migration. Use to create the gen2 file and folder structure, wire up exports, and confirm the build passes before implementation begins.
---

# Migration setup (Phase 2)

Phase 2 of the gen1 to gen2 component migration. The goal is to create the core and SWC directory structure, stub out the required files, and confirm the component is importable before any implementation work begins.

Start with the [migration plan contract](../migration-prep/references/migration-plan-contract.md), then read the component's plan.

## Mindset

You are building a foundation, not a feature. Every file you create here is a contract: the right structure now prevents expensive restructuring later. Stub first, verify, then stop. Implementation comes in later phases.

## When to use this skill

- Phase 1 (migration-prep) is complete and the migration plan is approved
- The user asks to "set up" or "scaffold" a component for gen2 migration
- The user asks to create the core/SWC file structure for a component
- The user refers to "Phase 2" of the gen2 component migration workstream

## When NOT to use

- Phase 1 is not complete — write and get team review on the migration plan first
- You are implementing data model, rendering, or styles — those are later phases

## How to invoke

- "Set up [component] for migration"
- "Scaffold [component] for gen2"
- "Phase 2 for [component] migration"
- "Create the core and SWC structure for [component]"

---

## Workflow

1. **Read the plan's architecture sections:** "Architecture: core vs SWC split", "Shared semantics reuse", and any other section that constrains what belongs on the base class and what belongs on the concrete class. Write down the decisions before you touch files. The [`gen2-placement`](../../rules/gen2-placement.md) rule is the default when the plan is silent.
2. **Check for contradictions** between the plan's API checklist and its architecture sections. The architecture section governs; flag the contradiction per the contract.
3. **Follow [Phase 2: Setup](../../../CONTRIBUTOR-DOCS/03_project-planning/02_workstreams/02_gen2-component-migration/02_step-by-step/01_washing-machine-workflow/02_phase-2-setup.md).** It covers what to do, what to check, common problems, and the quality gate.

**Key file split (SWC package):**

- `Component.ts`: the concrete class declares its tag as its first member, `public static override readonly tagName = 'swc-<tag>';`. If it renders other SWC elements in its shadow root, such as `<swc-ui-icon>`, or needs child elements to work, such as `<swc-tab>` for `<swc-tabs>`, it imports their classes and lists them in `public static override readonly dependencies = [...]`. It never imports another component's `swc-*.js` file; ESLint (`no-restricted-imports`) reports that. Render workflow icons with their `Icon_*` SVG function inside `<swc-icon>`, and list `Icon` in `dependencies`.
- `index.ts`: class re-export only (`export * from './Component.js'`). No registration, no `HTMLElementTagNameMap` augmentation.
- `swc-<tag>.ts`: the registration file. It imports the class, declares the `HTMLElementTagNameMap` augmentation, and calls `Component.define()`, which registers the class and its `dependencies`. Use `gen2/packages/swc/components/badge/swc-badge.ts` as the reference, and `gen2/packages/swc/components/close-button/CloseButton.ts` for a class with `dependencies`.
- Exports: the SWC `package.json` already exports `./components/*.js` with a wildcard, so don't add a per-component entry. Core's `exports` are generated: after adding a core module, run `yarn validate:exports --write` and commit `gen2/packages/core/package.json`. Don't edit core `exports` or add `typesVersions` by hand. Import core modules as `@adobe/spectrum-wc-core/<folder>/<name>` or `@adobe/spectrum-wc-core/<folder>/index.js`; `yarn validate:package-specifiers` checks every specifier.

See [Element registration](../../../CONTRIBUTOR-DOCS/02_style-guide/02_typescript/01_file-organization.md#element-registration) for the full rules.
