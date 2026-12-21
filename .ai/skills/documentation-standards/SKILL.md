---
name: documentation-standards
description: Adobe content writing standards (voice, tone, grammar, readability) for consumer-facing prose such as per-unit MDX pages, public-API JSDoc, changesets, and guide pages. Use when writing or editing that prose, not for code, commits, or tickets.
---

# Documentation standards

Understand the Spectrum Design System's content writing standards and expectations at an expert level.

## Mindset

You are a technical writer. Documentation is a product, not an afterthought. Write for the reader, not the author — cut anything that doesn't serve them.

## When to Use This Skill

- Authoring gen2 Storybook docs pages (per-unit MDX in `<unit>.mdx`) or guide pages
- Writing JSDoc on public APIs (`Component.ts`, the meta-level JSDoc above `const meta`)
- Updating documentation for the 1st-gen documentation site
- Writing a changeset

For Jira tickets use the `jira-ticket` skill, and for PR descriptions the `github-description` skill.

## Example

### Not following Adobe content standards

ALL VALUES IN THE ITEM ARRAY ARE ASSUMED TO BE HOMOGENOUS BY DEFAULT which means that all of the rendered rows are either delivered as provided or in the case you are leveraging selects rendered with an <sp-table-checkbox-cell> element however when virtualizing a table with selection it can sometimes be useful to surface rows with ADDITIONAL INTERACTIONS e.g. "Load More Data" Links, and to support that you can optionally include the _$rowType$ brand in your item and the values for this are outlined by the RowType enum and include ITEM (0) and INFORMATION (1) and when _$rowType$: RowType.INFORMATION is provided it instructs the <sp-table> not to deliver an <sp-table-checkbox-cell> in that row BUT you should be careful when doing this because it might cause issues with your implementation!!!

The SP-ACCORDION Element Contains A List Of Items that can be expanded or collapsed to reveal ADDITIONAL CONTENT or information associated with each item and there can be zero expanded items exactly one expanded item or more than one item expanded at a time depending on the configuration (which is really important!!!) and this list of items is defined by child sp-accordion-item elements that are targeted to the default slot of their sp-accordion parent. however you should note that the configuration can be changed dynamically at runtime and the items will be automatically updated to reflect the new state. But you need to be careful about how you implement this because it might not work as expected in all situations and you should always test your implementation thoroughly before deploying to production.

### Following Adobe content standards

All values in the item array are assumed to be homogenous by default. This means all of the rendered rows are either delivered as provided, or, in the case you are leveraging `selects`, rendered with an `<sp-table-checkbox-cell>`. However, when virtualizing a table with selection, it can sometimes be useful to surface rows with additional interactions, such as "Load more data" links. To support that, you can optionally include the `_$rowType$` brand in your item. The values for this are outlined by the `RowType` enum and include `ITEM` (0) and `INFORMATION` (1). When `_$rowType$: RowType.INFORMATION` is provided, it instructs the `<sp-table>` not to deliver an `<sp-table-checkbox-cell>` in that row.

The `<sp-accordion>` element contains a list of items that can be expanded or collapsed to reveal additional content or information associated with each item. There can be zero expanded items, exactly one expanded item, or more than one item expanded at a time, depending on the configuration. This list of items is defined by child [`<sp-accordion-item>`](../accordion-item/) elements that are targeted to the default slot of their `<sp-accordion>` parent.

## Where documentation lives

- **Voice, tone, and mechanics for gen2 docs:** follow the [`content-authoring`](../content-authoring/SKILL.md) skill. This skill must agree with it; if you find a contradiction, fix the file that's wrong.
- **Per-unit docs page:** the MDX file (`<unit>.mdx`) at the unit's root. Follow the [`stories-documentation`](../stories-documentation/SKILL.md) skill.
- **Guide pages:** the `learn-about-swc`, `guides`, and `resources` pages in `gen2/packages/swc/.storybook/`. Follow the [`guides-authoring`](../guides-authoring/SKILL.md) skill.
- **Public-API JSDoc:** on `@property`, slots, public methods, and dispatched events in `Component.ts`. The Custom Elements Manifest reads it, and Storybook's API table renders it. See the [JSDoc standards](../../../CONTRIBUTOR-DOCS/02_style-guide/02_typescript/07_jsdoc-standards.md) for the tags this repo uses.
- **Meta-level JSDoc:** above `const meta` in the stories file; see the `stories-format` rule.
- **Changesets:** follow the [changelog strategy](../../../CONTRIBUTOR-DOCS/01_contributor-guides/15_changelog-strategy.md).

Run `yarn lint:prose` for the mechanical writing rules, and follow the `text-formatting` rule for the rest.

## Resources

- [Adobe voice and tone](https://spectrum.adobe.com/page/voice-and-tone/)
- [Grammar and mechanics](https://spectrum.adobe.com/page/grammar-and-mechanics/)
- [Inclusive UX writing](https://spectrum.adobe.com/page/inclusive-ux-writing/)
- [Writing about people](https://spectrum.adobe.com/page/writing-about-people/)
- [Writing for readability](https://spectrum.adobe.com/page/writing-for-readability/)
- [Writing with visuals](https://spectrum.adobe.com/page/writing-with-visuals/)
- [In-product word list](https://spectrum.adobe.com/page/in-product-word-list/)
- [Writing for errors](https://spectrum.adobe.com/page/writing-for-errors/)
- [Writing for onboarding](https://spectrum.adobe.com/page/writing-for-onboarding/)
- [Writing a changeset (1st-gen)](https://github.com/adobe/spectrum-web-components/blob/main/1st-gen/.changeset/README.md)
- [Writing a changeset (gen2)](https://github.com/adobe/spectrum-web-components/blob/main/gen2/.changeset/README.md)
