/**
 * Copyright 2026 Adobe. All rights reserved.
 * This file is licensed to you under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License. You may obtain a copy
 * of the License at http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software distributed under
 * the License is distributed on an "AS IS" BASIS, WITHOUT WARRANTIES OR REPRESENTATIONS
 * OF ANY KIND, either express or implied. See the License for the specific language
 * governing permissions and limitations under the License.
 */

import {
  ARTIFACT_SHELL_TEMPLATE,
  createArtifactHtml,
  extractSwcTags,
  resolveComponentImport,
  resolveSwcImports,
  SWC_DEFAULT_VERSION,
  SWC_JSDELIVR_BASE,
  SWC_TAG_SUBPATHS,
} from './artifact.js';
import {
  createClientBridgeScript,
  createMcpAppBridge,
  extractToolPayload,
  isSafeHostOrigin,
  MCP_APP_MIME_TYPE,
  MCP_APP_PROTOCOL,
} from './client-bridge.js';
import {
  DEFAULT_SWC_EXAMPLES,
  EXAMPLE_PREVIEW_URI,
  isSafePreviewUrl,
  renderExamplePreviewApp,
  sanitizePreviewHtml,
} from './views/example-preview.js';
import {
  buildIconSnippet,
  DEFAULT_SWC_ICONS,
  ICON_PREVIEW_SIZES,
  ICONS_BROWSER_URI,
  renderIconsBrowserApp,
} from './views/icons-browser.js';
import {
  DEFAULT_SWC_TOKENS,
  renderTokensExplorerApp,
  TOKEN_CATEGORIES,
  TOKENS_EXPLORER_URI,
} from './views/tokens-explorer.js';

/**
 * Registry of all Spectrum Web Components MCP App UI resources (`ui://swc/*`).
 * Each entry binds a `text/html;profile=mcp-app` resource URI to the MCP tool
 * names whose results it renders inline.
 */
export const MCP_APP_RESOURCES = Object.freeze([
  Object.freeze({
    uri: EXAMPLE_PREVIEW_URI,
    name: 'Spectrum 2 Example Preview',
    mimeType: MCP_APP_MIME_TYPE,
    description:
      'Interactive Spectrum 2 preview stage for stored SWC examples and agent-authored <swc-*> HTML with light/dark/adaptive theme switching, desktop/mobile scale toggle, HTML source viewer, and Copy HTML + Copy Imports actions.',
    tools: Object.freeze(['examples_get', 'examples_render']),
  }),
  Object.freeze({
    uri: TOKENS_EXPLORER_URI,
    name: 'Spectrum 2 Tokens Explorer',
    mimeType: MCP_APP_MIME_TYPE,
    description:
      'Searchable Spectrum 2 --swc-* design token explorer with category filters (color, spacing, typography, radius, elevation), side-by-side light and dark swatches, and 1-click var(--swc-...) copy.',
    tools: Object.freeze(['api_tokens_list']),
  }),
  Object.freeze({
    uri: ICONS_BROWSER_URI,
    name: 'Spectrum 2 Icons Browser',
    mimeType: MCP_APP_MIME_TYPE,
    description:
      'Searchable @adobe/spectrum-wc-icons workflow icon and <swc-ui-icon> UI icon browser with s/m/l/xl size preview and 1-click import + HTML snippet copy.',
    tools: Object.freeze(['api_icons_list']),
  }),
]);

const VIEW_RENDERERS = new Map([
  [EXAMPLE_PREVIEW_URI, renderExamplePreviewApp],
  [TOKENS_EXPLORER_URI, renderTokensExplorerApp],
  [ICONS_BROWSER_URI, renderIconsBrowserApp],
]);

/**
 * Look up an MCP App resource descriptor by URI.
 *
 * @param {string} uri - Resource URI (`ui://swc/*`).
 * @returns {object | undefined} Matching MCP App resource metadata.
 */
export function getMcpAppResource(uri) {
  return MCP_APP_RESOURCES.find((resource) => resource.uri === uri);
}

/**
 * Look up the MCP App resource URI bound to a given MCP tool name
 * (suitable for `_meta.ui.resourceUri` on tool definitions).
 *
 * @param {string} toolName - MCP tool name (for example `examples_render`).
 * @returns {string | null} Matching `ui://swc/*` URI or `null`.
 */
export function getMcpAppUriForTool(toolName) {
  const match = MCP_APP_RESOURCES.find((resource) =>
    resource.tools.includes(toolName)
  );
  return match ? match.uri : null;
}

/**
 * Render a complete, self-contained `text/html;profile=mcp-app` HTML document
 * for one of the registered `ui://swc/*` MCP App URIs.
 *
 * @param {string} uri - Registered MCP App URI (`ui://swc/*`).
 * @param {object} [data] - Optional initial tool input/output data for hydration.
 * @returns {string} Self-contained HTML document.
 */
export function renderMcpAppResource(uri, data = {}) {
  const renderView = VIEW_RENDERERS.get(uri);
  if (!renderView) {
    const supported = MCP_APP_RESOURCES.map((item) => item.uri).join(', ');
    throw new Error(
      `Unknown SWC MCP App resource URI "${uri}". Supported URIs: ${supported}`
    );
  }
  return renderView(data ?? {});
}

export {
  ARTIFACT_SHELL_TEMPLATE,
  buildIconSnippet,
  createArtifactHtml,
  createClientBridgeScript,
  createMcpAppBridge,
  DEFAULT_SWC_EXAMPLES,
  DEFAULT_SWC_ICONS,
  DEFAULT_SWC_TOKENS,
  EXAMPLE_PREVIEW_URI,
  extractSwcTags,
  extractToolPayload,
  ICON_PREVIEW_SIZES,
  ICONS_BROWSER_URI,
  isSafeHostOrigin,
  isSafePreviewUrl,
  MCP_APP_MIME_TYPE,
  MCP_APP_PROTOCOL,
  renderExamplePreviewApp,
  renderIconsBrowserApp,
  renderTokensExplorerApp,
  resolveComponentImport,
  resolveSwcImports,
  sanitizePreviewHtml,
  SWC_DEFAULT_VERSION,
  SWC_JSDELIVR_BASE,
  SWC_TAG_SUBPATHS,
  TOKEN_CATEGORIES,
  TOKENS_EXPLORER_URI,
};
