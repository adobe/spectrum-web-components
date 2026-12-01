# DSDS for gen2: decisions log

Spec version: [DSDS 0.23.1](https://designsystemdocspec.org/) (draft).

## Decided

| Topic            | Decision                                                                                                                                                                                                                                                                                                                                                                       |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Source of truth  | DSDS YAML is the intended source. Generate MDX from it. This is an experiment; the generator is not implemented.                                                                                                                                                                                                                                                               |
| Location         | Specs live in `gen2/specs/`, outside the `core` and `swc` packages. Component planning stays in `CONTRIBUTOR-DOCS/03_project-planning/03_components/`.                                                                                                                                                                                                                         |
| `core` vs `swc`  | Not separate implementations. `sourceFiles` lists the `swc` class only.                                                                                                                                                                                                                                                                                                        |
| States           | CSS-only states such as hover count. Model as `traitType: state`.                                                                                                                                                                                                                                                                                                              |
| Parent/child     | Separate entries in one file (`tabs`, `tab`, `tab-panel`). Each has `metadata.group: tabs`. Parent `uses` lists children. The proposed generator would nest them. Whether to adopt Spectrum Source's `part-of` ref instead remains open.                                                                                                                                       |
| Edge cases       | Need a way to spec `link`, global elements, and similar non-custom-element items.                                                                                                                                                                                                                                                                                              |
| Planning content | Keep component design questions and rationale in one decision record, execution tasks in a separate temporary checklist, and current requirements in the spec. The approved [supporting assets trial](tabs-supporting-assets-trial.md) is applied in the [tabs example](../../CONTRIBUTOR-DOCS/03_project-planning/03_components/tabs/README.md), not adopted repository-wide. |
| Figma            | No Figma links.                                                                                                                                                                                                                                                                                                                                                                |
| Variant groups   | Not needed. One flat `variant` trait is OK (matches Spectrum Source). Removed `traitGroups` from status light.                                                                                                                                                                                                                                                                 |
| Agent skill      | The `spectrum-wc` skill should reference the spec. Spec informs repo content. This integration is not implemented.                                                                                                                                                                                                                                                             |
| Upstream specs   | Consume Spectrum Source specs when their shape is suitable. The import and merge mechanism is deferred.                                                                                                                                                                                                                                                                        |

## Schema constraints found

- Entries are a flat list. No parent/child field. Closest: `uses`, `metadata.group`, file layout.
- Trait values have no `tags` or `$extensions`. Only `id`, `name`, `description`, `examples`, `since`, `status`, `refs`.
- Entry-level `$extensions` exists, so grouping metadata can live on the entry.
- The first enum value is the implied default. Order matters.
- `sourceFiles` allows only one file per platform. Keep the SWC class there; the context index links the core bases rather than modeling them as another implementation.
- `status` can be per-platform, but traits can't be. Gen1 and gen2 APIs differ, so separate entries fit better than one entry with two platforms.

## Proposed approaches (not decided)

1. 1st-gen: a separate DSDS document for `sp-*` entries, `status: deprecated`, `replacedBy` pointing at the gen2 entry. Link documents with base `refs` `rel: file`. Generate migration guides from the diff plus a rename map in `$extensions`. Verify cross-file `replacedBy` with the DSDS linter.
2. Edge cases: `link` and global elements as `kind: entry` or a custom kind such as `swc.global-element`.

## Open questions from drafting samples (`components/`)

1. Default vs display order (deferred). The first enum value is the default, so size lists `m, s, l, xl`. Display order goes in `$extensions` (`displayOrder`).
2. Behavioral options. `keyboard-activation` is behavior, not appearance. DSDS has only `variant` and `state`. Keep as `variant`, or use a namespaced section?
3. Children and when-to-use. The linter warns (DSDS-15) when `tab` and `tab-panel` have no when-to-use. Add a short one, or a `metadata` note that the parent owns it?
4. `checkedBy` for consumer rules. Rules like "give it a name" are about consumer markup. Our tests check the component, not the consumer. Mark these `assisted` (axe in the consumer app)?
5. Missing tests found during the initial sample research: status light had no test for "not focusable" or for an accessible name. Recheck coverage before adding tests.
