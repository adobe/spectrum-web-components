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

import { parse, parseFragment } from 'parse5';

import { createElement } from '../core/types.js';
import { parseInlineStyle, parseStylesheet } from './css-adapter.js';

/**
 * Placeholder for Lit `${...}` expressions. The zero-width spaces keep it
 * out of real markup, and parse5 accepts it in text, attribute values, and
 * attribute names.
 */
export const EXPR_MARKER = '\u200B__swc_expr__\u200B';

/**
 * @typedef {import('../core/types.js').ParsedElement} ParsedElement
 * @typedef {import('../core/types.js').StyleDeclaration} StyleDeclaration
 *
 * @typedef {object} HtmlParseContext
 * @property {(offset: number) => { offset: number, line: number, column: number }} locate
 *   Maps an offset inside `text` to an absolute source position.
 * @property {'html' | 'lit'} [kind]
 * @property {'document' | 'fragment' | 'unknown'} [context]
 */

/**
 * Parses HTML (a full document or a fragment) into the shared IR.
 *
 * @param {string} text HTML source to parse.
 * @param {HtmlParseContext} ctx Offset locator, source kind, and fragment context.
 * @returns {{ elements: ParsedElement[], styles: StyleDeclaration[], context: 'document' | 'fragment' | 'unknown' }} Top-level elements, collected style declarations, and the resolved document context.
 */
export function parseHtml(text, ctx) {
  const kind = ctx.kind ?? 'html';
  const isDocument =
    kind === 'html' && /^\s*(<!doctype|<html[\s>])/i.test(text);
  const root = isDocument
    ? parse(text, { sourceCodeLocationInfo: true })
    : parseFragment(text, { sourceCodeLocationInfo: true });

  /** @type {StyleDeclaration[]} */
  const styles = [];
  const elements = convertChildren(
    root.childNodes ?? [],
    null,
    text,
    ctx,
    kind,
    styles
  );
  return {
    elements,
    styles,
    context: isDocument ? 'document' : (ctx.context ?? 'fragment'),
  };
}

/**
 * @param {any[]} nodes parse5 child nodes to convert.
 * @param {ParsedElement | null} parent Parent element of the nodes, or `null` at the root.
 * @param {string} text Full parsed text, used to read raw tag and attribute names.
 * @param {HtmlParseContext} ctx Offset locator, source kind, and fragment context.
 * @param {'html' | 'lit'} kind Source kind; `lit` enables Lit binding prefixes.
 * @param {StyleDeclaration[]} styles Collects style declarations found while converting.
 * @returns {ParsedElement[]} Converted elements; text and comment nodes are skipped.
 */
function convertChildren(nodes, parent, text, ctx, kind, styles) {
  /** @type {ParsedElement[]} */
  const result = [];
  for (const node of nodes) {
    if (node.nodeName === '#text') {
      if (parent) {
        const value = node.value ?? '';
        if (value.includes(EXPR_MARKER)) {
          parent.hasDynamicContent = true;
        }
        if (value.split(EXPR_MARKER).join('').trim()) {
          parent.hasTextContent = true;
        }
      }
      continue;
    }
    if (!node.tagName) {
      continue;
    }
    const element = convertElement(node, parent, text, ctx, kind, styles);
    if (element) {
      result.push(element);
    }
  }
  return result;
}

/**
 * @returns {ParsedElement | null} Converted element.
 */
function convertElement(node, parent, text, ctx, kind, styles) {
  const location = node.sourceCodeLocation;
  // parse5 synthesizes `<html>`, `<head>`, and `<body>` without locations.
  const start = location ? ctx.locate(location.startOffset) : ctx.locate(0);
  const element = createElement({
    tagName: node.tagName,
    rawTagName: location
      ? text.slice(
          location.startOffset + 1,
          location.startOffset + 1 + node.tagName.length
        )
      : node.tagName,
    parent,
    source: kind,
    offset: start.offset,
    line: start.line,
    column: start.column,
  });

  if (location) {
    const nameStart = ctx.locate(location.startOffset + 1).offset;
    element.tagNameRanges.push([nameStart, nameStart + node.tagName.length]);
    if (location.endTag) {
      const endStart = ctx.locate(location.endTag.startOffset + 2).offset;
      element.tagNameRanges.push([endStart, endStart + node.tagName.length]);
    }
  }

  /** @type {Map<string, number>} */
  const localValueStarts = new Map();
  for (const attr of node.attrs ?? []) {
    const attrLocation = location?.attrs?.[attr.name];
    if (attr.name.includes(EXPR_MARKER) || attr.name.includes('\u200b')) {
      element.hasSpread = true;
      continue;
    }
    let name = attr.name;
    let bindingType;
    if (kind === 'lit' && /^[.?@]/.test(name)) {
      bindingType = /** @type {'.' | '?' | '@'} */ (name[0]);
      name = name.slice(1);
    }
    const isDynamic = attr.value.includes(EXPR_MARKER);
    const pos = attrLocation ? ctx.locate(attrLocation.startOffset) : start;
    const rawAttr = attrLocation
      ? text.slice(attrLocation.startOffset, attrLocation.endOffset)
      : attr.name;
    /** @type {import('../core/types.js').ParsedAttribute} */
    const parsed = {
      name,
      rawName: rawAttr.split('=')[0].trim() || attr.name,
      value: isDynamic ? null : attr.value,
      isDynamic,
      ...(isDynamic
        ? {
            staticTokens: attr.value
              .split(/\s+/)
              .filter((token) => token && !token.includes(EXPR_MARKER)),
          }
        : {}),
      bindingType,
      offset: pos.offset,
      line: pos.line,
      col: pos.column,
      column: pos.column,
    };
    if (!isDynamic && attrLocation) {
      const valueStart = findValueStart(rawAttr);
      if (valueStart !== -1) {
        localValueStarts.set(name, attrLocation.startOffset + valueStart);
        const absStart = ctx.locate(
          attrLocation.startOffset + valueStart
        ).offset;
        parsed.valueRange = [
          absStart,
          absStart + rawValueLength(rawAttr, valueStart),
        ];
      }
    }
    element.attributes.set(name, parsed);
  }

  const childNodes =
    node.tagName === 'template' && node.content
      ? node.content.childNodes
      : (node.childNodes ?? []);

  if (node.tagName === 'style') {
    const textNode = childNodes.find((child) => child.nodeName === '#text');
    if (textNode?.sourceCodeLocation) {
      const base = textNode.sourceCodeLocation.startOffset;
      styles.push(
        ...parseStylesheet(textNode.value, {
          locate: (offset) => ctx.locate(base + offset),
          origin: 'style-element',
        })
      );
    }
    return element;
  }

  const style = element.attributes.get('style');
  const styleStart = localValueStarts.get('style');
  if (style?.value && styleStart !== undefined) {
    styles.push(
      ...parseInlineStyle(style.value, {
        locate: (offset) => ctx.locate(styleStart + offset),
        element,
        origin: 'style-attribute',
      })
    );
  }

  element.children = convertChildren(
    childNodes,
    element,
    text,
    ctx,
    kind,
    styles
  );
  return element;
}

/**
 * @param {string} rawAttr Source text of one attribute, for example `variant="cta"`.
 * @returns {number} Offset of the first value character, or -1 for boolean attributes.
 */
function findValueStart(rawAttr) {
  const equals = rawAttr.indexOf('=');
  if (equals === -1) {
    return -1;
  }
  let i = equals + 1;
  while (/\s/.test(rawAttr[i] ?? '')) {
    i++;
  }
  return rawAttr[i] === '"' || rawAttr[i] === "'" ? i + 1 : i;
}

function rawValueLength(rawAttr, valueStart) {
  const quote = rawAttr[valueStart - 1];
  const end =
    quote === '"' || quote === "'"
      ? rawAttr.lastIndexOf(quote)
      : rawAttr.length;
  return Math.max(0, end - valueStart);
}
