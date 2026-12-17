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

import { createElement } from '../core/types.js';
import { camelToKebab, pascalToKebab } from '../core/utils.js';
import { createDeclaration } from './css-adapter.js';

/**
 * @typedef {import('../core/types.js').ParsedElement} ParsedElement
 * @typedef {import('../core/types.js').StyleDeclaration} StyleDeclaration
 *
 * @typedef {object} JsxContext
 * @property {number} base Offset added to AST ranges.
 * @property {(offset: number) => { offset: number, line: number, column: number }} lineIndex
 * @property {StyleDeclaration[]} styles Collects `style` declarations.
 * @property {(node: any) => void} visitNested Visits code that is not a JSX child (attribute expressions).
 */

/** React props that never reach the DOM. */
const REACT_ONLY_PROPS = new Set([
  'key',
  'ref',
  'children',
  'dangerouslySetInnerHTML',
  'suppressHydrationWarning',
  'suppressContentEditableWarning',
]);

/** React prop names that differ from their HTML attribute. */
const REACT_PROP_ALIASES = {
  className: 'class',
  htmlFor: 'for',
  tabIndex: 'tabindex',
  readOnly: 'readonly',
  maxLength: 'maxlength',
  minLength: 'minlength',
  autoComplete: 'autocomplete',
  autoFocus: 'autofocus',
  inputMode: 'inputmode',
  contentEditable: 'contenteditable',
  spellCheck: 'spellcheck',
  crossOrigin: 'crossorigin',
};

/**
 * Resolves a JSX element name to a DOM tag name.
 *
 * - `swc-button`, `sp-action-menu` (custom elements) are kept as-is.
 * - `SwcButton`, `SpActionMenu`, `Swc.Button` (React wrappers) become kebab-case tags.
 * - Other PascalCase names are opaque React components.
 *
 * @param {any} nameNode JSX element name node.
 * @returns {{ tagName: string, rawTagName: string, opaque: boolean }} DOM tag name, name as written, and whether the element is an opaque component.
 */
export function resolveJsxTagName(nameNode) {
  const raw = jsxNameToString(nameNode);
  if (/^[a-z]/.test(raw) && !raw.includes('.')) {
    return { tagName: raw.toLowerCase(), rawTagName: raw, opaque: false };
  }
  const flat = raw.replace(/\./g, '');
  if (/^(Swc|Sp)[A-Z0-9]/.test(flat)) {
    return { tagName: pascalToKebab(flat), rawTagName: raw, opaque: false };
  }
  return { tagName: raw, rawTagName: raw, opaque: true };
}

function jsxNameToString(node) {
  if (node.type === 'JSXIdentifier') {
    return node.name;
  }
  if (node.type === 'JSXMemberExpression') {
    return `${jsxNameToString(node.object)}.${node.property.name}`;
  }
  if (node.type === 'JSXNamespacedName') {
    return `${node.namespace.name}:${node.name.name}`;
  }
  return '';
}

/**
 * Normalizes a JSX prop name to its HTML attribute name.
 *
 * @param {string} prop JSX prop name.
 * @returns {{ name: string, bindingType?: '@' } | null} `null` for React-only props.
 */
export function normalizeJsxAttributeName(prop) {
  if (REACT_ONLY_PROPS.has(prop)) {
    return null;
  }
  if (/^on[A-Z]/.test(prop)) {
    return { name: prop.slice(2).toLowerCase(), bindingType: '@' };
  }
  if (REACT_PROP_ALIASES[prop]) {
    return { name: REACT_PROP_ALIASES[prop] };
  }
  if (prop.includes('-') || prop.includes(':')) {
    return { name: prop.toLowerCase() };
  }
  return { name: camelToKebab(prop) };
}

/**
 * Converts a JSX element or fragment into IR elements. Fragments return
 * their children. Nested JSX in child expressions (`{cond && <SwcTab />}`,
 * `{items.map(...)}`) becomes children of the enclosing element.
 *
 * @param {any} node `JSXElement` or `JSXFragment`.
 * @param {ParsedElement | null} parent Parent element, or `null` at the root.
 * @param {JsxContext} ctx Offset, location, and style collection context.
 * @returns {ParsedElement[]} Converted elements.
 */
export function convertJsx(node, parent, ctx) {
  if (node.type === 'JSXFragment') {
    return convertJsxChildren(node.children, parent, ctx);
  }
  const opening = node.openingElement;
  const { tagName, rawTagName, opaque } = resolveJsxTagName(opening.name);
  const pos = ctx.lineIndex(ctx.base + node.range[0]);
  const element = createElement({
    tagName,
    rawTagName,
    parent,
    opaque,
    source: 'jsx',
    offset: pos.offset,
    line: pos.line,
    column: pos.column,
  });
  element.tagNameRanges.push([
    ctx.base + opening.name.range[0],
    ctx.base + opening.name.range[1],
  ]);
  if (node.closingElement) {
    element.tagNameRanges.push([
      ctx.base + node.closingElement.name.range[0],
      ctx.base + node.closingElement.name.range[1],
    ]);
  }

  for (const attr of opening.attributes) {
    if (attr.type === 'JSXSpreadAttribute') {
      element.hasSpread = true;
      ctx.visitNested(attr.argument);
      continue;
    }
    convertAttribute(attr, element, ctx);
  }

  element.children = convertJsxChildren(node.children, element, ctx);
  return [element];
}

/**
 * @param {any} attr JSX attribute node.
 * @param {ParsedElement} element Element that receives the attribute.
 * @param {JsxContext} ctx Offset, location, and style collection context.
 */
function convertAttribute(attr, element, ctx) {
  const rawName = jsxNameToString(attr.name);
  const normalized = normalizeJsxAttributeName(rawName);
  const pos = ctx.lineIndex(ctx.base + attr.range[0]);
  let value = '';
  let isDynamic = false;
  let valueRange;
  const valueNode = attr.value;

  if (valueNode?.type === 'Literal') {
    value = String(valueNode.value ?? '');
    valueRange = [
      ctx.base + valueNode.range[0] + 1,
      ctx.base + valueNode.range[1] - 1,
    ];
  } else if (valueNode?.type === 'JSXExpressionContainer') {
    const expression = valueNode.expression;
    const literal = getStaticValue(expression);
    if (literal === undefined) {
      isDynamic = true;
      value = null;
      if (rawName === 'style' && expression.type === 'ObjectExpression') {
        collectStyleObject(expression, element, ctx);
      } else {
        ctx.visitNested(expression);
      }
    } else if (literal === false || literal === null) {
      return;
    } else {
      value = literal === true ? '' : String(literal);
      if (typeof literal === 'string' && expression.type === 'Literal') {
        valueRange = [
          ctx.base + expression.range[0] + 1,
          ctx.base + expression.range[1] - 1,
        ];
      }
    }
  } else if (valueNode) {
    isDynamic = true;
    value = null;
    ctx.visitNested(valueNode);
  }

  if (!normalized) {
    return;
  }
  element.attributes.set(normalized.name, {
    name: normalized.name,
    rawName,
    value,
    isDynamic,
    bindingType: normalized.bindingType,
    offset: pos.offset,
    line: pos.line,
    col: pos.column,
    column: pos.column,
    valueRange,
  });

  if (
    normalized.name === 'style' &&
    typeof value === 'string' &&
    valueNode?.type === 'Literal'
  ) {
    // Inline string styles in JSX are rare; reuse the declaration factory.
    for (const part of value.split(';')) {
      const [property, ...rest] = part.split(':');
      if (property?.trim() && rest.length) {
        const offset = ctx.base + valueNode.range[0] + 1 + value.indexOf(part);
        ctx.styles.push(
          createDeclaration({
            property: property.trim(),
            value: rest.join(':').trim(),
            offset,
            valueOffset: offset + part.indexOf(':') + 1,
            element,
            lineIndex: ctx.lineIndex,
          })
        );
      }
    }
  }
}

/**
 * Returns the value of a literal expression, or `undefined` when dynamic.
 *
 * @param {any} expression ESTree expression node.
 * @returns {string | number | boolean | null | undefined} Static value of the expression.
 */
function getStaticValue(expression) {
  if (expression.type === 'Literal' && !expression.regex) {
    return expression.value;
  }
  if (
    expression.type === 'TemplateLiteral' &&
    expression.expressions.length === 0
  ) {
    return expression.quasis[0].value.cooked;
  }
  if (expression.type === 'Identifier' && expression.name === 'undefined') {
    return null;
  }
  return undefined;
}

/**
 * Collects `style={{ display: 'flex', '--swc-button-x': '...' }}` entries.
 *
 * @param {any} objectExpression ESTree `ObjectExpression` passed to `style`.
 * @param {ParsedElement} element Element that owns the style.
 * @param {JsxContext} ctx Offset, location, and style collection context.
 */
function collectStyleObject(objectExpression, element, ctx) {
  for (const property of objectExpression.properties) {
    if (property.type !== 'Property' || property.computed) {
      continue;
    }
    const key =
      property.key.type === 'Identifier'
        ? property.key.name
        : String(property.key.value);
    const value = getStaticValue(property.value);
    if (value === undefined || value === null) {
      continue;
    }
    ctx.styles.push(
      createDeclaration({
        property: key.startsWith('--') ? key : camelToKebab(key),
        value: String(value),
        offset: ctx.base + property.range[0],
        valueOffset: ctx.base + property.value.range[0] + 1,
        element,
        lineIndex: ctx.lineIndex,
      })
    );
  }
}

/**
 * @param {any[]} children JSX child nodes.
 * @param {ParsedElement | null} parent Parent element, or `null` at the root.
 * @param {JsxContext} ctx Offset, location, and style collection context.
 * @returns {ParsedElement[]} Elements rendered by the children.
 */
function convertJsxChildren(children, parent, ctx) {
  /** @type {ParsedElement[]} */
  const result = [];
  for (const child of children) {
    if (child.type === 'JSXText') {
      if (parent && child.value.trim()) {
        parent.hasTextContent = true;
      }
    } else if (child.type === 'JSXElement' || child.type === 'JSXFragment') {
      result.push(...convertJsx(child, parent, ctx));
    } else if (child.type === 'JSXExpressionContainer') {
      if (child.expression.type === 'JSXEmptyExpression') {
        continue;
      }
      const literal = getStaticValue(child.expression);
      if (parent && literal !== undefined) {
        if (
          typeof literal === 'string'
            ? literal.trim()
            : literal !== null && literal !== false
        ) {
          parent.hasTextContent = true;
        }
        continue;
      }
      if (parent) {
        parent.hasDynamicContent = true;
      }
      result.push(...findJsxInExpression(child.expression, parent, ctx));
    }
  }
  return result;
}

/**
 * Finds JSX rendered by an expression in child position, such as
 * conditionals, logical expressions, and `.map()` callbacks.
 *
 * @param {any} node Expression node in child position.
 * @param {ParsedElement | null} parent Parent element, or `null` at the root.
 * @param {JsxContext} ctx Offset, location, and style collection context.
 * @returns {ParsedElement[]} Elements rendered by the expression.
 */
function findJsxInExpression(node, parent, ctx) {
  /** @type {ParsedElement[]} */
  const result = [];
  const visit = (current) => {
    if (!current || typeof current.type !== 'string') {
      return;
    }
    if (current.type === 'JSXElement' || current.type === 'JSXFragment') {
      result.push(...convertJsx(current, parent, ctx));
      return;
    }
    if (current.type === 'TaggedTemplateExpression') {
      ctx.visitNested(current);
      return;
    }
    for (const key of Object.keys(current)) {
      if (key === 'parent' || key === 'range' || key === 'loc') {
        continue;
      }
      const value = current[key];
      if (Array.isArray(value)) {
        value.forEach(visit);
      } else if (value && typeof value === 'object') {
        visit(value);
      }
    }
  };
  visit(node);
  return result;
}
