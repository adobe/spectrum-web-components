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
/* global process */

import { readFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';

export const STARTER_RESOURCE_URI = 'ui://swc-starter/service-monitor';
export const STARTER_MIME_TYPE = 'text/html;profile=mcp-app';
export const STARTER_TOOL_NAME = 'get_cluster_health';

const VIEW_HTML_URL = new URL('./view.html', import.meta.url);

const CLUSTER_SNAPSHOTS = {
  production: {
    environment: 'production',
    status: 'Healthy',
    statusVariant: 'positive',
    summary: 'All 16 Spectrum edge workers serving requests normally.',
    cpuPercent: 62,
    memoryPercent: 54,
    latencyMs: 38,
  },
  staging: {
    environment: 'staging',
    status: 'Canary active',
    statusVariant: 'informative',
    summary: 'Canary build 2.0.0-beta.7 deployed across 4 staging nodes.',
    cpuPercent: 41,
    memoryPercent: 48,
    latencyMs: 29,
  },
};

/**
 * Handle a single JSON-RPC 2.0 MCP message and return a JSON-RPC response
 * object (or `null` for notifications).
 *
 * @param {object} message - Incoming JSON-RPC 2.0 request or notification.
 * @returns {object | null} JSON-RPC 2.0 response, or `null` for notifications.
 */
export function handleMcpRequest(message) {
  if (!message || typeof message !== 'object' || message.jsonrpc !== '2.0') {
    return {
      jsonrpc: '2.0',
      id: message?.id ?? null,
      error: { code: -32600, message: 'Invalid JSON-RPC 2.0 request' },
    };
  }

  if (message.id === undefined) {
    return null;
  }

  switch (message.method) {
    case 'initialize':
      return {
        jsonrpc: '2.0',
        id: message.id,
        result: {
          protocolVersion: '2025-06-18',
          serverInfo: {
            name: 'spectrum-wc-mcp-app-starter',
            version: '0.1.0',
          },
          capabilities: {
            resources: {},
            tools: {},
          },
        },
      };

    case 'ping':
      return {
        jsonrpc: '2.0',
        id: message.id,
        result: {},
      };

    case 'resources/list':
      return {
        jsonrpc: '2.0',
        id: message.id,
        result: {
          resources: [
            {
              uri: STARTER_RESOURCE_URI,
              name: 'Spectrum 2 Service Monitor',
              mimeType: STARTER_MIME_TYPE,
              description:
                'Interactive Spectrum 2 Web Components dashboard rendered inside an MCP App iframe.',
            },
          ],
        },
      };

    case 'resources/read': {
      const requestedUri = message.params?.uri;
      if (requestedUri !== STARTER_RESOURCE_URI) {
        return {
          jsonrpc: '2.0',
          id: message.id,
          error: {
            code: -32602,
            message: `Unknown resource URI: ${String(requestedUri)}`,
          },
        };
      }
      const viewHtml = readFileSync(VIEW_HTML_URL, 'utf8');
      return {
        jsonrpc: '2.0',
        id: message.id,
        result: {
          contents: [
            {
              uri: STARTER_RESOURCE_URI,
              mimeType: STARTER_MIME_TYPE,
              text: viewHtml,
            },
          ],
        },
      };
    }

    case 'tools/list':
      return {
        jsonrpc: '2.0',
        id: message.id,
        result: {
          tools: [
            {
              name: STARTER_TOOL_NAME,
              description:
                'Inspect live cluster health and render an interactive Spectrum 2 Web Components MCP App.',
              inputSchema: {
                type: 'object',
                properties: {
                  environment: {
                    type: 'string',
                    enum: ['production', 'staging'],
                    default: 'production',
                    description: 'Target deployment environment to inspect.',
                  },
                },
              },
              _meta: {
                ui: {
                  resourceUri: STARTER_RESOURCE_URI,
                },
              },
            },
          ],
        },
      };

    case 'tools/call': {
      const toolName = message.params?.name;
      if (toolName !== STARTER_TOOL_NAME) {
        return {
          jsonrpc: '2.0',
          id: message.id,
          error: {
            code: -32601,
            message: `Unknown tool: ${String(toolName)}`,
          },
        };
      }
      const envKey =
        message.params?.arguments?.environment === 'staging'
          ? 'staging'
          : 'production';
      const snapshot = {
        ...CLUSTER_SNAPSHOTS[envKey],
        updatedAt: new Date().toISOString(),
      };
      return {
        jsonrpc: '2.0',
        id: message.id,
        result: {
          content: [
            {
              type: 'text',
              text: `${snapshot.environment}: ${snapshot.status} (CPU ${snapshot.cpuPercent}%, p95 ${snapshot.latencyMs}ms)`,
            },
          ],
          structuredContent: snapshot,
        },
      };
    }

    default:
      return {
        jsonrpc: '2.0',
        id: message.id,
        error: {
          code: -32601,
          message: `Method not found: ${String(message.method)}`,
        },
      };
  }
}

/**
 * Start the stdio JSON-RPC 2.0 transport loop for MCP hosts (Claude Code,
 * Cursor, VS Code Copilot, Codex).
 */
export function startStdioServer() {
  const rl = createInterface({
    input: process.stdin,
    crlfDelay: Infinity,
  });

  rl.on('line', (line) => {
    const trimmed = line.trim();
    if (!trimmed) {
      return;
    }
    try {
      const parsed = JSON.parse(trimmed);
      const response = handleMcpRequest(parsed);
      if (response) {
        process.stdout.write(`${JSON.stringify(response)}\n`);
      }
    } catch {
      process.stdout.write(
        `${JSON.stringify({
          jsonrpc: '2.0',
          id: null,
          error: { code: -32700, message: 'Parse error' },
        })}\n`
      );
    }
  });
}

const currentFilePath = fileURLToPath(import.meta.url);
if (process.argv[1] && process.argv[1] === currentFilePath) {
  startStdioServer();
}
