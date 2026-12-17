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

import * as espree from 'espree';
import { createRequire } from 'node:module';
import path from 'node:path';

import { createDocument } from '../core/types.js';
import { parseStylesheet } from './css-adapter.js';
import { parseHtml } from './html-adapter.js';
import { extractDependencies } from './json-adapter.js';
import { convertJsx } from './jsx-adapter.js';
import {
  fromTaggedTemplateNode,
  parseTaggedTemplate,
  scanTaggedTemplates,
} from './lit-adapter.js';
import { extractCodeBlocks } from './markdown-adapter.js';

/**
 * @typedef {import('../core/types.js').SourceDocument} SourceDocument
 * @typedef {'html' | 'js' | 'jsx' | 'ts' | 'tsx' | 'css' | 'markdown' | 'mdx' | 'json'} Lang
 */

const LANG_ALIASES = {
  html: 'html',
  htm: 'html',
  xml: 'html',
  svg: 'html',
  lit: 'js',
  js: 'js',
  mjs: 'js',
  cjs: 'js',
  javascript: 'js',
  jsx: 'jsx',
  ts: 'ts',
  mts: 'ts',
  cts: 'ts',
  typescript: 'ts',
  tsx: 'tsx',
  css: 'css',
  md: 'markdown',
  markdown: 'markdown',
  mdx: 'mdx',
  json: 'json',
};

/**
 * Normalizes a language name or alias (`lit`, `md`, `typescript`, ...).
 *
 * @param {string} lang Language name or alias.
 * @returns {Lang} Canonical language.
 */
export function normalizeLang(lang) {
  const normalized = LANG_ALIASES[String(lang).toLowerCase()];
  if (!normalized) {
    throw new TypeError(
      `Unsupported lang "${lang}". Use one of: ${[...new Set(Object.values(LANG_ALIASES))].join(', ')}.`
    );
  }
  return /** @type {Lang} */ (normalized);
}

/**
 * Infers the language from a file name, or returns `undefined`.
 *
 * @param {string | undefined} filename File name or path.
 * @returns {Lang | undefined} Language for the file extension, or `undefined` when it is not supported.
 */
export function langFromFilename(filename) {
  if (!filename) {
    return undefined;
  }
  const extension = path.extname(filename).slice(1).toLowerCase();
  return LANG_ALIASES[extension];
}

/**
 * Parses any supported source into a `SourceDocument`.
 *
 * @param {string} source Source text to parse.
 * @param {{ lang: string, filename?: string }} options Source language and optional file name.
 * @returns {SourceDocument} Parsed document with templates, styles, dependencies, and parse errors.
 */
export function parseDocument(source, { lang, filename = 'template.html' }) {
  const normalized = normalizeLang(lang);
  const doc = createDocument({ filename, lang: normalized, source });
  addSource(doc, normalized, source, 0, 'fragment');
  return doc;
}

/**
 * Adds the content of one language region to a document.
 *
 * @param {SourceDocument} doc Document to add the parsed content to.
 * @param {Lang} lang Language of the region.
 * @param {string} text Source text of the region.
 * @param {number} base Absolute offset of `text` in the document.
 * @param {'fragment' | 'unknown'} htmlContext Context for HTML roots; `unknown` for Markdown code blocks.
 */
function addSource(doc, lang, text, base, htmlContext) {
  const locate = (offset) => doc.locate(base + offset);
  switch (lang) {
    case 'html': {
      const parsed = parseHtml(text, {
        kind: 'html',
        context: htmlContext,
        locate,
      });
      doc.templates.push({
        kind: 'html',
        context: parsed.context,
        elements: parsed.elements,
      });
      doc.styles.push(...parsed.styles);
      break;
    }
    case 'css':
      doc.styles.push(
        ...parseStylesheet(text, { locate, origin: 'stylesheet' })
      );
      break;
    case 'markdown':
    case 'mdx':
      // Docs often show partial snippets, so code block roots have no known parent.
      for (const block of extractCodeBlocks(text)) {
        addSource(
          doc,
          block.lang,
          block.content,
          base + block.offset,
          'unknown'
        );
      }
      break;
    case 'json': {
      const { dependencies, error } = extractDependencies(text, locate);
      doc.dependencies.push(...dependencies);
      if (error) {
        doc.parseErrors.push({ message: error, ...locate(0) });
      }
      break;
    }
    default: {
      const ast = parseScript(text, lang);
      if (ast) {
        addScriptAst(doc, ast, base);
      } else {
        for (const template of scanTaggedTemplates(text)) {
          addTaggedTemplate(doc, {
            ...template,
            quasis: template.quasis.map((q) => ({
              ...q,
              start: base + q.start,
            })),
            expressions: template.expressions.map((expression) => ({
              start: base + expression.start,
              end: base + expression.end,
            })),
          });
        }
      }
    }
  }
}

/**
 * Collects Lit `html`/`css` templates and JSX trees from a JS or TS AST.
 * The ESLint integration calls this with the AST ESLint already parsed.
 *
 * @param {SourceDocument} doc Document to add the templates to.
 * @param {any} ast ESTree `Program` with `range` on every node.
 * @param {number} [base] Offset added to AST ranges.
 */
export function addScriptAst(doc, ast, base = 0) {
  const jsxContext = {
    base,
    lineIndex: doc.locate,
    styles: doc.styles,
    visitNested: (node) => visit(node),
  };
  const visit = (node) => {
    if (!node || typeof node.type !== 'string') {
      return;
    }
    if (node.type === 'TaggedTemplateExpression') {
      const template = fromTaggedTemplateNode(node, base);
      if (template) {
        addTaggedTemplate(doc, template);
      }
      node.quasi.expressions.forEach(visit);
      return;
    }
    if (node.type === 'JSXElement' || node.type === 'JSXFragment') {
      doc.templates.push({
        kind: 'jsx',
        context: 'unknown',
        elements: convertJsx(node, null, jsxContext),
      });
      return;
    }
    for (const key of Object.keys(node)) {
      if (
        key === 'parent' ||
        key === 'range' ||
        key === 'loc' ||
        key === 'tokens' ||
        key === 'comments'
      ) {
        continue;
      }
      const value = node[key];
      if (Array.isArray(value)) {
        value.forEach(visit);
      } else if (value && typeof value === 'object') {
        visit(value);
      }
    }
  };
  visit(ast);
}

/**
 * @param {SourceDocument} doc Document to add the template to.
 * @param {import('./lit-adapter.js').TaggedTemplate} template Tagged template to parse.
 */
function addTaggedTemplate(doc, template) {
  let parsed;
  try {
    parsed = parseTaggedTemplate(template, doc.locate);
  } catch (error) {
    doc.parseErrors.push({
      message: String(error?.message ?? error),
      ...doc.locate(template.quasis[0]?.start ?? 0),
    });
    return;
  }
  if (parsed?.type === 'html') {
    doc.templates.push(parsed.root);
  }
  if (parsed) {
    doc.styles.push(...parsed.styles);
  }
}

const require = createRequire(import.meta.url);
let typescriptEstree;

function loadTypescriptEstree() {
  if (typescriptEstree === undefined) {
    try {
      typescriptEstree = require('@typescript-eslint/typescript-estree');
    } catch {
      typescriptEstree = null;
    }
  }
  return typescriptEstree;
}

/**
 * Parses JS, JSX, TS, or TSX. Returns `null` when no available parser can
 * read the code; callers then fall back to the raw template scanner.
 *
 * @param {string} code Source code to parse.
 * @param {Lang} lang Language of the code.
 * @returns {any | null} ESTree `Program` with ranges, or `null` when parsing fails.
 */
function parseScript(code, lang) {
  if (lang === 'ts' || lang === 'tsx') {
    const estree = loadTypescriptEstree();
    if (estree) {
      try {
        return estree.parse(code, {
          jsx: lang === 'tsx',
          range: true,
          loc: false,
        });
      } catch {
        return null;
      }
    }
  }
  for (const sourceType of ['module', 'script']) {
    try {
      return espree.parse(code, {
        ecmaVersion: 'latest',
        sourceType,
        range: true,
        ecmaFeatures: { jsx: lang !== 'ts' },
      });
    } catch {
      // Try the next source type, then fall back to the raw scanner.
    }
  }
  return null;
}
