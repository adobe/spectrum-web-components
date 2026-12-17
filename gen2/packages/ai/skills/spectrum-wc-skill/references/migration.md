# Migration playbook: Spectrum 1 to Spectrum 2

Use this playbook when code uses `sp-*` elements, `<sp-theme>`, `@spectrum-web-components/*` packages, or `--mod-*` custom properties, and the task is to move it to Spectrum 2 (`swc-*`, `@adobe/spectrum-wc`). This playbook is also the body of the `/swc-migrate` MCP prompt.

This playbook is a short decision guide. The full procedure, with the coexistence walkthrough and one migration guide per component, is in the `migrate-swc-gen1-to-gen2` skill. Install it with `npx skills add https://spectrum-web-components.adobe.com` if it is not available.

## Decide what to do

1. **Does the task ask for a migration?** If the task only adds a feature to a Spectrum 1 screen, keep using `sp-*` there and follow the `spectrum-web-components` skill. Do not migrate as a side effect.
2. **Is Spectrum 2 already set up?** If `@adobe/spectrum-wc`, `swc.css`, and the `swc-theme` classes are not in place, do the setup first. Follow steps 3 to 6 of the `migrate-swc-gen1-to-gen2` skill, or run `swc project.setup`.
3. **Does a Spectrum 2 equivalent exist for the component?** Run `swc migrate.component <sp-tag>` (MCP: `migrate_component`). If it reports no equivalent, or the `migrate-swc-gen1-to-gen2` skill has no guide for the component, keep the `sp-*` element and its package. Gen 1 and Gen 2 run side by side.
4. **Migrate one component or one screen at a time.** For each component:
   1. Run `swc migrate.component <sp-tag>` to get the tag rename, attribute and slot changes, removed features, and the `--mod-*` to `--swc-*` mapping. Without the CLI, read the component guide in the `migrate-swc-gen1-to-gen2` skill.
   2. Replace the import with the registering Spectrum 2 entry, `@adobe/spectrum-wc/components/<name>/swc-<name>.js`.
   3. Rename the tag, then apply each attribute and slot change from the guide. Do not guess a mapping that the guide does not list.
   4. Replace each `--mod-<name>-*` override with the mapped `--swc-<name>-*` property. Delete overrides that have no mapping and report them.
   5. Look up the Spectrum 2 API with `swc api.get <swc-tag>` to confirm every attribute that you wrote.
5. **Validate after each component.** Run `swc api.validate <paths>` (MCP: `api_validate`), then the type check, tests, and build. Fix every error before you continue.

## Lint support

`@adobe/swc-lint` has a migration preset, `swc.configs.migration`. It flags `sp-*` tags, `--mod-*` variables, Spectrum 1 CSS imports, and `@spectrum-web-components/*` packages that have a Spectrum 2 replacement, with a fix hint that points to the component's migration guide. Add it to the ESLint flat configuration for the duration of the migration:

```js
import swc from '@adobe/swc-lint';

export default [swc.configs.migration];
```

Use the preset output as the work list. A file is done when `swc api.validate` and the migration preset report no errors for it.

## Rules during a migration

- Spectrum 2 owns the visual system. Do not keep Spectrum 1 visual overrides by translating them to custom CSS. Use the mapped `--swc-*` property or drop the override.
- Do not mix the two generations on one element: no `sp-*` attributes on `swc-*` elements, and no `--mod-*` variables on `swc-*` elements.
- Keep `<sp-theme system="spectrum-two">` until no `sp-*` elements remain. Then remove `<sp-theme>`, its imports, and the `@spectrum-web-components/*` packages.
- Do not do framework upgrades (for example a React major version) as part of the migration. List them as follow-ups.

## Report

Summarize the packages added and removed, the components migrated (before and after tags), the attribute and custom property changes, the components still on Spectrum 1 and why, and the final `swc api.validate` result.
