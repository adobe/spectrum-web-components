# Integration playbook: add Spectrum 2 to a project

Use this playbook to create a new project with `@adobe/spectrum-wc`, or to add it to an existing Vite and TypeScript, Lit, React, or plain HTML app. This playbook is also the body of the `/swc-create` MCP prompt.

For a single-file prototype with no build step, use the [artifact playbook](./artifact.md). If the project already uses `sp-*` elements, read the [migration playbook](./migration.md) first.

## 1. Run the setup command

If the `swc` CLI is available, run it first. It does steps 2 to 6 for you and reports what it changed.

```bash
npx @adobe/swc-cli project.setup
```

`swc project.setup` (MCP: `project_setup`) detects the package manager, adds `@adobe/spectrum-wc`, writes the MCP server configuration for Claude Code, Cursor, Codex, and GitHub Copilot, and installs the Spectrum 2 agent skills. To start from a template instead, run `swc project.create` (MCP: `project_create`).

If the CLI is not available, do steps 2 to 6 by hand.

## 2. Install the package

```bash
npm install @adobe/spectrum-wc
```

Use `yarn add` or `pnpm add` to match the lockfile in the project. All components and patterns ship in this one package.

## 3. Import the stylesheet once

Import `swc.css` once, in the app entry (for example `src/main.ts`) or in the root CSS file. It loads the Spectrum 2 tokens, base typography, and the app background.

```ts
import '@adobe/spectrum-wc/swc.css';
```

Do not import it in each component file. If the project re-processes CSS with PostCSS Preset Env, turn off the features that break across shadow DOM. See the [customization guide](https://spectrum-web-components.adobe.com/?path=/docs/guides-customization-getting-started--docs).

## 4. Set the theme on a root element

Add `swc-theme` and one color class to `<html>` or to the app root:

```html
<html class="swc-theme swc-theme--light"></html>
```

- Color: `swc-theme--light`, `swc-theme--dark`, or `swc-theme--adaptive` (follows the OS setting).
- Scale: add `swc-theme--sizeL` for the large scale. Medium is the default.
- A section can use a different theme. Put `swc-theme` plus the class on the section container, never on an individual `swc-*` element.

## 5. Load Adobe Clean Spectrum VF

Spectrum 2 components need Adobe Clean Spectrum VF. They do not render correctly with legacy Adobe Clean or a system font. Add the Adobe Fonts kit for the project to the document `<head>`:

```html
<link rel="preconnect" href="https://use.typekit.net" crossorigin />
<link rel="stylesheet" href="https://use.typekit.net/YOUR-KIT-ID.css" />
```

See the [fonts guide](https://spectrum-web-components.adobe.com/?path=/docs/guides-customization-fonts--docs) for CJK fonts and the static (non-variable) option.

## 6. Register the elements you use

Each `swc-*` element registers when you import its `swc-<name>.js` entry. Import it in the module that renders the element, so that the bundler includes only what you use.

```ts
import '@adobe/spectrum-wc/components/button/swc-button.js';
import '@adobe/spectrum-wc/patterns/ai-toolkit/response-status/swc-response-status.js';
```

- Run `swc api.imports.get <file>` (MCP: `api_imports_get`) to compute the exact list from your markup.
- Never import `index.js` to register an element. The `index.js` entry exports the class and types only. Use it for typing or extension:

  ```ts
  import type { Button } from '@adobe/spectrum-wc/components/button';
  ```

- The registering entry adds the tag to `HTMLElementTagNameMap`, so `document.querySelector('swc-button')` is typed.

## Framework notes

### Vite and TypeScript

No plugin is necessary. Import `swc.css` in `src/main.ts`, put the theme classes on `<html>` in `index.html`, and import `swc-<name>.js` entries where you use the elements. Add listeners with `addEventListener`.

### Lit

Use the `swc-*` tags in `html` templates and bind events with `@event` syntax, for example `` html`<swc-button @click=${this.save}>Save</swc-button>` ``. Import the registering entries at the top of the module that renders them. Import `swc.css` in the app entry, not in each component's `static styles`.

### React

React 19 and later passes properties and custom events to custom elements directly. With React 18, set complex properties and add event listeners through a `ref`. In both versions, import the registering entries in the module that renders the element, and declare the `swc-*` tags in your JSX intrinsic elements types if TypeScript reports unknown elements. Do not use the Spectrum 1 `@swc-react/*` wrappers with Spectrum 2.

### Existing app with Spectrum 1

Spectrum 1 (`sp-*`) and Spectrum 2 (`swc-*`) elements can run side by side. Keep `<sp-theme>` for the `sp-*` elements, set it to `system="spectrum-two"`, and add `swc.css` plus the theme classes for the `swc-*` elements. See the [migration playbook](./migration.md).

## 7. Verify

1. Run `swc project.validate` (MCP: `project_validate`). It checks the stylesheet import, the theme classes, the font setup, the MCP configuration, and Gen 1 and Gen 2 coexistence. If it reports problems, follow the [doctor playbook](./doctor.md).
2. Run `swc api.validate <paths>` (MCP: `api_validate`) on the files that contain `swc-*` markup. Fix every error.
3. Optional: add the `@adobe/swc-lint` ESLint configuration (`swc.configs.recommended` for development, `swc.configs.strict` for CI) and the post-edit hooks from `@adobe/swc-hooks`, so that agents validate each edit automatically.
4. Build and open the app. Confirm that the components render with Spectrum 2 styles and the Adobe Clean Spectrum VF font.

## Integration checklist

- [ ] `@adobe/spectrum-wc` is in `dependencies`.
- [ ] `swc.css` is imported exactly once, in the app entry or root CSS.
- [ ] A root element has `swc-theme` plus one color class.
- [ ] Adobe Clean Spectrum VF loads.
- [ ] Each `swc-*` tag has a `swc-<name>.js` import. No import targets `index.js` for registration.
- [ ] No `--mod-*`, `--spectrum-*`, or Tailwind overrides on `swc-*` elements.
- [ ] `swc project.validate` and `swc api.validate` report no errors.
