---
name: migration-a11y
description: Phase 4 of 1st-gen to gen2 component migration. Use to implement WCAG-aligned semantics, ARIA, keyboard support, and focus management, and document accessibility behavior.
---

# Migration a11y (Phase 4)

Phase 4 of the gen1 → gen2 component migration. The goal is to implement WCAG-aligned behavior (semantics, ARIA, keyboard support, and focus management) and verify it with assistive technology and automated tests.

See also: [`accessibility-compliance`](../accessibility-compliance/SKILL.md) for general WCAG 2.2 patterns, ARIA reference, and testing tools.

## Mindset

You are an implementer working from evidence, not assumptions. Read the component accessibility specification doc first. Every ARIA attribute you add must be justified by the APG pattern or WCAG criterion. If there is no analysis doc yet, stop and create one using the `component-accessibility-specification` skill before implementing.

Start with the [migration plan contract](../migration-prep/references/migration-plan-contract.md). From the plan, take must-ship accessibility changes, behavior changes that affect semantics, renamed states or props, and open questions that affect keyboard or focus behavior.

## When to use this skill

- Phase 3 (migration-api) is complete
- The user asks to "implement accessibility" or "add a11y" for a component
- The user asks to add keyboard support, ARIA, or screen reader behavior
- The user refers to "Phase 4" of the gen2 component migration workstream

## When NOT to use

- Phase 3 is not complete — the public API should be migrated before implementing a11y behavior on top of it
- You need general WCAG or ARIA reference — use the [`accessibility-compliance`](../accessibility-compliance/SKILL.md) skill

## How to invoke

- "Implement accessibility for [component]"
- "Add a11y for [component]"
- "Phase 4 for [component] migration"

---

## Workflow

Follow **[Phase 4: Accessibility](../../../CONTRIBUTOR-DOCS/03_project-planning/02_workstreams/02_gen2-component-migration/02_step-by-step/01_washing-machine-workflow/04_phase-4-accessibility.md)**. It covers what to do, what to check, common problems, and the quality gate.

**Phase 4 often requires TypeScript changes, not only documentation.** Common examples:

- **Implement semantics, ARIA, keyboard, and focus management** — prefer native HTML semantics; add ARIA only where the analysis specifies; implement keyboard support and focus management (trap in overlays). Test with assistive tech; document in JSDoc.
- **Native vs custom controls** — native form control (e.g. Checkbox) → `delegatesFocus: true`; custom control → manage focus/keyboard, and place the role per [forms strategy RFC §3.2](../../../CONTRIBUTOR-DOCS/03_project-planning/05_strategies/forms-strategy-rfc.md#32-where-aria-roles-live): host role for button-like controls and for radio items (reflected attributes, no native input), a rendered wrapper for a container role such as `radiogroup`, and the native inner control for value-bearing fields. See Checkbox and Radio as reference implementations.
- **`delegatesFocus: true`**: If the component wraps a native control in its shadow DOM, set `static override shadowRootOptions = { ...ParentClass.shadowRootOptions, delegatesFocus: true }`. This routes host focus to the internal native control. Don't override `createRenderRoot()` for this: that skips Lit's `adoptStyles()` and drops all component CSS. Add it in the base class if all subclasses share the same host-wraps-native-control structure.
- **Accessible name forwarding across the shadow boundary** — Attributes like `aria-label` on the host are not automatically visible to the internal control. Forward them in the render template or via a protected helper method (e.g. `getResolvedAccessibleName()`). If the pattern is shared across multiple like components, put the helper in the base class.

- **Form fields** — follow [forms strategy RFC §3.6 and §3.7](../../../CONTRIBUTOR-DOCS/03_project-planning/05_strategies/forms-strategy-rfc.md#36-validation-timing-and-submit-behavior) for the validation anchor and `host.focus()`, the invalid icon and message precedence, and barring disabled and read-only fields.
