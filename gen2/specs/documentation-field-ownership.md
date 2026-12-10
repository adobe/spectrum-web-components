# Documentation field ownership

Phase 4, item 1 of the [spec-first planning experiment](experiment-plan.md). Review draft based on status light, tabs, and the current analyzer/Storybook code at revision `65f92aec7e`. No documentation generator or CEM output was produced for this step.

## The proposed division

**The agreed global DSDS spec defines shared component requirements. The SWC-specific spec maps those requirements to web components and adds implementation-specific requirements. Source implements that contract. JSDoc supplies API explanations and metadata that code cannot reliably provide. CEM carries the extracted API to tools. Stories supply runnable examples, and MDX composes the reader's page.**

Here, an owner is the place to edit a particular kind of information, not an independent authority to redefine the component. Source declarations record implemented facts, but the agreed spec guides what those declarations should implement. A disagreement means implementation drift, an error in a draft spec, or a proposed contract change that needs an explicit decision.

This map proposes ownership for the experiment, not permission to remove existing documentation or source annotations. The later JSDoc audit must establish which specific copies can be removed without losing editor help or analyzer inputs.

```mermaid
flowchart TD
    accTitle: Spec authority and implementation
    accDescr: The global spec defines shared requirements. The SWC spec maps and extends those requirements for web components. SWC source implements that contract, and the analyzer extracts source and JSDoc into CEM metadata.
    global["Global DSDS spec"]
    swc["SWC-specific spec"]
    source["SWC source + JSDoc"]
    cem["CEM metadata"]
    global -->|Shared requirements| swc
    swc -->|Guides implementation| source
    source -->|Analyzer extracts| cem
```

This shows the intended authority relationship, not an implemented generation pipeline or a settled DSDS inheritance mechanism. Shared requirements flow from the global spec into the SWC contract; the SWC-specific spec does not independently redefine them. The table below separates where requirements, implementation, annotations, examples, and page composition are maintained.

CEM reports what the code implements; it does not replace the spec as the contract. Compare it with the agreed requirements to identify drift. Do not edit generated metadata to hide a mismatch or silently change the spec to match code. The current samples are review drafts, so a mismatch alone does not establish which artifact is wrong.

## Field-ownership map

| Information                                                                                  | Authored owner for the trial                                                                                                          | Downstream use and boundary                                                                                                                                                                                      |
| -------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Component purpose, usage guidance, alternatives, and content advice                          | Public DSDS `guidelines` with `framing: when-to-use`; `description` is only a concise discovery summary                               | Include "What it is", "When to use" / alternatives, and "What it is not" as evidenced guidelines. Descriptions and definitions do not replace guideline coverage. Keep short source summaries useful in editors. |
| Intended options, states, defaults, and restrictions                                         | DSDS `traits` and supported section structures                                                                                        | Explain the desired contract in docs. Compare with implementation; do not overwrite source or CEM to conceal disagreement.                                                                                       |
| Implemented property names, types, attribute mappings, reflection, defaults, and inheritance | TypeScript/Lit declarations, initializers, accessors, constants, and runtime logic                                                    | Analyzer inputs for CEM and API tools. Include core bases and mixins, not just the SWC class. A rendered default can differ from an explicitly present attribute.                                                |
| API descriptions and extraction annotations                                                  | JSDoc on the relevant declaration, including `@element`, `@slot`, `@fires`, `@cssprop`, and applicable visibility/default annotations | Keep for CEM and in-editor documentation. DSDS intent does not replace these inputs today. Exact tag necessity is a later audit, not a blanket claim that every existing tag is required.                        |
| Behavior, event meaning, and composition rules                                               | DSDS for intended requirements; source for implementation; concise JSDoc for the local API contract                                   | MDX can explain the requirement while API tables use CEM descriptions. Do not equate an extracted event row with proof of cancellation, propagation, or timing behavior.                                         |
| Slot names and supported content                                                             | Source templates and JSDoc for implemented slots; DSDS for authoring constraints                                                      | Preserve CEM-backed slot tables. Generate guidance only where the spec contains it; do not infer allowed children or required content from a slot name alone.                                                    |
| CSS custom properties, parts, and their supported use                                        | Source styles/templates for implementation and JSDoc for public API documentation; DSDS for usage constraints                         | Keep CEM-backed CSS tables. Do not generate a complete styling API from a prefix such as `--swc-tabs-*`, or promote every internal CSS variable into public API.                                                 |
| Element tags, imports, and registration                                                      | Registration modules and package exports for implementation; DSDS `imports` for the intended documented recipe                        | Existing Storybook getting-started instructions already derive imports. Compare recipes with source; do not add a competing generated installation section by default.                                           |
| Lifecycle status and introduction version                                                    | Source `@status` / `@since` for the current tooling path; DSDS metadata is a separate draft claim until ownership is agreed           | CEM feeds the existing status block. Do not publish a sample's placeholder status as a confirmed lifecycle fact or use today's package version as the introduction version.                                      |
| Family relationships                                                                         | DSDS `uses` / `metadata.group` for the provisional spec grouping; story metadata for actual page composition                          | Tabs uses `additionalApiTables` to display child APIs. Do not rewrite that setting from a grouping hint or infer relationships solely from filenames.                                                            |
| Runnable examples, example data, interactions, and visual fixtures                           | Story definitions and their existing helpers                                                                                          | MDX references story exports through `Canvas`. Keep executable behavior in stories; a spec guideline is not a runnable example or evidence that its checks pass.                                                 |
| Page routing, sections, story placement, and header/footer composition                       | MDX plus story metadata and shared docs blocks                                                                                        | Retain `Meta`, `DocsHeader`, `Canvas`, and `DocsFooter`. Any generated prose belongs within this composition, not in duplicated API tables or replacement controls.                                              |
| Consumer upgrade instructions and historical comparisons                                     | Existing migration guides, informed by verified legacy/current differences                                                            | Do not derive a complete migration guide from a gen2-only spec. Legacy specs and a verified rename map do not exist for this probe.                                                                              |
| Accessibility guidance and verification claims                                               | Existing accessibility workstream and maintained guidance; existing sample content remains provisional input                          | Preserve or reference existing content unchanged. Do not generate new requirements, validate `checkedBy` claims, or infer coverage in this experiment.                                                           |
| Rationale, pending decisions, and delivery status                                            | Component decisions and temporary checklist/work tracker                                                                              | Link as maintainer context where appropriate; do not put delivery status or rejected approaches into generated consumer guidance or CEM.                                                                         |

CEM is a generated output in this map, not an independently authored owner. MDX remains authored composition for now; identifying prose that could be generated does not make the entire page generated.

## What the repository currently does

The following describes inspected code, not a newly generated manifest or a rendered Storybook result.

```mermaid
flowchart TD
    accTitle: Current documentation pipeline
    accDescr: The analyzer combines TypeScript and Lit declarations with JSDoc to generate CEM JSON. Shared docs blocks read that JSON and story metadata. MDX composes those blocks, authored prose, and runnable stories into the rendered page.
    source["TypeScript / Lit declarations<br/>Names, types, defaults, attributes"]
    jsdoc["JSDoc<br/>Descriptions, slots, events, CSS API"]
    analyzer["Analyzer + repository plugins"]
    cem["CEM JSON<br/>custom-elements.json"]
    blocks["Shared docs blocks<br/>API tables, status, imports"]
    stories["Stories + story metadata<br/>Examples, intro, page settings"]
    mdx["Authored MDX<br/>Prose, layout, block and story references"]
    page["Rendered Storybook docs page"]
    source --> analyzer
    jsdoc --> analyzer
    analyzer --> cem
    cem --> blocks
    stories -->|Metadata and context| blocks
    stories -->|Runnable examples| page
    blocks --> page
    mdx -->|Composes| page
```

The CEM supplies content when the page renders. It does not write that content into the `.mdx` file. DSDS is not an input to this current pipeline.

1. The SWC package's `analyze` script runs `cem analyze --config cem.config.js`. Its build and Storybook scripts invoke analysis. [Package scripts][package] and [analyzer configuration][cem-config] define this path.
2. The analyzer reads both SWC and core files using [the CEM TypeScript configuration][cem-tsconfig]. Lit analysis and repository plugins resolve metadata, including literal-union types, some accessor/constant defaults, and source `@status` / `@since` tags. It also removes unusable inferred event names and synchronizes attribute metadata with fields. These transformations have limits; their existence does not prove every inherited API is extracted correctly.
3. [Storybook preview][preview] registers `dist/custom-elements.json`. Stories use `getStorybookHelpers` for args, controls, and templates, with authored adjustments where needed.
4. [DocsHeader][header] renders the title, status block, subtitle, description, overview story, and getting-started content. The samples supply their introductory prose through story meta JSDoc and `parameters.docs.subtitle`, not through their MDX body alone. [StatusBadge][status] reads CEM metadata, with `since` hidden by default. [GettingStarted][getting-started] combines story/file context with manifest lookups to construct import instructions.
5. [DocsFooter][footer] renders [ApiTable][api-table]. Tabs' story metadata requests child tables too. The table displays properties, slots, events, custom properties, and parts; it does not render a methods table. Its root property types can use story arg-type options before CEM type text, whereas child tables do not inherit the parent's arg-type overrides. This is not a pure YAML-to-page or even a CEM-only page.

The generated manifest is absent in this worktree. Generating and inspecting it remains the later Phase 4 task; this map must not be read as confirmation of its exact rows.

## Concrete examples and consequences

### Status light: One option has several different jobs

The [DSDS sample][status-spec] describes why to choose `neutral` or `positive`. [Source types][status-types] define the implemented value set, and [the SWC class][status-class] declares the variant default and reflection. [The core base][status-base] provides validation and size composition.

For the later MDX probe, try generating variant meanings and usage advice from DSDS. Keep the actual type/default API table on the existing CEM path. Do not delete the property's JSDoc just because a longer explanation also exists in the spec.

Size illustrates why agreement needs checking: the spec lists `m` first as the implied default, while the implementation uses [SizedMixin][sized] with `noDefaultSize: true`. That mixin can render at its default without automatically adding a `size` attribute. The [status light stories][status-stories] also set a displayed size-default summary. Those are related facts, not interchangeable fields.

The sample's `metadata.status` is explicitly a placeholder, and the class has `@since` but no `@status`. The existing status block must not acquire an “experimental” badge merely because a future prose generator reads the sample.

### Tabs: Keep the behavior explanation and API extraction

[TabsBase][tabs-base] declares `keyboardActivation` with attribute `keyboard-activation`, a converter, and a default constant. [The spec][tabs-spec] describes the two modes and their intended use. The former feeds implemented API metadata; the latter can supply behavior/option prose.

The same base documents the `change` event through `@fires`, including how `preventDefault()` reverts selection, and the spec defines rollback too. Preserve the source annotation and concise API explanation while testing generation of the longer consumer explanation separately. Do not remove one merely because they share words.

One concrete disagreement needs review before generating an import recipe: the spec says the `swc-tabs.js` entrypoint registers all three elements, but [that registration module][tabs-registration] directly registers only `swc-tabs`, and [the stories][tabs-stories] import the tab and panel registrations separately. Existing getting-started code likewise includes additional elements. This step records the disagreement; it does not silently change the spec or implementation.

### MDX: Some content is present; some is missing from the specs

[Status light MDX][status-mdx] includes anatomy and text-wrapping explanations that its current spec does not explicitly supply. [Tabs MDX][tabs-mdx] has anatomy and examples beyond the short definitions in the tabs spec. A generation probe should identify those gaps, not invent missing descriptions or erase useful existing content.

Both pages use the same header/footer blocks, so keeping their current story metadata and CEM connection avoids duplicating the introduction, installation instructions, or API reference in generated body prose.

## Rules for the later generation probe

These are proposed input/output boundaries, not an implemented generator contract:

- Generate a parallel draft, never overwrite maintained MDX. Use the existing story exports and shared blocks; do not create or rename stories to make generation appear complete.
- Test generating prose from human-facing spec guidance. The experiment evaluates documentation generation, not whether agreed requirements are authoritative. Do not blindly publish agent-only instructions or render `checkedBy` as a passed-check badge. Preserve accessibility guidance through the agreed separate-workstream boundary.
- Record each section's source and missing input. If a necessary spec item or story export is absent, mark the gap explicitly. Keep preserved authored content distinguishable from generated prose.
- Report conflicts between requirements, source declarations, and existing docs for review. Treat the agreed spec as the contract; resolve implementation drift or explicitly approve a contract change. Draft-spec errors also need review. The documentation probe must not silently change source, specs, or CEM to conceal disagreement.
- Keep display order separate from the implied default. Status light's provisional `displayOrder.size` extension is not a general DSDS guarantee. Do not infer semantic/color grouping from whichever value happens to occur first.
- Keep CEM as extracted API metadata. No DSDS enrichment or JSDoc removal is proposed for this step; either needs its own demonstrated benefit and conflict handling.

## Review checkpoint

The ownership map is ready for human review before generation. The remaining probes must establish whether the proposed split produces readable, repeatable output without new manual synchronization, and which concrete JSDoc copies, if any, can safely change.

Still open: how to represent behavioral traits and family grouping in DSDS; ownership of lifecycle metadata; missing spec prose; the tabs registration disagreement; and the exact generated API coverage, including inherited defaults and descriptions. Accessibility-specific claims remain with their owner, not a new audit in this step.

[package]: ../packages/swc/package.json
[cem-config]: ../packages/swc/cem.config.js
[cem-tsconfig]: ../packages/swc/tsconfig.cem.json
[preview]: ../packages/swc/.storybook/preview.ts
[header]: ../packages/swc/.storybook/blocks/DocsHeader.tsx
[status]: ../packages/swc/.storybook/blocks/StatusBadge.tsx
[getting-started]: ../packages/swc/.storybook/blocks/GettingStarted.tsx
[footer]: ../packages/swc/.storybook/blocks/DocsFooter.tsx
[api-table]: ../packages/swc/.storybook/blocks/ApiTable.tsx
[status-spec]: components/status-light.dsds.yaml
[status-types]: ../packages/core/components/status-light/StatusLight.types.ts
[status-class]: ../packages/swc/components/status-light/StatusLight.ts
[status-base]: ../packages/core/components/status-light/StatusLight.base.ts
[sized]: ../packages/core/mixins/sized-mixin.ts
[status-stories]: ../packages/swc/components/status-light/stories/status-light.stories.ts
[status-mdx]: ../packages/swc/components/status-light/status-light.mdx
[tabs-spec]: components/tabs.dsds.yaml
[tabs-base]: ../packages/core/components/tabs/Tabs.base.ts
[tabs-registration]: ../packages/swc/components/tabs/swc-tabs.ts
[tabs-stories]: ../packages/swc/components/tabs/stories/tabs.stories.ts
[tabs-mdx]: ../packages/swc/components/tabs/tabs.mdx
