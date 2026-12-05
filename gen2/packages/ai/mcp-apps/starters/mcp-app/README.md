# Spectrum Web Components MCP App starter

Minimal, runnable reference project showing how to build an interactive MCP App (`io.modelcontextprotocol/ui`) using native `<swc-*>` Spectrum 2 Web Components with zero React, Vue, or bundler overhead.

## What is included

- **`src/server.js`**: Zero-dependency Node.js stdio MCP server exposing the `get_cluster_health` tool bound via `_meta.ui.resourceUri` to `ui://swc-starter/service-monitor` (`text/html;profile=mcp-app`)
- **`src/view.html`**: Self-contained HTML view using `<swc-card>`, `<swc-badge>`, `<swc-status-light>`, `<swc-meter>`, `<swc-divider>`, and `<swc-button>` loaded directly from jsDelivr ESM (`@adobe/spectrum-wc`), with `swc-theme--light`, `swc-theme--dark`, and `swc-theme--adaptive` switching

## Run the server

Requires Node.js 20 or newer:

```bash
node src/server.js
```

## Connect to an MCP host

Add the server to `.mcp.json` (Claude Code) or `.cursor/mcp.json` (Cursor):

```json
{
  "mcpServers": {
    "swc-starter": {
      "command": "node",
      "args": ["./src/server.js"]
    }
  }
}
```

When an agent invokes `get_cluster_health`, compatible MCP hosts render `ui://swc-starter/service-monitor` inline, complete the `ui/initialize` handshake with origin validation, size the iframe automatically with `ResizeObserver`, and stream `ui/notifications/tool-result` updates straight into the `<swc-*>` custom elements.
