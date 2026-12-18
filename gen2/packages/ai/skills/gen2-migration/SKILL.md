---
name: 'migrate-swc-gen1-to-gen2'
description: 'Upgrade an app from Spectrum 1 (sp-* elements, @spectrum-web-components/*) to Spectrum 2 (swc-* elements, @adobe/spectrum-wc). Use when a developer asks to migrate, upgrade, or move from Spectrum 1 to Spectrum 2 web components, or to replace @spectrum-web-components packages or sp-* elements with their swc-* equivalents. For building with one generation only, use the spectrum-web-components or spectrum-wc skill instead.'
license: 'Apache-2.0'
kind: 'migration'
metadata:
  author: 'Adobe'
  website: 'https://spectrum-web-components.adobe.com'
---

# Migrate from Gen1 to Gen2

Move an app from Gen1 (Spectrum 1: `sp-*` elements from `@spectrum-web-components/*`) to Gen2 (Spectrum 2: `swc-*` elements from `@adobe/spectrum-wc`), one component at a time.

Gen1 and Gen2 coexist in the same app. `<sp-badge>` and `<swc-badge>` are independent custom elements, so never migrate everything at once.

## Scope

- **In scope:** the Gen1 to Gen2 migration only.
- **Out of scope:** major framework or dependency upgrades, such as a React version bump. List them as follow-ups in the final report instead.

## Workflow

The workflow follows the eight phases of [Migrate from Gen1](references/guides/migrate-from-gen1.md), the human-facing guide. Planning runs before phase 1, and the final report runs after phase 8.

| When           | Phase                               | Output                                                       |
| -------------- | ----------------------------------- | ------------------------------------------------------------ |
| Before phase 1 | Plan your migration                 | Package manager, `sp-*` inventory, guide lookup              |
| Phase 1 of 8   | Install Gen2                        | `@adobe/spectrum-wc` in `package.json`                       |
| Phase 2 of 8   | Align Gen1 visually with Spectrum 2 | `<sp-theme system="spectrum-two">`                           |
| Phase 3 of 8   | Add the Gen2 stylesheet and theme   | `swc.css` imported, `swc-theme` classes set                  |
| Phase 4 of 8   | Load Adobe Clean Spectrum VF        | Font loaded in the app                                       |
| Phase 5 of 8   | Replace components one at a time    | `sp-*` tags swapped for `swc-*`                              |
| Phase 6 of 8   | Migrate styling                     | `--mod-*` overrides reviewed, `<sp-theme>` attributes mapped |
| Phase 7 of 8   | Validate your app                   | Type-check, tests, and build pass                            |
| Phase 8 of 8   | Decommission Gen1, only when ready  | Gen1 packages and `<sp-theme>` removed                       |
| After phase 8  | Write the final report              | Report to the user                                           |

Also run the phase 7 checks after each component in phase 5, not only at the end.

## Before phase 1: Plan your migration

This mirrors the "Plan your migration" checklist on the guide. Items 1 and 3 are agent-only.

1. Read [Migrate from Gen1](references/guides/migrate-from-gen1.md). It covers coexistence, theme bridging, fonts, the CSS namespace change, and decommissioning.
2. Search every `package.json` for `@spectrum-web-components/*` dependencies.
3. Detect the package manager from the lockfile: `package-lock.json` (npm), `yarn.lock` (yarn), or `pnpm-lock.yaml` (pnpm).
4. Find the app entry points, root layout, and every `<sp-theme>`.
5. List each `sp-*` element in use and look it up in [Per-component migration guides](#per-component-migration-guides). Components without a guide are Gen1 only, so keep their packages installed.

Done when you can name the package manager and say, for each `sp-*` element, whether it has a migration guide.

## Phase 1 of 8: Install Gen2

Install `@adobe/spectrum-wc` with the detected package manager. Keep every existing `@spectrum-web-components/*` package.

```bash
npm install @adobe/spectrum-wc
yarn add @adobe/spectrum-wc
pnpm add @adobe/spectrum-wc
```

Gen2 is one package. Import each component from its own subpath.

Done when `@adobe/spectrum-wc` is in `dependencies`.

## Phase 2 of 8: Align Gen1 visually with Spectrum 2

Switch each `<sp-theme>` to `system="spectrum-two"` so remaining `sp-*` components match their `swc-*` neighbors.

```ts
import '@spectrum-web-components/theme/sp-theme.js';
import '@spectrum-web-components/theme/src/spectrum-two/themes.js';
```

```html
<sp-theme system="spectrum-two" color="light" scale="medium">
  <!-- existing sp-* components -->
</sp-theme>
```

Done when every `<sp-theme>` uses `system="spectrum-two"`.

## Phase 3 of 8: Add the Gen2 stylesheet and theme classes

1. Import the stylesheet once, at the app entry.

   ```ts
   import '@adobe/spectrum-wc/swc.css';
   ```

2. Add `swc-theme` and one color class to the app root.

   ```html
   <html class="swc-theme swc-theme--light"></html>
   ```

For the other color and scale classes, read [Theme and scales](references/guides/customization-theme-scales.md).

Done when the root element has `swc-theme` and a color class.

## Phase 4 of 8: Load Adobe Clean Spectrum VF

Load the Spectrum 2 font. Pick the method that matches the app (Adobe Fonts, CDN, or self-hosted) from [Fonts](references/guides/customization-fonts.md).

Done when the app requests Adobe Clean Spectrum VF.

**Review gate:** stop and wait for the user to confirm before you start phase 5.

## Phase 5 of 8: Replace components one at a time

Repeat for each `sp-*` element that has a migration guide:

1. Read its guide from [Per-component migration guides](#per-component-migration-guides). Note renamed attributes, changed defaults, and removed features.
2. Update the import.

   ```ts
   // Before
   import '@spectrum-web-components/badge/sp-badge.js';

   // After
   import '@adobe/spectrum-wc/components/badge/swc-badge.js';
   ```

3. Rename the tag to the `swc-*` tag the guide names, and apply the attribute renames and new defaults from the guide.
4. Run the checks from [phase 7](#phase-7-of-8-validate-your-app).
5. When the last `<sp-*>` use of that component is gone, remove its `@spectrum-web-components/<name>` package.

**Review gate:** after each component, summarize the changes and wait for the user to confirm before you start the next one.

Done when every `sp-*` element with a guide is replaced and validation passes.

## Phase 6 of 8: Migrate styling

Review each `--mod-*` override against the component's CSS mapping table. `--mod-*` and `--spectrum-*` become `--swc-*`, but the API isn't one-to-one, so keep only overrides the app still needs.

For details, read [Component styles](references/guides/customization-component-styles.md).

Done when no `--mod-*` override targets a `swc-*` element.

## Phase 7 of 8: Validate your app

1. Run the project's type-check, such as `tsc --noEmit`.
2. Run the tests that cover the migrated components.
3. Run the build.
4. Fix every failure before you move to phase 8 or call the migration complete.

Done when the type-check, tests, and build pass.

## Phase 8 of 8: Decommission Gen1, only when ready

Skip this phase while any `sp-*` element remains, and report why.

**Review gate:** stop and wait for the user to confirm before you remove any package.

1. Remove the remaining `@spectrum-web-components/*` packages from `package.json`.
2. Remove `<sp-theme>` and its `@spectrum-web-components/theme/*` imports.
3. Remove the remaining `--mod-*` overrides.
4. Repeat the phase 7 checks.

Done when no `@spectrum-web-components/*` import, `<sp-*>` element, or `--mod-*` override remains, and the phase 7 checks pass.

## After phase 8: Write the final report

This work is agent-only. Report:

- **Changes made:** packages added and removed, components migrated (before and after tags), attributes renamed or removed, and CSS custom properties renamed.
- **Remaining items:** components still on Gen1 because no Gen2 guide exists, and open questions.
- **Follow-ups:** out-of-scope upgrades, such as a framework version bump.

## Report progress to the user

Shape every message so the reader can act on it at a glance:

1. Lead with the next action or the result, not a preamble.
2. Name the position with the table labels, such as "Phase 5 of 8: Replace components (badge, 2 of 6)".
3. Number multi-step work, and keep each list to five items or fewer.
4. State each error as location, cause, and fix.
5. End with one next action the user can take.

Example:

```text
Phase 3 of 8 done: imported swc.css in src/main.ts and added swc-theme classes to index.html.

Next: phase 4 of 8, load Adobe Clean Spectrum VF. Do you use Adobe Fonts, a CDN, or self-hosted fonts?
```

## Per-component migration guides

Each guide in `references/components/` lists the component's breaking changes, new defaults, and a CSS custom property mapping table. Components without a guide are Gen1 only, so keep their packages installed.

Components with a migration guide: {{MIGRATION_COMPONENT_NAMES}}.

{{MIGRATION_COMPONENT_LIST}}

## Guides

{{MIGRATION_GUIDE_LIST}}
