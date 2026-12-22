<!-- Generated breadcrumbs - DO NOT EDIT -->

[CONTRIBUTOR-DOCS](../../../../../README.md) / [Project planning](../../../../README.md) / [Workstreams](../../../README.md) / [gen2 Component Migration](../../README.md) / Step By Step / [Washing machine: migrating an existing 1st-gen component to gen2](README.md) / Phase 7: Documentation

<!-- Document title (editable) -->

# Phase 7: Documentation

<!-- Generated TOC - DO NOT EDIT -->

<details open>
<summary><strong>In this doc</strong></summary>

- [What to do](#what-to-do)
- [What to check](#what-to-check)
- [Common problems and solutions](#common-problems-and-solutions)
- [Quality gate](#quality-gate)

</details>

<!-- Document content (editable) -->

**Goal:** the per-component MDX docs page, finalized stories, and public-API JSDoc on `Component.ts`, so others can use and migrate. Align with [Step 7: Add stories for gen2 component](../07_add-stories-for-gen2-component.md).

## What to do

1. **Public-API JSDoc on `Component.ts`:** every public prop, slot, event, and the element itself. Use `@element`, `@example`, `@internal` for non-public. This is read by the Custom Elements Manifest and rendered into Storybook's API table.
2. **Per-component MDX docs page (`<component>.mdx`):** authored at the component root. This is the docs surface: it composes `<DocsHeader />`, prose for each section (`## Anatomy`, `## Options`, `## States`, `## Behaviors`, `## Accessibility`), `<Canvas of={Stories.MyStory} />` references for each tagged story, and `<DocsFooter />`. See the `stories-documentation` skill (`.ai/skills/stories-documentation/SKILL.md`) for the full template. The MDX documents gen2 only: put gen1 differences in the consumer migration guide, not in the MDX.
3. **Finalize the stories file:** If Phase 5 was completed, `stories/[component].stories.ts` already exists with Playground, Overview, Anatomy, Options, States, and Behaviors stories, with the Accessibility story body left as `// TODO`. Phase 7 augments that file: complete the Accessibility story body, drop `'autodocs'` from the Playground story (keep `'dev'`) so the per-component MDX is the unit's Docs page, and add any stories deferred from earlier phases. Do not recreate the file from scratch. Reference `badge/stories/badge.stories.ts` + `badge/badge.mdx` and `divider/stories/divider.stories.ts` + `divider/divider.mdx` for complete examples.
4. **Meta-level JSDoc:** above `const meta: Meta = { ... }` in the stories file. It renders in the docs-page header via `<Description />`. Should describe the component's purpose and link to related components.
5. **Size/variant controls:** Ensure controls drive the component. If the attribute comes from a mixin (e.g. `SizedMixin`), declare it on the SWC class with `@property({ reflect: true })` so the CEM includes it; run `yarn workspace @adobe/spectrum-wc analyze` to regenerate the manifest.
6. **Review, usage docs, migration notes:** Confirm the MDX renders correctly; document API changes from gen1 in the consumer migration guide (`migration-guide.mdx`) with the `consumer-migration-guide` skill. That guide is the only place for gen1 comparisons.

See [Step 7](../07_add-stories-for-gen2-component.md) for structure and examples.

## What to check

- [ ] All public API has JSDoc; Storybook shows the main use cases.
- [ ] For components with size/variant: controls change the component in the canvas; if the attribute comes from a mixin, the SWC class declares it (and CEM was regenerated with `yarn workspace @adobe/spectrum-wc analyze`) so the template applies it.
- [ ] Migration notes exist when the API is not a direct port.
- [ ] `yarn validate:docs-claims` passes: every tag, attribute, slot, custom property, and import path that the MDX pages name exists.

## Common problems and solutions

| Problem | Solution |
| -------- | ---------- |
| Too many story variants | Use `argTypes.options` from the component (e.g. `Badge.VARIANTS`); one story can cover many variants. |
| Missing examples | Add at least one `@example` to the public-API JSDoc in `Component.ts` and at least one `<Canvas>` reference per section in the per-component MDX. |
| Size or variant control doesn't change the component | The Storybook template only applies attributes that are in the Custom Elements Manifest. If the attribute comes from a mixin on the base (e.g. `SizedMixin`), the CEM may not list it for the SWC element. Declare the property on the SWC class with `@property({ reflect: true })` so the CEM includes it, then run `yarn workspace @adobe/spectrum-wc analyze` to regenerate the manifest. See Radio (SWC) for an example. |

## Quality gate

- [ ] Public-API JSDoc complete on `Component.ts`; per-component MDX docs page in place; stories file finalized (Playground tagged `'dev'` only, Accessibility story complete); consumer migration guide added if needed.
