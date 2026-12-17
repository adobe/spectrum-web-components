/**
 * Copyright 2026 Adobe. All rights reserved.
 * Licensed under the Apache License, Version 2.0.
 * You may obtain a copy at http://www.apache.org/licenses/LICENSE-2.0
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

import { Buffer } from 'node:buffer';
import process from 'node:process';

import { formatOutput } from '../core/output.js';
import { createRegistry, InputError } from '../core/registry.js';
import {
  listAppResources,
  readSkill,
  renderAppResource,
} from '../integrations.js';

const VERSION = '2025-06-18';
const MAX_BYTES = 8 * 1024 * 1024;
const prompts = [
  {
    name: 'swc-artifact',
    description: 'Build an accessible Spectrum Web Components artifact.',
    reference: 'spectrum-wc-skill/references/artifact.md',
    fallback:
      'Build with Spectrum Web Components. Use api_get for real APIs, api_imports_get for registering imports, and api_validate before examples_render. Import @adobe/spectrum-wc/swc.css and use swc-theme swc-theme--light.',
  },
  {
    name: 'swc-doctor',
    description: 'Diagnose and repair a Spectrum consumer project.',
    reference: 'spectrum-wc-skill/references/doctor.md',
    fallback:
      'Run project_validate for the Spectrum project directory. Explain each failing check. Use project_setup with dryRun before writing MCP configs or consumer skills. Preserve existing configuration.',
  },
  {
    name: 'swc-create',
    description: 'Create a Spectrum starter project.',
    reference: 'spectrum-wc-skill/references/integration.md',
    fallback:
      'Use project_create to scaffold a Spectrum vite-ts, lit, or mcp-app starter in an empty target directory. Do not overwrite an existing application. Run project_validate after setup.',
  },
  {
    name: 'swc-migrate',
    description: 'Migrate Spectrum 1 components to Spectrum 2.',
    reference: 'gen2-migration/SKILL.md',
    fallback:
      'Migrate Spectrum Web Components one component at a time. Call migrate_component for exact tag, attribute, and styling changes. Preserve Gen 1 dependencies while sp-* tags remain, and validate the result.',
  },
];

export function createDispatcher(registry = createRegistry({ mcp: true })) {
  let initialized = false;
  return async function dispatch(request) {
    const validId =
      request &&
      (request.id === null ||
        typeof request.id === 'number' ||
        typeof request.id === 'string');
    const id = validId ? request.id : null;
    if (
      !request ||
      Array.isArray(request) ||
      request.jsonrpc !== '2.0' ||
      typeof request.method !== 'string' ||
      (Object.hasOwn(request, 'id') && !validId)
    ) {
      return {
        jsonrpc: '2.0',
        id,
        error: { code: -32600, message: 'Invalid Request' },
      };
    }
    const notification = !Object.hasOwn(request, 'id');
    const reply = (result) =>
      notification ? null : { jsonrpc: '2.0', id, result };
    const error = (code, message) =>
      notification ? null : { jsonrpc: '2.0', id, error: { code, message } };
    const params = request.params === undefined ? {} : request.params;
    if (!params || Array.isArray(params) || typeof params !== 'object') {
      return error(-32602, 'params must be an object.');
    }
    try {
      if (request.method === 'initialize') {
        if (notification) {
          return null;
        }
        if (initialized) {
          return error(-32600, 'Server is already initialized.');
        }
        if (
          typeof params.protocolVersion !== 'string' ||
          !params.clientInfo ||
          typeof params.capabilities !== 'object'
        ) {
          return error(
            -32602,
            'initialize requires protocolVersion, capabilities, and clientInfo.'
          );
        }
        initialized = true;
        return reply({
          protocolVersion: VERSION,
          capabilities: {
            tools: { listChanged: false },
            prompts: { listChanged: false },
            resources: { subscribe: false, listChanged: false },
            experimental: {
              'io.modelcontextprotocol/ui': {
                mimeTypes: ['text/html;profile=mcp-app'],
              },
            },
          },
          serverInfo: { name: '@adobe/spectrum-wc-cli', version: '0.1.0' },
          instructions:
            'Spectrum tools share the human spectrum-wc CLI registry. Use api_get and api_imports_get instead of guessing APIs or import paths. project_setup and project_create write files within allowed workspace roots; use dryRun where available.',
        });
      }
      if (request.method === 'ping') {
        return reply({});
      }
      if (request.method.startsWith('notifications/')) {
        return null;
      }
      if (notification) {
        return null;
      }
      if (!initialized) {
        return error(-32002, 'Initialize the server first.');
      }
      switch (request.method) {
        case 'tools/list':
          return reply({
            tools: registry.tools.map(
              ({
                name,
                description,
                inputSchema,
                outputSchema,
                annotations,
                uiResourceUri,
              }) => ({
                name,
                description,
                inputSchema,
                outputSchema,
                annotations,
                ...(uiResourceUri
                  ? { _meta: { ui: { resourceUri: uiResourceUri } } }
                  : {}),
              })
            ),
          });
        case 'tools/call': {
          if (
            typeof params.name !== 'string' ||
            !registry.getTool(params.name)
          ) {
            return error(-32602, `Unknown tool: ${params.name}`);
          }
          const output = await registry.callTool(
            params.name,
            params.arguments ?? {}
          );
          const tool = registry.getTool(params.name);
          return reply({
            content: [{ type: 'text', text: formatOutput(output) }],
            structuredContent: output,
            isError: output.status === 'error',
            ...(tool.uiResourceUri
              ? { _meta: { ui: { resourceUri: tool.uiResourceUri } } }
              : {}),
          });
        }
        case 'prompts/list':
          return reply({
            prompts: prompts.map(({ name, description }) => ({
              name,
              description,
            })),
          });
        case 'prompts/get': {
          if (typeof params.name !== 'string') {
            return error(-32602, 'A prompt name is required.');
          }
          const prompt = prompts.find(
            (item) => item.name === params.name.replace(/^\//, '')
          );
          if (!prompt) {
            return error(-32602, `Unknown prompt: ${params.name}`);
          }
          const text = await readSkill(prompt.reference, prompt.fallback);
          return reply({
            description: prompt.description,
            messages: [{ role: 'user', content: { type: 'text', text } }],
          });
        }
        case 'resources/list':
          return reply({ resources: await listAppResources(registry.context) });
        case 'resources/read': {
          const resources = await listAppResources(registry.context);
          if (!resources.some((resource) => resource.uri === params.uri)) {
            return error(-32002, `Unknown resource: ${params.uri}`);
          }
          return reply({
            contents: [
              {
                uri: params.uri,
                mimeType: 'text/html;profile=mcp-app',
                text: await renderAppResource(registry.context, params.uri),
              },
            ],
          });
        }
        default:
          return error(-32601, `Method not found: ${request.method}`);
      }
    } catch (cause) {
      return error(
        cause instanceof InputError ? -32602 : -32603,
        cause.message
      );
    }
  };
}

/** NDJSON is the default stdio transport; legacy framed clients get framed replies. */
export function startServer({
  allowedRoots,
  registry = createRegistry({ mcp: true, allowedRoots }),
  input = process.stdin,
  output = process.stdout,
} = {}) {
  const dispatch = createDispatcher(registry);
  let buffer = Buffer.alloc(0);
  let work = Promise.resolve();
  const send = (response, framed) => {
    if (!response) {
      return;
    }
    const body = JSON.stringify(response);
    output.write(
      framed
        ? `Content-Length: ${Buffer.byteLength(body)}\r\n\r\n${body}`
        : `${body}\n`
    );
  };
  const parseError = (framed, message = 'Parse error') =>
    send(
      { jsonrpc: '2.0', id: null, error: { code: -32700, message } },
      framed
    );
  const enqueue = (body, framed) => {
    work = work.then(async () => {
      let request;
      try {
        request = JSON.parse(body);
      } catch {
        parseError(framed);
        return;
      }
      send(await dispatch(request), framed);
    });
  };
  function consume() {
    while (buffer.length) {
      const newline = buffer.indexOf('\n');
      if (newline < 0) {
        break;
      }
      const firstLine = buffer.subarray(0, newline).toString('ascii').trim();
      if (/^content-length:/i.test(firstLine)) {
        const headerEnd = buffer.indexOf('\r\n\r\n');
        if (headerEnd < 0) {
          break;
        }
        const header = buffer.subarray(0, headerEnd).toString('ascii');
        const matches = [...header.matchAll(/^content-length:\s*(\d+)\s*$/gim)];
        const length = matches.length === 1 ? Number(matches[0][1]) : NaN;
        if (!Number.isSafeInteger(length) || length < 1 || length > MAX_BYTES) {
          parseError(true, 'Invalid Content-Length.');
          buffer = Buffer.alloc(0);
          break;
        }
        if (buffer.length < headerEnd + 4 + length) {
          break;
        }
        enqueue(
          buffer
            .subarray(headerEnd + 4, headerEnd + 4 + length)
            .toString('utf8'),
          true
        );
        buffer = buffer.subarray(headerEnd + 4 + length);
      } else {
        const line = buffer.subarray(0, newline).toString('utf8').trim();
        buffer = buffer.subarray(newline + 1);
        if (Buffer.byteLength(line) > MAX_BYTES) {
          parseError(false, 'Message exceeds 8 MiB.');
        } else if (line) {
          enqueue(line, false);
        }
      }
    }
    if (buffer.length > MAX_BYTES + 8192) {
      parseError(false, 'Message exceeds 8 MiB.');
      buffer = Buffer.alloc(0);
    }
  }
  input.on('data', (chunk) => {
    buffer = Buffer.concat([
      buffer,
      Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk),
    ]);
    consume();
  });
  input.on('end', () => {
    if (buffer.length) {
      if (/^content-length:/i.test(buffer.toString('ascii'))) {
        parseError(true, 'Truncated frame.');
      } else {
        enqueue(buffer.toString('utf8'), false);
      }
      buffer = Buffer.alloc(0);
    }
  });
  input.on('error', () => {
    process.exitCode = 1;
  });
  input.resume();
  return { finished: () => work };
}
