# Zero-build CDN and single-file HTML artifact guide

Use this guide when producing a standalone zero-build HTML document (Claude Artifacts, Codex/ChatGPT previews, MCP Apps, CodePen, or rapid prototypes) with `@adobe/spectrum-wc` (current release `v2.0.0-beta.7`) and `@adobe/spectrum-wc-icons` (`v2.0.0-beta.7`).

## Critical CDN rules

1. **Stylesheets via jsDelivr**: load `swc.css` once from `https://cdn.jsdelivr.net/npm/@adobe/spectrum-wc@2.0.0-beta.7/dist/swc.css` (plus `typography.css` from the same `dist/` folder when using `.swc-Heading`, `.swc-Body`, `.swc-Detail`, or `.swc-Code`).
2. **JavaScript modules via `esm.sh` (not raw jsDelivr `.js`)**: published SWC modules import `lit` and `@adobe/spectrum-wc-core` by bare specifier. Load registering component modules from `https://esm.sh/@adobe/spectrum-wc@2.0.0-beta.7/components/<name>/swc-<name>.js` (or configure an `importmap`) so bare specifiers resolve in the browser.
3. **Pin exact versions**: pin `@2.0.0-beta.7` (and `@2.0.0-beta.7` for icons) across every URL in the document so `lit` and `@adobe/spectrum-wc-core` share a single custom-element registry instance. Use `@beta` only for throwaway scratchpads.
4. **Registering subpaths only**: always import `.../swc-<name>.js`, never `index.js`.

## Copy-paste zero-build HTML shell

```html
<!doctype html>
<html lang="en" dir="ltr" class="swc-theme swc-theme--light swc-theme--sizeM">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Spectrum 2 artifact</title>

    <!-- 1. Spectrum 2 tokens, base theme rules, and typography utilities -->
    <link
      rel="stylesheet"
      href="https://cdn.jsdelivr.net/npm/@adobe/spectrum-wc@2.0.0-beta.7/dist/swc.css"
    />
    <link
      rel="stylesheet"
      href="https://cdn.jsdelivr.net/npm/@adobe/spectrum-wc@2.0.0-beta.7/dist/typography.css"
    />

    <!-- Optional: Adobe Fonts kit for Adobe Clean Spectrum VF -->
    <!-- <link rel="stylesheet" href="https://use.typekit.net/YOUR-KIT-ID.css" /> -->

    <!-- 2. Per-element registering imports via esm.sh -->
    <script type="module">
      import 'https://esm.sh/@adobe/spectrum-wc@2.0.0-beta.7/components/button/swc-button.js';
      import 'https://esm.sh/@adobe/spectrum-wc@2.0.0-beta.7/components/card/swc-card.js';
      import 'https://esm.sh/@adobe/spectrum-wc@2.0.0-beta.7/components/status-light/swc-status-light.js';
      import 'https://esm.sh/@adobe/spectrum-wc@2.0.0-beta.7/components/text-field/swc-text-field.js';
      import 'https://esm.sh/@adobe/spectrum-wc-icons@2.0.0-beta.7/swc-icon-add.js';
    </script>

    <style>
      main {
        display: grid;
        gap: var(--swc-spacing-300);
        max-inline-size: 42rem;
        margin-inline: auto;
        padding: var(--swc-spacing-400);
      }
    </style>
  </head>
  <body>
    <main>
      <h1 class="swc-Heading swc-Heading--sizeL">Service configuration</h1>
      <swc-status-light variant="positive">Connected</swc-status-light>

      <swc-text-field id="endpoint-field" name="endpoint" type="url" required>
        <span slot="label">Endpoint URL</span>
        <span slot="description">Include https:// in the origin.</span>
      </swc-text-field>

      <div>
        <swc-button id="save-btn" variant="accent">
          <swc-icon-add slot="icon"></swc-icon-add>
          Save endpoint
        </swc-button>
      </div>
    </main>

    <script type="module">
      document.querySelector('#save-btn').addEventListener('click', () => {
        const status = document.querySelector('swc-status-light');
        status.textContent = 'Saved';
      });
    </script>
  </body>
</html>
```

## Import map alternative (keeps bare package specifiers)

When you want standard `@adobe/spectrum-wc/...` specifiers inside inline `<script type="module">` blocks, declare an `importmap` before any module script:

```html
<script type="importmap">
  {
    "imports": {
      "@adobe/spectrum-wc/": "https://esm.sh/@adobe/spectrum-wc@2.0.0-beta.7/",
      "@adobe/spectrum-wc-icons/": "https://esm.sh/@adobe/spectrum-wc-icons@2.0.0-beta.7/"
    }
  }
</script>
<script type="module">
  import '@adobe/spectrum-wc/components/button/swc-button.js';
  import '@adobe/spectrum-wc-icons/swc-icon-star.js';
</script>
```

## Tradeoffs: zero-build CDN vs npm / Yarn bundler workflow

| Dimension                     | Zero-build CDN (`esm.sh` + `jsDelivr`)                                                                             | Bundled package manager (`npm` / `yarn` / `pnpm`)                                                 |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------- |
| Target environment            | Claude Artifacts, ChatGPT/Codex previews, CodePen, MCP Apps, quick single-file demos                               | Production web applications, SSR/SSG pipelines, enterprise deployments                            |
| Module resolution             | Rewrites bare specifiers (`lit`, `@adobe/spectrum-wc-core`) on the fly via `esm.sh` or `<script type="importmap">` | Resolved locally from `node_modules` by Vite, Rollup, Webpack, or esbuild                         |
| Bundle size and deduplication | HTTP/2 per-module caching; risk of duplicate `lit` instances if versions drift across URLs                         | Deterministic lockfile deduplication, minification, and dead-code tree-shaking                    |
| TypeScript and IDE tooling    | Runtime-only unless paired with local `@adobe/swc-cli` validation                                                  | Full `.d.ts` types, Custom Elements Manifest (`customElements`), and VS Code HTML/CSS Custom Data |
| Security, CSP, and offline    | Requires external CDN network access and permissive `script-src`/`style-src` origins                               | Self-hosted first-party assets, strict CSP nonces/hashes, SRI, and offline builds                 |

## Pre-handoff artifact checklist

- `swc.css` loads once in `<head>`, and `<html>` carries `swc-theme` plus one scheme class (`swc-theme--light`, `swc-theme--dark`, or `swc-theme--adaptive`).
- Every `<swc-*>` tag has a matching `swc-<name>.js` import pinned to the same package version.
- Layout spacing, colors, and radii use `var(--swc-*)` tokens only, with zero Tailwind classes or hardcoded palette values.
- All interactive controls have accessible labels and bind events in `<script type="module">` rather than inline `onclick` attributes.
- Run `swc api.validate <artifact.html>` when the CLI or MCP server is available.
