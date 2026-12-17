<!--
Copyright 2026 Adobe. All rights reserved.
Licensed under the Apache License, Version 2.0.
You may obtain a copy at http://www.apache.org/licenses/LICENSE-2.0
Unless required by applicable law or agreed to in writing, software distributed
under the License is distributed on an "AS IS" BASIS, WITHOUT WARRANTIES OR
CONDITIONS OF ANY KIND, either express or implied.
-->

# Spectrum CLI and MCP server

Use the same 14 Spectrum Web Components tools from a terminal or an MCP client. Requires Node.js 24 and adds no runtime dependencies.

## Run from the checkout

```sh
node gen2/packages/ai/cli/bin/spectrum-wc.js --help
node gen2/packages/ai/cli/bin/spectrum-wc.js api.get swc-button --format json
node gen2/packages/ai/cli/bin/spectrum-wc.js mcp
```

The `@adobe/spectrum-wc-cli` package exposes the executable `spectrum-wc`, avoiding a collision with the `swc` executable from `@swc/cli`. It is private during Garage Week; generated package-runner configurations require a published package or a local replacement. For local MCP use, configure `"command": "node"` with `"args": ["/absolute/path/to/cli/bin/spectrum-wc.js", "mcp"]`. The checkout-only `bin/swc.js` entry point remains available for compatibility.

## Commands

All tools support `--format markdown|json` (Markdown by default). JSON output uses `{ "status": "complete" | "error", "message"?: "...", "result": {...} }`. Tool errors exit with status 1. CLI syntax errors are written to stderr and also exit with status 1.

| Command                                                                                                                                                 | Purpose                                                 |
| ------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| `spectrum-wc api.list [--gen gen2\|gen1\|all]`                                                                                                          | List component APIs; defaults to Gen 2                  |
| `spectrum-wc api.search <query>`                                                                                                                        | Search component metadata                               |
| `spectrum-wc api.get <names..>`                                                                                                                         | Get complete API records                                |
| `spectrum-wc api.tokens.list [query] [--category color]`                                                                                                | Find tokens and public custom properties                |
| `spectrum-wc api.icons.list [query]`                                                                                                                    | Find workflow icons and imports                         |
| `spectrum-wc api.imports.get [template-or-file] [--stdin]`                                                                                              | Resolve registering imports for HTML, Lit, and JSX      |
| `spectrum-wc api.validate [paths..] [--stdin] [--lang html\|lit\|jsx\|css\|markdown\|json] [--preset recommended\|strict\|migration] [--cwd directory]` | Lint templates, files, directories, or globs            |
| `spectrum-wc examples.list [query]`                                                                                                                     | Find accessible examples                                |
| `spectrum-wc examples.get <id>`                                                                                                                         | Get an example and preview payload                      |
| `spectrum-wc examples.render <template> [--theme light\|dark]`                                                                                          | Validate and prepare an MCP Apps preview                |
| `spectrum-wc migrate.component <sp-or-swc-tag>`                                                                                                         | Get verified migration guidance and rename mappings     |
| `spectrum-wc project.setup [cwd] [--dry-run]`                                                                                                           | Configure MCP clients, editor data, and consumer skills |
| `spectrum-wc project.validate [cwd]`                                                                                                                    | Diagnose consumer project setup and coexistence         |
| `spectrum-wc project.create <vite-ts\|lit\|mcp-app> [targetDir]`                                                                                        | Create a wired starter in an empty directory            |

```sh
printf '<swc-button>Save</swc-button><swc-badge>New</swc-badge>' \
  | spectrum-wc api.imports.get --stdin
spectrum-wc api.validate 'src/**/*.html' --format json
spectrum-wc project.setup ./my-app --dry-run --format json
```

`api.validate` resolves paths relative to `--cwd` (the current working directory by default). Its result includes `filesScanned`, `skipped`, and `truncated`. Missing explicit paths and selections with no supported files return an error, not a validation pass.

`project.setup` detects npm, Yarn, or pnpm. It merges `.mcp.json`, `.cursor/mcp.json`, `.codex/config.toml`, and `.vscode/settings.json`; writes `.vscode/swc-custom-data.json`; and copies the consumer and migration skills, including their references, to `.agents/skills/` and `.claude/skills/`. Existing malformed JSON and symbolic-link destinations are rejected rather than overwritten. JSON client configurations must be strict JSON. The setup command does not install dependencies or execute package managers.

`project.create` generates `package.json`, TypeScript configuration, an HTML entry point, component imports, theme classes, and the same project setup. Install dependencies and run the generated `dev` script. The MCP Apps starter includes the host initialization handshake; an MCP server must serve the built app as a UI resource.

## One registry, two transports

`src/core/registry.js` declares every tool using `defineService` and `defineTool`. Definitions own the MCP name, dotted CLI name, description, input and output schemas, safety annotations, positional arguments, optional UI resource, and handler. The CLI derives flags and help from those schemas using Node's built-in argument parser. The MCP server derives `tools/list` and dispatches `tools/call` through that same registry. Add tools there, not to the transports.

Sibling packages are optional:

- Metadata uses `../../metadata/src/index.js`, including its search service, examples, migration records, and canonical registering imports. Without it, the CLI reads the SWC custom-elements manifest and token CSS directly. A small, explicitly labeled bootstrap catalog remains available before a SWC build.
- Validation uses `../../lint/src/validator.js`. Without it, validation is limited to known CEM tags and balanced custom-element markup; it does not claim full lint or accessibility compliance.
- UI resources use `../../mcp-apps/src/index.js`. Without it, the server serves a minimal, non-executing HTML preview.
- Prompts read the consumer skill's `references/artifact.md`, `references/doctor.md`, and `references/integration.md`, plus `gen2-migration/SKILL.md`. Missing references receive concise fallback instructions.

## MCP protocol

`spectrum-wc mcp` keeps stdout exclusively for JSON-RPC 2.0. It accepts standard newline-delimited JSON and legacy `Content-Length` frames, including fragmented UTF-8 input; replies use the corresponding framing. Messages are limited to 8 MiB.

The server supports MCP `2025-06-18`: initialize, initialized notifications, ping, tools, prompts, and resources. The four prompts are `/swc-artifact`, `/swc-doctor`, `/swc-create`, and `/swc-migrate`. MCP Apps support is advertised through `io.modelcontextprotocol/ui`.

Every tool advertises `readOnlyHint`, `destructiveHint`, `idempotentHint`, and `openWorldHint`. Only `project_setup` and `project_create` write files; setup is idempotent and create is not. All other tools are read-only and idempotent. No tool advertises destructive or open-world operations.

MCP write tools are restricted to the server's working directory and its descendants by default. To allow other workspaces, set `SWC_MCP_ALLOWED_ROOTS` to absolute paths separated by the platform path delimiter (`:` on macOS/Linux, `;` on Windows). Programmatic callers can pass an `allowedRoots` array to `createRegistry` or `startServer`; it takes precedence over the environment variable. Explicit `cwd` and `targetDir` values must remain inside an allowed root, including after resolving symbolic links. Direct CLI commands remain unrestricted unless the environment variable is set.

The UI-enabled tools are `examples_get`, `examples_render`, `api_tokens_list`, and `api_icons_list`. They link to these `text/html;profile=mcp-app` resources:

- `ui://swc/example-preview`
- `ui://swc/tokens-explorer`
- `ui://swc/icons-browser`

`examples_get` and `examples_render` return identical `html` and `template` strings for MCP Apps and CLI consumers. `api_tokens_list` accepts an optional `category` filter, combined with its text query.

`server.json` follows the MCP Registry schema. npm resolves this package's `spectrum-wc` binary and passes `mcp` as its sole package argument.

## Test

```sh
node --test gen2/packages/ai/cli/test/*.test.js
# Or, from this package:
npm test
```

Tests cover every registry tool, both output formats, exact multi-component imports, sibling adapters and standalone fallbacks, project setup and doctor checks, all three starters, protocol errors, and actual child-process stdio sessions in both framing formats. Test scratch directories are created under `test/.work/` and removed after each test.
