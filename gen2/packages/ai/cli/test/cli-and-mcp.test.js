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

import assert from 'node:assert/strict';
import { Buffer } from 'node:buffer';
import { spawn, spawnSync } from 'node:child_process';
import { once } from 'node:events';
import {
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  rm,
  rmdir,
  writeFile,
} from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { PassThrough } from 'node:stream';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const bin = path.join(root, 'bin/swc.js');
const scratch = path.join(root, 'test/.work');
const expectedTools = [
  'api_list',
  'api_search',
  'api_get',
  'api_tokens_list',
  'api_icons_list',
  'api_imports_get',
  'api_validate',
  'examples_list',
  'examples_get',
  'examples_render',
  'migrate_component',
  'project_setup',
  'project_validate',
  'project_create',
];

async function fixture(t) {
  await mkdir(scratch, { recursive: true });
  const cwd = await mkdtemp(path.join(scratch, 'project-'));
  t.after(async () => {
    await rm(cwd, { recursive: true, force: true });
    await rmdir(scratch).catch(() => {});
  });
  return cwd;
}

async function registry(options = {}) {
  const { createRegistry } = await import('../src/core/registry.js');
  const { formatOutput } = await import('../src/core/output.js');
  const service = createRegistry(options);
  const call = service.callTool;
  service.callTool = async (...args) => {
    const output = await call(...args);
    assert.equal(
      JSON.parse(formatOutput(output, 'json')).status,
      output.status
    );
    assert.equal(typeof formatOutput(output, 'markdown'), 'string');
    return output;
  };
  return service;
}

test('one declarative registry exposes all fourteen CLI and MCP tools', async () => {
  const service = await registry();
  assert.deepEqual(
    service.tools.map((tool) => tool.name).sort(),
    expectedTools.sort()
  );
  for (const tool of service.tools) {
    assert.ok(tool.cliName.includes('.'));
    assert.equal(tool.inputSchema.type, 'object');
    assert.equal(tool.outputSchema.type, 'object');
    assert.equal(typeof tool.handler, 'function');
  }
});

test('metadata tools list, search and retrieve real API in both output formats', async () => {
  const service = await registry();
  const cases = [
    ['api_list', { gen: 'gen2' }, 'swc-button'],
    ['api_search', { query: 'button' }, 'swc-button'],
    ['api_get', { names: ['swc-button', 'swc-badge'] }, 'swc-badge'],
    ['api_tokens_list', { query: 'button' }, 'swc-'],
    ['api_icons_list', {}, 'icons'],
    ['examples_list', {}, 'button'],
    ['examples_get', { id: 'button' }, 'swc-button'],
  ];
  const { formatOutput } = await import('../src/core/output.js');
  for (const [name, input, expected] of cases) {
    const output = await service.callTool(name, input);
    assert.equal(output.status, 'complete', JSON.stringify(output));
    assert.ok(JSON.parse(formatOutput(output, 'json')).result);
    assert.ok(formatOutput(output, 'markdown').includes(expected), name);
  }
  assert.equal(
    (await service.callTool('api_get', { names: ['swc-does-not-exist'] }))
      .status,
    'error'
  );
  const gen1 = await service.callTool('api_list', { gen: 'gen1' });
  assert.ok(JSON.stringify(gen1).includes('sp-button'));
});

test('imports are exact, deduplicated and include gen1 and shared subcomponents', async () => {
  const service = await registry();
  const output = await service.callTool('api_imports_get', {
    template:
      '<swc-button>Save</swc-button><swc-badge>New</swc-badge><swc-button/><sp-button/><swc-accordion-item/>',
  });
  assert.equal(output.status, 'complete');
  assert.deepEqual(output.result.imports, [
    "import '@adobe/spectrum-wc/components/button/swc-button.js';",
    "import '@adobe/spectrum-wc/components/badge/swc-badge.js';",
    "import '@spectrum-web-components/button/sp-button.js';",
    "import '@adobe/spectrum-wc/components/accordion/swc-accordion-item.js';",
    "import '@adobe/spectrum-wc/swc.css';",
  ]);
  assert.equal(
    (await service.callTool('api_imports_get', { template: '<swc-unknown/>' }))
      .status,
    'error'
  );
});

test('validation catches invalid markup and accepts valid markup using standalone fallback', async () => {
  const service = await registry({ optionalImport: async () => null });
  const valid = await service.callTool('api_validate', {
    template: '<swc-button>Save</swc-button>',
    lang: 'html',
  });
  assert.equal(valid.status, 'complete');
  const invalid = await service.callTool('api_validate', {
    template: '<swc-nonesuch></swc-nonesuch>',
    preset: 'strict',
  });
  assert.equal(invalid.status, 'error');
  assert.ok(invalid.result.diagnostics.length);
  assert.equal(
    (await service.callTool('api_validate', { template: '<swc-button>' }))
      .status,
    'error'
  );
});

test('lint sibling exports are used when present', async () => {
  let called = false;
  const service = await registry({
    optionalImport: async (specifier) =>
      specifier.includes('lint/')
        ? {
            validateTemplate: async () => {
              called = true;
              return {
                diagnostics: [
                  { severity: 'error', message: 'Sibling lint diagnostic' },
                ],
                errorCount: 1,
              };
            },
          }
        : null,
  });

  const result = await service.callTool('api_validate', {
    template: '<swc-button/>',
  });
  assert.equal(called, true);
  assert.equal(result.status, 'error');
  assert.match(JSON.stringify(result), /Sibling lint diagnostic/);
});

test('metadata siblings supply canonical registering paths, examples and search', async () => {
  let searched = false;
  const component = {
    tagName: 'swc-sibling-item',
    registerImport: '@adobe/spectrum-wc/components/sibling/swc-sibling-item.js',
    generation: 'gen2',
  };
  const metadata = {
    components: [component],
    examples: [
      {
        id: 'sibling-example',
        html: '<swc-sibling-item/>',
        summary: 'Sibling example',
      },
    ],
  };
  const service = await registry({
    optionalImport: async (specifier) =>
      specifier.includes('metadata/')
        ? {
            loadMetadata: async () => metadata,
            createMetadataService: () => ({
              searchComponents() {
                searched = true;
                return [component];
              },
              listExamples: () => metadata.examples,
              getExample: (id) =>
                metadata.examples.find((example) => example.id === id),
            }),
          }
        : null,
  });
  const imports = await service.callTool('api_imports_get', {
    template: '<swc-sibling-item/>',
  });
  assert.ok(
    imports.result.imports.includes(
      "import '@adobe/spectrum-wc/components/sibling/swc-sibling-item.js';"
    )
  );
  await service.callTool('api_search', { query: 'sibling' });
  assert.equal(searched, true);
  assert.match(
    JSON.stringify(await service.callTool('examples_list', {})),
    /sibling-example/
  );
  assert.equal(
    (await service.callTool('examples_get', { id: 'sibling-example' })).status,
    'complete'
  );
});

test('an installed but unbuilt metadata sibling falls back to the CEM', async () => {
  const service = await registry({
    optionalImport: async (specifier) =>
      specifier.includes('metadata/')
        ? {
            loadMetadata: async () => {
              throw Object.assign(new Error('not built'), { code: 'ENOENT' });
            },
          }
        : null,
  });
  const result = await service.callTool('api_get', { names: ['swc-button'] });
  assert.equal(result.status, 'complete', JSON.stringify(result));
});

test('fallback imports cover workflow icon registering modules', async () => {
  const service = await registry({ optionalImport: async () => null });
  const result = await service.callTool('api_imports_get', {
    template: '<swc-button><swc-icon-add slot="icon"/></swc-button>',
  });
  assert.equal(result.status, 'complete', JSON.stringify(result));
  assert.ok(
    result.result.imports.includes(
      "import '@adobe/spectrum-wc-icons/swc-icon-add.js';"
    )
  );
});
test('examples render validates and prepares a themed UI resource payload', async () => {
  const service = await registry();
  const output = await service.callTool('examples_render', {
    template: '<swc-button>Save</swc-button>',
    theme: 'dark',
  });
  assert.equal(output.status, 'complete');
  assert.equal(output.result.resourceUri, 'ui://swc/example-preview');
  assert.equal(output.result.theme, 'dark');
  assert.ok(
    output.result.imports.includes("import '@adobe/spectrum-wc/swc.css';")
  );
  assert.equal(
    (await service.callTool('examples_render', { template: '<swc-not-real/>' }))
      .status,
    'error'
  );
});

test('migration accepts either generation and reports verified button renames', async () => {
  const service = await registry();
  for (const tag of ['sp-button', 'swc-button']) {
    const result = await service.callTool('migrate_component', { tag });
    assert.equal(result.status, 'complete');
    assert.equal(result.result.to, 'swc-button');
    assert.match(JSON.stringify(result.result), /treatment/);
    assert.match(JSON.stringify(result.result), /fill-style/);
    assert.match(JSON.stringify(result.result), /--mod-button/);
    assert.match(JSON.stringify(result.result), /--swc-button/);
    assert.match(result.result.guidance, /native/);
  }
  assert.equal(
    (await service.callTool('migrate_component', { tag: 'sp-made-up' })).status,
    'error'
  );
});

test('project setup dry run writes nothing and real setup merges user configs idempotently', async (t) => {
  const cwd = await fixture(t);
  await writeFile(path.join(cwd, 'yarn.lock'), '');
  const service = await registry();
  const dryRun = await service.callTool('project_setup', { cwd, dryRun: true });
  assert.equal(dryRun.status, 'complete');
  assert.equal(dryRun.result.packageManager, 'yarn');
  assert.ok(dryRun.result.files.some((file) => file.path === '.mcp.json'));
  assert.deepEqual(await readdir(cwd), ['yarn.lock']);
  await writeFile(
    path.join(cwd, '.mcp.json'),
    '{"mcpServers":{"other":{"command":"other"}}}'
  );
  const written = await service.callTool('project_setup', { cwd });
  assert.equal(written.status, 'complete', JSON.stringify(written));
  const config = JSON.parse(
    await readFile(path.join(cwd, '.mcp.json'), 'utf8')
  );
  assert.equal(config.mcpServers.other.command, 'other');
  assert.deepEqual(config.mcpServers.swc.args.slice(-1), ['mcp']);
  assert.match(
    await readFile(path.join(cwd, '.codex/config.toml'), 'utf8'),
    /\[mcp_servers.swc\]/
  );
  for (const dir of [
    '.agents/skills/spectrum-wc',
    '.claude/skills/spectrum-wc',
  ]) {
    assert.match(
      await readFile(path.join(cwd, dir, 'SKILL.md'), 'utf8'),
      /Spectrum/
    );
  }
  const before = await readFile(path.join(cwd, '.codex/config.toml'), 'utf8');
  assert.equal(
    (await service.callTool('project_setup', { cwd })).status,
    'complete'
  );
  assert.equal(
    await readFile(path.join(cwd, '.codex/config.toml'), 'utf8'),
    before
  );
});

test('project doctor identifies missing setup and verifies a wired project', async (t) => {
  const cwd = await fixture(t);
  const service = await registry();
  const empty = await service.callTool('project_validate', { cwd });
  assert.equal(empty.status, 'error');
  assert.ok(
    empty.result.checks.some((check) => check.id === 'package' && !check.pass)
  );
  await service.callTool('project_setup', { cwd });
  await writeFile(
    path.join(cwd, 'package.json'),
    JSON.stringify({ dependencies: { '@adobe/spectrum-wc': '*' } })
  );
  await writeFile(
    path.join(cwd, 'main.ts'),
    "import '@adobe/spectrum-wc/swc.css';"
  );
  await writeFile(
    path.join(cwd, 'index.html'),
    '<html class="swc-theme swc-theme--light"><swc-button>Save</swc-button></html>'
  );
  const ready = await service.callTool('project_validate', { cwd });
  assert.equal(ready.status, 'complete', JSON.stringify(ready));
});

test('project create scaffolds each template and refuses to overwrite a target', async (t) => {
  const cwd = await fixture(t);
  const service = await registry();
  for (const template of ['vite-ts', 'lit', 'mcp-app']) {
    const targetDir = path.join(cwd, template);
    const output = await service.callTool('project_create', {
      template,
      targetDir,
    });
    assert.equal(output.status, 'complete', JSON.stringify(output));
    assert.ok(
      JSON.parse(await readFile(path.join(targetDir, 'package.json')))
        .dependencies['@adobe/spectrum-wc']
    );
    assert.match(
      await readFile(path.join(targetDir, 'index.html'), 'utf8'),
      /swc-theme/
    );
    assert.ok(
      JSON.parse(await readFile(path.join(targetDir, '.mcp.json'))).mcpServers
        .swc
    );
    assert.equal(
      (await service.callTool('project_validate', { cwd: targetDir })).status,
      'complete'
    );
    assert.equal(
      (await service.callTool('project_create', { template, targetDir }))
        .status,
      'error'
    );
  }
});

test('registry validates inputs before handlers run', async () => {
  const service = await registry();
  for (const args of [
    { names: 'swc-button' },
    { names: [] },
    { names: ['swc-button'], surprise: true },
  ]) {
    await assert.rejects(
      () => service.callTool('api_get', args),
      /Invalid input/
    );
  }
  await assert.rejects(
    () => service.callTool('api_list', { gen: 'gen3' }),
    /Invalid input/
  );
});

test('setup preserves malformed configs and refuses symbolic-link writes', async (t) => {
  const { symlink } = await import('node:fs/promises');
  const cwd = await fixture(t);
  const outside = await fixture(t);
  const service = await registry();
  await writeFile(path.join(cwd, '.mcp.json'), '{not json');
  assert.equal(
    (await service.callTool('project_setup', { cwd })).status,
    'error'
  );
  assert.equal(
    await readFile(path.join(cwd, '.mcp.json'), 'utf8'),
    '{not json'
  );
  await rm(path.join(cwd, '.mcp.json'));
  await symlink(outside, path.join(cwd, '.cursor'));
  assert.equal(
    (await service.callTool('project_setup', { cwd })).status,
    'error'
  );
  assert.deepEqual(await readdir(outside), []);
});

test('CLI exposes help/version, JSON, markdown, file and stdin inputs, and error exits', async (t) => {
  const cwd = await fixture(t);
  const run = (args, input) =>
    spawnSync(process.execPath, [bin, ...args], { encoding: 'utf8', input });
  const help = run(['--help']);
  assert.equal(help.status, 0, help.stderr);
  for (const tool of (await registry()).tools) {
    assert.ok(help.stdout.includes(tool.cliName), tool.cliName);
  }
  assert.match(run(['--version']).stdout, /0\.1\.0/);
  const api = run(['api.get', 'swc-button', 'swc-badge', '--format', 'json']);
  assert.equal(api.status, 0, api.stderr);
  assert.equal(JSON.parse(api.stdout).status, 'complete');
  assert.match(run(['api.get', 'swc-button']).stdout, /swc-button/);
  const file = path.join(cwd, 'button.html');
  await writeFile(file, '<swc-button>Save</swc-button>');
  assert.match(
    run(['api.imports.get', file]).stdout,
    /components\/button\/swc-button\.js/
  );
  assert.match(
    run(['api.imports.get', '--stdin'], '<swc-badge>New</swc-badge>').stdout,
    /components\/badge/
  );
  assert.equal(
    run(['api.validate', '--stdin', '--format', 'json'], '<swc-not-real/>')
      .status,
    1
  );
  assert.equal(run(['api.validate', file, '--format', 'json']).status, 0);
  assert.equal(run(['api.get']).status, 1);
  assert.equal(run(['no-such-command']).status, 1);
});

function mcpClient(t, framed = false) {
  const child = spawn(process.execPath, [bin, 'mcp'], {
    stdio: ['pipe', 'pipe', 'pipe'],
  });
  let buffer = Buffer.alloc(0);
  let nextId = 0;
  let stderr = '';
  const pending = new Map();
  child.stderr.on('data', (chunk) => {
    stderr += chunk;
  });
  child.stdout.on('data', (chunk) => {
    buffer = Buffer.concat([buffer, chunk]);
    while (buffer.length) {
      let body;
      if (
        buffer
          .subarray(0, 15)
          .toString()
          .toLowerCase()
          .startsWith('content-length:')
      ) {
        const end = buffer.indexOf('\r\n\r\n');
        if (end < 0) {
          return;
        }
        const length = Number(
          /content-length:\s*(\d+)/i.exec(buffer.subarray(0, end).toString())[1]
        );
        if (buffer.length < end + 4 + length) {
          return;
        }
        body = buffer.subarray(end + 4, end + 4 + length).toString();
        buffer = buffer.subarray(end + 4 + length);
      } else {
        const end = buffer.indexOf('\n');
        if (end < 0) {
          return;
        }
        body = buffer.subarray(0, end).toString();
        buffer = buffer.subarray(end + 1);
      }
      if (!body.trim()) {
        continue;
      }
      let response;
      try {
        response = JSON.parse(body);
      } catch {
        assert.fail(`Non-protocol stdout: ${body}`);
      }
      assert.equal(response.jsonrpc, '2.0');
      pending.get(response.id)?.(response);
      pending.delete(response.id);
    }
  });
  t.after(async () => {
    child.stdin.end();
    if (child.exitCode === null) {
      await Promise.race([
        once(child, 'exit'),
        new Promise((resolve) => setTimeout(resolve, 1000).unref()),
      ]);
    }
    if (child.exitCode === null) {
      child.kill();
    }
    assert.equal(stderr, '');
  });
  const send = (message) => {
    const body = JSON.stringify(message);
    child.stdin.write(
      framed
        ? `Content-Length: ${Buffer.byteLength(body)}\r\n\r\n${body}`
        : `${body}\n`
    );
  };
  return {
    notify(method) {
      send({ jsonrpc: '2.0', method });
    },
    request(method, params = {}) {
      const id = ++nextId;
      return new Promise((resolve, reject) => {
        const timer = setTimeout(() => {
          pending.delete(id);
          reject(new Error(`MCP timeout: ${method}; ${stderr}`));
        }, 5000);
        pending.set(id, (response) => {
          clearTimeout(timer);
          resolve(response);
        });
        send({ jsonrpc: '2.0', id, method, params });
      });
    },
  };
}

for (const framed of [false, true]) {
  test(`real MCP stdio supports ${framed ? 'Content-Length frames' : 'NDJSON'} end to end`, async (t) => {
    const client = mcpClient(t, framed);
    const initialized = await client.request('initialize', {
      protocolVersion: '2025-06-18',
      capabilities: {},
      clientInfo: { name: 'test', version: '1' },
    });
    assert.equal(initialized.result.protocolVersion, '2025-06-18');
    for (const capability of ['tools', 'prompts', 'resources']) {
      assert.ok(initialized.result.capabilities[capability]);
    }
    assert.ok(
      initialized.result.capabilities.experimental['io.modelcontextprotocol/ui']
    );
    client.notify('notifications/initialized');
    assert.deepEqual((await client.request('ping')).result, {});
    const tools = (await client.request('tools/list')).result.tools;
    assert.equal(tools.length, 14);
    for (const name of [
      'examples_get',
      'examples_render',
      'api_tokens_list',
      'api_icons_list',
    ]) {
      assert.ok(tools.find((tool) => tool.name === name)._meta.ui.resourceUri);
    }

    for (const [name, args] of [
      ['api_get', { names: ['swc-button'] }],
      [
        'api_imports_get',
        {
          template: '<swc-button>Héllo</swc-button><swc-badge>New</swc-badge>',
        },
      ],
      ['api_validate', { template: '<swc-button>Save</swc-button>' }],
    ]) {
      const response = await client.request('tools/call', {
        name,
        arguments: args,
      });
      assert.equal(response.result.isError, false, JSON.stringify(response));
      assert.equal(response.result.structuredContent.status, 'complete');
      assert.equal(response.result.content[0].type, 'text');
    }
    const invalid = await client.request('tools/call', {
      name: 'api_validate',
      arguments: { template: '<swc-unknown/>' },
    });
    assert.equal(invalid.result.isError, true);
    assert.equal(
      (
        await client.request('tools/call', {
          name: 'api_get',
          arguments: { names: 'bad' },
        })
      ).error.code,
      -32602
    );
    assert.equal((await client.request('missing/method')).error.code, -32601);
    const prompts = (await client.request('prompts/list')).result.prompts;
    assert.deepEqual(
      prompts.map((prompt) => prompt.name),
      ['swc-artifact', 'swc-doctor', 'swc-create', 'swc-migrate']
    );
    assert.match(
      (await client.request('prompts/get', { name: 'swc-artifact' })).result
        .messages[0].content.text,
      /Spectrum/
    );
    const resources = (await client.request('resources/list')).result.resources;
    assert.equal(resources.length, 3);
    for (const resource of resources) {
      const read = await client.request('resources/read', {
        uri: resource.uri,
      });
      assert.equal(
        read.result.contents[0].mimeType,
        'text/html;profile=mcp-app'
      );
      assert.match(read.result.contents[0].text, /<!doctype html>/i);
    }
    assert.ok(
      (await client.request('resources/read', { uri: 'file:///etc/passwd' }))
        .error
    );
  });
}

test('fallback MCP App previews tool-result HTML in a non-executing sandbox', async () => {
  const { runInNewContext } = await import('node:vm');
  const { createContext, renderAppResource } =
    await import('../src/integrations.js');
  const html = await renderAppResource(
    createContext({ optionalImport: async () => null }),
    'ui://swc/example-preview'
  );
  assert.match(html, /<iframe[^>]+sandbox=""/);
  const frame = {};
  const result = {};
  const messages = [];
  const parent = { postMessage: (message) => messages.push(message) };
  let listener;
  const script = /<script type="module">([\s\S]*?)<\/script>/.exec(html)[1];
  runInNewContext(script, {
    parent,
    addEventListener: (_, callback) => {
      listener = callback;
    },
    document: { getElementById: (id) => (id === 'preview' ? frame : result) },
  });
  assert.equal(messages[0].method, 'ui/initialize');
  listener({
    source: parent,
    data: {
      jsonrpc: '2.0',
      method: 'ui/notifications/tool-result',
      params: {
        structuredContent: {
          status: 'complete',
          result: { template: '<swc-button>Save</swc-button>', theme: 'dark' },
        },
      },
    },
  });
  assert.match(frame.srcdoc, /<swc-button>Save<\/swc-button>/);
  assert.match(frame.srcdoc, /default-src 'none'/);
});

test('Markdown migration output presents rename mappings as a table', async () => {
  const { formatOutput } = await import('../src/core/output.js');
  const output = await (
    await registry()
  ).callTool('migrate_component', { tag: 'sp-button' });
  const markdown = formatOutput(output);
  assert.match(markdown, /\| from \| to \|/);
  assert.match(markdown, /\| treatment \| fill-style \|/);
  assert.match(
    markdown,
    /\| --mod-button-font-size \| --swc-button-font-size \|/
  );
});

test('registry manifest invokes the package binary once, followed by mcp', async () => {
  const manifest = JSON.parse(
    await readFile(path.join(root, 'server.json'), 'utf8')
  );
  const pkg = JSON.parse(
    await readFile(path.join(root, 'package.json'), 'utf8')
  );
  assert.equal(manifest.name, 'io.github.adobe/spectrum-web-components');
  assert.equal(manifest.packages[0].identifier, pkg.name);
  assert.deepEqual(
    manifest.packages[0].packageArguments.map((arg) => arg.value),
    ['mcp']
  );
  assert.equal(pkg.bin.swc, './bin/swc.js');
});

test('metadata migrations supply component-specific renames without inventing mappings', async () => {
  const service = await registry({
    optionalImport: async (specifier) =>
      specifier.includes('metadata/')
        ? {
            loadMetadata: async () => ({
              components: [
                {
                  tagName: 'swc-sibling-item',
                  registerImport:
                    '@adobe/spectrum-wc/components/sibling/swc-sibling-item.js',
                },
              ],
              migrations: [
                {
                  swcTag: 'swc-sibling-item',
                  spTag: 'sp-sibling-item',
                  attributeChanges: [{ from: 'old-name', to: 'new-name' }],
                  cssVarMappings: [
                    {
                      from: '--mod-sibling-color',
                      to: '--swc-sibling-content-color',
                    },
                  ],
                  markdown: 'Verified sibling migration guidance.',
                },
              ],
            }),
          }
        : null,
  });
  const result = await service.callTool('migrate_component', {
    tag: 'sp-sibling-item',
  });
  assert.equal(result.status, 'complete');
  assert.match(JSON.stringify(result.result.attributeRenames), /new-name/);
  assert.match(
    JSON.stringify(result.result.cssRenames),
    /--swc-sibling-content-color/
  );
  assert.match(result.result.guidance, /Verified sibling/);
});

test('doctor requires the base theme class and catches legacy overrides on Gen 2', async (t) => {
  const cwd = await fixture(t);
  const service = await registry();
  await service.callTool('project_setup', { cwd });
  await writeFile(
    path.join(cwd, 'package.json'),
    '{"dependencies":{"@adobe/spectrum-wc":"*"}}'
  );
  await writeFile(
    path.join(cwd, 'main.ts'),
    "import '@adobe/spectrum-wc/swc.css';"
  );
  await writeFile(
    path.join(cwd, 'index.html'),
    '<html class="swc-theme--light"><swc-button>Save</swc-button></html>'
  );
  let output = await service.callTool('project_validate', { cwd });
  assert.equal(
    output.result.checks.find((check) => check.id === 'theme').pass,
    false
  );
  await writeFile(
    path.join(cwd, 'index.html'),
    '<html class="swc-theme swc-theme--light"><swc-button>Save</swc-button></html><style>swc-button { --mod-button-height: 48px; }</style>'
  );
  output = await service.callTool('project_validate', { cwd });
  assert.equal(
    output.result.checks.find((check) => check.id === 'legacy-css').pass,
    false
  );
  assert.match(
    await readFile(
      path.join(cwd, '.agents/skills/migrate-swc-gen1-to-gen2/SKILL.md'),
      'utf8'
    ),
    /Spectrum/
  );
});

test('MCP rejects malformed parameters and never executes a request sent as a notification', async () => {
  const { createDispatcher } = await import('../src/mcp/server.js');
  let calls = 0;
  const dispatch = createDispatcher({
    getTool: () => ({}),
    callTool: async () => {
      calls++;
      return { status: 'complete', result: {} };
    },
  });
  await dispatch({
    jsonrpc: '2.0',
    id: 1,
    method: 'initialize',
    params: {
      protocolVersion: '2025-06-18',
      capabilities: {},
      clientInfo: { name: 'test', version: '1' },
    },
  });
  assert.equal(
    await dispatch({
      jsonrpc: '2.0',
      method: 'tools/call',
      params: { name: 'project_setup' },
    }),
    null
  );
  assert.equal(calls, 0);
  const invalid = await dispatch({
    jsonrpc: '2.0',
    id: 2,
    method: 'prompts/get',
    params: { name: 7 },
  });
  assert.equal(invalid.error.code, -32602);
  assert.equal(
    (await dispatch({ jsonrpc: '2.0', id: 3, method: 'ping', params: null }))
      .error.code,
    -32602
  );
});

test('MCP parses fragmented byte frames, pipelined requests, and malformed JSON without stdout noise', async () => {
  const { startServer } = await import('../src/mcp/server.js');
  const input = new PassThrough();
  const output = new PassThrough();
  const chunks = [];
  output.on('data', (chunk) => chunks.push(chunk));
  const server = startServer({ input, output });
  const body = JSON.stringify({
    jsonrpc: '2.0',
    id: 1,
    method: 'initialize',
    params: {
      protocolVersion: '2025-06-18',
      clientInfo: { name: 'byte-é', version: '1' },
      capabilities: {},
    },
  });
  const bytes = Buffer.from(
    `Content-Length: ${Buffer.byteLength(body)}\r\n\r\n${body}`
  );
  for (const byte of bytes) {
    input.write(Buffer.from([byte]));
  }
  input.write('{broken json}\n');
  input.write(
    '{"jsonrpc":"2.0","id":2,"method":"ping"}\n{"jsonrpc":"2.0","id":3,"method":"ping"}\n'
  );
  input.end();
  await once(input, 'end');
  await server.finished();
  const all = Buffer.concat(chunks).toString();
  assert.match(all, /"id":1,"result"/);
  assert.match(all, /"code":-32700/);
  assert.match(all, /"id":2,"result":\{\}/);
  assert.match(all, /"id":3,"result":\{\}/);
});
