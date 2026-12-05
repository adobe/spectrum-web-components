# `@adobe/swc-mcp-apps`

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
import { MCP_APP_RESOURCES, renderMcpAppResource } from '@adobe/swc-mcp-apps';

const html = renderMcpAppResource('ui://swc/example-preview', {
  theme: 'dark',
  html: '<swc-button variant="accent">Deploy</swc-button>',
});
```

### Generate a zero-build CDN artifact

```js
import { createArtifactHtml } from '@adobe/swc-mcp-apps/artifact';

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
