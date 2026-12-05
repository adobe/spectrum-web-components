# Artifact playbook: zero-build Spectrum 2 HTML

Use this playbook when the output is one self-contained HTML file with no build step: a Claude Artifact, a Codex or ChatGPT site preview, a CodePen, or a quick prototype to share. This playbook is also the body of the `/swc-artifact` MCP prompt.

For an app with a bundler, use the [integration playbook](./integration.md) instead.

## Rules

- Spectrum 2 owns the visual system. Compose `swc-*` components and `--swc-*` tokens. Do not add Tailwind, a CSS framework, a custom palette, or hand-rolled controls.
- Follow the four-step authoring workflow in `SKILL.md`: search patterns, look up the API, author and resolve imports, then validate.
- Load components as ES modules from a CDN that rewrites bare imports. `https://esm.sh/` works. A plain `cdn.jsdelivr.net/npm/.../dist/*.js` URL does not, because the files import `lit` and `@adobe/spectrum-wc-core` by bare specifier.
- Load `swc.css` once, from `https://cdn.jsdelivr.net/npm/@adobe/spectrum-wc@<version>/dist/swc.css`. Add `typography.css` from the same folder only if you use the `swc-Heading`, `swc-Body`, `swc-Detail`, or `swc-Code` classes.
- Import only the registering entry of each element that you use: `components/<name>/swc-<name>.js`. Never import `index.js` to register an element.
- Pin a version. The shell below uses the `beta` dist-tag so that it works today. For anything that lives longer than a prototype, replace `@beta` with an exact version, for example `@2.0.0-beta.7`.

## Shell

Copy this shell, then replace the contents of `<main>`. Add one `import` line for each `swc-*` element that you use.

```html
<!doctype html>
<html lang="en" dir="ltr" class="swc-theme swc-theme--light">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Spectrum 2 prototype</title>

    <!-- Spectrum 2 tokens and base app styles. Load once. -->
    <link
      rel="stylesheet"
      href="https://cdn.jsdelivr.net/npm/@adobe/spectrum-wc@beta/dist/swc.css"
    />
    <!-- Optional: typography classes (swc-Heading, swc-Body, ...). -->
    <link
      rel="stylesheet"
      href="https://cdn.jsdelivr.net/npm/@adobe/spectrum-wc@beta/dist/typography.css"
    />

    <!--
      Adobe Clean Spectrum VF. Add your Adobe Fonts kit if you have one:
      <link rel="stylesheet" href="https://use.typekit.net/YOUR-KIT-ID.css" />
      Without the kit, text falls back to a system font. Components still work,
      but the typography does not match Spectrum 2 exactly.
    -->

    <script type="module">
      // One registering import for each swc-* element in the page.
      import 'https://esm.sh/@adobe/spectrum-wc@beta/components/button/swc-button.js';
      import 'https://esm.sh/@adobe/spectrum-wc@beta/components/status-light/swc-status-light.js';
      import 'https://esm.sh/@adobe/spectrum-wc@beta/components/text-field/swc-text-field.js';
    </script>

    <style>
      /* Layout only. Spacing comes from Spectrum 2 tokens. */
      main {
        display: grid;
        gap: var(--swc-spacing-300);
        max-inline-size: 40rem;
        margin-inline: auto;
        padding: var(--swc-spacing-400);
      }
    </style>
  </head>
  <body>
    <main>
      <h1 class="swc-Heading swc-Heading--sizeL">Project settings</h1>
      <swc-status-light variant="positive">Synced</swc-status-light>

      <swc-text-field name="project-name">
        <span slot="label">Project name</span>
      </swc-text-field>

      <swc-button variant="accent" id="save">Save</swc-button>
    </main>

    <script type="module">
      // Bind events in script. Never use onclick or other inline handlers.
      document.querySelector('#save').addEventListener('click', () => {
        document.querySelector('swc-status-light').textContent = 'Saved';
      });
    </script>
  </body>
</html>
```

## How to fill in the shell

1. Find a pattern close to the request with `swc examples.list` or in `references/patterns/`. Start from it.
2. For each element, read the API with `swc api.get <tag>` or `references/components/<name>.md`. Use only documented attributes, slots, and variants.
3. Run `swc api.imports.get <file>` to get the exact import list. Rewrite each import to the CDN form: `https://esm.sh/@adobe/spectrum-wc@<version>/components/<name>/swc-<name>.js`. Patterns use `https://esm.sh/@adobe/spectrum-wc@<version>/patterns/<group>/<name>/swc-<name>.js`.
4. Set the theme with the class on `<html>`: `swc-theme--light`, `swc-theme--dark`, or `swc-theme--adaptive`. For the large scale, add `swc-theme--sizeL`.
5. Validate with `swc api.validate <file>` (MCP: `api_validate`). Fix every error and validate again.

## Artifact validation checklist

Do not hand over the artifact until every item is true.

- [ ] The file is one HTML document with no build step and no local imports.
- [ ] `swc.css` loads exactly once.
- [ ] `<html>` (or one root container) has `swc-theme` plus exactly one color class. No `swc-*` element has theme classes.
- [ ] Every `swc-*` tag in the markup has exactly one matching `swc-<name>.js` import. No import is unused.
- [ ] No import targets `index.js`, `@spectrum-web-components/*`, or a bare specifier.
- [ ] Every tag, attribute, slot, and variant comes from the component API, not from memory.
- [ ] No `sp-*` elements, no `<sp-theme>`, and no Gen 1 packages.
- [ ] No `--mod-*` or `--spectrum-*` custom properties. Overrides use documented `--swc-*` properties only.
- [ ] No Tailwind or other utility-class frameworks, no custom color palette, no hard-coded brand colors, and no custom gradients.
- [ ] No hand-rolled `<button>`, `<input>`, or `<div role="button">` where an `swc-*` component exists.
- [ ] Icon-only buttons have `accessible-label`. Form fields have a visible label.
- [ ] `fill-style="outline"` and `static-color` appear only on `primary` or `secondary` buttons.
- [ ] No `onclick`, `onchange`, or other inline event handlers.
- [ ] `swc api.validate` reports no errors.
