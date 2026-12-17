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

import {
  lstat,
  mkdir,
  readdir,
  readFile,
  realpath,
  writeFile,
} from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';

import { complete, failure } from '../core/output.js';
import { AI_ROOT, readOptional } from '../integrations.js';

const ignored = new Set([
  'node_modules',
  '.git',
  '.agents',
  '.claude',
  '.cursor',
  '.codex',
  '.vscode',
  'dist',
  'build',
  'coverage',
]);
const sourceExtension = /\.(?:html|[cm]?js|jsx|tsx?|css|vue|svelte)$/;

export async function sourceFiles(root) {
  const files = [];
  async function visit(directory) {
    for (const entry of await readdir(directory, { withFileTypes: true })) {
      if (entry.isSymbolicLink() || ignored.has(entry.name)) {
        continue;
      }
      const file = path.join(directory, entry.name);
      if (entry.isDirectory()) {
        await visit(file);
      } else if (sourceExtension.test(entry.name)) {
        files.push(file);
      }
      if (files.length > 3000) {
        throw new Error(
          'More than 3000 source files; select a smaller project directory.'
        );
      }
    }
  }
  await visit(root);
  return files;
}

async function jsonConfig(file) {
  const text = await readOptional(file);
  const value = text === null ? {} : JSON.parse(text);
  if (!value || Array.isArray(value) || typeof value !== 'object') {
    throw new Error(`Expected a JSON object in ${file}.`);
  }
  return value;
}

function json(value) {
  return `${JSON.stringify(value, null, 2)}\n`;
}

async function manager(cwd) {
  if ((await readOptional(path.join(cwd, 'pnpm-lock.yaml'))) !== null) {
    return 'pnpm';
  }
  if ((await readOptional(path.join(cwd, 'yarn.lock'))) !== null) {
    return 'yarn';
  }
  const manifest = await jsonConfig(path.join(cwd, 'package.json'));
  const configured = manifest.packageManager?.split('@')[0];
  return ['npm', 'pnpm', 'yarn'].includes(configured) ? configured : 'npm';
}

function serverConfig(packageManager) {
  if (packageManager === 'yarn') {
    return { command: 'yarn', args: ['dlx', '@adobe/spectrum-wc-cli', 'mcp'] };
  }
  if (packageManager === 'pnpm') {
    return { command: 'pnpm', args: ['dlx', '@adobe/spectrum-wc-cli', 'mcp'] };
  }
  return {
    command: 'npx',
    args: [
      '--yes',
      '--package',
      '@adobe/spectrum-wc-cli',
      'spectrum-wc',
      'mcp',
    ],
  };
}

async function canonicalPath(target) {
  try {
    return await realpath(target);
  } catch (error) {
    if (error.code !== 'ENOENT') {
      throw error;
    }
    return path.join(
      await canonicalPath(path.dirname(target)),
      path.basename(target)
    );
  }
}

async function safePath(root, relative) {
  const resolved = path.resolve(root, relative);
  if (!resolved.startsWith(`${root}${path.sep}`)) {
    throw new Error(`Path escapes project: ${relative}`);
  }
  for (
    let cursor = resolved;
    cursor !== path.dirname(root);
    cursor = path.dirname(cursor)
  ) {
    const info = await lstat(cursor).catch((error) => {
      if (error.code !== 'ENOENT') {
        throw error;
      }
    });
    if (info?.isSymbolicLink()) {
      throw new Error(`Refusing to overwrite a symbolic link: ${cursor}`);
    }
    if (cursor === root) {
      break;
    }
  }
  return resolved;
}

async function skillFiles(source, relative = '') {
  const entries = await readdir(path.join(source, relative), {
    withFileTypes: true,
  }).catch((error) => {
    if (error.code === 'ENOENT') {
      return [];
    }
    throw error;
  });
  const files = [];
  for (const entry of entries) {
    const name = path.join(relative, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await skillFiles(source, name)));
    } else if (entry.isFile()) {
      files.push({
        path: name,
        content: await readFile(path.join(source, name), 'utf8'),
      });
    }
  }
  return files;
}

function upsertCodex(text, server) {
  const section = `[mcp_servers.swc]\ncommand = ${JSON.stringify(server.command)}\nargs = ${JSON.stringify(server.args)}\n`;
  const lines = text.split('\n');
  const start = lines.findIndex((line) =>
    /^\s*\[mcp_servers\.(?:swc|"swc"|'swc')\]\s*(?:#.*)?$/.test(line)
  );
  if (start < 0) {
    return `${text.trimEnd()}${text.trim() ? '\n\n' : ''}${section}`;
  }
  let end = start + 1;
  while (end < lines.length && !/^\s*\[/.test(lines[end])) {
    end++;
  }
  return (
    [...lines.slice(0, start), section.trimEnd(), ...lines.slice(end)]
      .join('\n')
      .trimEnd() + '\n'
  );
}

export function createProject(context, options = {}) {
  const allowedRoots =
    options.allowedRoots ??
    (process.env.SWC_MCP_ALLOWED_ROOTS
      ? process.env.SWC_MCP_ALLOWED_ROOTS.split(path.delimiter)
      : options.mcp
        ? [process.cwd()]
        : undefined);

  async function assertAllowedRoot(target) {
    if (allowedRoots === undefined) {
      return;
    }
    const canonicalTarget = await canonicalPath(target);
    for (const root of allowedRoots) {
      const relative = path.relative(
        await canonicalPath(path.resolve(root)),
        canonicalTarget
      );
      if (
        relative !== '..' &&
        !relative.startsWith(`..${path.sep}`) &&
        !path.isAbsolute(relative)
      ) {
        return;
      }
    }
    throw new Error(`Path is outside allowed workspace roots: ${target}`);
  }

  async function setup({ cwd = process.cwd(), dryRun = false }) {
    cwd = path.resolve(cwd);
    await assertAllowedRoot(cwd);
    const packageManager = await manager(cwd);
    const server = serverConfig(packageManager);
    const files = [];
    const add = async (relative, content) => {
      await safePath(cwd, relative);
      files.push({ path: relative, content });
    };
    for (const relative of ['.mcp.json', '.cursor/mcp.json']) {
      await safePath(cwd, relative);
      const config = await jsonConfig(path.join(cwd, relative));
      await add(
        relative,
        json({ ...config, mcpServers: { ...config.mcpServers, swc: server } })
      );
    }
    await safePath(cwd, '.codex/config.toml');
    await add(
      '.codex/config.toml',
      upsertCodex(
        (await readOptional(path.join(cwd, '.codex/config.toml'))) ?? '',
        server
      )
    );
    await safePath(cwd, '.vscode/settings.json');
    const settings = await jsonConfig(path.join(cwd, '.vscode/settings.json'));
    const previous = settings['html.customData'] ?? [];
    if (!Array.isArray(previous)) {
      throw new Error(
        'html.customData must be an array; existing settings were not changed.'
      );
    }
    await add(
      '.vscode/settings.json',
      json({
        ...settings,
        'html.customData': [
          ...new Set([...previous, './.vscode/swc-custom-data.json']),
        ],
      })
    );
    const { components } = await context.catalog();
    await add(
      '.vscode/swc-custom-data.json',
      json({
        version: 1.1,
        tags: components
          .filter((component) => component.gen === 'gen2')
          .map((component) => ({
            name: component.tag,
            description: component.description ?? '',
            attributes: (
              component.attributes ??
              component.members?.filter((member) => member.attribute) ??
              []
            ).map((attribute) => ({
              name: attribute.attribute ?? attribute.name,
              description: attribute.description ?? '',
            })),
          })),
      })
    );
    for (const [source, name, fallback] of [
      [
        'spectrum-wc-skill',
        'spectrum-wc',
        'Build with Spectrum Web Components. Import @adobe/spectrum-wc/swc.css and component registering modules. Apply swc-theme swc-theme--light.',
      ],
      [
        'gen2-migration',
        'migrate-swc-gen1-to-gen2',
        'Migrate Spectrum sp-* to swc-* one component at a time. Keep Gen 1 dependencies until no sp-* tags remain. Read the component API before renaming attributes.',
      ],
    ]) {
      const contents = await skillFiles(path.join(AI_ROOT, 'skills', source));
      if (!contents.some((file) => file.path === 'SKILL.md')) {
        contents.push({
          path: 'SKILL.md',
          content: `---\nname: ${name}\ndescription: Spectrum Web Components consumer guidance.\nlicense: Apache-2.0\n---\n\n# Spectrum Web Components\n\n${fallback}\n`,
        });
      }
      for (const destination of ['.agents/skills', '.claude/skills']) {
        for (const file of contents) {
          await add(path.join(destination, name, file.path), file.content);
        }
      }
    }
    if (!dryRun) {
      for (const file of files) {
        const target = await safePath(cwd, file.path);
        await mkdir(path.dirname(target), { recursive: true });
        await writeFile(target, file.content);
      }
    }
    return complete(
      { cwd, packageManager, dryRun, files },
      dryRun
        ? 'Setup plan only; no files written.'
        : 'MCP clients, editor custom data, and consumer skills configured.'
    );
  }

  async function validate({ cwd = process.cwd() }) {
    cwd = path.resolve(cwd);
    const checks = [];
    const check = (id, pass, message, severity = 'error') =>
      checks.push({ id, pass: Boolean(pass), severity, message });
    const manifest = await jsonConfig(path.join(cwd, 'package.json'));
    const dependencies = {
      ...manifest.dependencies,
      ...manifest.devDependencies,
    };
    check(
      'package',
      dependencies['@adobe/spectrum-wc'],
      'Install @adobe/spectrum-wc in package.json.'
    );
    const files = await sourceFiles(cwd);
    const texts = await Promise.all(
      files.map((file) => readFile(file, 'utf8'))
    );
    const source = texts.join('\n');
    check(
      'stylesheet',
      /(?:import\s*['"]@adobe\/spectrum-wc\/swc\.css['"]|@import\s*['"]@adobe\/spectrum-wc\/swc\.css['"]|href=["'][^"']*swc\.css)/.test(
        source
      ),
      'Import @adobe/spectrum-wc/swc.css once.'
    );
    check(
      'theme',
      /(?:["'\s])swc-theme(?=["'\s])/.test(source) &&
        /\bswc-theme--(?:light|dark)\b/.test(source),
      'Apply swc-theme and a light or dark theme class.'
    );
    for (const file of ['.mcp.json', '.cursor/mcp.json']) {
      const config = await jsonConfig(path.join(cwd, file));
      check(
        `mcp:${file}`,
        config.mcpServers?.swc?.command &&
          config.mcpServers?.swc?.args?.includes('mcp'),
        `Configure the SWC MCP server in ${file}.`
      );
    }
    check(
      'mcp:codex',
      /\[mcp_servers\.swc\]/.test(
        (await readOptional(path.join(cwd, '.codex/config.toml'))) ?? ''
      ),
      'Configure the SWC MCP server in .codex/config.toml.'
    );
    for (const destination of ['.agents/skills', '.claude/skills']) {
      for (const name of ['spectrum-wc', 'migrate-swc-gen1-to-gen2']) {
        check(
          `skill:${destination}/${name}`,
          await readOptional(path.join(cwd, destination, name, 'SKILL.md')),
          `Install ${name} in ${destination}.`
        );
      }
    }
    const legacy =
      /<sp-[a-z]/.test(source) ||
      Object.keys(dependencies).some((name) =>
        name.startsWith('@spectrum-web-components/')
      );
    check(
      'coexistence',
      !legacy ||
        (/system=["']spectrum-two["']/.test(source) &&
          /@spectrum-web-components\/theme\/src\/spectrum-two\/themes\.js/.test(
            source
          )),
      'When generations coexist, use sp-theme system="spectrum-two" and import its Spectrum 2 themes.'
    );
    check(
      'legacy-css',
      !/(?:swc-[\w-]+|\*)[^{}]*\{[^}]*--mod-/.test(source),
      'Do not apply Gen 1 --mod-* overrides to Gen 2 components.'
    );
    const result = { cwd, checks, legacy };
    return checks.some((item) => !item.pass && item.severity === 'error')
      ? failure(
          'Project needs attention. Run spectrum-wc project.setup, then address the failed checks.',
          result
        )
      : complete(result, 'Project is ready.');
  }

  async function create({ template, targetDir = 'swc-app' }) {
    const target = path.resolve(targetDir);
    await assertAllowedRoot(target);
    const existing = await lstat(target).catch((error) => {
      if (error.code !== 'ENOENT') {
        throw error;
      }
    });
    if (
      existing &&
      (!existing.isDirectory() || (await readdir(target)).length)
    ) {
      return failure(`Target is not an empty directory: ${target}`);
    }
    const isLit = template === 'lit';
    const manifest = {
      name:
        path
          .basename(target)
          .toLowerCase()
          .replace(/[^a-z0-9-]/g, '-') || 'swc-app',
      version: '0.1.0',
      private: true,
      type: 'module',
      scripts: {
        dev: 'vite',
        build: 'tsc --noEmit && vite build',
        preview: 'vite preview',
      },
      dependencies: {
        '@adobe/spectrum-wc': '^2.0.0-beta.7',
        ...(isLit ? { lit: '^3.3.0' } : {}),
      },
      devDependencies: { typescript: '^5.9.0', vite: '^7.0.0' },
    };
    const index = `<!doctype html>\n<html lang="en" class="swc-theme swc-theme--light"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Spectrum app</title></head><body><main>${isLit ? '<swc-starter></swc-starter>' : '<h1>Spectrum Web Components</h1><swc-button variant="accent">Get started</swc-button>'}</main><script type="module" src="/src/main.ts"></script></body></html>\n`;
    const main = `import '@adobe/spectrum-wc/swc.css';\nimport '@adobe/spectrum-wc/components/button/swc-button.js';\n${isLit ? `import { LitElement, html } from 'lit';\n\nclass SwcStarter extends LitElement {\n  render() { return html\`<h1>Spectrum and Lit</h1><swc-button variant="accent">Get started</swc-button>\`; }\n}\ncustomElements.define('swc-starter', SwcStarter);\n` : ''}${
      template === 'mcp-app'
        ? `
let requestId = 0;
const send = (method: string, params: unknown) => parent.postMessage({ jsonrpc: '2.0', id: ++requestId, method, params }, '*');
addEventListener('message', (event) => {
  if (event.source !== parent || event.data?.jsonrpc !== '2.0') return;
  if (event.data.id === 1 && event.data.result) parent.postMessage({ jsonrpc: '2.0', method: 'ui/notifications/initialized' }, '*');
  if (event.data.method === 'ui/notifications/tool-result') {
    let output = document.querySelector('pre');
    if (!output) { output = document.createElement('pre'); document.querySelector('main')!.append(output); }
    output.textContent = JSON.stringify(event.data.params, null, 2);
  }
});
if (parent !== window) send('ui/initialize', { appInfo: { name: 'swc-app', version: '0.1.0' }, appCapabilities: {}, protocolVersion: '2026-01-26' });
`
        : ''
    }`;
    await mkdir(path.join(target, 'src'), { recursive: true });
    for (const [file, content] of Object.entries({
      'package.json': json(manifest),
      'index.html': index,
      'src/main.ts': main,
      'src/env.d.ts': '/// <reference types="vite/client" />\n',
      'tsconfig.json': json({
        compilerOptions: {
          target: 'ES2022',
          module: 'ESNext',
          moduleResolution: 'Bundler',
          lib: ['ES2022', 'DOM'],
          strict: true,
          skipLibCheck: true,
          noEmit: true,
        },
        include: ['src'],
      }),
      '.gitignore': 'node_modules/\ndist/\n',
    })) {
      await writeFile(path.join(target, file), content);
    }
    const configured = await setup({ cwd: target });
    if (configured.status === 'error') {
      return configured;
    }
    return complete({
      template,
      targetDir: target,
      nextSteps: [`cd ${JSON.stringify(target)}`, 'npm install', 'npm run dev'],
      ...(template === 'mcp-app'
        ? {
            mimeType: 'text/html;profile=mcp-app',
            note: 'Serve the built HTML through an MCP Apps resource in a sandboxed host.',
          }
        : {}),
    });
  }
  return { setup, validate, create };
}
