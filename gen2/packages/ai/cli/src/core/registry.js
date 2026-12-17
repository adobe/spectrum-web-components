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

import { createContext } from '../integrations.js';
import { createApi } from '../services/api.js';
import { createExamples } from '../services/examples.js';
import { createMigration } from '../services/migrate.js';
import { createProject } from '../services/project.js';
import { failure } from './output.js';

const text = (description, extra = {}) => ({
  type: 'string',
  description,
  ...extra,
});
const choice = (description, values, defaultValue) =>
  text(description, {
    enum: values,
    ...(defaultValue ? { default: defaultValue } : {}),
  });
const strings = (description) => ({
  type: 'array',
  description,
  items: { type: 'string', minLength: 1 },
  minItems: 1,
});
const object = (properties, required = []) => ({
  type: 'object',
  properties,
  required,
  additionalProperties: false,
});
const query = text('Filter by name or description.');
const cwd = text(
  'Project directory; defaults to the current working directory.'
);
const outputSchema = object(
  {
    status: choice('Execution status.', ['complete', 'error']),
    message: text('Human-readable execution summary.'),
    result: { type: 'object', description: 'Structured tool-specific result.' },
  },
  ['status', 'result']
);

export class InputError extends Error {
  constructor(message) {
    super(`Invalid input: ${message}`);
    this.code = -32602;
  }
}

function assertSchema(schema, value, location = 'arguments') {
  const type = Array.isArray(value)
    ? 'array'
    : value === null
      ? 'null'
      : typeof value;
  if (schema.type && type !== schema.type) {
    throw new InputError(`${location} must be ${schema.type}.`);
  }
  if (schema.enum && !schema.enum.includes(value)) {
    throw new InputError(
      `${location} must be one of ${schema.enum.join(', ')}.`
    );
  }
  if (schema.minLength && value.length < schema.minLength) {
    throw new InputError(`${location} must not be empty.`);
  }
  if (schema.type === 'array') {
    if (value.length < (schema.minItems ?? 0)) {
      throw new InputError(`${location} must not be empty.`);
    }
    value.forEach((item, index) =>
      assertSchema(schema.items, item, `${location}[${index}]`)
    );
  }
  if (schema.type === 'object') {
    for (const required of schema.required ?? []) {
      if (value[required] === undefined) {
        throw new InputError(`${location}.${required} is required.`);
      }
    }
    for (const [key, item] of Object.entries(value)) {
      if (!Object.hasOwn(schema.properties ?? {}, key)) {
        if (schema.additionalProperties === false) {
          throw new InputError(`Unexpected ${location}.${key}.`);
        }
      } else {
        assertSchema(schema.properties[key], item, `${location}.${key}`);
      }
    }
  }
}

export function defineTool(definition) {
  if (
    !/^[a-z][a-z0-9_]*$/.test(definition.name) ||
    !definition.cliName ||
    typeof definition.handler !== 'function'
  ) {
    throw new Error(
      'A tool requires a snake_case name, a CLI name, and a handler.'
    );
  }
  const write = ['project_setup', 'project_create'].includes(definition.name);
  return Object.freeze({
    outputSchema,
    ...definition,
    annotations: {
      readOnlyHint: !write,
      destructiveHint: false,
      idempotentHint: definition.name !== 'project_create',
      openWorldHint: false,
    },
  });
}

export function defineService({ name, tools }) {
  return Object.freeze({ name, tools: Object.freeze(tools.map(defineTool)) });
}

/** Compile one declarative policy into both human and agent-facing tool surfaces. */
export function createRegistry(options = {}) {
  const context = createContext(options);
  const api = createApi(context);
  const examples = createExamples(api, context);
  const project = createProject(context, options);
  const services = [
    defineService({
      name: 'api',
      tools: [
        {
          name: 'api_list',
          cliName: 'api.list',
          description: 'List Spectrum component APIs by generation.',
          inputSchema: object({
            gen: choice(
              'Component generation.',
              ['gen2', 'gen1', 'all'],
              'gen2'
            ),
          }),
          handler: api.list,
        },
        {
          name: 'api_search',
          cliName: 'api.search',
          description:
            'Search component names, descriptions, and API metadata.',
          inputSchema: object({ query }, ['query']),
          cliArgs: [{ name: 'query', required: true }],
          handler: api.search,
        },
        {
          name: 'api_get',
          cliName: 'api.get',
          description:
            'Get complete component API metadata, imports, slots, events, and styling hooks.',
          inputSchema: object(
            { names: strings('Component tags or unprefixed Gen 2 names.') },
            ['names']
          ),
          cliArgs: [{ name: 'names', variadic: true, required: true }],
          handler: api.get,
        },
        {
          name: 'api_tokens_list',
          cliName: 'api.tokens.list',
          description:
            'List and search Spectrum design tokens and public custom properties.',
          inputSchema: object({
            query,
            category: text(
              'Optional token category filter (e.g. color, spacing, typography, radius, elevation).'
            ),
          }),
          cliArgs: [{ name: 'query' }],
          uiResourceUri: 'ui://swc/tokens-explorer',
          handler: api.tokens,
        },
        {
          name: 'api_icons_list',
          cliName: 'api.icons.list',
          description: 'List and search available Spectrum workflow icons.',
          inputSchema: object({ query }),
          cliArgs: [{ name: 'query' }],
          uiResourceUri: 'ui://swc/icons-browser',
          handler: api.icons,
        },
        {
          name: 'api_imports_get',
          cliName: 'api.imports.get',
          description:
            'Resolve all Spectrum HTML/Lit/JSX tags to exact registering ESM imports.',
          inputSchema: object(
            { template: text('HTML, Lit, JSX, or a file path.') },
            ['template']
          ),
          cliArgs: [{ name: 'template', label: 'template-or-file' }],
          stdin: true,
          handler: api.imports,
        },
        {
          name: 'api_validate',
          cliName: 'api.validate',
          description:
            'Validate templates or files with SWC lint; report actionable errors.',
          inputSchema: object({
            paths: strings('Files, directories, or glob patterns.'),
            template: text('Source to validate instead of file paths.'),
            lang: choice('Source language.', [
              'html',
              'lit',
              'jsx',
              'css',
              'markdown',
              'json',
            ]),
            preset: choice(
              'Lint policy.',
              ['recommended', 'strict', 'migration'],
              'recommended'
            ),
            cwd,
          }),
          cliArgs: [{ name: 'paths', variadic: true }],
          stdin: true,
          handler: api.validate,
        },
      ],
    }),
    defineService({
      name: 'examples',
      tools: [
        {
          name: 'examples_list',
          cliName: 'examples.list',
          description: 'Find accessible Spectrum component examples.',
          inputSchema: object({ query }),
          cliArgs: [{ name: 'query' }],
          handler: examples.list,
        },
        {
          name: 'examples_get',
          cliName: 'examples.get',
          description:
            'Get an example with exact imports and an MCP Apps preview payload.',
          inputSchema: object({ id: text('Example identifier.') }, ['id']),
          cliArgs: [{ name: 'id', required: true }],
          uiResourceUri: 'ui://swc/example-preview',
          handler: examples.get,
        },
        {
          name: 'examples_render',
          cliName: 'examples.render',
          description:
            'Validate and prepare an inline Spectrum preview for an MCP Apps host.',
          inputSchema: object(
            {
              template: text('Spectrum HTML template.'),
              theme: choice('Preview color theme.', ['light', 'dark'], 'light'),
            },
            ['template']
          ),
          cliArgs: [{ name: 'template', required: true }],
          uiResourceUri: 'ui://swc/example-preview',
          handler: examples.render,
        },
      ],
    }),
    defineService({
      name: 'migrate',
      tools: [
        {
          name: 'migrate_component',
          cliName: 'migrate.component',
          description:
            'Get verified Gen 1 to Gen 2 tag, attribute, and custom-property migration guidance.',
          inputSchema: object(
            { tag: text('A Gen 1 or Gen 2 component tag.') },
            ['tag']
          ),
          cliArgs: [{ name: 'tag', label: 'sp-or-swc-tag', required: true }],
          handler: createMigration(context),
        },
      ],
    }),
    defineService({
      name: 'project',
      tools: [
        {
          name: 'project_setup',
          cliName: 'project.setup',
          description:
            'Plan or write merged MCP configs, VS Code custom data, and consumer skills without installing packages.',
          inputSchema: object({
            cwd,
            dryRun: {
              type: 'boolean',
              description: 'Return the setup plan without writing files.',
              default: false,
            },
          }),
          cliArgs: [{ name: 'cwd' }],
          handler: project.setup,
        },
        {
          name: 'project_validate',
          cliName: 'project.validate',
          description:
            'Doctor: check package, stylesheet, theme, MCP, skills, and generation coexistence.',
          inputSchema: object({ cwd }),
          cliArgs: [{ name: 'cwd' }],
          handler: project.validate,
        },
        {
          name: 'project_create',
          cliName: 'project.create',
          description:
            'Scaffold a clean Vite, Lit, or MCP Apps starter without overwriting existing files.',
          inputSchema: object(
            {
              template: choice('Starter template.', [
                'vite-ts',
                'lit',
                'mcp-app',
              ]),
              targetDir: text('Empty destination directory.', {
                default: 'swc-app',
              }),
            },
            ['template']
          ),
          cliArgs: [
            { name: 'template', required: true },
            { name: 'targetDir' },
          ],
          handler: project.create,
        },
      ],
    }),
  ];
  const tools = services.flatMap((service) => service.tools);
  const byName = new Map(tools.map((tool) => [tool.name, tool]));
  if (
    byName.size !== tools.length ||
    new Set(tools.map((tool) => tool.cliName)).size !== tools.length
  ) {
    throw new Error('Duplicate tool name.');
  }
  return {
    services,
    tools,
    context,
    getTool: (name) => byName.get(name),
    async callTool(name, input = {}) {
      const tool = byName.get(name);
      if (!tool) {
        throw new InputError(`Unknown tool: ${name}`);
      }
      assertSchema(tool.inputSchema, input);
      const defaults = Object.fromEntries(
        Object.entries(tool.inputSchema.properties)
          .filter(([, property]) => property.default !== undefined)
          .map(([key, property]) => [key, property.default])
      );
      try {
        const output = await tool.handler({ ...defaults, ...input });
        assertSchema(tool.outputSchema, output, 'output');
        return output;
      } catch (error) {
        return failure(error.message);
      }
    },
  };
}
