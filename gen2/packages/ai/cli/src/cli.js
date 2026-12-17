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
import { parseArgs } from 'node:util';

import { failure, formatOutput } from './core/output.js';
import { createRegistry } from './core/registry.js';
import { startServer } from './mcp/server.js';

const flagName = (name) =>
  name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
const usage = (tool) =>
  `${tool.cliName}${(tool.cliArgs ?? []).map((arg) => ` ${arg.required ? '<' : '['}${arg.label ?? arg.name}${arg.variadic ? '..' : ''}${arg.required ? '>' : ']'}`).join('')}`;

function help(registry, tool) {
  if (!tool) {
    return `Spectrum Web Components 0.1.0\n\nUsage: spectrum-wc <command> [options]\n\nCommands:\n${registry.tools.map((item) => `  ${usage(item)}\n    ${item.description}`).join('\n')}\n  mcp\n    Start the MCP JSON-RPC stdio server.\n\nOptions:\n  --help, -h\n  --version, -v\n  --format markdown|json (default: markdown)\n\nRun spectrum-wc <command> --help for command options.\n`;
  }
  const positional = new Set((tool.cliArgs ?? []).map((arg) => arg.name));
  return `Usage: spectrum-wc ${usage(tool)} [options]\n\n${tool.description}\n\n${Object.entries(
    tool.inputSchema.properties
  )
    .filter(([name]) => !positional.has(name))
    .map(
      ([name, schema]) =>
        `  --${flagName(name)}${schema.type === 'boolean' ? '' : ` <${schema.enum?.join('|') ?? schema.type}>`}\n    ${schema.description}`
    )
    .join(
      '\n'
    )}\n${tool.stdin ? '  --stdin\n    Read the template from standard input.\n' : ''}  --format markdown|json\n  --help, -h\n`;
}

export async function runCli(args = process.argv.slice(2)) {
  const registry = createRegistry();
  if (!args.length || args[0] === '--help' || args[0] === '-h') {
    process.stdout.write(help(registry));
    return;
  }
  if (args[0] === '--version' || args[0] === '-v') {
    process.stdout.write('0.1.0\n');
    return;
  }
  if (args[0] === 'mcp') {
    if (args[1] === '--help' || args[1] === '-h') {
      process.stdout.write(
        'Usage: spectrum-wc mcp\n\nRun an MCP server over standard input/output.\n'
      );
    } else if (args.length > 1) {
      throw new Error('spectrum-wc mcp does not accept additional arguments.');
    } else {
      startServer();
    }
    return;
  }
  const tool = registry.tools.find((item) => item.cliName === args[0]);
  if (!tool) {
    throw new Error(`Unknown command: ${args[0]}. Run spectrum-wc --help.`);
  }
  const options = {
    help: { type: 'boolean', short: 'h' },
    format: { type: 'string', default: 'markdown' },
  };
  const positional = new Set((tool.cliArgs ?? []).map((arg) => arg.name));
  for (const [name, schema] of Object.entries(tool.inputSchema.properties)) {
    if (!positional.has(name)) {
      options[flagName(name)] = {
        type: schema.type === 'boolean' ? 'boolean' : 'string',
        ...(schema.type === 'array' ? { multiple: true } : {}),
      };
    }
  }
  if (tool.stdin) {
    options.stdin = { type: 'boolean' };
  }
  const parsed = parseArgs({
    args: args.slice(1),
    options,
    allowPositionals: true,
    strict: true,
  });
  if (parsed.values.help) {
    process.stdout.write(help(registry, tool));
    return;
  }
  const format = parsed.values.format;
  if (!['markdown', 'json'].includes(format)) {
    throw new Error('--format must be markdown or json.');
  }
  const input = {};
  for (const name of Object.keys(tool.inputSchema.properties)) {
    const value = parsed.values[flagName(name)];
    if (value !== undefined) {
      input[name] = value;
    }
  }
  let offset = 0;
  for (const arg of tool.cliArgs ?? []) {
    const value = arg.variadic
      ? parsed.positionals.slice(offset)
      : parsed.positionals[offset];
    if (value !== undefined && (!arg.variadic || value.length)) {
      input[arg.name] = value;
    }
    offset += arg.variadic ? parsed.positionals.length - offset : 1;
  }
  if (parsed.positionals.length > offset) {
    throw new Error('Too many positional arguments.');
  }
  if (parsed.values.stdin) {
    if (input.template !== undefined || input.paths?.length) {
      throw new Error(
        'Use either --stdin or positional template/paths, not both.'
      );
    }
    process.stdin.setEncoding('utf8');
    let source = '';
    for await (const chunk of process.stdin) {
      source += chunk;
      if (Buffer.byteLength(source) > 8 * 1024 * 1024) {
        throw new Error('Standard input exceeds 8 MiB.');
      }
    }
    input.template = source;
  }
  let output;
  try {
    output = await registry.callTool(tool.name, input);
  } catch (error) {
    output = failure(error.message);
  }
  process.stdout.write(`${formatOutput(output, format)}\n`);
  if (output.status === 'error') {
    process.exitCode = 1;
  }
}
