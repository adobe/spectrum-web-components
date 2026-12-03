# Parallel MDX documentation probe

Phase 4, item 2 of the [experiment plan](../experiment-plan.md). These are agent-produced review drafts, not maintained documentation, a reusable generator, or proof of deterministic regeneration. They use the existing SWC DSDS samples; no global specification was imported from Spectrum Source.

## Compare the pages

| Component    | Parallel draft            | Maintained page                                                            | Spec input                                   |
| ------------ | ------------------------- | -------------------------------------------------------------------------- | -------------------------------------------- |
| Status light | [Draft](status-light.mdx) | [Current MDX](../../packages/swc/components/status-light/status-light.mdx) | [DSDS](../components/status-light.dsds.yaml) |
| Tabs         | [Draft](tabs.mdx)         | [Current MDX](../../packages/swc/components/tabs/tabs.mdx)                 | [DSDS](../components/tabs.dsds.yaml)         |

Open each draft beside its maintained page to compare the prose. JSX comments identify spec-derived and preserved sections; visible notes identify missing inputs and conflicts. The drafts are outside Storybook's configured discovery directories, so they do not add or replace a docs route. Markdown preview alone will not render the Storybook blocks.

The import paths point to the existing shared blocks and story modules. Each draft retains `Meta`, `DocsHeader`, all original `Canvas` references in order, and `DocsFooter`. This preserves the intended CEM-backed API rendering, including tabs' child tables, without copying an API reference into MDX. It is not evidence that the pages have rendered successfully. Dependencies and CEM were absent during drafting; the [subsequent JSDoc/CEM audit](../jsdoc-cem-findings.md) restored dependencies and generated the manifest without rendering these pages.

## What came from where

| Content              | Status light                                                                 | Tabs                                                                                                                                      |
| -------------------- | ---------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Usage                | DSDS when-to-use, alternatives, and human content guidelines                 | DSDS when-to-use and SWC composition, selection, customization, and scope definitions                                                     |
| Anatomy              | Preserved list and story; full anatomy is missing from DSDS                  | Preserved list and story; DSDS supplies composition but omits the visual indicator explanation                                            |
| Options              | DSDS size and variant descriptions; existing story grouping retained         | DSDS density and layout descriptions; legacy direction note preserved                                                                     |
| States               | DSDS content guidance explains unavailable labels; no disabled API invented  | Existing explanation preserved because it includes accessibility-specific behavior; DSDS's CSS-only states are not turned into attributes |
| Behaviors            | Existing text-wrapping explanation preserved because DSDS does not supply it | Event explanation from DSDS; existing listener example and keyboard-activation guidance preserved                                         |
| Accessibility        | Existing section copied unchanged                                            | Existing section copied unchanged; keyboard and disabled-state guidance outside that section also retained                                |
| Introduction and API | Existing header, story metadata, examples, and footer                        | Same, including `additionalApiTables` for tab and tab panel                                                                               |
| Upcoming features    | Not applicable                                                               | Existing overflow roadmap retained with an explicit unverified-roadmap note                                                               |

Accessibility text is preserved, not re-audited or endorsed as newly verified. Accessibility sections, keyboard definitions, `checkedBy`, test links, agent-only instructions, and lifecycle placeholders in DSDS do not become generated accessibility guidance, verification badges, or status metadata.

## What the probe shows

The samples contain enough information to draft useful usage and option prose. Tabs also supplies an event explanation and composition rules. They do not yet replace all maintained prose: status light's wrapping behavior and both anatomy explanations need preserved input. The retained header also means this does not demonstrate generating the page introduction from DSDS.

Several choices still require authored context:

- **Variant grouping:** Status light's flat variant enum does not encode the split between semantic and category-color sections. This trial uses existing story groupings, not enum position. The semantic/category usage restriction remains preserved because the spec does not state it explicitly.
- **Size display order:** The trial uses status light's provisional `com.adobe.swc.displayOrder.size` extension for `s`, `m`, `l`, `xl` order while retaining `m` as the implied default.
- **Story mapping:** Neither DSDS sample maps individual requirements or traits to story exports. This trial retains the maintained page's mapping. It does not show that a generic generator can discover that mapping reliably.
- **Registration conflict:** The tabs spec says one entrypoint registers the whole family, but the inspected registration module and stories disagree. The draft flags the claim rather than publishing it as a valid recipe or silently correcting the spec.
- **Accessibility boundary:** Tabs' activation modes and disabled-state explanation overlap the separate accessibility workstream. Preserve their existing wording rather than treat this probe as permission to regenerate it.
- **Legacy and future guidance:** Gen2-only DSDS does not supply the complete migration comparison or verify the overflow roadmap. Preserve those inputs and label their provenance rather than invent or discard them.

This is a content-generation trial with manual section placement and preservation decisions. Re-running an agent is not a deterministic regeneration contract. A later automation proposal would need explicit section/story mappings, preservation boundaries, conflict handling, and a way to flag missing inputs before it could safely replace authored pages. No such tooling or workflow change is introduced here.

## Comparison findings and questions

Recorded on 2026-12-01 from the user's separate-agent comparison and follow-up checks by the draft author. This section is the detailed findings record for this probe; the [exploration log](../exploration-log.md) holds the short account, and the [experiment plan](../experiment-plan.md) tracks remaining work. Findings are not decisions to change requirements, implementation, or authoring skills.

### Usage: New placement does not establish new information

Both drafts introduce a Usage section that the maintained component pages lack. Their immediate inputs are the DSDS sample guidelines and, for tabs, the SWC contract definitions. Those samples were agent-authored from existing repository material, not imported from an approved global specification.

For the four status light sentences discussed in review, the matching passages are recoverable:

| Draft/spec guidance                                                         | Matching existing material                                                                                                                                                                                           | Provenance confidence                                                                                        |
| --------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| Show an entity's status, such as "Approved" or "Sync failed"                | The accessibility spec's [What it is][status-a11y-purpose] describes status/category; its [summary checklist][status-a11y-checklist] supplies those examples. Story meta JSDoc also describes an entity's condition. | A synthesis supported by existing passages; no per-sentence drafting record identifies the exact input used. |
| Do not use for interactive or removable labels; use an action button or tag | The accessibility spec's [When to use something else][status-a11y-alternatives] gives this distinction. Maintained MDX best practices also redirects interactive use.                                                | Directly matching guidance, paraphrased in DSDS.                                                             |
| Use specific labels such as "Approved", not "Green"                         | [Maintained MDX best practices][status-current-practices] uses those exact examples.                                                                                                                                 | Directly matching guidance, paraphrased in DSDS.                                                             |
| Say "Unavailable" in the label; no disabled state                           | The accessibility spec's [ARIA recommendations][status-a11y-aria] excludes disabled and recommends label text; maintained MDX's Semantic meaning subsection repeats the advice.                                      | Directly matching guidance in both documents.                                                                |

This recovers supporting passages, not a complete provenance trail. The initial tabs when-to-use sentences about related views, links for site navigation, and menus for commands also lack per-sentence source records. Do not label every one a verified extraction merely because the initial agent consulted existing docs. Their exact origin remains unrecovered.

The [current authoring skill][mdx-skill] lists Usage for controllers, not as the standard component usage-guidance section. That is consistent with the maintained pages' structure, but it does not prove which skill version originally generated them or why particular guidance was omitted. The observation is about organization and discoverability, not newly discovered requirements.

### Tabs composition and selection: Added during planning extraction

The composition and selection definitions were added to DSDS in the [Phase 3 change][phase-three-spec-change], not supplied by an upstream global spec. The [historical migration plan][historical-tabs-plan] describes the light-DOM/default-slot and panel-slot composition. Current source and JSDoc supply more precise implementation details: [Tabs.ts][tabs-class] shows the three-element markup and matching `tab-id` values; [TabsBase][tabs-base] documents `selected` as a `tab-id` and synchronizes children; [TabPanelBase][tab-panel-base] documents the matching identifier and assigns its own panel slot.

These are agent-written summaries of existing planning and implementation information, not text newly invented by the MDX draft. The complete original sentence-to-source trail was not recorded. Also, the maintained page is not limited to one `tab-id` best-practice bullet: its header uses story meta JSDoc that already explains the three-element architecture and matching identifiers. The draft makes the fuller instructions explicit in body prose.

### Anatomy: The samples are incomplete inputs

The status light sample describes a dot and label but does not supply the complete anatomy list. Tabs supplies composition and child content but omits the visual selection indicator. Both draft anatomy lists were copied from maintained MDX, so their presence is not evidence of spec-only generation.

Recommendation, not an adopted change: inventory useful existing anatomy guidance and reconcile it with the intended contract before adding it to DSDS. Do not promote every implementation detail or old sentence into a shared requirement. The story references and visual examples remain separate inputs.

### Tabs direction: Deliberate relocation, not a missing spec field

The arrow-key details are present in the spec. The draft author deliberately left them out of Directions because the unchanged Accessibility section already carries keyboard navigation, and the experiment preserved that workstream's guidance instead of regenerating it. The draft's source comment records that choice.

This is a loss of local detail beside the direction option, not a page-wide omission. Review whether a short cross-reference would make the relationship easier to find. Do not classify it as a DSDS gap or assume any absent sentence was unavailable to generation.

### Text wrapping: A requirement gap, with an existing example

The draft copied the wrapping paragraph, including `max-inline-size`, from maintained MDX. DSDS does not describe that behavior. However, the information is not confined to that MDX: the existing [TextWrapping story][status-stories] sets `style: 'max-inline-size: 200px'` on a long-label example. The comparison's search of the class and stylesheet missed this example input.

The story supports the origin of the example, not proof of behavior across implementations. A standard CSS constraint need not appear as a component-defined custom property or CEM API field. No CEM was inspected here.

Recommendation: if wrapping is an intended component behavior, state the expected behavior in the appropriate spec layer. A shared wrapping requirement could belong in the global spec, with the CSS sizing recipe in SWC-specific guidance or examples. The intended behavior and layer still need confirmation; do not make a cross-implementation requirement solely from the current paragraph.

### Tabs registration: An unsupported expansion of historical wording

The registration definition first appears in the [Phase 3 spec change][phase-three-spec-change]. The [historical plan's implementation-status paragraph][historical-tabs-status] says there is a "single side-effect entrypoint" at `swc-tabs.js`. The extraction expanded that into "registers all three elements" and "Separate child registration imports are not required." That stronger claim was not justified by a checked registration path.

The [registration module][tabs-registration] imports the Tabs class and defines only `swc-tabs`; [Tabs.ts][tabs-class] does not import child-registration modules. The existing stories import all three registration files separately. The available evidence points to an error in the extracted spec claim, not a requirement to change runtime registration. The historical wording is a traceable antecedent, not proof that the original plan intended automatic child registration.

Recommended disposition: reconcile and correct the documented import contract against the intended package behavior before publishing it. Do not change runtime code merely to satisfy the extracted sentence. No spec or code fix is made as part of recording these findings.

### Event example: API meaning and runnable recipes have different inputs

The `tabs.addEventListener('change', ...)` snippet was copied from maintained MDX. The spec supplies event meaning and cancellation behavior, not this listener example. This is a provenance observation, not automatically a missing requirement: an example may remain in an existing story or another explicitly maintained example source. A clean rebuild needs that example source identified instead of silently borrowing old MDX.

### Variant grouping: Separate meaning from presentation

The trial retained semantic/non-semantic story groupings. The flat DSDS enum describes semantic versus category values but does not explicitly encode group membership or the maintained page's prohibition on mixing their uses.

Grouping was previously dropped as a sample requirement; this review reopens its usefulness, not its approval. The page's section split can remain a presentation choice in stories/MDX, while a genuine restriction on using colors belongs in the agreed requirements. Whether to encode explicit groups or strengthen the rule in DSDS remains open. Do not infer either from enum order.

## What to resolve before judging spec-driven rebuilding

Use maintained MDX as a migration inventory and comparison baseline, not a permanent hidden generation input. Reconcile useful requirements into the appropriate spec layer, identify examples and page composition separately, and keep accessibility changes with their existing owner. Blindly folding all existing prose into DSDS would preserve stale claims as easily as useful guidance.

The clean rebuild described during review would use specs for requirements/prose, stories for examples, and existing CEM-backed blocks for API information. Existing MDX would be compared afterward, with accessibility guidance as the explicit preservation exception. The current mixed-source drafts do not demonstrate that cleaner rebuild.

| Open item                          | Why it matters                                                                         | Next decision or evidence needed                                                                     |
| ---------------------------------- | -------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| Guideline provenance and authority | A statement in validating YAML is not automatically an approved design requirement.    | Review source support, inferred wording, and intended global/SWC ownership.                          |
| Anatomy and wrapping requirements  | Copied prose masks incomplete spec input.                                              | Reconcile intended behavior and visual parts before adding approved requirements.                    |
| Registration claim                 | An extraction made a historical statement more specific than the evidence supports.    | Confirm and correct the documented import contract; do not assume runtime must change.               |
| Grouping and content placement     | Some differences come from presentation choices, not missing information.              | Decide group/rule ownership and whether direction needs a keyboard cross-reference.                  |
| Examples and generation boundaries | Preserved anatomy, state, event, and legacy text makes the trial mixed-source.         | Identify explicit example and preservation inputs for a clean rebuild.                               |
| Rendered output and CEM            | Syntax and copied references do not establish usable pages or complete extracted APIs. | Review in Storybook and inspect the existing CEM pipeline separately before claiming those outcomes. |

The trial demonstrates that a spec can carry existing guidance into prose and change where readers encounter it. It does not demonstrate independent upstream requirements, complete spec coverage, deterministic regeneration, rendered usability, or reduced long-term maintenance.

## Checks and limits

Both drafts compile as MDX with GFM support. Local imports resolve, and each retains all six original `Canvas` references in their original order. Accessibility sections match the maintained pages verbatim; tabs' state and activation-mode guidance is also preserved. Maintained pages, stories, source, and specs remain unchanged.

These are syntax, reference, and preservation checks, not a Storybook render or component behavior check. Drafting generated no CEM, added no Storybook page, and verified no new accessibility claims. The [later JSDoc/CEM audit](../jsdoc-cem-findings.md) completes those scoped investigations separately; rendered review remains unperformed.

[status-a11y-purpose]: ../../../CONTRIBUTOR-DOCS/03_project-planning/03_components/status-light/component-accessibility-specification.md#what-it-is
[status-a11y-checklist]: ../../../CONTRIBUTOR-DOCS/03_project-planning/03_components/status-light/component-accessibility-specification.md#summary-checklist
[status-a11y-alternatives]: ../../../CONTRIBUTOR-DOCS/03_project-planning/03_components/status-light/component-accessibility-specification.md#when-to-use-something-else
[status-a11y-aria]: ../../../CONTRIBUTOR-DOCS/03_project-planning/03_components/status-light/component-accessibility-specification.md#aria-roles-states-and-properties
[status-current-practices]: ../../packages/swc/components/status-light/status-light.mdx#best-practices
[mdx-skill]: ../../../.ai/skills/stories-documentation/SKILL.md#documentation-structure
[phase-three-spec-change]: https://github.com/adobe/spectrum-web-components/commit/65f92aec7e7be39bed4365079879eff55d66fe83
[historical-tabs-plan]: https://github.com/adobe/spectrum-web-components/blob/db8b019de769fa1c4b0d511e748732404f38ce7c/CONTRIBUTOR-DOCS/03_project-planning/03_components/tabs/migration-plan.md
[historical-tabs-status]: https://github.com/adobe/spectrum-web-components/blob/db8b019de769fa1c4b0d511e748732404f38ce7c/CONTRIBUTOR-DOCS/03_project-planning/03_components/tabs/migration-plan.md#implementation-status-initial-gen2-ship
[tabs-class]: ../../packages/swc/components/tabs/Tabs.ts
[tabs-base]: ../../packages/core/components/tabs/Tabs.base.ts
[tab-panel-base]: ../../packages/core/components/tabs/TabPanel.base.ts
[tabs-registration]: ../../packages/swc/components/tabs/swc-tabs.ts
[status-stories]: ../../packages/swc/components/status-light/stories/status-light.stories.ts
