[Consumer migration guide skill](../SKILL.md) / Template

# Migration guide template

Copy the skeleton, replace every `<placeholder>`, and delete optional sections that have no entries. Keep the section order. The worked example after the skeleton shows each section filled in for badge.

## Skeleton

````mdx
import { Meta } from '@storybook/addon-docs/blocks';

<Meta title="<Component name>/Migration guide" />

# <Component name> migration guide

<One sentence: what the reader has done when they finish, naming the change most likely to break their app.>

- **For:** application developers using `<sp-<component>>`
- **Time:** about <N> minutes per component
- **Journey:** Migrate from Gen1, phase 5 of 8
- **Before you start:** finish phases 1 to 4 of [Migrate from Gen1](/docs/resources-migrate-from-gen1--docs)

## Review breaking changes

| What changed | Before                | After                 | Action                |
| ------------ | --------------------- | --------------------- | --------------------- |
| Tag          | `<sp-<component>>`    | `<swc-<component>>`   | Rename the tag        |
| Import path  | `<Spectrum 1 import>` | `<Spectrum 2 import>` | Update the import     |
| <change>     | <Spectrum 1 value>    | <Spectrum 2 value>    | <one imperative verb> |

## Update your code

<Up to one sentence on anything the block can't show on its own.>

```html
<!-- Before -->
<script type="module">
  import '<Spectrum 1 import>';
</script>
<sp-<component> <attributes>>...</sp-<component>>

<!-- After -->
<script type="module">
  import '<Spectrum 2 import>';
</script>
<swc-<component> <attributes>>...</swc-<component>>
```

## Update style overrides

> ⚠️ **Important:** `--mod-<component>-*` overrides don't apply to `<swc-<component>>`. Replace each one with its `--swc-<component>-*` equivalent.

| Spectrum 1 property        | Spectrum 2 property        |
| -------------------------- | -------------------------- |
| `--mod-<component>-<name>` | `--swc-<component>-<name>` |
| `--mod-<component>-<name>` | No replacement             |

For every public custom property, see the API table on [<Component name>](/docs/components-<component>--docs). Do not style internal classes, `--_swc-<component>-*` properties, or shadow DOM, because they change without notice.

## Check accessibility

- <Consumer action that the code block can't show, up to five bullets>

## Adopt new features

| Feature       | What it does |
| ------------- | ------------ |
| `<attribute>` | <one line>   |

To use them, see [<Component name>](/docs/components-<component>--docs).

## Troubleshooting

| Symptom                | Cause                    | Fix          |
| ---------------------- | ------------------------ | ------------ |
| <What the reader sees> | <changed default or API> | <one action> |

## Next step

Return to [Migrate from Gen1](/docs/resources-migrate-from-gen1--docs) and replace your next component.
````

## Section rules

| Section                 | Required | Rules                                                                                                                         |
| ----------------------- | -------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Lead                    | Yes      | One outcome sentence, then **For**, **Time**, **Journey**, and **Before you start**. No preamble and no installation steps.   |
| Review breaking changes | Yes      | One row per breaking change. Every Action cell starts with a verb. Merge rows that share an action. Aim for 10 rows or fewer. |
| Update your code        | Yes      | One `html` block. Show every breaking markup change once, and only what changes.                                              |
| Update style overrides  | Optional | Only when Spectrum 1 exposed style overrides. Map old to new, and link to the API table for the full list.                    |
| Check accessibility     | Optional | Five bullets or fewer. Only actions the code block can't show, such as replacing an interactive badge.                        |
| Adopt new features      | Optional | Non-breaking additions confirmed in the gen2 source. No code block; link to the component docs page.                          |
| Troubleshooting         | Optional | One row per observable behavior change, titled with what the reader sees.                                                     |
| Next step               | Yes      | One sentence, one link, back to the journey page.                                                                             |

## Worked example: badge

An abridged badge guide in the template. The **Time** value is a placeholder; measure the real value during each retrofit.

````mdx
# Badge migration guide

Replace `<sp-badge>` with `<swc-badge>` and set `variant` on every badge, because the default changed from `informative` to `neutral`.

- **For:** application developers using `<sp-badge>`
- **Time:** about 10 minutes per component
- **Journey:** Migrate from Gen1, phase 5 of 8
- **Before you start:** finish phases 1 to 4 of [Migrate from Gen1](/docs/resources-migrate-from-gen1--docs)

## Review breaking changes

| What changed      | Before                                       | After                                              | Action                                                                   |
| ----------------- | -------------------------------------------- | -------------------------------------------------- | ------------------------------------------------------------------------ |
| Tag               | `<sp-badge>`                                 | `<swc-badge>`                                      | Rename the tag                                                           |
| Import path       | `@spectrum-web-components/badge/sp-badge.js` | `@adobe/spectrum-wc/components/badge/swc-badge.js` | Update the import                                                        |
| Default `variant` | `informative`                                | `neutral`                                          | Set `variant` on every badge                                             |
| Icon-only badges  | No accessible name required                  | `role="img"` and `aria-label` required             | Add both attributes                                                      |
| Custom properties | `--mod-badge-*`                              | `--swc-badge-*`                                    | Replace overrides; see [Update style overrides](#update-style-overrides) |

## Update your code

```html
<!-- Before -->
<script type="module">
  import '@spectrum-web-components/badge/sp-badge.js';
</script>
<sp-badge>Active</sp-badge>
<sp-badge size="m">
  <sp-icon-checkmark-circle slot="icon"></sp-icon-checkmark-circle>
</sp-badge>

<!-- After -->
<script type="module">
  import '@adobe/spectrum-wc/components/badge/swc-badge.js';
</script>
<swc-badge variant="informative">Active</swc-badge>
<swc-badge variant="positive" size="m" role="img" aria-label="Approved">
  <sp-icon-checkmark-circle slot="icon"></sp-icon-checkmark-circle>
</swc-badge>
```

## Check accessibility

- Badges aren't interactive. Replace focusable or clickable badges with `<swc-action-button>` or a native `<button>`.

## Troubleshooting

| Symptom                              | Cause                                      | Fix                         |
| ------------------------------------ | ------------------------------------------ | --------------------------- |
| A badge renders gray instead of blue | The default `variant` changed to `neutral` | Add `variant="informative"` |
| A dev-mode warning names `variant`   | The badge has no `variant` attribute       | Set `variant` explicitly    |

## Next step

Return to [Migrate from Gen1](/docs/resources-migrate-from-gen1--docs) and replace your next component.
````

### What changed from the previous template

- The lead adds **For**, **Time**, **Journey**, and **Before you start**. The installation section is gone; the journey page owns installation.
- Three `What changed` tables and the checklist become one summary table. Its Action column is the checklist.
- Numbered steps with one snippet each become one before-and-after block.
- New features move to a table that links to the component docs page instead of showing optional code.
- The full custom property table moves to the docs page's API table. The guide keeps only the old-to-new mapping.
- The inline-styled callouts become one `> ⚠️ **Important:**` blockquote and one sentence about internals.
- The page ends with one **Next step** link instead of a checklist.
