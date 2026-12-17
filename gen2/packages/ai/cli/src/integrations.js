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

import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const AI_ROOT = fileURLToPath(new URL('../../', import.meta.url));
export const SWC_ROOT = path.resolve(AI_ROOT, '../swc');
export const REPO_ROOT = path.resolve(AI_ROOT, '../../..');

export async function readOptional(file) {
  try {
    return await readFile(file, 'utf8');
  } catch (error) {
    if (error.code === 'ENOENT' || error.code === 'ENOTDIR') {
      return null;
    }
    throw error;
  }
}

export async function optionalImport(specifier) {
  try {
    return await import(specifier);
  } catch (error) {
    if (
      [
        'ERR_MODULE_NOT_FOUND',
        'ERR_PACKAGE_PATH_NOT_EXPORTED',
        'ENOENT',
      ].includes(error.code)
    ) {
      return null;
    }
    throw error;
  }
}

/**
 * Load a sibling AI package by its published name, then fall back to its
 * source folder so a repository checkout works without linking.
 */
export async function importSibling(
  importModule,
  packageSpecifier,
  sourcePath
) {
  return (
    (await importModule(packageSpecifier)) ?? (await importModule(sourcePath))
  );
}

function fromCem(cem, gen = 'gen2') {
  return (cem.modules ?? []).flatMap((module) => {
    if (module.path.startsWith('../')) {
      return [];
    }
    return (module.declarations ?? [])
      .filter((item) =>
        item.tagName?.startsWith(gen === 'gen2' ? 'swc-' : 'sp-')
      )
      .map((item) => ({
        ...item,
        tag: item.tagName,
        gen,
        importPath:
          gen === 'gen2'
            ? `@adobe/spectrum-wc/${path.posix.dirname(module.path)}/${item.tagName}.js`
            : `@spectrum-web-components/${path.posix.dirname(module.path)}/${item.tagName}.js`,
      }));
  });
}

function normalizeComponents(raw) {
  if (raw?.modules) {
    return fromCem(raw);
  }
  if (raw?.cem?.modules) {
    return fromCem(raw.cem);
  }
  const entries = raw?.components ?? [];
  return (Array.isArray(entries) ? entries : Object.values(entries)).flatMap(
    (item) => {
      const tag = item.tag ?? item.tagName ?? item.name;
      if (!/^(swc|sp)-/.test(tag)) {
        return [];
      }
      const gen = tag.startsWith('sp-') ? 'gen1' : 'gen2';
      return [
        {
          ...item,
          tag,
          tagName: tag,
          gen,
          importPath:
            item.registerImport ??
            item.importPath ??
            item.import ??
            (gen === 'gen2'
              ? `@adobe/spectrum-wc/components/${tag.slice(4)}/${tag}.js`
              : `@spectrum-web-components/${tag.slice(3)}/${tag}.js`),
        },
      ];
    }
  );
}

// The small emergency catalog keeps the transport useful before the first SWC build.
const emergencyComponents = [
  'button',
  'badge',
  'accordion',
  'accordion-item',
].map((name) => ({
  tag: `swc-${name}`,
  tagName: `swc-${name}`,
  gen: 'gen2',
  description: 'Bootstrap metadata; build SWC for its complete API.',
  importPath: `@adobe/spectrum-wc/components/${name === 'accordion-item' ? 'accordion' : name}/swc-${name}.js`,
}));

async function gen1Components() {
  const root = path.join(REPO_ROOT, '1st-gen/packages');
  const packages = await readdir(root, { withFileTypes: true }).catch(() => []);
  const entries = await Promise.all(
    packages
      .filter((entry) => entry.isDirectory())
      .map(async (entry) => {
        const files = await readdir(path.join(root, entry.name));
        return files
          .filter((file) => /^sp-[\w-]+\.ts$/.test(file))
          .map((file) => ({
            tag: file.slice(0, -3),
            gen: 'gen1',
            importPath: `@spectrum-web-components/${entry.name}/${file.replace(/\.ts$/, '.js')}`,
          }));
      })
  );
  return entries.flat();
}

async function loadCatalog(importModule) {
  const sibling = await importSibling(
    importModule,
    '@adobe/spectrum-wc-metadata',
    '../../metadata/src/index.js'
  );
  let raw;
  let metadataService;
  if (sibling?.loadMetadata) {
    try {
      raw = await sibling.loadMetadata();
      if (sibling.createMetadataService) {
        metadataService = await sibling.createMetadataService(raw);
      }
    } catch (error) {
      if (error.code !== 'ENOENT') {
        throw error;
      }
    }
  }
  const manifest = await readOptional(
    path.join(SWC_ROOT, 'dist/custom-elements.json')
  );
  const fallback = manifest
    ? fromCem(JSON.parse(manifest))
    : emergencyComponents;
  const components = new Map(
    [...fallback, ...(await gen1Components()), ...normalizeComponents(raw)].map(
      (item) => [item.tag, item]
    )
  );
  if (!components.has('sp-button')) {
    components.set('sp-button', {
      tag: 'sp-button',
      gen: 'gen1',
      importPath: '@spectrum-web-components/button/sp-button.js',
    });
  }
  const css =
    (await readOptional(path.join(SWC_ROOT, 'dist/tokens.css'))) ??
    (await readOptional(path.join(SWC_ROOT, 'stylesheets/tokens.css'))) ??
    '';
  const tokens = [
    ...css.matchAll(/(--(?:swc|spectrum)-[\w-]+)\s*:\s*([^;]+);/g),
  ].map((match) => ({ name: match[1], value: match[2].trim() }));
  for (const component of components.values()) {
    for (const property of component.cssProperties ?? []) {
      if (!tokens.some((token) => token.name === property.name)) {
        tokens.push(property);
      }
    }
  }
  const iconFiles = await readdir(
    path.resolve(SWC_ROOT, '../icons/dist')
  ).catch((error) => {
    if (error.code === 'ENOENT') {
      return [];
    }
    throw error;
  });
  const icons = iconFiles
    .filter((file) => /^swc-icon-[\w-]+\.js$/.test(file))
    .map((file) => ({
      name: file.slice('swc-icon-'.length, -3),
      tagName: file.slice(0, -3),
      importPath: `@adobe/spectrum-wc-icons/${file}`,
    }));
  return {
    components: [...components.values()],
    tokens: raw?.tokens ?? tokens,
    icons: raw?.icons ?? icons,
    examples: raw?.examples ?? [],
    migrations: raw?.migrations ?? [],
    metadataService,
    source: raw
      ? 'metadata-sibling'
      : manifest
        ? 'custom-elements.json'
        : 'bootstrap',
  };
}

export function createContext(options = {}) {
  const importModule = options.optionalImport ?? optionalImport;
  let catalog;
  return {
    importModule,
    catalog: () => (catalog ??= loadCatalog(importModule)),
  };
}

export async function readSkill(relative, fallback) {
  return (
    (await readOptional(path.join(AI_ROOT, 'skills', relative))) ?? fallback
  );
}

export const APP_RESOURCES = [
  {
    uri: 'ui://swc/example-preview',
    name: 'Spectrum example preview',
    description: 'Interactive Spectrum Web Components preview.',
  },
  {
    uri: 'ui://swc/tokens-explorer',
    name: 'Spectrum tokens explorer',
    description: 'Explore Spectrum design tokens.',
  },
  {
    uri: 'ui://swc/icons-browser',
    name: 'Spectrum icons browser',
    description: 'Browse Spectrum workflow icons.',
  },
].map((resource) => ({ ...resource, mimeType: 'text/html;profile=mcp-app' }));

export async function listAppResources(context) {
  const sibling = await importSibling(
    context.importModule,
    '@adobe/spectrum-wc-mcp-apps',
    '../../mcp-apps/src/index.js'
  );
  const resources = sibling?.MCP_APP_RESOURCES;
  return APP_RESOURCES.map((resource) => ({
    ...resource,
    ...(Array.isArray(resources)
      ? resources.find((item) => item.uri === resource.uri)
      : resources?.[resource.uri]),
    uri: resource.uri,
    mimeType: 'text/html;profile=mcp-app',
  }));
}

export async function renderAppResource(context, uri) {
  if (!APP_RESOURCES.some((resource) => resource.uri === uri)) {
    throw new Error(`Unknown resource: ${uri}`);
  }
  const sibling = await importSibling(
    context.importModule,
    '@adobe/spectrum-wc-mcp-apps',
    '../../mcp-apps/src/index.js'
  );
  if (sibling?.renderMcpAppResource) {
    const rendered = await sibling.renderMcpAppResource(uri);
    const html =
      typeof rendered === 'string'
        ? rendered
        : (rendered?.text ?? rendered?.html);
    if (html) {
      return html;
    }
  }
  const name = APP_RESOURCES.find((resource) => resource.uri === uri).name;
  // Preview untrusted templates without scripts, same-origin access, or network requests.
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${name}</title></head>
<body><main><h1>${name}</h1><p>Install @adobe/swc-mcp-apps for the full interactive experience.</p><iframe id="preview" title="Static component preview" sandbox=""></iframe><pre id="result"></pre></main>
<script type="module">
let id = 0;
const send = (method, params) => parent.postMessage({jsonrpc:'2.0', id:++id, method, params}, '*');
addEventListener('message', (event) => {
  if (event.source !== parent || !event.data || event.data.jsonrpc !== '2.0') return;
  if (event.data.method === 'ui/notifications/tool-result') {
    const params = event.data.params ?? {};
    const payload = params.structuredContent?.result ?? params.result?.structuredContent?.result ?? params;
    document.getElementById('result').textContent = JSON.stringify(payload, null, 2);
    if (typeof payload.template === 'string') {
      document.getElementById('preview').srcdoc = \`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'"></head><body>\` + payload.template + '</body></html>';
    }
  }
  if (event.data.id === 1 && event.data.result) parent.postMessage({jsonrpc:'2.0', method:'ui/notifications/initialized'}, '*');
});
send('ui/initialize', {appInfo:{name:'swc-preview',version:'0.1.0'},appCapabilities:{},protocolVersion:'2026-01-26'});
</script></body></html>`;
}
