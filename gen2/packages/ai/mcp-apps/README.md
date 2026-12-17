# `@adobe/spectrum-wc-mcp-apps`

Interactive inline MCP Apps (`ui://swc/*`, `io.modelcontextprotocol/ui`) and a zero-build jsDelivr CDN artifact shell for Spectrum Web Components Gen 2 (`@adobe/spectrum-wc`).

## MCP App resources

| URI                        | MIME type                   | Bound MCP tools                   | Capabilities                                                                                                                                                                                  |
| -------------------------- | --------------------------- | --------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ui://swc/example-preview` | `text/html;profile=mcp-app` | `examples_get`, `examples_render` | Live themed preview stage, Light/Dark/Adaptive toggle, Desktop/Mobile scale toggle, HTML source viewer, Copy HTML, and Copy Imports                                                           |
| `ui://swc/tokens-explorer` | `text/html;profile=mcp-app` | `api_tokens_list`                 | Searchable `--swc-*` token catalog, category filters (`color`, `spacing`, `typography`, `radius`, `elevation`), side-by-side light and dark color swatches, and 1-click `var(--swc-...)` copy |
| `ui://swc/icons-browser`   | `text/html;profile=mcp-app` | `api_icons_list`                  | Searchable `@adobe/spectrum-wc-icons` workflow icons and `<swc-ui-icon>` primitives, `s`/`m`/`l`/`xl` size preview, and 1-click import + HTML snippet copy                                    |

## Usage

### Render an MCP App HTML resource

```js
import {
  MCP_APP_RESOURCES,
  renderMcpAppResource,
} from '@adobe/spectrum-wc-mcp-apps';

const html = renderMcpAppResource('ui://swc/example-preview', {
  theme: 'dark',
  html: '<swc-button variant="accent">Deploy</swc-button>',
});
```

### Preview isolation

`ui://swc/example-preview` treats preview markup as untrusted. `sanitizePreviewHtml()` parses it with `parse5` and keeps only allowlisted HTML, `<swc-*>` elements, and inline SVG primitives. It removes `on*`, `srcdoc`, `formaction`, and `xlink:*` attributes, and it replaces URLs that are not relative, `http:`, `https:`, `mailto:`, or base64 raster `data:image/*` with `#`. The view then renders the result in `<iframe sandbox="allow-scripts">` without `allow-same-origin`, so preview content can't reach the MCP Apps bridge or the host message channel.

Views accept the SWC MCP server envelope (`{ status, result }`). `extractToolPayload()` unwraps it, so `examples_render` (`template`), `api_tokens_list` (`tokens`), and `api_icons_list` (`icons`) results hydrate directly.

### Generate a zero-build CDN artifact

```js
import { createArtifactHtml } from '@adobe/spectrum-wc-mcp-apps/artifact';

const artifactHtml = createArtifactHtml({
  title: 'Release status',
  theme: 'light',
  bodyHtml: `
    <swc-badge variant="positive">Ready</swc-badge>
    <swc-button variant="accent">Ship release</swc-button>
  `,
});
```

## Starter template

See [`starters/mcp-app/`](./starters/mcp-app/README.md) for a minimal, runnable MCP App server and `<swc-*>` Web Components view with zero React or Vue adapter overhead.
