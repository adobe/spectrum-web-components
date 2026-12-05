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

import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { Script } from 'node:vm';

import {
  ARTIFACT_SHELL_TEMPLATE as ARTIFACT_TEMPLATE_SUBPATH,
  createArtifactHtml as createArtifactHtmlSubpath,
  extractSwcTags,
} from '../src/artifact.js';
import {
  ARTIFACT_SHELL_TEMPLATE,
  createArtifactHtml,
  createClientBridgeScript,
  createMcpAppBridge,
  getMcpAppResource,
  getMcpAppUriForTool,
  isSafeHostOrigin,
  MCP_APP_MIME_TYPE,
  MCP_APP_PROTOCOL,
  MCP_APP_RESOURCES,
  renderMcpAppResource,
  SWC_DEFAULT_VERSION,
} from '../src/index.js';
import {
  handleMcpRequest,
  STARTER_MIME_TYPE,
  STARTER_RESOURCE_URI,
  STARTER_TOOL_NAME,
} from '../starters/mcp-app/src/server.js';

/**
 * Create a lightweight fake iframe + host environment to test the
 * `io.modelcontextprotocol/ui` bridge in Node without a browser.
 *
 * @param {object} [opts] - Mock host environment options.
 * @param {string} [opts.referrer] - Simulated `document.referrer`.
 * @returns {object} Mock window, document, host messages, and dispatch helper.
 */
function createMockIframeEnv({ referrer = '' } = {}) {
  const listeners = new Map();
  const hostOutbox = [];
  const rootStyles = new Map();
  const appShellStyle = {};
  let resizeCallback = null;

  const parentWindow = {
    postMessage(payload, targetOrigin) {
      hostOutbox.push({ payload, targetOrigin });
    },
  };

  const documentObj = {
    referrer,
    documentElement: {
      scrollWidth: 640,
      scrollHeight: 420,
      style: {
        setProperty(prop, val) {
          rootStyles.set(prop, val);
        },
        getPropertyValue(prop) {
          return rootStyles.get(prop) ?? '';
        },
      },
    },
    querySelector(selector) {
      if (selector === '[data-swc-mcp-app]') {
        return { style: appShellStyle };
      }
      return null;
    },
  };

  class MockResizeObserver {
    constructor(callback) {
      resizeCallback = callback;
    }

    observe() {}

    disconnect() {
      resizeCallback = null;
    }
  }

  const windowObj = {
    parent: parentWindow,
    document: documentObj,
    ResizeObserver: MockResizeObserver,
    addEventListener(type, handler) {
      listeners.set(type, handler);
    },
    removeEventListener(type) {
      listeners.delete(type);
    },
  };

  return {
    windowObj,
    documentObj,
    parentWindow,
    hostOutbox,
    rootStyles,
    appShellStyle,
    dispatchMessage({ origin, source = parentWindow, data }) {
      const handler = listeners.get('message');
      if (handler) {
        handler({ origin, source, data });
      }
    },
    triggerResize(width, height) {
      if (resizeCallback) {
        resizeCallback([{ contentRect: { width, height } }]);
      }
    },
  };
}

describe('@adobe/swc-mcp-apps registry and views', () => {
  it('registers all 3 ui://swc/* resources with text/html;profile=mcp-app and tool mappings', () => {
    assert.equal(MCP_APP_RESOURCES.length, 3);

    const byUri = new Map(MCP_APP_RESOURCES.map((item) => [item.uri, item]));
    assert.ok(byUri.has('ui://swc/example-preview'));
    assert.ok(byUri.has('ui://swc/tokens-explorer'));
    assert.ok(byUri.has('ui://swc/icons-browser'));

    for (const resource of MCP_APP_RESOURCES) {
      assert.equal(resource.mimeType, 'text/html;profile=mcp-app');
      assert.equal(resource.mimeType, MCP_APP_MIME_TYPE);
      assert.ok(resource.name.length > 0);
      assert.ok(resource.description.length > 0);
    }

    assert.deepEqual(byUri.get('ui://swc/example-preview').tools, [
      'examples_get',
      'examples_render',
    ]);
    assert.deepEqual(byUri.get('ui://swc/tokens-explorer').tools, [
      'api_tokens_list',
    ]);
    assert.deepEqual(byUri.get('ui://swc/icons-browser').tools, [
      'api_icons_list',
    ]);

    assert.equal(
      getMcpAppUriForTool('examples_render'),
      'ui://swc/example-preview'
    );
    assert.equal(
      getMcpAppUriForTool('api_tokens_list'),
      'ui://swc/tokens-explorer'
    );
    assert.equal(
      getMcpAppUriForTool('api_icons_list'),
      'ui://swc/icons-browser'
    );
    assert.equal(getMcpAppUriForTool('nonexistent_tool'), null);
    assert.equal(
      getMcpAppResource('ui://swc/tokens-explorer')?.uri,
      'ui://swc/tokens-explorer'
    );
  });

  it('renders valid self-contained HTML with Spectrum 2 theme & scale controls for all 3 views', () => {
    for (const resource of MCP_APP_RESOURCES) {
      const html = renderMcpAppResource(resource.uri);
      assert.match(html, /^<!doctype html>/i);
      assert.ok(
        html.includes('class="swc-theme swc-theme--light swc-theme--sizeM"')
      );
      assert.ok(html.includes('data-theme-class="swc-theme--light"'));
      assert.ok(html.includes('data-theme-class="swc-theme--dark"'));
      assert.ok(html.includes('data-theme-class="swc-theme--adaptive"'));
      assert.ok(html.includes('data-scale-btn="medium"'));
      assert.ok(html.includes('data-scale-btn="large"'));
      assert.ok(html.includes('swc-theme--sizeM'));
      assert.ok(html.includes('swc-theme--sizeL'));
      assert.ok(html.includes(MCP_APP_PROTOCOL));
      assert.ok(html.includes('ui/initialize'));
      assert.ok(html.includes('ui/notifications/size-change'));
      assert.ok(html.includes('ui/notifications/tool-input'));
      assert.ok(html.includes('ui/notifications/tool-result'));
      assert.ok(html.includes('isSafeHostOrigin'));
    }
  });

  it('throws a descriptive error for unknown MCP App URIs', () => {
    assert.throws(
      () => renderMcpAppResource('ui://swc/unknown-view'),
      /Unknown SWC MCP App resource URI/
    );
  });

  it('renders ui://swc/example-preview with preview stage, source viewer, copy controls, and XSS sanitization', () => {
    const html = renderMcpAppResource('ui://swc/example-preview', {
      theme: 'dark',
      scale: 'large',
      html: '<swc-button variant="accent" onclick="alert(1)">Deploy</swc-button><script>alert("xss")</script>',
    });

    assert.ok(html.includes('swc-theme--dark'));
    assert.ok(html.includes('swc-theme--sizeL'));
    assert.ok(html.includes('id="preview-stage"'));
    assert.ok(html.includes('id="html-source-viewer"'));
    assert.ok(html.includes('id="copy-html-btn"'));
    assert.ok(html.includes('id="copy-imports-btn"'));
    assert.ok(html.includes('Desktop'));
    assert.ok(html.includes('Mobile'));
    assert.ok(
      html.includes(
        "import '@adobe/spectrum-wc/components/button/swc-button.js';"
      )
    );
    assert.ok(!html.includes('<script>alert("xss")</script>'));
    assert.ok(!html.includes('onclick="alert(1)"'));
  });

  it('renders ui://swc/tokens-explorer with category filters, light/dark swatch comparison, and var(--swc-*) copy', () => {
    const html = renderMcpAppResource('ui://swc/tokens-explorer', {
      query: 'accent',
      category: 'color',
    });

    for (const category of [
      'all',
      'color',
      'spacing',
      'typography',
      'radius',
      'elevation',
    ]) {
      assert.ok(
        html.includes(`data-category-btn="${category}"`),
        `expected category filter ${category}`
      );
    }
    assert.ok(html.includes('swc-swatch-pane--light'));
    assert.ok(html.includes('swc-swatch-pane--dark'));
    assert.ok(
      html.includes(
        'data-copy-var="var(--swc-accent-background-color-default)"'
      )
    );
    assert.ok(html.includes('api_tokens_list'));
  });

  it('renders ui://swc/icons-browser with workflow + UI icons, s/m/l/xl size toggles, and 1-click snippet copy', () => {
    const html = renderMcpAppResource('ui://swc/icons-browser', {
      size: 'l',
    });

    for (const size of ['s', 'm', 'l', 'xl']) {
      assert.ok(
        html.includes(`data-icon-size="${size}"`),
        `expected size button ${size}`
      );
    }
    assert.ok(html.includes('@adobe/spectrum-wc-icons/swc-icon-'));
    assert.ok(html.includes('swc-ui-icon'));
    assert.ok(html.includes('id="copy-snippet-btn"'));
    assert.ok(html.includes('api_icons_list'));
  });
});

describe('MCP Apps client bridge (io.modelcontextprotocol/ui)', () => {
  it('validates event.origin safely and rejects dangerous or mismatched origins', () => {
    assert.equal(isSafeHostOrigin('https://claude.ai'), true);
    assert.equal(isSafeHostOrigin('http://localhost:3000'), true);
    assert.equal(isSafeHostOrigin('vscode-webview://panel-host'), true);
    assert.equal(isSafeHostOrigin(''), false);
    assert.equal(isSafeHostOrigin(null), false);
    assert.equal(isSafeHostOrigin('javascript:alert(1)'), false);
    assert.equal(isSafeHostOrigin('data:text/html,evil'), false);
    assert.equal(isSafeHostOrigin('null', { allowOpaqueOrigin: false }), false);
    assert.equal(isSafeHostOrigin('null', { allowOpaqueOrigin: true }), true);
    assert.equal(
      isSafeHostOrigin('https://attacker.example', {
        trustedOrigin: 'https://claude.ai',
      }),
      false
    );
    assert.equal(
      isSafeHostOrigin('https://claude.ai', {
        allowedOrigins: ['https://claude.ai'],
      }),
      true
    );
  });

  it('completes ui/initialize handshake, pins origin, reports ResizeObserver size-change, hydrates tool notifications, and executes tools/call', async () => {
    const env = createMockIframeEnv({ referrer: 'https://host.example/chat' });
    const receivedInputs = [];
    const receivedResults = [];
    let initializedPayload = null;

    const bridge = createMcpAppBridge({
      appName: 'test-swc-app',
      appVersion: '0.1.0',
      windowObj: env.windowObj,
      documentObj: env.documentObj,
      ResizeObserverClass: env.windowObj.ResizeObserver,
      onInitialize(res) {
        initializedPayload = res;
      },
      onToolInput(input) {
        receivedInputs.push(input);
      },
      onToolResult(result) {
        receivedResults.push(result);
      },
    });

    assert.equal(env.hostOutbox.length, 1);
    const initRequest = env.hostOutbox[0];
    assert.equal(initRequest.targetOrigin, 'https://host.example');
    assert.equal(initRequest.payload.method, 'ui/initialize');
    assert.equal(initRequest.payload.params.protocol, MCP_APP_PROTOCOL);

    // Spoofed origin and wrong source must be ignored
    env.dispatchMessage({
      origin: 'https://evil.example',
      data: {
        jsonrpc: '2.0',
        method: 'ui/notifications/tool-input',
        params: { arguments: { query: 'spoofed' } },
      },
    });
    env.dispatchMessage({
      origin: 'https://host.example',
      source: {},
      data: {
        jsonrpc: '2.0',
        method: 'ui/notifications/tool-input',
        params: { arguments: { query: 'wrong-source' } },
      },
    });
    assert.equal(receivedInputs.length, 0);

    // Host responds to ui/initialize with containerDimensions
    env.dispatchMessage({
      origin: 'https://host.example',
      data: {
        jsonrpc: '2.0',
        id: initRequest.payload.id,
        result: {
          hostContext: {
            theme: 'dark',
            containerDimensions: { width: 520, maxWidth: 680 },
          },
        },
      },
    });

    assert.ok(initializedPayload);
    assert.equal(
      env.hostOutbox.at(-1).payload.method,
      'ui/notifications/initialized'
    );
    assert.equal(env.rootStyles.get('--swc-mcp-container-width'), '520px');
    assert.equal(env.rootStyles.get('--swc-mcp-container-max-width'), '680px');
    assert.equal(env.appShellStyle.maxWidth, '680px');

    // ResizeObserver emits deduplicated ui/notifications/size-change
    env.triggerResize(520.2, 310.4);
    env.triggerResize(520.2, 310.4);
    const sizeNotifications = env.hostOutbox.filter(
      (entry) => entry.payload.method === 'ui/notifications/size-change'
    );
    assert.equal(sizeNotifications.length, 1);
    assert.deepEqual(sizeNotifications[0].payload.params, {
      width: 521,
      height: 311,
    });

    // Hydrates tool-input and tool-result notifications
    env.dispatchMessage({
      origin: 'https://host.example',
      data: {
        jsonrpc: '2.0',
        method: 'ui/notifications/tool-input',
        params: { arguments: { query: 'spacing-300' } },
      },
    });
    env.dispatchMessage({
      origin: 'https://host.example',
      data: {
        jsonrpc: '2.0',
        method: 'ui/notifications/tool-result',
        params: {
          structuredContent: { tokens: [{ name: '--swc-spacing-300' }] },
        },
      },
    });
    assert.deepEqual(receivedInputs, [{ query: 'spacing-300' }]);
    assert.deepEqual(receivedResults, [
      { tokens: [{ name: '--swc-spacing-300' }] },
    ]);

    // Supports tools/call request/response roundtrip
    const callPromise = bridge.callTool('api_tokens_list', { query: 'blue' });
    const toolRequest = env.hostOutbox.at(-1).payload;
    assert.equal(toolRequest.method, 'tools/call');
    assert.deepEqual(toolRequest.params, {
      name: 'api_tokens_list',
      arguments: { query: 'blue' },
    });

    env.dispatchMessage({
      origin: 'https://host.example',
      data: {
        jsonrpc: '2.0',
        id: toolRequest.id,
        result: {
          structuredContent: { count: 4 },
        },
      },
    });

    const callResult = await callPromise;
    assert.deepEqual(callResult, { count: 4 });

    bridge.destroy();

    const inlineScript = createClientBridgeScript({ appName: 'inline-check' });
    assert.ok(inlineScript.includes('window.__createSwcMcpBridge'));
  });
});

describe('Zero-build CDN artifact shell (@adobe/swc-mcp-apps/artifact)', () => {
  it('re-exports createArtifactHtml and ARTIFACT_SHELL_TEMPLATE from both root and ./artifact', () => {
    assert.equal(createArtifactHtml, createArtifactHtmlSubpath);
    assert.equal(ARTIFACT_SHELL_TEMPLATE, ARTIFACT_TEMPLATE_SUBPATH);
    assert.ok(
      ARTIFACT_SHELL_TEMPLATE.includes(
        '<html lang="en" class="swc-theme swc-theme--light">'
      )
    );
  });

  it('auto-injects exact jsDelivr ESM imports for <swc-button>, <swc-badge>, patterns, and workflow icons', () => {
    const html = createArtifactHtml({
      title: 'Action Prototype',
      theme: 'light',
      bodyHtml: `
        <swc-badge variant="positive">Live</swc-badge>
        <swc-button variant="accent">Launch</swc-button>
        <swc-prompt-field placeholder="Ask AI"></swc-prompt-field>
        <swc-icon-star accessible-label="Favorite"></swc-icon-star>
      `,
    });

    assert.ok(
      html.includes('<html lang="en" class="swc-theme swc-theme--light">')
    );
    assert.ok(html.includes('<title>Action Prototype</title>'));
    assert.ok(html.includes('adobe-clean-spectrum-vf'));
    assert.ok(
      html.includes(
        `https://cdn.jsdelivr.net/npm/@adobe/spectrum-wc@${SWC_DEFAULT_VERSION}/dist/swc.css`
      )
    );
    assert.ok(
      html.includes(
        `import 'https://cdn.jsdelivr.net/npm/@adobe/spectrum-wc@${SWC_DEFAULT_VERSION}/components/badge/swc-badge.js/+esm';`
      )
    );
    assert.ok(
      html.includes(
        `import 'https://cdn.jsdelivr.net/npm/@adobe/spectrum-wc@${SWC_DEFAULT_VERSION}/components/button/swc-button.js/+esm';`
      )
    );
    assert.ok(
      html.includes(
        `import 'https://cdn.jsdelivr.net/npm/@adobe/spectrum-wc@${SWC_DEFAULT_VERSION}/patterns/ai-toolkit/prompt-field/swc-prompt-field.js/+esm';`
      )
    );
    assert.ok(
      html.includes(
        `import 'https://cdn.jsdelivr.net/npm/@adobe/spectrum-wc-icons@${SWC_DEFAULT_VERSION}/swc-icon-star.js/+esm';`
      )
    );
  });

  it('supports custom theme, version, explicit components, and ignores tags in HTML comments', () => {
    const tags = extractSwcTags(
      '<!-- <swc-tooltip>ignored</swc-tooltip> --><swc-tabs><swc-tab>One</swc-tab></swc-tabs>'
    );
    assert.deepEqual(tags, ['swc-tabs', 'swc-tab']);

    const darkHtml = createArtifactHtml({
      title: 'Dark <Prototype>',
      theme: 'dark',
      scale: 'large',
      version: '2.0.0',
      bodyHtml: '<swc-tab>Overview</swc-tab>',
      components: ['swc-tabs', 'swc-tab-panel'],
    });

    assert.ok(
      darkHtml.includes(
        '<html lang="en" class="swc-theme swc-theme--dark swc-theme--sizeL">'
      )
    );
    assert.ok(darkHtml.includes('<title>Dark &lt;Prototype&gt;</title>'));
    assert.ok(
      darkHtml.includes(
        "import 'https://cdn.jsdelivr.net/npm/@adobe/spectrum-wc@2.0.0/components/tabs/swc-tab.js/+esm';"
      )
    );
    assert.ok(
      darkHtml.includes(
        "import 'https://cdn.jsdelivr.net/npm/@adobe/spectrum-wc@2.0.0/components/tabs/swc-tabs.js/+esm';"
      )
    );
    assert.ok(
      darkHtml.includes(
        "import 'https://cdn.jsdelivr.net/npm/@adobe/spectrum-wc@2.0.0/components/tabs/swc-tab-panel.js/+esm';"
      )
    );
  });
});

describe('Official SWC MCP App starter (starters/mcp-app)', () => {
  it('ships valid package.json, README.md, server.js, and native <swc-*> view.html', () => {
    const starterRoot = new URL('../starters/mcp-app/', import.meta.url);
    const pkgPath = new URL('package.json', starterRoot);
    const readmePath = new URL('README.md', starterRoot);
    const serverPath = new URL('src/server.js', starterRoot);
    const viewPath = new URL('src/view.html', starterRoot);

    assert.equal(existsSync(pkgPath), true);
    assert.equal(existsSync(readmePath), true);
    assert.equal(existsSync(serverPath), true);
    assert.equal(existsSync(viewPath), true);

    const starterPkg = JSON.parse(readFileSync(pkgPath, 'utf8'));
    assert.equal(starterPkg.type, 'module');
    assert.equal(starterPkg.license, 'Apache-2.0');

    const viewHtml = readFileSync(viewPath, 'utf8');
    assert.ok(viewHtml.includes('<swc-card>'));
    assert.ok(viewHtml.includes('<swc-button'));
    assert.ok(viewHtml.includes('<swc-badge'));
    assert.ok(viewHtml.includes('io.modelcontextprotocol/ui'));

    const listResourcesRes = handleMcpRequest({
      jsonrpc: '2.0',
      id: 1,
      method: 'resources/list',
    });
    assert.equal(
      listResourcesRes.result.resources[0].uri,
      STARTER_RESOURCE_URI
    );
    assert.equal(
      listResourcesRes.result.resources[0].mimeType,
      STARTER_MIME_TYPE
    );

    const readResourceRes = handleMcpRequest({
      jsonrpc: '2.0',
      id: 2,
      method: 'resources/read',
      params: { uri: STARTER_RESOURCE_URI },
    });
    assert.equal(
      readResourceRes.result.contents[0].mimeType,
      'text/html;profile=mcp-app'
    );
    assert.ok(readResourceRes.result.contents[0].text.includes('<swc-card>'));

    const toolsListRes = handleMcpRequest({
      jsonrpc: '2.0',
      id: 3,
      method: 'tools/list',
    });
    assert.equal(toolsListRes.result.tools[0].name, STARTER_TOOL_NAME);
    assert.equal(
      toolsListRes.result.tools[0]._meta.ui.resourceUri,
      STARTER_RESOURCE_URI
    );

    const toolCallRes = handleMcpRequest({
      jsonrpc: '2.0',
      id: 4,
      method: 'tools/call',
      params: {
        name: STARTER_TOOL_NAME,
        arguments: { environment: 'staging' },
      },
    });
    assert.equal(toolCallRes.result.structuredContent.environment, 'staging');
  });

  it('compiles all inline <script> blocks cleanly and runs starter server over stdio', async () => {
    const htmlDocs = [
      ...MCP_APP_RESOURCES.map((res) => renderMcpAppResource(res.uri)),
      createArtifactHtml({
        bodyHtml: '<swc-button variant="accent">Save</swc-button>',
      }),
      readFileSync(
        new URL('../starters/mcp-app/src/view.html', import.meta.url),
        'utf8'
      ),
    ];

    for (const doc of htmlDocs) {
      const scriptRegex = /<script\b[^>]*>([\s\S]*?)<\/script>/gi;
      let match = scriptRegex.exec(doc);
      assert.ok(match !== null, 'expected at least one <script> block');
      while (match !== null) {
        const scriptBody = match[1].replace(
          /^\s*import\s+['"][^'"]+['"];\s*$/gm,
          ''
        );
        assert.doesNotThrow(
          () => new Script(`(async () => {\n${scriptBody}\n})`)
        );
        match = scriptRegex.exec(doc);
      }
    }

    const serverFile = fileURLToPath(
      new URL('../starters/mcp-app/src/server.js', import.meta.url)
    );
    const child = spawn('node', [serverFile], {
      stdio: ['pipe', 'pipe', 'pipe'],
    });

    const stdoutLine = await new Promise((resolve, reject) => {
      let buffer = '';
      child.stdout.on('data', (chunk) => {
        buffer += chunk.toString('utf8');
        const newlineIdx = buffer.indexOf('\n');
        if (newlineIdx !== -1) {
          resolve(buffer.slice(0, newlineIdx));
        }
      });
      child.on('error', reject);
      child.stdin.write(
        `${JSON.stringify({ jsonrpc: '2.0', id: 99, method: 'initialize' })}\n`
      );
      child.stdin.end();
    });

    const initReply = JSON.parse(stdoutLine);
    assert.equal(initReply.id, 99);
    assert.equal(initReply.result.serverInfo.name, 'swc-mcp-app-starter');
  });
});
