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

import { isFunction, isPlayFunction, rootCalleeName, walk } from './ast.js';

export const DEFAULT_ASSERTIONS = ['expect', 'assert'];

/**
 * Whether a call is an assertion: a call of one of `assertions` (for
 * example `expect(x)` or `expect.soft(x)`), or it
 * runs another story's play function (`Story.play?.(context)`), which holds
 * the assertions.
 *
 * @param {import('estree').CallExpression} node - The call.
 * @param {Set<string>} assertions - Assertion function names.
 * @returns {boolean} Whether the call asserts.
 */
export function isAssertionCall(node, assertions) {
  const callee =
    node.callee.type === 'ChainExpression'
      ? node.callee.expression
      : node.callee;
  // Match the `expect(x)` call itself, not the `.toBe()` chained on it.
  if (
    (callee.type === 'Identifier' || callee.type === 'MemberExpression') &&
    assertions.has(rootCalleeName(callee)) &&
    (callee.type === 'Identifier' || callee.object.type === 'Identifier')
  ) {
    return true;
  }
  return (
    callee.type === 'MemberExpression' &&
    !callee.computed &&
    callee.property.type === 'Identifier' &&
    callee.property.name === 'play'
  );
}

/**
 * Returns the assertion calls in a play function, including those in nested
 * callbacks such as `step()` bodies, in source order.
 *
 * @param {import('estree').Node} play - The play function.
 * @param {import('eslint').SourceCode} sourceCode - The source.
 * @param {Set<string>} assertions - Assertion function names.
 * @returns {import('estree').CallExpression[]} The calls.
 */
export function assertionCalls(play, sourceCode, assertions) {
  const helpers = assertingHelpers(sourceCode, assertions);
  const calls = [];
  walk(play, sourceCode.visitorKeys, (node) => {
    if (
      node.type === 'CallExpression' &&
      (isAssertionCall(node, assertions) ||
        (node.callee.type === 'Identifier' && helpers.has(node.callee.name)))
    ) {
      calls.push(node);
    }
  });
  return calls.sort((a, b) => a.range[0] - b.range[0]);
}

const helperCache = new WeakMap();

/**
 * Returns the names of the module-level functions in the file that assert,
 * directly or through another such function, such as
 * `const openTooltip = async (el) => { await waitFor(() => expect(...)); }`.
 * A play function that calls one of them asserts.
 *
 * @param {import('eslint').SourceCode} sourceCode - The source.
 * @param {Set<string>} assertions - Assertion function names.
 * @returns {Set<string>} The helper names.
 */
function assertingHelpers(sourceCode, assertions) {
  const cached = helperCache.get(sourceCode.ast);
  if (cached) {
    return cached;
  }
  /** @type {Map<string, import('estree').Node>} */
  const functions = new Map();
  for (let statement of sourceCode.ast.body) {
    if (statement.type === 'ExportNamedDeclaration' && statement.declaration) {
      statement = statement.declaration;
    }
    if (statement.type === 'FunctionDeclaration' && statement.id) {
      functions.set(statement.id.name, statement);
    } else if (statement.type === 'VariableDeclaration') {
      for (const declarator of statement.declarations) {
        if (
          declarator.id.type === 'Identifier' &&
          declarator.init &&
          isFunction(declarator.init)
        ) {
          functions.set(declarator.id.name, declarator.init);
        }
      }
    }
  }
  const helpers = new Set();
  let changed = true;
  while (changed) {
    changed = false;
    for (const [name, fn] of functions) {
      if (helpers.has(name)) {
        continue;
      }
      let asserts = false;
      walk(fn, sourceCode.visitorKeys, (node) => {
        if (
          node.type === 'CallExpression' &&
          (isAssertionCall(node, assertions) ||
            (node.callee.type === 'Identifier' &&
              helpers.has(node.callee.name)))
        ) {
          asserts = true;
        }
      });
      if (asserts) {
        helpers.add(name);
        changed = true;
      }
    }
  }
  helperCache.set(sourceCode.ast, helpers);
  return helpers;
}

/**
 * Schema and option reader shared by the play-function rules.
 */
export const assertionOptionsSchema = [
  {
    type: 'object',
    properties: {
      assertionFunctions: { type: 'array', items: { type: 'string' } },
    },
    additionalProperties: false,
  },
];

/**
 * Reads the `assertionFunctions` option.
 *
 * @param {import('eslint').Rule.RuleContext} context - The rule context.
 * @returns {Set<string>} The assertion function names.
 */
export function assertionNames(context) {
  const [{ assertionFunctions = DEFAULT_ASSERTIONS } = {}] = context.options;
  return new Set(assertionFunctions);
}

/**
 * Returns the nearest enclosing function of a node.
 *
 * @param {import('estree').Node} node - The node.
 * @returns {import('estree').Node | undefined} The function.
 */
export function enclosingFunction(node) {
  for (let parent = node.parent; parent; parent = parent.parent) {
    if (isFunction(parent)) {
      return parent;
    }
  }
  return undefined;
}

/**
 * Returns the play function that contains a node, crossing nested callbacks.
 *
 * @param {import('estree').Node} node - The node.
 * @returns {import('estree').Node | undefined} The play function.
 */
export function enclosingPlay(node) {
  for (let parent = node.parent; parent; parent = parent.parent) {
    if (isPlayFunction(parent)) {
      return parent;
    }
  }
  return undefined;
}

export { isPlayFunction };
