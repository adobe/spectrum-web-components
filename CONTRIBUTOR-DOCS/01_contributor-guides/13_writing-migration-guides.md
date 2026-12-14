<!-- Generated breadcrumbs - DO NOT EDIT -->

[CONTRIBUTOR-DOCS](../README.md) / [Contributor guides](README.md) / Writing migration guides

<!-- Document title (editable) -->

# Writing migration guides

<!-- Generated TOC - DO NOT EDIT -->

<details open>
<summary><strong>In this doc</strong></summary>

- [About this guide](#about-this-guide)
- [When to write a migration guide](#when-to-write-a-migration-guide)
- [File location](#file-location)
- [Document structure](#document-structure)
- [Using AI to generate migration guides](#using-ai-to-generate-migration-guides)
- [Checklist](#checklist)
- [Examples](#examples)

</details>

<!-- Document content (editable) -->

## About this guide

This guide explains when and how to write a consumer-facing migration guide for a gen2 component. Migration guides help consumers move from the 1st-gen `sp-*` components to gen2 `swc-*` components with confidence.

## When to write a migration guide

Write a migration guide when a gen2 component is approaching production readiness and consumers will need to migrate from the equivalent 1st-gen component. A migration guide is required before a component is considered fully production-ready.

You don't need to wait until the component is feature-complete. Update the guide as the API stabilizes.

## File location

Each migration guide lives alongside the component it documents:

```
gen2/packages/swc/components/[component-name]/migration-guide.mdx
```

The file is MDX. Storybook's config picks it up automatically and renders it at `Components / [Component name] / Migration guide`.

## Document structure

Every migration guide follows one template, built on the scannable guides standard in the `guides-authoring` skill. The skeleton, section rules, and a worked badge example live in the skill at:

```
.ai/skills/consumer-migration-guide/references/template.md
```

Every guide has these sections, in this order:

| Section                      | Required | Contents                                                               |
| ---------------------------- | -------- | ---------------------------------------------------------------------- |
| H1 and lead                  | Yes      | Outcome sentence, **For**, **Time**, **Journey**, **Before you start** |
| `## Review breaking changes` | Yes      | One summary table; its Action column is the checklist                  |
| `## Update your code`        | Yes      | One before-and-after `html` block                                      |
| Four optional sections       | No       | Style overrides, accessibility, new features, and troubleshooting      |
| `## Next step`               | Yes      | One link back to Migrate from Gen1                                     |

Do not include installation steps, a checklist, the full custom property list, inline-styled callouts, `### Unchanged` sub-sections, links to `CONTRIBUTOR-DOCS/`, or test-update instructions. The journey page owns installation, and the component docs page owns the custom property list.

## Using AI to generate migration guides

Use the `consumer-migration-guide` skill to write a new guide or to retrofit an existing one:

```
/consumer-migration-guide [component-name]
```

The agent will:

- Read the migration plan and the 1st-gen and gen2 source to find real API changes
- Build the breaking-changes table and the before-and-after code block
- Map Spectrum 1 style overrides to their `--swc-*` replacements
- Add troubleshooting rows for observable behavior changes

**Always review AI-generated guides against the source.** Verify that attribute names, CSS custom property names, and behavioral descriptions are accurate before merging.

## Checklist

- [ ] File is at `gen2/packages/swc/components/[component]/migration-guide.mdx`
- [ ] Starts with the correct MDX header (`import { Meta }` + `<Meta title="...">`)
- [ ] The lead has an outcome sentence, **For**, **Time**, **Journey**, and **Before you start**
- [ ] `## Review breaking changes` comes first, and every Action cell starts with a verb
- [ ] `## Update your code` has exactly one before-and-after code block
- [ ] Style overrides map Spectrum 1 properties to `--swc-*` properties verified against the Spectrum 2 source
- [ ] All claims are verified against `1st-gen/packages/[component]/` and `gen2/packages/swc/components/[component]/`
- [ ] The page ends with `## Next step` and one link

## Examples

The existing guides predate this template and are being retrofitted in batches. Until a retrofitted guide lands, use the worked badge example in `.ai/skills/consumer-migration-guide/references/template.md` as the reference.
