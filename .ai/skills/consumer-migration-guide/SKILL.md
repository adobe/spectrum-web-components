---
name: consumer-migration-guide
description: Use when creating or retrofitting a per-component migration guide (`migration-guide.mdx`) for application developers upgrading from Spectrum 1 Web Components to Spectrum 2 components. Covers source verification, the breaking-changes summary table, the single before-and-after code block, and the Next step link.
---

# Component migration: consumer guide

Write a per-component migration guide that an application developer can scan, act on, and finish. The guide answers one question: what do you change in your product code?

## When to use this skill

- The user asks for a migration guide, upgrade guide, or consumer-facing migration doc for one or more components.
- The user asks to retrofit an existing `migration-guide.mdx` to the current template.
- You're documenting what application developers change when they replace a Spectrum 1 component with its Spectrum 2 equivalent.

For maintainer-facing implementation analysis, use the migration-analysis skills instead.

## How to invoke

- "Create a consumer migration guide for [component]"
- "Retrofit the [component] migration guide to the template"
- "Document how consumers migrate [component] from Spectrum 1 to Spectrum 2"

## Standard

Migration guides follow the scannable guides standard in [`guides-authoring`](../guides-authoring/SKILL.md), rules 2, 4, 5, 6, 7, and 8. This skill adapts those rules to one fixed template. When this skill and `guides-authoring` disagree on a migration guide, this skill wins.

| Rule                        | How it applies to a migration guide                                                                |
| --------------------------- | -------------------------------------------------------------------------------------------------- |
| 2. Lead with the outcome    | One outcome sentence, then **For**, **Time**, **Journey**, and **Before you start**                |
| 4. Restate journey position | **Journey:** Migrate from Gen1, phase 5 of 8                                                       |
| 5. Keep it scannable        | One summary table of breaking changes, one before-and-after code block, verb-first H2s             |
| 6. Cut tangents, repetition | No installation section, no full custom property list, no checklist; link to each fact's home page |
| 7. Troubleshoot as symptoms | Optional `## Troubleshooting` table for observable behavior changes                                |
| 8. End with one next step   | `## Next step` links back to the journey page                                                      |

Rules 1 (page-type comment) and 3 (`You should see` checks) don't apply. Mechanics such as sentence case, no em dashes, and `<kbd>` follow `.ai/rules/text-formatting.md`. Never hard-wrap prose.

## Output

- One `.mdx` file per component at `gen2/packages/swc/components/[component-name]/migration-guide.mdx`. It ships with the component source, so never put it in `CONTRIBUTOR-DOCS/`.
- Copy the skeleton in [`references/template.md`](references/template.md). It also has a worked example built from the badge guide.
- `<Meta title="[Component name]/Migration guide" />`. Do not prefix it with `Components/`, because the Storybook `titlePrefix` adds it. The page renders at `Components/[Component name]/Migration guide`.
- Do not add `CONTRIBUTOR-DOCS` breadcrumbs, TOC markers, or links. Those docs are maintainer-facing.

## Section order

Use these H2s in this order. Omit an optional section when it has no entries; never write filler.

1. `# [Component name] migration guide`, then one outcome sentence and the lead list.
2. `## Review breaking changes`: one table with `What changed | Before | After | Action` columns.
3. `## Update your code`: one fenced `html` block with `<!-- Before -->` and `<!-- After -->`.
4. `## Update style overrides` (optional): a property mapping table.
5. `## Check accessibility` (optional): consumer actions that the code block can't show.
6. `## Adopt new features` (optional): a table of additions, linked to the component docs page.
7. `## Troubleshooting` (optional): a `Symptom | Cause | Fix` table.
8. `## Next step`: one sentence with one link.

Do not add `Installation`, `Overview`, `What changed`, `Checklist`, `Testing`, `References`, `Unchanged`, or `---` separators.

## Step 0: Read the migration plan first

Read `CONTRIBUTOR-DOCS/03_project-planning/03_components/[component]/migration-plan.md`. Find every documentation-checklist item flagged "deferred to consumer migration guide." Those are the primary input for the summary table and the code block. If the plan is absent, derive the breaking changes from the 1st-gen and gen2 source and tell the user.

**Scope the guide to what shipped.** Plan categories (Must-ship, Additive, Deferred) reflect intent, not final state. The gen2 source is the only authority: include a feature only if it exists in the source, however the plan categorized it.

## Import and tag patterns

Derive these from the component name; do not grep for them.

|                    | Spectrum 1                                               | Spectrum 2                                                     |
| ------------------ | -------------------------------------------------------- | -------------------------------------------------------------- |
| Tag                | `sp-[component]`                                         | `swc-[component]`                                              |
| Side-effect import | `@spectrum-web-components/[component]/sp-[component].js` | `@adobe/spectrum-wc/components/[component]/swc-[component].js` |

## Required source inputs

- **Migration plan:** primary source for which breaking changes to cover (see Step 0).
- **Spectrum 1:** `1st-gen/packages/[component-name]/README.md`, public `sp-*.ts` element files, and stories or tests when needed.
- **Spectrum 2:** `gen2/packages/swc/components/[component-name]/` and `gen2/packages/core/components/[component-name]/`, including stories, tests, CSS, and `@cssprop` JSDoc.
- **Related docs:** `rendering-and-styling-migration-analysis.md` and `component-accessibility-specification.md`, for context only.

## Scope: public API only

**Include:**

- Tag names, import paths, attributes, properties, and accepted values
- Slots, events, and changed defaults
- Public `--swc-*` custom properties that replace Spectrum 1 overrides
- Accessibility changes that affect consumer markup, such as where `aria-label` goes
- Observable behavior changes, such as focus, keyboard activation, or wrapping

**Exclude:**

- Shadow DOM structure, internal class renames, private `--_swc-*` properties, and `::part()` unless a part is public API
- Maintainer rationale, migration sequencing, and links to `CONTRIBUTOR-DOCS/`
- Test updates, ARIA snapshots, and VRT approval. Consumers own their tests.
- Unshipped features, however the migration plan categorized them

Never invent upgrade paths. If a mapping is uncertain, leave it out and ask the user, because wrong instructions break consumer apps.

## Important

- Write for application developers upgrading their code, not for maintainers.
- Spectrum 2 supersedes Spectrum 1. Verify every property name against the Spectrum 2 source, and do not carry `--mod-*` names into Spectrum 2 columns.
- No em dashes and no Jira ticket references. See `.ai/rules/text-formatting.md`.
- MDX: wrap bare tag names in backticks in prose, keep HTML and JS inside fenced code blocks, and do not leave loose `{` or `}` outside code.

## Full instructions

For section requirements, source precedence, writing rules, and the review checklist, read [`references/consumer-migration-guide-prompt.md`](references/consumer-migration-guide-prompt.md).
