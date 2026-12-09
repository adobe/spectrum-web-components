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

import { isFunction, rootCalleeName } from '../utils/ast.js';

const SLEEP_HELPERS = new Set(['wait', 'sleep', 'delay', 'aTimeout']);

const calleeName = (node) => {
  const callee =
    node.callee.type === 'ChainExpression'
      ? node.callee.expression
      : node.callee;
  if (callee.type === 'Identifier') {
    return callee.name;
  }
  if (
    callee.type === 'MemberExpression' &&
    !callee.computed &&
    callee.property.type === 'Identifier'
  ) {
    return callee.property.name;
  }
  return undefined;
};

/**
 * Whether a `setTimeout` call only resolves the `new Promise()` it sits in,
 * the usual sleep idiom: `new Promise((r) => setTimeout(r, 100))`. A timer
 * that rejects (a timeout guard) is not a sleep.
 *
 * @param {import('estree').CallExpression} node - The `setTimeout` call.
 * @returns {boolean} Whether the call only waits.
 */
function isPromiseSleep(node) {
  let executor;
  for (let parent = node.parent; parent; parent = parent.parent) {
    if (isFunction(parent)) {
      executor = parent;
      break;
    }
  }
  const newPromise = executor?.parent;
  if (
    newPromise?.type !== 'NewExpression' ||
    newPromise.callee.type !== 'Identifier' ||
    newPromise.callee.name !== 'Promise' ||
    executor.params[0]?.type !== 'Identifier'
  ) {
    return false;
  }
  const resolve = executor.params[0].name;
  const [callback] = node.arguments;
  if (callback?.type === 'Identifier') {
    return callback.name === resolve;
  }
  if (isFunction(callback)) {
    const body = callback.body;
    const call =
      body.type === 'CallExpression'
        ? body
        : body.type === 'BlockStatement' &&
            body.body.length === 1 &&
            body.body[0].type === 'ExpressionStatement'
          ? body.body[0].expression
          : undefined;
    return (
      call?.type === 'CallExpression' &&
      call.callee.type === 'Identifier' &&
      call.callee.name === resolve
    );
  }
  return false;
}

/** @type {import('eslint').Rule.RuleModule} */
export default {
  meta: {
    type: 'problem',
    docs: {
      description:
        'Disallow real-time sleeps in tests (`new Promise((r) => setTimeout(r, n))`, `wait(n)`, `waitForTimeout(n)`). They make tests slow and flaky and hide timing bugs.',
    },
    schema: [],
    messages: {
      sleep:
        "Don't wait for real time. Wait for observable state with `waitFor()` or an event, or control time with fake timers (07_avoiding-flaky-tests.md).",
    },
  },
  create(context) {
    return {
      CallExpression(node) {
        const name = calleeName(node);
        if (
          name === 'waitForTimeout' ||
          (name === 'setTimeout' && isPromiseSleep(node)) ||
          (SLEEP_HELPERS.has(name) &&
            rootCalleeName(node) === name &&
            node.arguments.length > 0)
        ) {
          context.report({ node, messageId: 'sleep' });
        }
      },
    };
  },
};
