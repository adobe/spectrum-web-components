<!-- Generated breadcrumbs - DO NOT EDIT -->

[CONTRIBUTOR-DOCS](../README.md) / [Contributor guides](README.md) / Changelog strategy

<!-- Document title (editable) -->

# Changelog strategy

<!-- Generated TOC - DO NOT EDIT -->

<details open>
<summary><strong>In this doc</strong></summary>

- [Core principle](#core-principle)
- [The format](#the-format)
- [Writing a changeset](#writing-a-changeset)
    - [Bump types](#bump-types)
    - [Examples](#examples)
    - [Rules](#rules)
- [CHANGELOG output](#changelog-output)
- [How it works](#how-it-works)
- [Gen1's changelog rollup](#gen1s-changelog-rollup)
- [Gen2's pre-release versioning](#gen2s-pre-release-versioning)

</details>

<!-- Document content (editable) -->

## Core principle

**What you write in the changeset is what appears in the CHANGELOG.** Changesets reads your body verbatim, prepends a bullet, groups entries by bump type, and auto-appends a PR link and commit reference. The gen2 changelog generator also nests entries under the component they touch, so a component that changed in several PRs appears once per bump type. It never rewrites your text.

## The format

Every changelog entry — whether in a `.changeset/*.md` file or in the final `CHANGELOG.md` — follows this pattern:

```
`Component` — Description of the change. [#PR](link)
```

That's it. Component name in backticks, an em dash or a colon, and a consumer-facing description. You do not need to add a PR link: `@changesets/changelog-github` auto-prepends the PR link and commit reference at release time.

The leading component name is how the release tooling groups your entry. A conventional commit scope also works (`fix(menu): Fixed…` or `**fix(menu):** Fixed…`). Entries that start with neither stay in an ungrouped list below the component groups, so always lead with the component.

> Breaking changes are not expected until the full component set is migrated. If one does arise, prefix with `BREAKING:` in the changeset body and coordinate with the team before merging.

## Writing a changeset

Run `yarn changeset:gen2` to start the interactive CLI, scoped to gen2's own changesets folder (`gen2/.changeset/`). It will list gen2's packages; select one of these two:

| Package | When to select |
|---|---|
| `@adobe/spectrum-wc` | Any component change (new component, feature, bug fix) |
| `@adobe/spectrum-wc-core` | Changes to shared core logic (mixins, controllers, base classes). Always list `@adobe/spectrum-wc` in the same changeset too; see [Rules](#rules) |

1st-gen (`@spectrum-web-components/*`) has its own separate changesets setup in `1st-gen/.changeset/` (`yarn changeset:1st-gen`) and follows a separate process. If your PR changes core, select both packages in the same changeset.

After selecting the package, choose a bump type, then write the body using the format above.

### Bump types

Bump types follow [semantic versioning](https://semver.org/) — the version number communicates the nature of the change to consumers.

| Bump type | When to use | Example |
|---|---|---|
| `minor` | New component, new feature, or deprecating an attribute with a new replacement | Added a new component or attribute, deprecated `label` in favor of `alt` |
| `patch` | Bug fix, deprecation warning, or non-breaking internal change | Fixed a rendering issue, added Gen1 deprecation warning |
| `major` | Breaking change requiring consumer update (rare — requires detailed planning and cross-team communication before merging) | Renamed or removed an attribute |

### Examples

**New component** (the most common case during migration). Always link to the component's Storybook docs and migration guide so consumers know where to find details. You can omit the PR link — it is auto-appended at release time:

```markdown
---
'@adobe/spectrum-wc': minor
---

`Accordion` — Added `<swc-accordion>` with Spectrum 2 tokens. See the [component docs](https://spectrum-web-components.adobe.com/?path=/docs/components-accordion--docs) and [migration guide](https://spectrum-web-components.adobe.com/?path=/docs/components-accordion-migration-guide--docs).
```

**Patch** (bug fix):

```markdown
---
'@adobe/spectrum-wc': patch
---

`Badge` — Fixed contrast ratio in dark theme for `notice` variant.
```

**Minor** (new feature on an existing component):

```markdown
---
'@adobe/spectrum-wc': minor
---

`Button` — Added `justified` attribute for full-width layout.
```

**Mixed bump types in one PR** (rare — prefer splitting into separate PRs when practical). This can happen when a feature exposes a small bug in the same or a sibling component and the fix is trivial enough that a separate ticket adds overhead. Create a separate changeset for each so the bump types are correct:

```markdown
---
'@adobe/spectrum-wc': minor
---

`Badge` — Added `subtle` and `outline` style attributes.
```

```markdown
---
'@adobe/spectrum-wc': patch
---

`Status Light` — Fixed missing `cyan` variant in forced-colors mode.
```

### Rules

- **One changeset per PR** is the default. Most PRs touch a single component and need a single changeset. Create multiple changesets only when the PR contains changes with different bump types (e.g., a minor addition and a patch fix).
- **Select the right package** in the changeset frontmatter. The `linked` config in `gen2/.changeset/config.json` keeps `@adobe/spectrum-wc` and `@adobe/spectrum-wc-core` at the same version automatically. List `@adobe/spectrum-wc` for every component or core change, and add `@adobe/spectrum-wc-core` when core changed:

  | What changed | Frontmatter |
  |---|---|
  | Component change (e.g., added `<swc-checkbox>`) | `'@adobe/spectrum-wc': minor` |
  | Core change (e.g., new mixin in core) | `'@adobe/spectrum-wc-core': minor` and `'@adobe/spectrum-wc': minor` in the same changeset |
  | Both core and component in the same PR | One changeset listing both packages |

- **Keep core out of the changelog.** `@adobe/spectrum-wc-core` is internal, so it has no public changelog and is never named in one. A changeset that lists only core still bumps core, but its entry appears in no changelog. List `@adobe/spectrum-wc` alongside core, and describe the effect on components without naming core or its classes.

- **Write for consumers, not contributors.** Describe user-visible impact, not implementation details. Use **past simple tense** ("Added", "Fixed", "Removed" — not "Adds", "Fixing", "Will remove"). When a change requires consumer action, append a `Consumer action:` note; for changes that need no action, omit it.

  | | Example |
  |---|---|
  | Good | `Badge` — Fixed contrast ratio in dark theme. No consumer action required. |
  | Good | `Button` — Added `justified` attribute for full-width layout. |
  | Good | `Avatar` — Removed `href` link mode. Consumer action: wrap in a native `<a>` instead. |
  | Good | `Button` — Deprecated `treatment` attribute. Consumer action: use `fill-style` instead; `treatment` will be removed in a future release. |
  | Bad | `Badge` — Fixes contrast ratio _(wrong tense)_ |
  | Bad | `Badge` — Refactored internal rendering pipeline _(implementation detail, not consumer-facing)_ |

  Full changeset example with `Consumer action:`:

  ```markdown
  ---
  '@adobe/spectrum-wc': minor
  ---

  `Avatar` — Removed `href` link mode. Consumer action: wrap in a native `<a>` instead.
  ```

- **PR review is the quality gate.** What you write shows up in the CHANGELOG exactly as written — reviewers should check changeset quality alongside code quality.

## CHANGELOG output

At release time, changesets collates entries under a version heading, grouped by bump type (`### Minor Changes`, `### Patch Changes`). Each entry is nested under its component, and the components are sorted alphabetically. Entries without a recognizable component follow the groups unchanged. The output is fully automated — no manual editing required.

**Typical release** — a minor feature and a patch fix in the same release:

```markdown
## 2.1.0

### Minor Changes

- **button**:
  - [#6210](https://github.com/adobe/spectrum-web-components/pull/6210) [`a1b2c3d`](https://github.com/adobe/spectrum-web-components/commit/a1b2c3d) - `Button` — Added wiggle radius to button.

### Patch Changes

- **badge**:
  - [#6285](https://github.com/adobe/spectrum-web-components/pull/6285) [`e4f5g6h`](https://github.com/adobe/spectrum-web-components/commit/e4f5g6h) - `Badge` — Fixed contrast ratio in dark theme for `notice` variant.

  - [#6291](https://github.com/adobe/spectrum-web-components/pull/6291) [`f6a7b8c`](https://github.com/adobe/spectrum-web-components/commit/f6a7b8c) - `Badge` — Fixed truncation of long labels.
```

Each entry is automatically prefixed with the PR link and commit reference by `@changesets/changelog-github`. The body you wrote in the changeset follows the dash.

## How it works

`gen2/.changeset/config.json` points changesets at a custom changelog generator, `gen2/.changeset/changelog-grouped.cjs`, with `disableThanks: true`. Changesets loads it during `yarn changeset version`, so no extra release step is needed.

The generator wraps `@changesets/changelog-github`, the standard changesets GitHub changelog generator. That generator still renders every entry: it prepends the PR link and commit reference, and the `disableThanks` option suppresses the `Thanks @author!` attribution so entries stay focused on the change itself. Changesets itself still adds the version headings and the bump type headings (`### Minor Changes`, `### Patch Changes`).

Changesets asks the generator for one entry at a time, so the wrapper waits until it has every entry for a package and then lays them out together:

- Entries under each bump type are grouped by the component named at the start of the first line, and the groups are sorted alphabetically.
- Entries without a recognizable component keep their original order after the groups.
- The `Updated dependencies` entry stays last, as before.
- Internal packages (`@adobe/spectrum-wc-core`) are left out of the `Updated dependencies` entry. When core is the only updated dependency, the entry is dropped.

Changesets always writes a `CHANGELOG.md` for every released package, so the release workflow (`.github/workflows/publish-gen2.yml`) deletes core's generated `CHANGELOG.md` right after `yarn changeset version`.

## Gen1's changelog rollup

1st-gen (`1st-gen/.changeset/config.json`) also uses `@changesets/changelog-github`, so per-package `CHANGELOG.md` files (e.g. `1st-gen/packages/button/CHANGELOG.md`) are generated by the standard generator, without component grouping.

On top of that, gen1 runs one additional step: `yarn workspace @spectrum-web-components/1st-gen changelog:1st-gen` (`1st-gen/scripts/update-changelog.js`), which rolls up the currently pending `1st-gen/.changeset/*.md` files into a single dated entry at the top of the root `1st-gen/CHANGELOG.md`. It builds this entry independently, straight from the changeset frontmatter and body text, rather than from `@changesets/changelog-github`'s output.

Within each bump type, the rollup groups changesets by the components listed in their frontmatter (for example, `**sp-menu**:` or `**sp-overlay**, **sp-picker**:`), sorted alphabetically. Each entry links to the PR and commit that added the changeset, looked up from git history. Multi-line changeset bodies are kept intact, indented under their entry.

This script must run before `yarn changeset version`, since `changeset version` deletes each `.changeset/*.md` file once it folds it into the per-package changelogs. In the release workflow (`.github/workflows/publish.yml`), both steps run in the same job, so the resulting `1st-gen/CHANGELOG.md` rollup entry and the per-package `CHANGELOG.md` updates land in the same Version PR commit for review.

Gen2 has no equivalent rollup script; it relies on the grouping changelog generator described in [How it works](#how-it-works).

## Gen2's pre-release versioning

Gen2 publishes under the `latest` npm tag, but stays permanently in changesets' persistent pre-release mode - so its version numbers keep the `2.0.0-beta.N` format even though `latest` points at them. The first time the release workflow runs with pending gen2 changesets, it enters pre-release mode (`yarn changeset pre enter beta`), which creates `gen2/.changeset/pre.json`. Every subsequent run checks for that file and skips re-entering pre-release mode, so it only happens once. There is currently no `changeset pre exit` step configured anywhere, so gen2 stays on this versioning scheme by design.

Each release bumps the pre-release number (`beta.1`, `beta.2`, and so on). This is standard `@changesets/cli` pre-release behavior, not custom logic in this repo: each `.changeset/*.md` file is consumed and deleted the first time it is folded into a version, so a given change should not reappear in a later `beta.N` entry.
