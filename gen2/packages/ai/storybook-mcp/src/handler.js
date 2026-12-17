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

import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_MANIFESTS_DIR = path.resolve(__dirname, '../dist/manifests');

const SERVER_NAME = '@adobe/spectrum-wc-storybook-mcp';
const SERVER_VERSION = '0.1.0';
const DEFAULT_PROTOCOL_VERSION = '2025-06-18';
const SUPPORTED_PROTOCOL_VERSIONS = new Set([
  '2025-06-18',
  '2025-03-26',
  '2024-11-05',
]);

const MAX_STORIES_INLINE = 5;
const MAX_SUMMARY_LENGTH = 200;

const SERVER_INSTRUCTIONS =
  'Spectrum Web Components (Gen 2) Storybook MCP documentation server. ' +
  '1) Always call `docs-list` first to discover exact component and guide IDs before writing UI or guessing element names. ' +
  '2) Call `docs-show` with a returned ID to read expanded prop types, registering subpath imports, slots, events, `--swc-*` CSS custom properties, and usage stories. ' +
  '3) Call `docs-show-story` to inspect additional story variants for a component.';

const CORS_HEADERS = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'GET, POST, DELETE, OPTIONS',
  'access-control-allow-headers':
    'Content-Type, Accept, Mcp-Session-Id, MCP-Protocol-Version',
};

const TOOL_DEFINITIONS = [
  {
    name: 'docs-list',
    title: 'List All Documentation',
    description:
      'List all available Spectrum 2 UI components, patterns, and documentation entries from the Storybook manifests, returning the exact IDs accepted by `docs-show` and `docs-show-story`. Pass `withStoryIds: true` when you also need story IDs up front.',
    inputSchema: {
      $schema: 'http://json-schema.org/draft-07/schema#',
      type: 'object',
      additionalProperties: false,
      properties: {
        withStoryIds: {
          type: 'boolean',
          default: false,
          description:
            'When true, includes story sub-bullets under each component with story name and story ID.',
        },
      },
    },
  },
  {
    name: 'docs-show',
    title: 'Get Documentation',
    description:
      'Get full API documentation, registering imports, expanded prop unions, accessibility notes, and story usage examples for a single component or documentation entry by ID.',
    inputSchema: {
      $schema: 'http://json-schema.org/draft-07/schema#',
      type: 'object',
      additionalProperties: false,
      required: ['id'],
      properties: {
        id: {
          type: 'string',
          description:
            'The component or docs entry ID returned by `docs-list` (for example, "components-button" or "learn-about-swc-get-started--docs").',
        },
        storybookId: {
          type: 'string',
          default: 'local',
          description:
            'Optional Storybook source identifier for composed Storybooks. Defaults to "local".',
        },
      },
    },
  },
  {
    name: 'docs-show-story',
    title: 'Get Documentation for Story',
    description:
      'Get detailed usage markup and imports for a specific story variant of a component. Identify the story by `storyId` (preferred) or by `componentId` plus `storyName`.',
    inputSchema: {
      $schema: 'http://json-schema.org/draft-07/schema#',
      type: 'object',
      additionalProperties: false,
      properties: {
        storyId: {
          type: 'string',
          description:
            'Full story ID (for example, "components-button--anatomy"). Preferred when known.',
        },
        componentId: {
          type: 'string',
          description:
            'Component ID (for example, "components-button"). Use together with `storyName` when `storyId` is unknown.',
        },
        storyName: {
          type: 'string',
          description:
            'Human-readable story name or export name (for example, "Anatomy" or "Static colors"). Use together with `componentId`.',
        },
        storybookId: {
          type: 'string',
          default: 'local',
          description:
            'Optional Storybook source identifier for composed Storybooks. Defaults to "local".',
        },
      },
    },
  },
];

/**
 * Create a JSON HTTP `Response` with standard MCP and CORS headers.
 *
 * @param {unknown} payload - Serializable JSON body.
 * @param {number} [status] - HTTP status code.
 * @returns {Response} Fetch `Response` instance.
 */
function jsonResponse(payload, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      ...CORS_HEADERS,
    },
  });
}

/**
 * Resolve a Storybook 11 `v: 1` JSON `$ref` pointer (`file.json#/pointer/path`) relative to `manifestsDir`.
 *
 * @param {string} manifestsDir - Directory containing `components.json` and `docs.json`.
 * @param {string} refString - Relative `$ref` string.
 * @returns {unknown} Dereferenced JSON target or `undefined` if unresolvable.
 */
function resolveJsonRef(manifestsDir, refString) {
  const [relFile, hashPath] = String(refString).split('#');
  const targetFile = path.resolve(manifestsDir, relFile);
  if (!existsSync(targetFile)) {
    return undefined;
  }
  let current = JSON.parse(readFileSync(targetFile, 'utf8'));
  if (!hashPath) {
    return current;
  }
  const segments = hashPath
    .split('/')
    .filter(Boolean)
    .map((seg) => seg.replace(/~1/g, '/').replace(/~0/g, '~'));
  for (const segment of segments) {
    if (current && typeof current === 'object' && segment in current) {
      current = current[segment];
    } else {
      return undefined;
    }
  }
  return current;
}

/**
 * Normalize a component manifest entry from either `v: 0` (inline) or `v: 1` (`$ref` split)
 * format into a single inline `ComponentManifest` shape.
 *
 * @param {object} entry - Raw component row from `components.json`.
 * @param {string} manifestsDir - Base directory for resolving `$ref` snapshots.
 * @returns {object} Normalized inline component manifest.
 */
function resolveComponentEntry(entry, manifestsDir) {
  if (!entry || typeof entry !== 'object') {
    return entry;
  }
  let resolved = { ...entry };
  if (
    entry.docgen &&
    typeof entry.docgen === 'object' &&
    '$ref' in entry.docgen
  ) {
    const docgenTarget = resolveJsonRef(manifestsDir, entry.docgen.$ref);
    if (docgenTarget && typeof docgenTarget === 'object') {
      resolved = { ...docgenTarget, ...resolved };
    }
  }
  if (
    entry.stories &&
    !Array.isArray(entry.stories) &&
    typeof entry.stories === 'object' &&
    '$ref' in entry.stories
  ) {
    const storiesTarget = resolveJsonRef(manifestsDir, entry.stories.$ref);
    if (Array.isArray(storiesTarget)) {
      resolved.stories = storiesTarget;
    } else if (
      storiesTarget &&
      typeof storiesTarget === 'object' &&
      'stories' in storiesTarget
    ) {
      resolved.stories = Array.isArray(storiesTarget.stories)
        ? storiesTarget.stories
        : Object.values(storiesTarget.stories ?? {});
    }
  } else if (
    resolved.stories &&
    !Array.isArray(resolved.stories) &&
    typeof resolved.stories === 'object'
  ) {
    resolved.stories = Object.values(resolved.stories);
  }
  return resolved;
}

/**
 * Normalize a docs manifest entry from either `v: 0` (inline `content`) or `v: 1` (`mdx.$ref`)
 * into a single inline `Doc` object.
 *
 * @param {object} entry - Raw docs row from `docs.json` or attached `component.docs`.
 * @param {string} manifestsDir - Base directory for resolving `$ref` snapshots.
 * @returns {object} Normalized inline docs entry.
 */
function resolveDocEntry(entry, manifestsDir) {
  if (!entry || typeof entry !== 'object') {
    return entry;
  }
  if (
    !entry.content &&
    entry.mdx &&
    typeof entry.mdx === 'object' &&
    '$ref' in entry.mdx
  ) {
    const mdxTarget = resolveJsonRef(manifestsDir, entry.mdx.$ref);
    if (typeof mdxTarget === 'string') {
      return { ...entry, content: mdxTarget };
    }
    if (mdxTarget && typeof mdxTarget === 'object') {
      return { ...mdxTarget, ...entry, content: mdxTarget.content };
    }
  }
  return entry;
}

/**
 * Load `components.json` and optional `docs.json` via custom `manifestProvider` or filesystem `manifestsDir`.
 *
 * @param {object} params - Manifest loading parameters.
 * @param {Request} params.request - Active HTTP request.
 * @param {string} params.manifestsDir - Directory holding `components.json` and `docs.json`.
 * @param {Function} [params.manifestProvider] - Optional `(request, relativePath) => Promise<string>` provider.
 * @returns {Promise<{ componentManifest: object, docsManifest?: object }>} Loaded manifests.
 */
async function loadManifests({ request, manifestsDir, manifestProvider }) {
  if (typeof manifestProvider === 'function') {
    const rawComponents = await manifestProvider(
      request,
      './manifests/components.json',
      undefined
    );
    const componentManifest = JSON.parse(rawComponents);
    let docsManifest;
    try {
      const rawDocs = await manifestProvider(
        request,
        './manifests/docs.json',
        undefined
      );
      if (rawDocs) {
        docsManifest = JSON.parse(rawDocs);
      }
    } catch {
      docsManifest = undefined;
    }
    return { componentManifest, docsManifest };
  }

  const componentsPath = path.join(manifestsDir, 'components.json');
  if (!existsSync(componentsPath)) {
    throw new Error(
      `Components manifest not found at ${componentsPath}. Run "yarn --cwd gen2/packages/ai/storybook-mcp generate" or "storybook build" with features.componentsManifest enabled.`
    );
  }
  const componentManifest = JSON.parse(readFileSync(componentsPath, 'utf8'));

  const docsPath = path.join(manifestsDir, 'docs.json');
  const docsManifest = existsSync(docsPath)
    ? JSON.parse(readFileSync(docsPath, 'utf8'))
    : undefined;

  return { componentManifest, docsManifest };
}

/**
 * Truncate summary prose to a clean single line for `docs-list`.
 *
 * @param {string | undefined} text - Summary or description text.
 * @returns {string | undefined} Single-line summary.
 */
function summarizeLine(text) {
  if (!text) {
    return undefined;
  }
  const collapsed = String(text).replace(/\s+/g, ' ').trim();
  if (!collapsed) {
    return undefined;
  }
  return collapsed.length > MAX_SUMMARY_LENGTH
    ? `${collapsed.slice(0, MAX_SUMMARY_LENGTH - 3)}...`
    : collapsed;
}

/**
 * Format `components.json` and `docs.json` into Storybook 11's Markdown list (`docs-list`).
 *
 * @param {{ componentManifest: object, docsManifest?: object }} manifests - Loaded manifests.
 * @param {object} [options] - Formatting options.
 * @param {boolean} [options.withStoryIds] - Include indented story bullets under each component.
 * @param {string} [options.manifestsDir] - Manifests directory for resolving `v: 1` story refs when `withStoryIds` is set.
 * @returns {string} Formatted Markdown catalog.
 */
export function formatManifestsToLists(manifests, options = {}) {
  const components = Object.values(
    manifests.componentManifest?.components ?? {}
  );
  const docs = Object.values(manifests.docsManifest?.docs ?? {});

  if (components.length === 0 && docs.length === 0) {
    return 'No component or documentation entries found in manifests.';
  }

  const lines = ['# Components', ''];
  for (const rawComponent of components) {
    const component =
      options.withStoryIds && options.manifestsDir
        ? resolveComponentEntry(rawComponent, options.manifestsDir)
        : rawComponent;
    const summary = summarizeLine(component.summary ?? component.description);
    lines.push(
      summary
        ? `- ${component.name} (${component.id}): ${summary}`
        : `- ${component.name} (${component.id})`
    );
    if (options.withStoryIds && Array.isArray(component.stories)) {
      for (const story of component.stories) {
        lines.push(
          story.id ? `  - ${story.name} (${story.id})` : `  - ${story.name}`
        );
      }
    }
  }

  if (docs.length > 0) {
    lines.push('', '# Docs', '');
    for (const doc of docs) {
      const label = doc.title ?? doc.name;
      const summary = summarizeLine(doc.summary);
      lines.push(
        summary
          ? `- ${label} (${doc.id}): ${summary}`
          : `- ${label} (${doc.id})`
      );
    }
  }

  return lines.join('\n').trim();
}

/**
 * Format a fallback props table when `apiDescription` is absent (for example, React/CSF-only manifests).
 *
 * @param {Record<string, object> | undefined} props - Component props dictionary.
 * @returns {string[]} Markdown lines describing props.
 */
function formatFallbackProps(props) {
  const entries = Object.values(props ?? {});
  if (entries.length === 0) {
    return [];
  }
  const lines = [
    '### Props',
    '',
    '| Name | Type | Default | Description |',
    '| --- | --- | --- | --- |',
  ];
  for (const prop of entries) {
    const typeText = String(
      prop.type ?? prop.tsType?.raw ?? prop.tsType?.name ?? ''
    ).replace(/\|/g, '\\|');
    const defaultText = prop.defaultValue?.value ?? '-';
    const desc = String(prop.description ?? '')
      .replace(/\s+/g, ' ')
      .replace(/\|/g, '\\|')
      .trim();
    lines.push(
      `| \`${prop.name}\` | \`${typeText}\` | \`${defaultText}\` | ${desc} |`
    );
  }
  lines.push('');
  return lines;
}

/**
 * Format a single story snippet block with its component imports.
 *
 * @param {object} story - Story entry (`{ id, name, description, snippet }`).
 * @param {string | undefined} importStatement - Registering import lines for the component.
 * @returns {string[]} Markdown lines for the story.
 */
function formatStoryBlock(story, importStatement) {
  const parts = [];
  if (story.description) {
    parts.push(story.description, '');
  }
  if (story.snippet) {
    parts.push('```html');
    if (importStatement) {
      parts.push(`<!-- ${importStatement.replace(/\n/g, ' | ')} -->`);
    }
    parts.push(story.snippet);
    parts.push('```');
  }
  return parts;
}

/**
 * Format a single resolved `ComponentManifest` into Storybook 11 `docs-show` Markdown.
 *
 * @param {object} component - Normalized component manifest.
 * @returns {string} Detailed component Markdown documentation.
 */
export function formatComponentDocumentation(component) {
  const parts = [`# ${component.name}`, '', `ID: ${component.id}`, ''];

  if (component.tagName) {
    parts.push(`Tag: \`<${component.tagName}>\``, '');
  }

  const statusTag = component.jsDocTags?.status?.[0];
  const sinceTag = component.jsDocTags?.since?.[0];
  if (statusTag || sinceTag) {
    const metaBadges = [
      statusTag ? `Status: \`${statusTag}\`` : '',
      sinceTag ? `Since: \`${sinceTag}\`` : '',
    ]
      .filter(Boolean)
      .join(' | ');
    parts.push(`> ${metaBadges}`, '');
  }

  if (component.description) {
    parts.push(component.description, '');
  }

  if (component.import) {
    parts.push('## Import', '', '```ts', component.import, '```', '');
  }

  if (component.apiDescription) {
    parts.push(component.apiDescription, '');
  } else {
    parts.push(...formatFallbackProps(component.props));
  }

  const subcomponents = Object.values(component.subcomponents ?? {});
  if (subcomponents.length > 0) {
    parts.push('## Subcomponents', '');
    for (const sub of subcomponents) {
      parts.push(`### \`<${sub.name}>\``, '');
      if (sub.import) {
        parts.push('```ts', sub.import, '```', '');
      }
      if (sub.description) {
        parts.push(sub.description, '');
      }
      if (sub.apiDescription) {
        parts.push(sub.apiDescription, '');
      }
    }
  }

  const stories = Array.isArray(component.stories) ? component.stories : [];
  if (stories.length > 0) {
    parts.push('## Stories', '');
    const shownStories = stories.slice(0, MAX_STORIES_INLINE);
    for (const story of shownStories) {
      parts.push(`### ${story.name} (\`${story.id}\`)`, '');
      parts.push(...formatStoryBlock(story, undefined), '');
    }
    if (stories.length > shownStories.length) {
      const remaining = stories
        .slice(MAX_STORIES_INLINE)
        .map((story) => `\`${story.id}\` (${story.name})`)
        .join(', ');
      parts.push(
        `Additional stories available via \`docs-show-story\`: ${remaining}`,
        ''
      );
    }
  }

  return parts.join('\n').trim();
}

/**
 * Format a standalone or attached MDX documentation entry for `docs-show`.
 *
 * @param {object} doc - Normalized docs entry.
 * @returns {string} Markdown representation of the docs entry.
 */
export function formatDocsEntry(doc) {
  const heading = doc.title ?? doc.name;
  return [`# ${heading}`, '', `ID: ${doc.id}`, '', (doc.content ?? '').trim()]
    .join('\n')
    .trim();
}

/**
 * Format a single story's full documentation for `docs-show-story`.
 *
 * @param {object} component - Parent component manifest.
 * @param {object} story - Matched story entry.
 * @returns {string} Markdown documentation for the story variant.
 */
export function formatStoryDocumentation(component, story) {
  const parts = [
    `# ${component.name} - ${story.name}`,
    '',
    `Story ID: ${story.id}`,
    `Component ID: ${component.id}`,
    '',
  ];
  if (story.description) {
    parts.push(story.description, '');
  }
  if (component.import) {
    parts.push('## Import', '', '```ts', component.import, '```', '');
  }
  parts.push('## Usage', '', '```html', story.snippet ?? '', '```');
  return parts.join('\n').trim();
}

/**
 * Compute close ID suggestions when an agent requests a non-existent `id`.
 *
 * @param {string} targetId - Requested ID that failed lookup.
 * @param {object} manifests - Loaded component and docs manifests.
 * @returns {string[]} Up to 5 suggested IDs.
 */
function suggestIds(targetId, manifests) {
  const needle = String(targetId ?? '')
    .toLowerCase()
    .replace(/^swc-/, '');
  const candidates = [
    ...Object.keys(manifests.componentManifest?.components ?? {}),
    ...Object.keys(manifests.docsManifest?.docs ?? {}),
  ];
  return candidates
    .filter(
      (id) =>
        id.includes(needle) ||
        needle.includes(id.replace(/^components-|^patterns-/, ''))
    )
    .slice(0, 5);
}

/**
 * Create a Fetch `Request -> Response` JSON-RPC 2.0 MCP HTTP handler over Storybook 11 manifests.
 *
 * Drop-in compatible with `@storybook/mcp`'s `createStorybookMcpHandler`: supports both
 * `const handler = createSwcStorybookMcpHandler({ manifestsDir })` and
 * `const handler = await createSwcStorybookMcpHandler({ manifestsDir })`.
 *
 * @param {object} [options] - Handler configuration.
 * @param {string} [options.manifestsDir] - Directory containing `components.json` and `docs.json`.
 * @param {Function} [options.manifestProvider] - Optional custom manifest loader matching `@storybook/mcp`.
 * @param {Function} [options.onSessionInitialize] - Optional hook invoked on `initialize`.
 * @param {Function} [options.onListAllDocumentation] - Optional hook invoked on `docs-list`.
 * @param {Function} [options.onGetDocumentation] - Optional hook invoked on `docs-show`.
 * @param {Function} [options.onGetStoryDocumentation] - Optional hook invoked on `docs-show-story`.
 * @returns {(request: Request, context?: object) => Promise<Response>} Standard Fetch HTTP handler.
 */
export function createSwcStorybookMcpHandler(options = {}) {
  const baseManifestsDir = path.resolve(
    options.manifestsDir ?? DEFAULT_MANIFESTS_DIR
  );

  /**
   * Execute a single JSON-RPC 2.0 request object and return its response object (or `null` for notifications).
   *
   * @param {unknown} rpcMessage - Parsed JSON-RPC 2.0 payload.
   * @param {object} runtimeContext - Merged handler + per-request context.
   * @returns {Promise<{ status: number, body: object | null }>} HTTP status and JSON-RPC response payload.
   */
  async function dispatchRpcMessage(rpcMessage, runtimeContext) {
    if (
      !rpcMessage ||
      typeof rpcMessage !== 'object' ||
      Array.isArray(rpcMessage) ||
      rpcMessage.jsonrpc !== '2.0' ||
      typeof rpcMessage.method !== 'string'
    ) {
      return {
        status: 400,
        body: {
          jsonrpc: '2.0',
          id:
            rpcMessage && typeof rpcMessage === 'object' && 'id' in rpcMessage
              ? rpcMessage.id
              : null,
          error: {
            code: -32600,
            message: 'Invalid Request: expected JSON-RPC 2.0 message object.',
          },
        },
      };
    }

    const isNotification = !('id' in rpcMessage) || rpcMessage.id === undefined;
    const { id, method, params = {} } = rpcMessage;

    if (isNotification) {
      return { status: 202, body: null };
    }

    if (method === 'initialize') {
      const requestedVersion =
        params && typeof params === 'object'
          ? params.protocolVersion
          : undefined;
      const negotiatedVersion = SUPPORTED_PROTOCOL_VERSIONS.has(
        requestedVersion
      )
        ? requestedVersion
        : DEFAULT_PROTOCOL_VERSION;

      if (typeof runtimeContext.onSessionInitialize === 'function') {
        await runtimeContext.onSessionInitialize(params);
      }

      return {
        status: 200,
        body: {
          jsonrpc: '2.0',
          id,
          result: {
            protocolVersion: negotiatedVersion,
            capabilities: {
              tools: {
                listChanged: false,
              },
            },
            serverInfo: {
              name: SERVER_NAME,
              version: SERVER_VERSION,
            },
            instructions: SERVER_INSTRUCTIONS,
          },
        },
      };
    }

    if (method === 'ping') {
      return {
        status: 200,
        body: {
          jsonrpc: '2.0',
          id,
          result: {},
        },
      };
    }

    if (method === 'tools/list') {
      return {
        status: 200,
        body: {
          jsonrpc: '2.0',
          id,
          result: {
            tools: TOOL_DEFINITIONS,
          },
        },
      };
    }

    if (method === 'tools/call') {
      const toolName = params?.name;
      const args =
        params?.arguments && typeof params.arguments === 'object'
          ? params.arguments
          : {};
      const activeDir = path.resolve(
        runtimeContext.manifestsDir ?? baseManifestsDir
      );

      let manifests;
      try {
        manifests = await loadManifests({
          request: runtimeContext.request,
          manifestsDir: activeDir,
          manifestProvider: runtimeContext.manifestProvider,
        });
      } catch (error) {
        return {
          status: 200,
          body: {
            jsonrpc: '2.0',
            id,
            result: {
              isError: true,
              content: [
                {
                  type: 'text',
                  text: error instanceof Error ? error.message : String(error),
                },
              ],
            },
          },
        };
      }

      if (toolName === 'docs-list' || toolName === 'list-all-documentation') {
        const withStoryIds = Boolean(args.withStoryIds);
        const resultText = formatManifestsToLists(manifests, {
          withStoryIds,
          manifestsDir: activeDir,
        });
        if (typeof runtimeContext.onListAllDocumentation === 'function') {
          await runtimeContext.onListAllDocumentation({
            context: runtimeContext,
            manifests,
            resultText,
          });
        }
        return {
          status: 200,
          body: {
            jsonrpc: '2.0',
            id,
            result: {
              content: [{ type: 'text', text: resultText }],
            },
          },
        };
      }

      if (toolName === 'docs-show' || toolName === 'get-documentation') {
        const entryId = typeof args.id === 'string' ? args.id.trim() : '';
        if (!entryId) {
          return {
            status: 200,
            body: {
              jsonrpc: '2.0',
              id,
              result: {
                isError: true,
                content: [
                  {
                    type: 'text',
                    text: 'Missing required string argument `id`. Call `docs-list` first to discover valid IDs.',
                  },
                ],
              },
            },
          };
        }

        const componentsMap = manifests.componentManifest?.components ?? {};
        const docsMap = manifests.docsManifest?.docs ?? {};

        let rawComponent = componentsMap[entryId];
        if (!rawComponent) {
          rawComponent = Object.values(componentsMap).find(
            (candidate) => candidate.tagName === entryId
          );
        }

        if (rawComponent) {
          const component = resolveComponentEntry(rawComponent, activeDir);
          const resultText = formatComponentDocumentation(component);
          if (typeof runtimeContext.onGetDocumentation === 'function') {
            await runtimeContext.onGetDocumentation({
              context: runtimeContext,
              input: { id: entryId },
              foundDocumentation: component,
              resultText,
            });
          }
          return {
            status: 200,
            body: {
              jsonrpc: '2.0',
              id,
              result: {
                content: [{ type: 'text', text: resultText }],
              },
            },
          };
        }

        const rawDoc = docsMap[entryId];
        if (rawDoc) {
          const doc = resolveDocEntry(rawDoc, activeDir);
          const resultText = formatDocsEntry(doc);
          if (typeof runtimeContext.onGetDocumentation === 'function') {
            await runtimeContext.onGetDocumentation({
              context: runtimeContext,
              input: { id: entryId },
              foundDocumentation: doc,
              resultText,
            });
          }
          return {
            status: 200,
            body: {
              jsonrpc: '2.0',
              id,
              result: {
                content: [{ type: 'text', text: resultText }],
              },
            },
          };
        }

        if (typeof runtimeContext.onGetDocumentation === 'function') {
          await runtimeContext.onGetDocumentation({
            context: runtimeContext,
            input: { id: entryId },
          });
        }

        const suggestions = suggestIds(entryId, manifests);
        const suggestionNote =
          suggestions.length > 0
            ? ` Did you mean: ${suggestions.map((item) => `\`${item}\``).join(', ')}?`
            : ' Run `docs-list` to see all valid component and documentation IDs.';

        return {
          status: 200,
          body: {
            jsonrpc: '2.0',
            id,
            result: {
              isError: true,
              content: [
                {
                  type: 'text',
                  text: `Documentation entry not found: "${entryId}".${suggestionNote}`,
                },
              ],
            },
          },
        };
      }

      if (
        toolName === 'docs-show-story' ||
        toolName === 'get-documentation-for-story'
      ) {
        const storyIdArg =
          typeof args.storyId === 'string' ? args.storyId.trim() : '';
        const componentIdArg =
          typeof args.componentId === 'string' ? args.componentId.trim() : '';
        const storyNameArg =
          typeof args.storyName === 'string' ? args.storyName.trim() : '';

        if (!storyIdArg && (!componentIdArg || !storyNameArg)) {
          return {
            status: 200,
            body: {
              jsonrpc: '2.0',
              id,
              result: {
                isError: true,
                content: [
                  {
                    type: 'text',
                    text: 'Provide either `storyId`, or both `componentId` and `storyName`. Story IDs are listed by `docs-list` (`withStoryIds: true`) and `docs-show`.',
                  },
                ],
              },
            },
          };
        }

        const componentsMap = manifests.componentManifest?.components ?? {};
        let targetComponent;
        let matchedStory;

        if (storyIdArg) {
          const hintedComponentId = storyIdArg.split('--')[0];
          const hintedRaw = componentsMap[hintedComponentId];
          if (hintedRaw) {
            const resolvedHint = resolveComponentEntry(hintedRaw, activeDir);
            const found = (resolvedHint.stories ?? []).find(
              (story) => story.id === storyIdArg
            );
            if (found) {
              targetComponent = resolvedHint;
              matchedStory = found;
            }
          }
          if (!matchedStory) {
            for (const candidateRaw of Object.values(componentsMap)) {
              const resolvedCandidate = resolveComponentEntry(
                candidateRaw,
                activeDir
              );
              const found = (resolvedCandidate.stories ?? []).find(
                (story) => story.id === storyIdArg
              );
              if (found) {
                targetComponent = resolvedCandidate;
                matchedStory = found;
                break;
              }
            }
          }
        } else {
          const rawByComp =
            componentsMap[componentIdArg] ??
            Object.values(componentsMap).find(
              (candidate) => candidate.tagName === componentIdArg
            );
          if (rawByComp) {
            targetComponent = resolveComponentEntry(rawByComp, activeDir);
            const normalizedName = storyNameArg.toLowerCase();
            matchedStory = (targetComponent.stories ?? []).find(
              (story) =>
                story.name.toLowerCase() === normalizedName ||
                story.id
                  .toLowerCase()
                  .endsWith(`--${normalizedName.replace(/\s+/g, '-')}`)
            );
          }
        }

        if (!matchedStory || !targetComponent) {
          const available = targetComponent
            ? (targetComponent.stories ?? [])
                .map((story) => `\`${story.id}\` (${story.name})`)
                .join(', ')
            : '';
          const suffix = available
            ? ` Available stories on "${targetComponent.id}": ${available}.`
            : ' Use `docs-list` with `withStoryIds: true` to list available story IDs.';
          return {
            status: 200,
            body: {
              jsonrpc: '2.0',
              id,
              result: {
                isError: true,
                content: [
                  {
                    type: 'text',
                    text: `Story not found${storyIdArg ? `: "${storyIdArg}"` : ` for component "${componentIdArg}" and story "${storyNameArg}"`}.${suffix}`,
                  },
                ],
              },
            },
          };
        }

        const resultText = formatStoryDocumentation(
          targetComponent,
          matchedStory
        );
        if (typeof runtimeContext.onGetStoryDocumentation === 'function') {
          await runtimeContext.onGetStoryDocumentation({
            context: runtimeContext,
            input: args,
            foundStory: matchedStory,
            component: targetComponent,
            resultText,
          });
        }

        return {
          status: 200,
          body: {
            jsonrpc: '2.0',
            id,
            result: {
              content: [{ type: 'text', text: resultText }],
            },
          },
        };
      }

      return {
        status: 200,
        body: {
          jsonrpc: '2.0',
          id,
          error: {
            code: -32602,
            message: `Unknown tool "${String(toolName)}". Available tools: docs-list, docs-show, docs-show-story.`,
          },
        },
      };
    }

    return {
      status: 200,
      body: {
        jsonrpc: '2.0',
        id,
        error: {
          code: -32601,
          message: `Method not found: ${method}`,
        },
      },
    };
  }

  return async function handleMcpRequest(request, perRequestContext = {}) {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    if (request.method === 'DELETE') {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    if (request.method === 'GET') {
      const accept = request.headers.get('accept') ?? '';
      if (accept.includes('text/html')) {
        const htmlBody = `<!doctype html>
<html lang="en">
  <head><meta charset="utf-8"><title>${SERVER_NAME}</title></head>
  <body>
    <h1>${SERVER_NAME} (${SERVER_VERSION})</h1>
    <p>Send JSON-RPC 2.0 POST requests to <code>/mcp</code>.</p>
    <ul>
      ${TOOL_DEFINITIONS.map((tool) => `<li><code>${tool.name}</code>: ${tool.description}</li>`).join('\n      ')}
    </ul>
  </body>
</html>`;
        return new Response(htmlBody, {
          status: 200,
          headers: {
            'content-type': 'text/html; charset=utf-8',
            ...CORS_HEADERS,
          },
        });
      }
      return new Response(
        'Method Not Allowed: use POST /mcp for JSON-RPC 2.0 requests.',
        {
          status: 405,
          headers: {
            allow: 'POST, OPTIONS, DELETE',
            'content-type': 'text/plain; charset=utf-8',
            ...CORS_HEADERS,
          },
        }
      );
    }

    if (request.method !== 'POST') {
      return new Response('Method Not Allowed', {
        status: 405,
        headers: {
          allow: 'POST, OPTIONS, DELETE',
          ...CORS_HEADERS,
        },
      });
    }

    let parsedBody;
    try {
      const rawText = await request.text();
      parsedBody = JSON.parse(rawText);
    } catch {
      return jsonResponse(
        {
          jsonrpc: '2.0',
          id: null,
          error: {
            code: -32700,
            message: 'Parse error: request body is not valid JSON.',
          },
        },
        400
      );
    }

    const runtimeContext = {
      ...options,
      ...perRequestContext,
      request,
    };

    if (Array.isArray(parsedBody)) {
      if (parsedBody.length === 0) {
        return jsonResponse(
          {
            jsonrpc: '2.0',
            id: null,
            error: {
              code: -32600,
              message: 'Invalid Request: empty JSON-RPC batch.',
            },
          },
          400
        );
      }
      const batchResponses = [];
      for (const item of parsedBody) {
        const outcome = await dispatchRpcMessage(item, runtimeContext);
        if (outcome.body !== null) {
          batchResponses.push(outcome.body);
        }
      }
      if (batchResponses.length === 0) {
        return new Response(null, { status: 202, headers: CORS_HEADERS });
      }
      return jsonResponse(batchResponses, 200);
    }

    const outcome = await dispatchRpcMessage(parsedBody, runtimeContext);
    if (outcome.body === null) {
      return new Response(null, {
        status: outcome.status,
        headers: CORS_HEADERS,
      });
    }
    return jsonResponse(outcome.body, outcome.status);
  };
}

export { createSwcStorybookMcpHandler as createStorybookMcpHandler };
