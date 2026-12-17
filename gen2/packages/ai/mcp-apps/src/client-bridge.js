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

/**
 * Official MCP Apps UI extension protocol identifier.
 */
export const MCP_APP_PROTOCOL = 'io.modelcontextprotocol/ui';

/**
 * Official MIME type profile for MCP App HTML resources.
 */
export const MCP_APP_MIME_TYPE = 'text/html;profile=mcp-app';

/**
 * Validate whether a `MessageEvent.origin` value is safe to accept from an MCP
 * host frame. Rejects dangerous URI schemes, non-string origins, opaque `'null'`
 * origins (unless explicitly permitted for sandboxed `srcdoc` hosts), and any
 * origin outside `allowedOrigins` or the pinned `trustedOrigin`.
 *
 * @param {unknown} origin - Origin value from `MessageEvent.origin`.
 * @param {object} [policy] - Origin validation policy.
 * @param {string | null} [policy.trustedOrigin] - Pinned host origin established during handshake.
 * @param {string[]} [policy.allowedOrigins] - Optional allowlist of host origins.
 * @param {boolean} [policy.allowOpaqueOrigin] - Whether sandboxed `'null'` origins are permitted.
 * @returns {boolean} True when the origin passes validation.
 */
export function isSafeHostOrigin(origin, policy = {}) {
  if (typeof origin !== 'string' || origin.trim().length === 0) {
    return false;
  }

  const {
    trustedOrigin = null,
    allowedOrigins = [],
    allowOpaqueOrigin = false,
  } = policy;

  if (trustedOrigin && origin !== trustedOrigin) {
    return false;
  }

  if (Array.isArray(allowedOrigins) && allowedOrigins.length > 0) {
    return allowedOrigins.includes(origin);
  }

  if (origin === 'null') {
    return Boolean(allowOpaqueOrigin);
  }

  const blockedSchemePattern = /^(javascript|data|vbscript|blob|about):/i;
  if (blockedSchemePattern.test(origin)) {
    return false;
  }

  try {
    const parsed = new URL(origin);
    const permittedProtocols = new Set([
      'https:',
      'http:',
      'vscode-webview:',
      'app:',
      'claude:',
      'cursor:',
      'file:',
    ]);
    return permittedProtocols.has(parsed.protocol);
  } catch {
    return false;
  }
}

/**
 * Extract the tool payload from a `ui/notifications/tool-result` params object
 * or a `tools/call` result. Prefers `structuredContent`, falls back to JSON in
 * a text content block, and unwraps the SWC MCP server dispatcher envelope
 * (`{ status, message?, result }`) so views receive `result` directly.
 *
 * Self-contained so it can be serialized into the client runtime.
 *
 * @param {unknown} params - Notification params or tool call result.
 * @returns {object} Tool payload.
 */
export function extractToolPayload(params) {
  const unwrapEnvelope = (payload) => {
    if (
      payload &&
      typeof payload === 'object' &&
      !Array.isArray(payload) &&
      typeof payload.status === 'string' &&
      payload.result &&
      typeof payload.result === 'object' &&
      !Array.isArray(payload.result)
    ) {
      return payload.result;
    }
    return payload;
  };

  if (!params || typeof params !== 'object') {
    return {};
  }
  if (
    params.structuredContent &&
    typeof params.structuredContent === 'object'
  ) {
    return unwrapEnvelope(params.structuredContent);
  }
  if (params.result && typeof params.result === 'object') {
    if (
      params.result.structuredContent &&
      typeof params.result.structuredContent === 'object'
    ) {
      return unwrapEnvelope(params.result.structuredContent);
    }
    return unwrapEnvelope(params.result);
  }
  if (Array.isArray(params.content)) {
    const textEntry = params.content.find(
      (item) => item && item.type === 'text' && typeof item.text === 'string'
    );
    if (textEntry) {
      try {
        return unwrapEnvelope(JSON.parse(textEntry.text));
      } catch {
        return { text: textEntry.text };
      }
    }
  }
  return params;
}

/**
 * Instantiate the client-side `io.modelcontextprotocol/ui` iframe bridge.
 *
 * Designed to run both inside browser iframes and under Node unit tests via
 * injected `windowObj` / `documentObj` / `ResizeObserverClass` mocks.
 *
 * @param {object} [options] - Bridge configuration and lifecycle callbacks.
 * @param {string} [options.appName] - Application identifier sent in `ui/initialize`.
 * @param {string} [options.appVersion] - Application version sent in `ui/initialize`.
 * @param {string[]} [options.allowedOrigins] - Optional host origin allowlist.
 * @param {boolean} [options.allowOpaqueOrigin] - Allow `'null'` origin for sandboxed iframes.
 * @param {number} [options.callTimeoutMs] - Timeout for `tools/call` requests in ms.
 * @param {(result: object) => void} [options.onInitialize] - Fired after `ui/initialize` resolves.
 * @param {(params: object) => void} [options.onToolInput] - Fired on `ui/notifications/tool-input`.
 * @param {(payload: object, rawParams: object) => void} [options.onToolResult] - Fired on `ui/notifications/tool-result`.
 * @param {(context: object) => void} [options.onHostContext] - Fired when host context or dimensions update.
 * @param {object} [options.windowObj] - Window object (defaults to `globalThis.window`).
 * @param {object} [options.documentObj] - Document object (defaults to `windowObj.document`).
 * @param {Function} [options.ResizeObserverClass] - ResizeObserver constructor.
 * @param {Function} [options.originValidator] - Origin check function (defaults to `isSafeHostOrigin`).
 * @returns {object} Active MCP App client bridge instance.
 */
export function createMcpAppBridge(options = {}) {
  const {
    appName = '@adobe/spectrum-wc-mcp-apps',
    appVersion = '0.1.0',
    allowedOrigins = [],
    allowOpaqueOrigin = false,
    callTimeoutMs = 15000,
    onInitialize,
    onToolInput,
    onToolResult,
    onHostContext,
    windowObj = typeof window !== 'undefined' ? window : null,
    documentObj = windowObj?.document ?? null,
    ResizeObserverClass = windowObj?.ResizeObserver ??
      (typeof ResizeObserver !== 'undefined' ? ResizeObserver : null),
    originValidator = isSafeHostOrigin,
  } = options;

  const hostWindow =
    windowObj && windowObj.parent && windowObj.parent !== windowObj
      ? windowObj.parent
      : null;

  let trustedOrigin = null;
  if (
    documentObj &&
    typeof documentObj.referrer === 'string' &&
    documentObj.referrer
  ) {
    try {
      const refOrigin = new URL(documentObj.referrer).origin;
      if (
        refOrigin &&
        refOrigin !== 'null' &&
        originValidator(refOrigin, { allowedOrigins, allowOpaqueOrigin: false })
      ) {
        trustedOrigin = refOrigin;
      }
    } catch {
      trustedOrigin = null;
    }
  }
  if (
    !trustedOrigin &&
    Array.isArray(allowedOrigins) &&
    allowedOrigins.length === 1
  ) {
    trustedOrigin = allowedOrigins[0];
  }

  let nextRequestId = 1;
  let initializeRequestId = null;
  let lastWidth = -1;
  let lastHeight = -1;
  let destroyed = false;
  const pendingCalls = new Map();

  function getPostTargetOrigin() {
    if (trustedOrigin && trustedOrigin !== 'null') {
      return trustedOrigin;
    }
    return '*';
  }

  function sendToHost(payload) {
    if (
      destroyed ||
      !hostWindow ||
      typeof hostWindow.postMessage !== 'function'
    ) {
      return false;
    }
    hostWindow.postMessage(payload, getPostTargetOrigin());
    return true;
  }

  function applyContainerDimensions(dimensions) {
    if (!dimensions || typeof dimensions !== 'object' || !documentObj) {
      return;
    }
    const rootEl = documentObj.documentElement;
    const appShell =
      typeof documentObj.querySelector === 'function'
        ? documentObj.querySelector('[data-swc-mcp-app]')
        : null;

    const numericWidth = Number(dimensions.width);
    const numericMaxWidth = Number(dimensions.maxWidth);

    if (Number.isFinite(numericWidth) && numericWidth > 0) {
      const widthPx = `${Math.round(numericWidth)}px`;
      rootEl?.style?.setProperty('--swc-mcp-container-width', widthPx);
      if (appShell?.style) {
        appShell.style.width = '100%';
        appShell.style.maxWidth = widthPx;
      }
    }

    if (Number.isFinite(numericMaxWidth) && numericMaxWidth > 0) {
      const maxWidthPx = `${Math.round(numericMaxWidth)}px`;
      rootEl?.style?.setProperty('--swc-mcp-container-max-width', maxWidthPx);
      if (appShell?.style) {
        appShell.style.maxWidth = maxWidthPx;
      }
    }
  }

  function reportSize(width, height) {
    const roundedWidth = Math.max(0, Math.ceil(Number(width) || 0));
    const roundedHeight = Math.max(0, Math.ceil(Number(height) || 0));
    if (
      roundedWidth === 0 ||
      roundedHeight === 0 ||
      (roundedWidth === lastWidth && roundedHeight === lastHeight)
    ) {
      return false;
    }
    lastWidth = roundedWidth;
    lastHeight = roundedHeight;
    return sendToHost({
      jsonrpc: '2.0',
      method: 'ui/notifications/size-change',
      params: {
        width: roundedWidth,
        height: roundedHeight,
      },
    });
  }

  function handleMessage(event) {
    if (destroyed || !event || event.source !== hostWindow) {
      return;
    }
    if (
      !originValidator(event.origin, {
        trustedOrigin,
        allowedOrigins,
        allowOpaqueOrigin,
      })
    ) {
      return;
    }

    const message = event.data;
    if (!message || typeof message !== 'object' || message.jsonrpc !== '2.0') {
      return;
    }

    if (!trustedOrigin && event.origin && event.origin !== 'null') {
      trustedOrigin = event.origin;
    }

    if (message.id !== undefined && message.method === undefined) {
      if (message.id === initializeRequestId) {
        const initResult = message.result ?? {};
        const hostContext = initResult.hostContext ?? initResult;
        if (hostContext?.containerDimensions) {
          applyContainerDimensions(hostContext.containerDimensions);
        }
        sendToHost({
          jsonrpc: '2.0',
          method: 'ui/notifications/initialized',
          params: {},
        });
        if (typeof onHostContext === 'function' && hostContext) {
          onHostContext(hostContext);
        }
        if (typeof onInitialize === 'function') {
          onInitialize(initResult);
        }
        return;
      }

      const pending = pendingCalls.get(message.id);
      if (pending) {
        pendingCalls.delete(message.id);
        clearTimeout(pending.timer);
        if (message.error) {
          pending.reject(
            new Error(message.error.message || 'MCP host tool call failed')
          );
        } else {
          pending.resolve(extractToolPayload(message.result ?? {}));
        }
      }
      return;
    }

    switch (message.method) {
      case 'ui/notifications/tool-input':
      case 'ui/notifications/tool-input-partial': {
        const inputArgs =
          message.params?.arguments ??
          message.params?.input ??
          message.params ??
          {};
        if (typeof onToolInput === 'function') {
          onToolInput(inputArgs, message.params);
        }
        break;
      }
      case 'ui/notifications/tool-result': {
        const extracted = extractToolPayload(message.params);
        if (typeof onToolResult === 'function') {
          onToolResult(extracted, message.params);
        }
        break;
      }
      case 'ui/notifications/host-context-changed': {
        const context = message.params?.hostContext ?? message.params ?? {};
        if (context.containerDimensions) {
          applyContainerDimensions(context.containerDimensions);
        }
        if (typeof onHostContext === 'function') {
          onHostContext(context);
        }
        break;
      }
      default:
        break;
    }
  }

  if (windowObj && typeof windowObj.addEventListener === 'function') {
    windowObj.addEventListener('message', handleMessage);
  }

  let resizeObserver = null;
  if (ResizeObserverClass && documentObj?.documentElement) {
    resizeObserver = new ResizeObserverClass((entries) => {
      for (const entry of entries) {
        const boxWidth =
          entry.borderBoxSize?.[0]?.inlineSize ??
          entry.contentRect?.width ??
          documentObj.documentElement.scrollWidth ??
          0;
        const boxHeight =
          entry.borderBoxSize?.[0]?.blockSize ??
          entry.contentRect?.height ??
          documentObj.documentElement.scrollHeight ??
          0;
        reportSize(boxWidth, boxHeight);
      }
    });
    resizeObserver.observe(documentObj.documentElement);
  }

  function connect() {
    initializeRequestId = `swc-init-${nextRequestId++}`;
    return sendToHost({
      jsonrpc: '2.0',
      id: initializeRequestId,
      method: 'ui/initialize',
      params: {
        protocolVersion: '2025-06-18',
        protocol: MCP_APP_PROTOCOL,
        appInfo: {
          name: appName,
          version: appVersion,
        },
        appCapabilities: {},
      },
    });
  }

  function callTool(name, args = {}) {
    if (!name || typeof name !== 'string') {
      return Promise.reject(new Error('Tool name is required for tools/call'));
    }
    if (!hostWindow) {
      return Promise.reject(
        new Error('No parent MCP host window available for tools/call')
      );
    }

    const requestId = `swc-call-${nextRequestId++}`;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        pendingCalls.delete(requestId);
        reject(new Error(`Timed out waiting for tools/call (${name})`));
      }, callTimeoutMs);

      pendingCalls.set(requestId, { resolve, reject, timer });
      sendToHost({
        jsonrpc: '2.0',
        id: requestId,
        method: 'tools/call',
        params: {
          name,
          arguments: args,
        },
      });
    });
  }

  function destroy() {
    destroyed = true;
    if (windowObj && typeof windowObj.removeEventListener === 'function') {
      windowObj.removeEventListener('message', handleMessage);
    }
    if (resizeObserver && typeof resizeObserver.disconnect === 'function') {
      resizeObserver.disconnect();
    }
    for (const [id, pending] of pendingCalls.entries()) {
      clearTimeout(pending.timer);
      pending.reject(new Error('MCP App bridge destroyed'));
      pendingCalls.delete(id);
    }
  }

  connect();

  return {
    protocol: MCP_APP_PROTOCOL,
    connect,
    callTool,
    reportSize,
    applyContainerDimensions,
    getTrustedOrigin: () => trustedOrigin,
    isEmbedded: () => Boolean(hostWindow),
    destroy,
  };
}

/**
 * Render an inline browser script string that exposes `window.__createSwcMcpBridge`
 * using the exact `isSafeHostOrigin` and `createMcpAppBridge` implementations.
 *
 * @param {object} [defaults] - Default options merged into `window.__createSwcMcpBridge`.
 * @returns {string} Self-contained JS source suitable for an inline `<script>` tag.
 */
export function createClientBridgeScript(defaults = {}) {
  const serializedDefaults = JSON.stringify(defaults)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e');

  return [
    '(() => {',
    `  const MCP_APP_PROTOCOL = ${JSON.stringify(MCP_APP_PROTOCOL)};`,
    `  const DEFAULT_OPTIONS = ${serializedDefaults};`,
    `  const isSafeHostOrigin = ${isSafeHostOrigin.toString()};`,
    `  const extractToolPayload = ${extractToolPayload.toString()};`,
    `  const createMcpAppBridge = ${createMcpAppBridge.toString()};`,
    '  window.__createSwcMcpBridge = (overrides = {}) =>',
    '    createMcpAppBridge({',
    '      allowOpaqueOrigin: true,',
    '      ...DEFAULT_OPTIONS,',
    '      ...overrides,',
    '      originValidator: isSafeHostOrigin,',
    '    });',
    '})();',
  ].join('\n');
}
