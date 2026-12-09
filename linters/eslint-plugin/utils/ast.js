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

/**
 * Returns the module specifier node of an import, re-export, or dynamic
 * import, or `undefined` for other nodes.
 *
 * @param {import('estree').Node} node - The node.
 * @returns {import('estree').Literal | undefined} The specifier literal.
 */
export function moduleSource(node) {
  const source = node.source;
  if (source && source.type === 'Literal' && typeof source.value === 'string') {
    return source;
  }
  return undefined;
}

/**
 * The visitor keys for every node that carries a module specifier.
 *
 * @param {(node: import('estree').Node, source: import('estree').Literal) => void} check - Called with each specifier.
 * @returns {Record<string, (node: import('estree').Node) => void>} The visitors.
 */
export function moduleVisitors(check) {
  const visit = (node) => {
    const source = moduleSource(node);
    if (source) {
      check(node, source);
    }
  };
  return {
    ImportDeclaration: visit,
    ExportNamedDeclaration: visit,
    ExportAllDeclaration: visit,
    ImportExpression: visit,
  };
}

/**
 * Returns the identifier at the root of a call chain, such as `expect` for
 * `expect(a).not.toBe(b)` or `expect.soft(a)`.
 *
 * @param {import('estree').Node} node - A call expression or callee.
 * @returns {string | undefined} The root identifier name.
 */
export function rootCalleeName(node) {
  let current = node;
  while (current) {
    if (current.type === 'CallExpression') {
      current = current.callee;
    } else if (current.type === 'MemberExpression') {
      current = current.object;
    } else if (current.type === 'ChainExpression') {
      current = current.expression;
    } else if (current.type === 'AwaitExpression') {
      current = current.argument;
    } else {
      break;
    }
  }
  return current?.type === 'Identifier' ? current.name : undefined;
}

/**
 * Whether the node is a function.
 *
 * @param {import('estree').Node} node - The node.
 * @returns {boolean} Whether it is a function.
 */
export function isFunction(node) {
  return (
    node?.type === 'FunctionExpression' ||
    node?.type === 'ArrowFunctionExpression' ||
    node?.type === 'FunctionDeclaration'
  );
}

/**
 * Whether the node is a Storybook `play` function: the value of a `play`
 * property in an object literal.
 *
 * @param {import('estree').Node} node - A function node.
 * @returns {boolean} Whether it is a play function.
 */
export function isPlayFunction(node) {
  const parent = node.parent;
  return (
    isFunction(node) &&
    parent?.type === 'Property' &&
    parent.value === node &&
    !parent.computed &&
    ((parent.key.type === 'Identifier' && parent.key.name === 'play') ||
      (parent.key.type === 'Literal' && parent.key.value === 'play'))
  );
}

/**
 * Visits every node below `root` (not `root` itself), depth first.
 *
 * @param {import('estree').Node} root - The node to walk.
 * @param {import('eslint').SourceCode['visitorKeys']} visitorKeys - Keys per node type.
 * @param {(node: import('estree').Node) => void} callback - Called for each node.
 */
export function walk(root, visitorKeys, callback) {
  const keys = visitorKeys[root.type] ?? [];
  for (const key of keys) {
    const value = root[key];
    const children = Array.isArray(value) ? value : [value];
    for (const child of children) {
      if (child && typeof child.type === 'string') {
        callback(child);
        walk(child, visitorKeys, callback);
      }
    }
  }
}

/**
 * Returns the text of a string literal or a template literal without
 * expressions joined by `${}`.
 *
 * @param {import('estree').Node} node - The node.
 * @returns {string | undefined} The text.
 */
export function literalText(node) {
  if (node.type === 'Literal' && typeof node.value === 'string') {
    return node.value;
  }
  if (node.type === 'TemplateLiteral') {
    return node.quasis.map((quasi) => quasi.value.raw).join('${}');
  }
  return undefined;
}
