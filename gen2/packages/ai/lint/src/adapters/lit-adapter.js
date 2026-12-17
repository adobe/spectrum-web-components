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

import { parseStylesheet } from './css-adapter.js';
import { EXPR_MARKER, parseHtml } from './html-adapter.js';

/** Tags whose tagged templates hold markup. */
export const LIT_HTML_TAGS = new Set(['html', 'svg']);
/** Tags whose tagged templates hold CSS. */
export const LIT_CSS_TAGS = new Set(['css']);

/**
 * A tagged template found in JS or TS source.
 *
 * @typedef {object} TaggedTemplate
 * @property {string} tag Tag function name (`html`, `css`, ...).
 * @property {Array<{ start: number, raw: string }>} quasis Static parts with absolute start offsets.
 * @property {Array<{ start: number, end: number }>} expressions Absolute ranges of `${...}` expressions.
 */

/**
 * Joins the static parts of a template with expression placeholders and
 * returns a function that maps offsets in the joined text back to absolute
 * offsets in the source file.
 *
 * @param {TaggedTemplate} template Tagged template to join.
 * @param {string} [marker] Placeholder text for each `${...}` expression.
 * @returns {{ text: string, toAbsolute: (offset: number) => number }} Joined text and a function that maps its offsets to absolute source offsets.
 */
export function joinTemplate(template, marker = EXPR_MARKER) {
  /** @type {Array<{ textStart: number, sourceStart: number, length: number, placeholder: boolean }>} */
  const segments = [];
  let text = '';
  template.quasis.forEach((quasi, index) => {
    segments.push({
      textStart: text.length,
      sourceStart: quasi.start,
      length: quasi.raw.length,
      placeholder: false,
    });
    text += quasi.raw;
    const expression = template.expressions[index];
    if (index < template.quasis.length - 1 && expression) {
      segments.push({
        textStart: text.length,
        sourceStart: expression.start,
        length: marker.length,
        placeholder: true,
      });
      text += marker;
    }
  });
  const toAbsolute = (offset) => {
    for (const segment of segments) {
      if (
        offset >= segment.textStart &&
        offset <= segment.textStart + segment.length
      ) {
        return segment.placeholder
          ? segment.sourceStart
          : segment.sourceStart + (offset - segment.textStart);
      }
    }
    const last = segments.at(-1);
    return last ? last.sourceStart + last.length : 0;
  };
  return { text, toAbsolute };
}

/**
 * Parses a Lit `html` or `css` tagged template into the shared IR. Dynamic
 * `${...}` parts become placeholders, so bindings are marked as dynamic and
 * skipped by value checks while the static markup is still validated.
 *
 * @param {TaggedTemplate} template Tagged template to parse.
 * @param {(offset: number) => { offset: number, line: number, column: number }} lineIndex Maps an absolute offset to a source position.
 * @returns {{ type: 'html', root: import('../core/types.js').TemplateRoot, styles: import('../core/types.js').StyleDeclaration[] } | { type: 'css', styles: import('../core/types.js').StyleDeclaration[] } | null} Parsed markup or CSS, or `null` for other tags.
 */
export function parseTaggedTemplate(template, lineIndex) {
  if (LIT_HTML_TAGS.has(template.tag)) {
    const { text, toAbsolute } = joinTemplate(template);
    const parsed = parseHtml(text, {
      kind: 'lit',
      context: 'unknown',
      locate: (offset) => lineIndex(toAbsolute(offset)),
    });
    return {
      type: 'html',
      root: { kind: 'lit', context: 'unknown', elements: parsed.elements },
      styles: parsed.styles,
    };
  }
  if (LIT_CSS_TAGS.has(template.tag)) {
    const { text, toAbsolute } = joinTemplate(template, '__swc_expr__');
    return {
      type: 'css',
      styles: parseStylesheet(text, {
        locate: (offset) => lineIndex(toAbsolute(offset)),
        origin: 'lit-css',
      }),
    };
  }
  return null;
}

/**
 * Returns the tag name of a `TaggedTemplateExpression` tag node
 * (`html`, `lit.html`, `this.html`).
 *
 * @param {any} tagNode Tag expression node.
 * @returns {string | null} Tag function name, or `null` when the tag is not an identifier or member expression.
 */
export function getTemplateTagName(tagNode) {
  if (tagNode?.type === 'Identifier') {
    return tagNode.name;
  }
  if (
    tagNode?.type === 'MemberExpression' &&
    tagNode.property?.type === 'Identifier'
  ) {
    return tagNode.property.name;
  }
  return null;
}

/**
 * Converts an ESTree `TaggedTemplateExpression` (ESLint, espree, or
 * typescript-estree AST) to a `TaggedTemplate`.
 *
 * @param {any} node ESTree `TaggedTemplateExpression` node.
 * @param {number} [base] Offset added to AST ranges (Markdown code blocks).
 * @returns {TaggedTemplate | null} Tagged template, or `null` when the tag has no simple name.
 */
export function fromTaggedTemplateNode(node, base = 0) {
  const tag = getTemplateTagName(node.tag);
  if (!tag || !node.quasi?.quasis) {
    return null;
  }
  return {
    tag,
    quasis: node.quasi.quasis.map((quasi) => ({
      // The range starts at the opening backtick or the closing `}`.
      start: base + quasi.range[0] + 1,
      raw: quasi.value.raw,
    })),
    expressions: node.quasi.expressions.map((expression) => ({
      start: base + expression.range[0],
      end: base + expression.range[1],
    })),
  };
}

/**
 * Finds tagged templates in raw JS or TS source without a full parser.
 * Used when no parser can read the file (for example TS without
 * typescript-estree). Strings, comments, and nested templates are skipped
 * correctly; regular expression literals are not tokenized.
 *
 * @param {string} source JS or TS source text.
 * @param {{ tags?: Set<string> }} [options] Tag names to collect; defaults to the Lit HTML and CSS tags.
 * @returns {TaggedTemplate[]} Tagged templates with a collected tag.
 */
export function scanTaggedTemplates(source, options = {}) {
  const tags = options.tags ?? new Set([...LIT_HTML_TAGS, ...LIT_CSS_TAGS]);
  /** @type {TaggedTemplate[]} */
  const found = [];

  /**
   * Scans code until `end` is reached or an unbalanced `}` closes an
   * expression. Returns the offset after the scanned region.
   */
  function scanCode(position, stopAtBrace) {
    let depth = 0;
    let i = position;
    while (i < source.length) {
      const char = source[i];
      const next = source[i + 1];
      if (char === '/' && next === '/') {
        const end = source.indexOf('\n', i);
        i = end === -1 ? source.length : end;
        continue;
      }
      if (char === '/' && next === '*') {
        const end = source.indexOf('*/', i + 2);
        i = end === -1 ? source.length : end + 2;
        continue;
      }
      if (char === '"' || char === "'") {
        i = skipString(i, char);
        continue;
      }
      if (char === '`') {
        i = scanTemplate(i);
        continue;
      }
      if (char === '{') {
        depth++;
      } else if (char === '}') {
        if (depth === 0 && stopAtBrace) {
          return i;
        }
        depth--;
      }
      i++;
    }
    return i;
  }

  function skipString(position, quote) {
    let i = position + 1;
    while (i < source.length && source[i] !== quote && source[i] !== '\n') {
      i += source[i] === '\\' ? 2 : 1;
    }
    return i + 1;
  }

  function scanTemplate(position) {
    const tag = readTag(position);
    /** @type {TaggedTemplate} */
    const template = { tag: tag ?? '', quasis: [], expressions: [] };
    let segmentStart = position + 1;
    let i = segmentStart;
    while (i < source.length) {
      const char = source[i];
      if (char === '\\') {
        i += 2;
        continue;
      }
      if (char === '`') {
        template.quasis.push({
          start: segmentStart,
          raw: source.slice(segmentStart, i),
        });
        if (tag && tags.has(tag)) {
          found.push(template);
        }
        return i + 1;
      }
      if (char === '$' && source[i + 1] === '{') {
        template.quasis.push({
          start: segmentStart,
          raw: source.slice(segmentStart, i),
        });
        const end = scanCode(i + 2, true);
        template.expressions.push({ start: i + 2, end });
        segmentStart = end + 1;
        i = segmentStart;
        continue;
      }
      i++;
    }
    return source.length;
  }

  function readTag(backtick) {
    let i = backtick - 1;
    while (i >= 0 && /\s/.test(source[i])) {
      i--;
    }
    const end = i + 1;
    while (i >= 0 && /[\w$]/.test(source[i])) {
      i--;
    }
    const name = source.slice(i + 1, end);
    return name && !/^\d/.test(name) ? name : null;
  }

  scanCode(0, false);
  return found;
}
