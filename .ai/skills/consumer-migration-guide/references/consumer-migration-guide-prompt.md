[Consumer migration guide skill](../SKILL.md) / Full prompt

# Spectrum consumer migration guide prompt

For the **[COMPONENT_NAME]** component, create or retrofit one consumer-facing migration guide at `gen2/packages/swc/components/[component-name]/migration-guide.mdx`. Copy the skeleton in [`template.md`](template.md).

The guide is for application developers upgrading their code from Spectrum 1 to Spectrum 2. Every section answers one question: what do you change in your product code?

## Scope and length

A reader finishes a simple migration in under 5 minutes of reading. The summary table and the code block carry the guide; prose only fills gaps they can't.

Include public API only: tag names, import paths, attributes and values, slots, events, changed defaults, public `--swc-*` custom properties, consumer-facing accessibility changes, and observable behavior changes.

Exclude shadow DOM, internal class renames, private `--_swc-*` properties, non-public `::part()`, maintainer rationale, `CONTRIBUTOR-DOCS/` links, test updates, and unshipped features.

## Source verification

Verify every claim before you write it:

- `1st-gen/packages/[component-name]/README.md` and the public `sp-*.ts` element files
- `gen2/packages/swc/components/[component-name]/` and `gen2/packages/core/components/[component-name]/`, including stories, tests, CSS, and `@cssprop` JSDoc

If the source doesn't confirm a claim, omit it.

### Source precedence

When sources disagree, trust them in this order:

1. **The shipped Spectrum 2 source.** It's the ground truth for what the component does.
2. **The CSS style guide** (`CONTRIBUTOR-DOCS/02_style-guide/` and `.ai/rules/styles.md`). It outweighs a component's analysis doc on naming, prefixes, and public boundaries.
3. **`rendering-and-styling-migration-analysis.md`** and other analysis docs. Use them for context only.

## File and heading format

Start every guide with this header:

```mdx
import { Meta } from '@storybook/addon-docs/blocks';

<Meta title="[Component name]/Migration guide" />

# [Component name] migration guide
```

- Use sentence case for the component name, such as `Badge` or `Action button`, and for every heading.
- Do not prefix `<Meta title>` with `Components/`; the Storybook `titlePrefix` adds it.
- Use one H1, then H2 and H3 only. H2s are the fixed names in the section order below.

**MDX rules:**

- Wrap bare tag names in backticks in prose, such as `` `<swc-badge>` ``.
- Put all HTML and JS inside fenced code blocks with a language tag.
- Do not leave loose `{` or `}` outside code blocks.
- Do not add `CONTRIBUTOR-DOCS` breadcrumbs or TOCs.

## Required sections

Use exactly this H2 order. Omit an optional section that has no entries.

1. `# [Component name] migration guide`, an outcome sentence, and the lead list
2. `## Review breaking changes`
3. `## Update your code`
4. `## Update style overrides` (optional)
5. `## Check accessibility` (optional)
6. `## Adopt new features` (optional)
7. `## Troubleshooting` (optional)
8. `## Next step`

Do not add `Installation`, `Overview`, `What changed`, `Checklist`, `Testing`, `References`, `Unchanged`, or `---` separators.

## Section requirements

### Lead

Write one sentence that names what the reader has done when they finish. Name the change most likely to break their app, such as a changed default. Then add the lead list:

- **For:** application developers using `<sp-[component]>`
- **Time:** a measured estimate for one component, such as "about 10 minutes per component"
- **Journey:** Migrate from Gen1, phase 5 of 8
- **Before you start:** finish phases 1 to 4 of Migrate from Gen1, linked as `/docs/resources-migrate-from-gen1--docs`

Do not repeat installation or package-removal commands. The journey page owns them: installing Gen2 is phase 1, and removing Gen1 packages is phase 8.

### `## Review breaking changes`

One table with these columns: `What changed | Before | After | Action`.

- Add one row for each tag, import path, renamed or removed attribute, changed default, removed slot, event, or method, and replaced custom property prefix.
- Start every Action cell with a verb, such as "Rename", "Set", "Remove", or "Replace". The Action column is the reader's checklist.
- For a removal with no replacement, write `None` in **After** and say what to do in **Action**.
- Merge rows that share an action, such as three removed booleans. Aim for 10 rows or fewer.
- Do not list non-breaking additions here; they go in `## Adopt new features`.

### `## Update your code`

One fenced `html` block with `<!-- Before -->` and `<!-- After -->` comments.

- Show the import in a `<script type="module">` at the top of each half, so the block is the whole migration.
- Show every breaking markup change from the table once, using the smallest realistic markup.
- Show only what changes. Do not add optional attributes or new features.
- If a change can't appear in markup, such as a removed method, its table row's Action cell carries it. Add one sentence above the block only if the reader needs it to read the block.

### `## Update style overrides`

Include this section only when Spectrum 1 exposed style overrides, such as `--mod-*` properties.

- When the prefix changed, open with this callout. It's the only callout in the section.

  ```mdx
  > ⚠️ **Important:** `--mod-[component]-*` overrides don't apply to `<swc-[component]>`. Replace each one with its `--swc-[component]-*` equivalent.
  ```

- Add a `Spectrum 1 property | Spectrum 2 property` table. Write `No replacement` when none exists, and add a short reason only when the reader needs it.
- Verify every Spectrum 2 name in the gen2 CSS and `@cssprop` JSDoc.
- End with one sentence that links to the component docs page for the full API table and warns against styling internal classes, `--_swc-[component]-*` properties, or shadow DOM.

Do not copy the full custom property list; the docs page's API table renders it from the custom elements manifest.

### `## Check accessibility`

Five bullets or fewer. List only consumer actions the code block can't show, such as "Replace focusable badges with `<swc-action-button>`." Do not repeat markup that the code block already shows. Omit this section when every accessibility change is in the block.

### `## Adopt new features`

A `Feature | What it does` table of non-breaking additions confirmed in the gen2 source. Do not show code; end with one sentence that links to the component docs page, which owns usage examples.

### `## Troubleshooting`

A `Symptom | Cause | Fix` table for observable behavior changes, such as a changed default color or keyboard activation. Title each symptom with what the reader sees, such as "A badge renders gray instead of blue." Use matter-of-fact language.

### `## Next step`

One sentence with one link: `Return to [Migrate from Gen1](/docs/resources-migrate-from-gen1--docs) and replace your next component.`

## Writing style

- Use second person, present tense, and active voice: "Rename the tag," not "The tag should be renamed."
- Keep paragraphs to three sentences or fewer and sentences to 25 words or fewer.
- Keep bulleted lists to five items or fewer. Use a table for anything longer.
- Cut minimizers ("just," "simply," "easy"), hedges, and any sentence that doesn't tell the reader what to change.
- State each fact once. Link to its home page instead of restating it.

## Review checklist

A guide passes when every item that applies is yes.

### Structure

- [ ] The lead has an outcome sentence, **For**, **Time** with a unit, **Journey**, and a linked **Before you start**
- [ ] `## Review breaking changes` is the first section and uses `What changed | Before | After | Action`
- [ ] Every Action cell starts with a verb
- [ ] `## Update your code` has exactly one `html` block, with `<!-- Before -->` and `<!-- After -->`

### Content

- [ ] Every breaking markup change in the table appears in the block
- [ ] No installation section, checklist, full custom property list, or inline-styled callouts
- [ ] Every Spectrum 2 name is verified against the gen2 source
- [ ] No shadow DOM, internal classes, `CONTRIBUTOR-DOCS/` links, test instructions, or em dashes
- [ ] The page ends with `## Next step` and one link
