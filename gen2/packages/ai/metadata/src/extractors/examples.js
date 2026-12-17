/**
 * Copyright 2026 Adobe. All rights reserved.
 * Licensed under the Apache License, Version 2.0.
 * You may obtain a copy at http://www.apache.org/licenses/LICENSE-2.0
 * Unless required by applicable law or agreed to in writing, software distributed
 * under the License is distributed on an "AS IS" BASIS, WITHOUT WARRANTIES OR
 * CONDITIONS OF ANY KIND, either express or implied.
 */

import { readFile } from 'node:fs/promises';
import { join, relative } from 'node:path';

import { compareNames, defaultRootDir, walkFiles } from '../paths.js';
import {
  balancedEnd,
  literal,
  objectProperties,
  quotedEnd,
  templateParts,
  topLevelMatches,
  unknown,
} from '../source.js';
import { extractComponents } from './components.js';
import { extractIcons } from './icons.js';

const escape = (value) =>
  String(value).replace(
    /[&<>"]/g,
    (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[char]
  );

function helperHtml(component, args) {
  if (args === unknown || !args || typeof args !== 'object') {
    return unknown;
  }
  const attributes = [];
  for (const [name, value] of Object.entries(args)) {
    if (name.endsWith('-slot') || value == null || value === false) {
      continue;
    }
    const attribute = component.attributes.find((item) => item.name === name);
    if (
      !attribute &&
      !/^(?:id|class|style|role|aria-[\w-]+|data-[\w-]+)$/.test(name)
    ) {
      continue;
    }
    attributes.push(value === true ? name : `${name}="${escape(value)}"`);
  }
  const slots = Object.entries(args)
    .filter(([key]) => key.endsWith('-slot'))
    .map(([, value]) => String(value ?? ''))
    .join('\n');
  return {
    html: `<${component.tagName}${attributes.length ? ` ${attributes.join(' ')}` : ''}>${slots}</${component.tagName}>`,
  };
}

function resolveExpression(expression, context, component, hasHelper) {
  const value = literal(expression, context);
  if (value !== unknown) {
    return value;
  }
  if (hasHelper && /^template\s*\(/.test(expression.trim())) {
    const start = expression.indexOf('(');
    const end = balancedEnd(expression, start);
    if (expression.slice(end).trim()) {
      return unknown;
    }
    return helperHtml(
      component,
      literal(expression.slice(start + 1, end - 1), context)
    );
  }
  const fallback = expression.match(
    /^(args(?:\.\w+|\[['"][^'"]+['"]\]))\s*\?\?\s*([\s\S]+)$/
  );
  if (fallback) {
    const left = literal(fallback[1], context);
    return left === unknown || left == null
      ? literal(fallback[2], context)
      : left;
  }
  return unknown;
}

function renderTemplate(parsed, context, component, hasHelper) {
  let html = '';
  for (const part of parsed.parts) {
    if (part.text !== undefined) {
      html += part.text.replace(/\\`/g, '`');
      continue;
    }
    const value = resolveExpression(
      part.expression,
      context,
      component,
      hasHelper
    );
    if (value === unknown) {
      return unknown;
    }
    const attribute = html.match(/([@.?]?[\w-]+)\s*=\s*(["']?)$/);
    if (attribute && html.lastIndexOf('<') > html.lastIndexOf('>')) {
      const name = attribute[1];
      if (/^[@.]/.test(name) || value?.html !== undefined) {
        return unknown;
      }
      if (name.startsWith('?')) {
        html = html.slice(0, attribute.index) + (value ? name.slice(1) : '');
      } else {
        const escaped = escape(value ?? '');
        html += attribute[2] ? escaped : `"${escaped}"`;
      }
    } else {
      if (
        value &&
        typeof value === 'object' &&
        typeof value.html !== 'string'
      ) {
        return unknown;
      }
      html +=
        value?.html ?? (value == null || value === false ? '' : escape(value));
    }
  }
  return { html: html.trim() };
}

function literalAt(source, start, context) {
  const tail = source.slice(start);
  const match = tail.match(/^(?:html\s*)?`/);
  if (match) {
    return { template: templateParts(source, start + match[0].length - 1) };
  }
  let end;
  if (/['"]/.test(source[start])) {
    end = quotedEnd(source, start);
  } else if ('{[('.includes(source[start])) {
    end = balancedEnd(source, start);
  } else {
    end = start + (tail.match(/^[^;\n]+/)?.[0].length ?? 0);
  }
  return { value: literal(source.slice(start, end), context) };
}

/** Conservative source extraction: literals only, no eval, imports, or story execution. */
export function extractStoryExamples(
  source,
  { components, icons = [], sourcePath = '' }
) {
  const tag =
    source.match(/\bcomponent:\s*['"](swc-[\w-]+)['"]/)?.[1] ??
    source.match(/getStorybookHelpers\(['"](swc-[\w-]+)['"]/)?.[1];
  const component = components.find(({ tagName }) => tagName === tag);
  if (!component) {
    return [];
  }
  const hasHelper = new RegExp(
    `\\{[^}]*\\btemplate\\b[^}]*\\}\\s*=\\s*getStorybookHelpers\\(['"]${tag}['"]`
  ).test(source);
  const meta = source.match(/\bconst\s+meta(?:\s*:\s*[^=]+)?\s*=\s*\{/);
  const metaStart = meta ? meta.index + meta[0].length - 1 : -1;
  const metaProps = meta
    ? objectProperties(source.slice(metaStart, balancedEnd(source, metaStart)))
    : new Map();
  const defaultRender = metaProps.get('render') ?? '';
  const usesDefaultHelper =
    !defaultRender ||
    (hasHelper &&
      /^\(?\s*(\w+)\s*\)?\s*=>\s*template\(\s*\1\s*\)$/.test(defaultRender));
  const context = Object.create(null);
  context.args = Object.create(null);
  const metaArgsRaw = metaProps.get('args');
  if (metaArgsRaw) {
    for (const [key, expr] of objectProperties(metaArgsRaw)) {
      const value = literal(expr, context);
      if (value !== unknown) {
        context.args[key] = value;
      }
    }
  }
  const templates = [];
  for (const match of topLevelMatches(source, /\bconst\s+(\w+)\s*=\s*/g)) {
    const parsed = literalAt(source, match.index + match[0].length, context);
    if (parsed.template) {
      templates.push([match[1], parsed.template]);
    } else if (parsed.value !== unknown) {
      context[match[1]] = parsed.value;
    }
  }
  for (let pass = 0; pass <= templates.length; pass++) {
    let changed = false;
    for (const [name, parsed] of templates) {
      if (Object.hasOwn(context, name)) {
        continue;
      }
      const value = renderTemplate(parsed, context, component, hasHelper);
      if (value !== unknown) {
        context[name] = value;
        changed = true;
      }
    }
    if (!changed) {
      break;
    }
  }
  for (const match of topLevelMatches(
    source,
    /\bargs(?:\.(\w+)|\[['"]([^'"]+)['"]\])\s*=\s*/g
  )) {
    const parsed = literalAt(source, match.index + match[0].length, context);
    if (parsed.value !== unknown) {
      context.args[match[1] ?? match[2]] = parsed.value;
    }
  }
  const registry = new Map([
    ...components.map((record) => [record.tagName, record.registerImport]),
    ...icons.map((icon) => [icon.tagName, icon.importPath]),
  ]);
  const examples = [];
  const stories = /export\s+const\s+(\w+)(?:\s*:\s*[^=]+)?\s*=\s*\{/g;
  for (const match of topLevelMatches(source, stories)) {
    const start = match.index + match[0].length - 1;
    const end = balancedEnd(source, start);
    const properties = objectProperties(source.slice(start, end));
    const storyArgs = literal(properties.get('args') ?? '{}', context);
    const storyContext = {
      ...context,
      args: {
        ...context.args,
        ...(storyArgs === unknown ? {} : storyArgs),
      },
    };
    const render = properties.get('render');
    const candidates = [];
    if (!render && usesDefaultHelper && storyArgs !== unknown) {
      candidates.push(helperHtml(component, storyContext.args));
    } else if (render) {
      const templates = /\bhtml\s*`/g;
      for (let found; (found = templates.exec(render)); ) {
        const parsed = templateParts(render, found.index + found[0].length - 1);
        templates.lastIndex = parsed.end;
        candidates.push(
          renderTemplate(parsed, storyContext, component, hasHelper)
        );
      }
      if (!candidates.length && hasHelper) {
        const call = render.match(/=>\s*(template\([\s\S]*\))\s*$/);
        if (call) {
          candidates.push(
            resolveExpression(call[1], storyContext, component, hasHelper)
          );
        }
      }
    }
    const nameOverride = source.match(
      new RegExp(`${match[1]}\\.storyName\\s*=\\s*(['"])(.*?)\\1`)
    )?.[2];
    const name = nameOverride ?? match[1];
    const tags = literal(properties.get('tags') ?? '[]', context);
    let index = 0;
    for (const candidate of candidates) {
      if (candidate === unknown || !candidate?.html) {
        continue;
      }
      const html = candidate.html;
      if (
        !new RegExp(`<${tag}(?=[\\s>])`).test(html) ||
        /\$\{|(?:^|\s)[@.?][\w-]+\s*=/.test(html)
      ) {
        continue;
      }
      const usedTags = [
        ...new Set(
          [...html.matchAll(/<(swc-[\w-]+)\b/g)].map((item) => item[1])
        ),
      ];
      if (usedTags.some((name) => !registry.get(name))) {
        continue;
      }
      examples.push({
        id: `${sourcePath.replace(/\.stories\.ts$/, '').replace(/[^\w-]+/g, '-')}--${match[1].toLowerCase()}${index++ ? `-${index}` : ''}`,
        componentTag: tag,
        name,
        summary: `${name} usage of <${tag}>.`,
        html,
        imports: [
          ...new Set(usedTags.map((name) => registry.get(name))),
        ].sort(),
        tags: Array.isArray(tags) ? tags : [],
      });
    }
  }
  return examples;
}

export async function extractExamples({
  rootDir = defaultRootDir,
  components,
  icons,
} = {}) {
  components ??= await extractComponents({ rootDir });
  icons ??= await extractIcons({ rootDir });
  const swc = join(rootDir, 'gen2/packages/swc');
  const files = (
    await Promise.all([
      walkFiles(join(swc, 'components')),
      walkFiles(join(swc, 'patterns/ai-toolkit')),
    ])
  )
    .flat()
    .filter(
      (file) =>
        /\/stories\/[^/]+\.stories\.ts$/.test(file) &&
        !/\.internal\.stories\.ts$/.test(file)
    );
  return (
    await Promise.all(
      files.map(async (file) =>
        extractStoryExamples(await readFile(file, 'utf8'), {
          components,
          icons,
          sourcePath: relative(swc, file),
        })
      )
    )
  )
    .flat()
    .sort(compareNames('id'));
}
