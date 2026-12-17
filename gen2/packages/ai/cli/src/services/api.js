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

import { glob, readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';

import { complete, failure } from '../core/output.js';
import { importSibling, readOptional } from '../integrations.js';
import { sourceFiles } from './project.js';

export function extractTags(template) {
  const source = template
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/\/\*[\s\S]*?\*\//g, '');
  return [
    ...new Set(
      [...source.matchAll(/<((?:swc|sp)-[a-z0-9-]+)(?=[\s/>])/g)].map(
        (match) => match[1]
      )
    ),
  ];
}

export function createApi(context) {
  async function imports({ template }) {
    const source = template.includes('<')
      ? template
      : ((await readOptional(path.resolve(template))) ?? template);
    const tags = extractTags(source);
    const catalog = await context.catalog();
    const components = new Map(
      catalog.components.map((component) => [component.tag, component])
    );
    for (const icon of catalog.icons) {
      if (icon.tagName) {
        components.set(icon.tagName, icon);
      }
    }
    const unknown = tags.filter((tag) => !components.has(tag));
    const paths = [
      ...new Set(
        tags.map((tag) => components.get(tag)?.importPath).filter(Boolean)
      ),
    ];
    if (tags.some((tag) => tag.startsWith('swc-'))) {
      paths.push('@adobe/spectrum-wc/swc.css');
    }
    const result = {
      tags,
      imports: paths.map((specifier) => `import '${specifier}';`),
      unknown,
    };
    return unknown.length
      ? failure(`Unknown components: ${unknown.join(', ')}`, result)
      : complete(result);
  }

  async function fallbackValidation(template, options = {}) {
    const { components, icons } = await context.catalog();
    const known = new Set([
      ...components.map((component) => component.tag),
      ...icons.map((icon) => icon.tagName),
    ]);
    const diagnostics = [];
    const stack = [];
    const source = template.replace(/<!--[\s\S]*?-->/g, '');
    if (options.lang !== 'css' && options.lang !== 'json') {
      for (const match of source.matchAll(
        /<(\/?)((?:swc|sp)-[a-z0-9-]+)\b([^>]*?)>/g
      )) {
        const [, closing, tag, attributes] = match;
        if (!known.has(tag) && !closing) {
          diagnostics.push({
            severity: 'error',
            ruleId: 'unknown-element',
            message: `Unknown component <${tag}>.`,
            offset: match.index,
          });
        }
        if (closing) {
          if (stack.pop() !== tag) {
            diagnostics.push({
              severity: 'error',
              ruleId: 'unbalanced-tag',
              message: `Unexpected closing tag </${tag}>.`,
            });
          }
        } else if (!attributes.trimEnd().endsWith('/')) {
          stack.push(tag);
        }
      }
      for (const tag of stack) {
        diagnostics.push({
          severity: 'error',
          ruleId: 'unclosed-tag',
          message: `Unclosed component <${tag}>.`,
        });
      }
    }
    return { diagnostics, engine: 'cem-fallback', limited: true };
  }

  async function validate(input) {
    const lint = await importSibling(
      context.importModule,
      '@adobe/spectrum-wc-lint/validate',
      '../../lint/src/validator.js'
    );
    const cwd = input.cwd ?? process.cwd();
    const options = {
      lang: input.lang ?? 'html',
      preset: input.preset ?? 'recommended',
      cwd,
      rootDir: cwd,
    };
    const reports = [];
    let filesScanned = 0;
    const skipped = [];
    let truncated = false;
    if (input.template !== undefined) {
      reports.push(
        lint?.validateTemplate
          ? await lint.validateTemplate(input.template, options)
          : await fallbackValidation(input.template, options)
      );
    } else {
      if (!input.paths?.length) {
        return failure('Supply paths or a template (--stdin from the CLI).');
      }
      if (lint?.validatePaths) {
        const report = await lint.validatePaths(input.paths, options);
        reports.push(report);
        filesScanned = report.summary?.files ?? 0;
        skipped.push(...(report.summary?.skipped ?? []));
        truncated = report.summary?.truncated ?? false;
      } else {
        for (const pattern of input.paths) {
          let matched = false;
          for await (const file of glob(pattern, {
            cwd: options.cwd,
            exclude: ['**/node_modules/**', '**/.git/**'],
          })) {
            matched = true;
            const full = path.resolve(options.cwd, file);
            const files = (await stat(full)).isDirectory()
              ? await sourceFiles(full)
              : [full];
            for (const source of files) {
              if (
                !/\.(?:html|[cm]?js|jsx|tsx?|css|vue|svelte|md|mdx|markdown)$/.test(
                  source
                ) &&
                path.basename(source) !== 'package.json'
              ) {
                continue;
              }
              filesScanned++;
              const report = await fallbackValidation(
                await readFile(source, 'utf8'),
                {
                  ...options,
                  lang: input.lang ?? path.extname(source).slice(1),
                }
              );
              reports.push({
                ...report,
                diagnostics: report.diagnostics.map((diagnostic) => ({
                  ...diagnostic,
                  file: source,
                })),
              });
            }
          }
          if (!matched && !/[*?[\]{}]/.test(pattern)) {
            skipped.push(pattern);
          }
        }
      }
    }
    const flattened = reports.flatMap((report) =>
      Array.isArray(report) ? report : (report?.results ?? [report])
    );
    const diagnostics = flattened.flatMap(
      (report) =>
        report?.diagnostics ?? report?.messages ?? report?.errors ?? []
    );
    const errorCount =
      flattened.reduce((sum, report) => sum + (report?.errorCount ?? 0), 0) ||
      diagnostics.filter(
        (diagnostic) =>
          diagnostic.severity === 'error' ||
          diagnostic.severity === 2 ||
          !diagnostic.severity
      ).length;
    const result = {
      diagnostics,
      errorCount,
      engine: lint ? 'swc-lint' : 'cem-fallback',
      limited: !lint,
      filesScanned,
      skipped,
      truncated,
    };
    if (
      input.template === undefined &&
      (skipped.length > 0 || filesScanned === 0)
    ) {
      const message = skipped.length
        ? `Path not found or skipped: ${skipped.join(', ')}`
        : `No supported files matched: ${input.paths.join(', ')}`;
      result.diagnostics.push({ severity: 'error', message });
      result.errorCount++;
      return failure(message, result);
    }
    return errorCount
      ? failure(`${errorCount} validation error(s).`, result)
      : complete(
          result,
          lint
            ? 'Validation passed.'
            : 'Basic CEM validation passed; install @adobe/swc-lint for full validation.'
        );
  }

  return {
    async list({ gen = 'gen2' }) {
      const catalog = await context.catalog();
      return complete({
        components: catalog.components.filter(
          (item) => gen === 'all' || item.gen === gen
        ),
        source: catalog.source,
      });
    },
    async search({ query }) {
      const { components, metadataService } = await context.catalog();
      const lower = query.toLowerCase();
      return complete({
        components: metadataService?.searchComponents
          ? await metadataService.searchComponents(query)
          : components.filter((item) =>
              JSON.stringify(item).toLowerCase().includes(lower)
            ),
      });
    },
    async get({ names }) {
      const { components } = await context.catalog();
      const found = names.map((name) =>
        components.find(
          (item) => item.tag === name || item.tag === `swc-${name}`
        )
      );
      const missing = names.filter((_, index) => !found[index]);
      const result = { components: found.filter(Boolean), missing };
      return missing.length
        ? failure(`Unknown components: ${missing.join(', ')}`, result)
        : complete(result);
    },
    async tokens({ query = '', category }) {
      const { tokens } = await context.catalog();
      const entries = Array.isArray(tokens)
        ? tokens
        : Object.entries(tokens).map(([name, value]) => ({ name, value }));
      return complete({
        tokens: entries.filter(
          (item) =>
            (category === undefined || item.category === category) &&
            JSON.stringify(item).toLowerCase().includes(query.toLowerCase())
        ),
      });
    },
    async icons({ query = '' }) {
      const { icons } = await context.catalog();
      const entries = Array.isArray(icons) ? icons : Object.values(icons);
      return complete({
        icons: entries.filter((item) =>
          JSON.stringify(item).toLowerCase().includes(query.toLowerCase())
        ),
      });
    },
    imports,
    validate,
  };
}
