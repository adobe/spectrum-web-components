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

import postcss from 'postcss';

/**
 * @typedef {import('../core/types.js').StyleDeclaration} StyleDeclaration
 * @typedef {import('../core/types.js').ParsedElement} ParsedElement
 * @typedef {(offset: number) => { offset: number, line: number, column: number }} Locate
 */

/**
 * Extracts declarations from a stylesheet (`.css` file, `<style>` element, or
 * Lit `css` template), keeping the selector each declaration applies to.
 *
 * @param {string} text CSS source to parse.
 * @param {{ locate: Locate, origin: StyleDeclaration['origin'] }} ctx Offset locator and the origin to record on each declaration.
 * @returns {StyleDeclaration[]} Declarations found in the stylesheet, or an empty array when it does not parse.
 */
export function parseStylesheet(text, ctx) {
  let root;
  try {
    root = postcss.parse(text);
  } catch {
    return [];
  }
  /** @type {StyleDeclaration[]} */
  const result = [];
  root.walkDecls((decl) => {
    result.push(
      toDeclaration(decl, ctx.locate, ctx.origin, resolveSelector(decl), null)
    );
  });
  return result;
}

/**
 * Extracts declarations from an inline `style` attribute value.
 *
 * @param {string} text Value of the `style` attribute.
 * @param {{ locate: Locate, element: ParsedElement, origin: StyleDeclaration['origin'] }} ctx Offset locator, owner element, and the origin to record on each declaration.
 * @returns {StyleDeclaration[]} Declarations found in the attribute, or an empty array when it does not parse.
 */
export function parseInlineStyle(text, ctx) {
  let root;
  try {
    root = postcss.parse(text);
  } catch {
    return [];
  }
  /** @type {StyleDeclaration[]} */
  const result = [];
  root.each((node) => {
    if (node.type === 'decl') {
      result.push(
        toDeclaration(node, ctx.locate, ctx.origin, null, ctx.element)
      );
    }
  });
  return result;
}

/**
 * Builds a declaration from a property and value, for JSX `style={{ ... }}`.
 *
 * @param {{ property: string, value: string, offset: number, valueOffset: number, element: ParsedElement, lineIndex: Locate }} init Property, value, source offsets, owner element, and offset locator.
 * @returns {StyleDeclaration} Declaration with origin `jsx-style`.
 */
export function createDeclaration({
  property,
  value,
  offset,
  valueOffset,
  element,
  lineIndex,
}) {
  const pos = lineIndex(offset);
  return {
    property: property.startsWith('--') ? property : property.toLowerCase(),
    value,
    important: /!important\s*$/.test(value),
    selector: null,
    element,
    origin: 'jsx-style',
    offset: pos.offset,
    line: pos.line,
    column: pos.column,
    valueOffset,
  };
}

/**
 * @param {import('postcss').Declaration} decl PostCSS declaration node.
 * @param {Locate} locate Maps an offset in the parsed text to an absolute source position.
 * @param {StyleDeclaration['origin']} origin Where the declaration comes from.
 * @param {string | null} selector Full selector the declaration applies to, or `null` for inline styles.
 * @param {ParsedElement | null} element Owner element of an inline style, or `null` for stylesheets.
 * @returns {StyleDeclaration} Declaration in the shared IR.
 */
function toDeclaration(decl, locate, origin, selector, element) {
  const startOffset = decl.source?.start?.offset ?? 0;
  const pos = locate(startOffset);
  const valueStart =
    startOffset + decl.prop.length + (decl.raws.between ?? ':').length;
  return {
    property: decl.prop.startsWith('--') ? decl.prop : decl.prop.toLowerCase(),
    value: decl.value,
    important: Boolean(decl.important),
    selector,
    element,
    origin,
    offset: pos.offset,
    line: pos.line,
    column: pos.column,
    valueOffset: locate(valueStart).offset,
  };
}

/**
 * Resolves the full selector of a declaration, expanding CSS nesting.
 *
 * @param {import('postcss').Declaration} decl PostCSS declaration node.
 * @returns {string | null} Comma-separated full selector, or `null` when the declaration is not inside a rule.
 */
function resolveSelector(decl) {
  /** @type {string[][]} */
  const chain = [];
  let node = decl.parent;
  while (node && node.type !== 'root') {
    if (node.type === 'rule') {
      chain.unshift(node.selectors ?? [node.selector]);
    }
    node = node.parent;
  }
  if (!chain.length) {
    return null;
  }
  let resolved = chain[0];
  for (const selectors of chain.slice(1)) {
    const next = [];
    for (const parentSelector of resolved) {
      for (const child of selectors) {
        next.push(
          child.includes('&')
            ? child.replaceAll('&', parentSelector)
            : `${parentSelector} ${child}`
        );
      }
    }
    resolved = next;
  }
  return resolved.join(', ');
}

/**
 * Returns the Spectrum tags targeted as the subject of a selector, for
 * example `swc-button` for `.toolbar > swc-button:hover`. Selectors that
 * target a descendant, a part, or a pseudo-element are ignored.
 *
 * @param {string | null} selector Selector list to read, or `null`.
 * @returns {string[]} Unique `swc-*` and `sp-*` subject tags.
 */
export function getSelectorSubjectTags(selector) {
  if (!selector) {
    return [];
  }
  const tags = new Set();
  for (const single of splitTopLevel(selector, ',')) {
    const compounds = single
      .trim()
      .split(/\s*[>+~]\s*|\s+(?![^([]*[)\]])/)
      .filter(Boolean);
    const subject = compounds.at(-1) ?? '';
    if (subject.includes('::')) {
      continue;
    }
    const match = /^((?:swc|sp)-[a-z0-9-]+)/.exec(subject);
    if (match) {
      tags.add(match[1]);
    }
  }
  return [...tags];
}

/**
 * @param {string} value Text to split.
 * @param {string} separator Single character to split on.
 * @returns {string[]} Parts of the text split outside parentheses and brackets.
 */
function splitTopLevel(value, separator) {
  const parts = [];
  let depth = 0;
  let current = '';
  for (const char of value) {
    if (char === '(' || char === '[') {
      depth++;
    } else if (char === ')' || char === ']') {
      depth--;
    }
    if (char === separator && depth === 0) {
      parts.push(current);
      current = '';
    } else {
      current += char;
    }
  }
  parts.push(current);
  return parts;
}

/**
 * Returns the Spectrum tag a declaration applies to, if any: the owner
 * element of an inline style, or the subject of a stylesheet selector.
 *
 * @param {StyleDeclaration} declaration Declaration to inspect.
 * @returns {string[]} Spectrum tags the declaration styles.
 */
export function getDeclarationTargets(declaration) {
  if (declaration.element) {
    return /^(swc|sp)-/.test(declaration.element.tagName)
      ? [declaration.element.tagName]
      : [];
  }
  return getSelectorSubjectTags(declaration.selector);
}

/**
 * Finds `var(--name)` references in a value with their absolute offsets.
 *
 * @param {StyleDeclaration} declaration Declaration whose value to scan.
 * @returns {Array<{ name: string, offset: number }>} Referenced custom property names with their absolute offsets.
 */
export function getVarReferences(declaration) {
  const references = [];
  const pattern = /var\(\s*(--[A-Za-z0-9_-]+)/g;
  let match;
  while ((match = pattern.exec(declaration.value))) {
    references.push({
      name: match[1],
      offset:
        declaration.valueOffset + match.index + match[0].indexOf(match[1]),
    });
  }
  return references;
}
