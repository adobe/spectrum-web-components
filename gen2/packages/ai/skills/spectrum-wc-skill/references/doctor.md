# Doctor playbook: diagnose a Spectrum 2 setup

Use this playbook when `swc-*` components render unstyled or as plain text, the theme or font is wrong, custom elements fail to register, or agent tooling (MCP server, skills, hooks) does not work. This playbook is also the body of the `/swc-doctor` MCP prompt.

Work through the checks in order. Stop at the first failure, fix it, then run the checks again from the start.

## 0. Run the automated check

If the `swc` CLI is available, start here:

```bash
npx @adobe/swc-cli project.validate
```

`swc project.validate` (MCP: `project_validate`) checks most of the items below and reports each failure with a fix. Use the manual checks when the CLI is not available or to confirm a specific failure.

## 1. Package

- Run `npm ls @adobe/spectrum-wc @adobe/spectrum-wc-core` (or the `yarn why` and `pnpm why` equivalents).
- Expect one version of each package. Two copies can register the same tag twice and throw a `NotSupportedError` about a name that "has already been used with this registry". Deduplicate the dependency or align the versions.

## 2. Stylesheet

- Find the `import '@adobe/spectrum-wc/swc.css'` statement (or the `@import` in the root CSS). Expect exactly one, in the app entry.
- In the browser console, run `getComputedStyle(document.documentElement).getPropertyValue('--swc-spacing-100')`. An empty string means that `swc.css` did not load.
- If the project re-processes CSS with PostCSS Preset Env, confirm that `custom-properties`, `nesting-rules`, `light-dark-function`, `logical-properties-and-values`, `is-pseudo-class`, and `cascade-layers` are turned off.

## 3. Theme classes

- Run `document.querySelectorAll('.swc-theme')` in the console. Expect the root element (`<html>` or the app root) and, optionally, section containers.
- Each `.swc-theme` element has at most one color class: `swc-theme--light`, `swc-theme--dark`, or `swc-theme--adaptive`. Without a color class, the theme is light.
- No `swc-*` element has theme classes. Move them to an ancestor.
- For the large scale, the root has `swc-theme--sizeL`.

## 4. Font

- Run `document.fonts.check('16px "Adobe Clean Spectrum VF"')` in the console. Expect `true`.
- If it returns `false`, add the Adobe Fonts kit that includes Adobe Clean Spectrum VF to the document `<head>`. Legacy Adobe Clean is not a substitute. See the [fonts guide](https://spectrum-web-components.adobe.com/?path=/docs/guides-customization-fonts--docs).

## 5. Element registration

- Run `customElements.get('swc-button')` (use the tag that fails). `undefined` means that the element did not register.
- Confirm that the module imports `@adobe/spectrum-wc/components/<name>/swc-<name>.js`. An import of the component folder or `index.js` gives the class but does not register the tag.
- Run `swc api.imports.get <file>` (MCP: `api_imports_get`) and compare its output with the imports in the file.
- Confirm that the bundler does not remove the import as unused. Side-effect imports must stay in the bundle, so check `sideEffects` settings in the app's build configuration.

## 6. Styling overrides

- Run `swc api.validate <paths>` (MCP: `api_validate`). It reports `--mod-*` and `--spectrum-*` overrides on `swc-*` elements, Tailwind classes, unknown tags, attributes, and slots.
- Replace `--mod-*` and `--spectrum-*` overrides with the documented `--swc-*` custom properties of the component.
- Remove global resets that target custom elements, such as `* { all: unset }`.

## 7. Spectrum 1 and Spectrum 2 coexistence

Check this only if the app also uses `sp-*` elements.

- `<sp-theme>` wraps the `sp-*` elements and uses `system="spectrum-two"`, with `@spectrum-web-components/theme/src/spectrum-two/themes.js` imported.
- `swc.css` and the `swc-theme` classes are present for the `swc-*` elements. `<sp-theme>` does not theme `swc-*` elements.
- No `swc-*` element receives `--mod-*` overrides that were written for its `sp-*` counterpart.
- See the [migration playbook](./migration.md) for the full coexistence walkthrough.

## 8. Agent tooling

### MCP server

Confirm that the agent harness starts `swc mcp`. Each configuration runs `npx -y @adobe/swc-cli mcp`.

- Claude Code: `.mcp.json` at the project root, with `mcpServers.swc`.
- Cursor: `.cursor/mcp.json`, with `mcpServers.swc`.
- Codex: `~/.codex/config.toml`, with a `[mcp_servers.swc]` table.
- GitHub Copilot in VS Code: `.vscode/mcp.json`, with `servers.swc`.
- GitHub Copilot CLI: `~/.copilot/mcp-config.json`, with `mcpServers.swc`.

Claude Code and Cursor example:

```json
{
  "mcpServers": {
    "swc": {
      "command": "npx",
      "args": ["-y", "@adobe/swc-cli", "mcp"]
    }
  }
}
```

Restart the agent after you change MCP configuration. To rewrite all of these files, run `swc project.setup`.

### Skills

- Expect `spectrum-wc/SKILL.md` in the agent's skills folder, for example `.claude/skills/` or `.agents/skills/`.
- To install or update the skills, run `npx skills add https://spectrum-web-components.adobe.com`.
- If the project also uses `sp-*` elements, install the `spectrum-web-components` and `migrate-swc-gen1-to-gen2` skills too.

### Post-edit hooks

- Run `node node_modules/@adobe/swc-hooks/src/post-edit-validate.js <file>` on a file with `swc-*` markup. Expect a diagnostics report or no output when the file is valid.
- If it reports that `@adobe/swc-lint` is not installed, add it as a dev dependency.
- Confirm that the hook configuration for the harness is in place: `.claude/settings.json` for Claude Code, `.github/hooks/*.json` for GitHub Copilot CLI, or `.cursor/rules/swc-validate.mdc` for Cursor.

## Report

When the checks pass, report each failure that you found, the fix that you applied, and the output of `swc project.validate` and `swc api.validate`.
