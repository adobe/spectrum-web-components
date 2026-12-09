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

import {
  assertionNames,
  assertionOptionsSchema,
  enclosingPlay,
  isAssertionCall,
} from '../utils/play.js';

/**
 * Returns the conditional construct between an assertion and its play
 * function, if any.
 *
 * @param {import('estree').Node} node - The assertion call.
 * @param {import('estree').Node} play - The play function.
 * @returns {import('estree').Node | undefined} The conditional node.
 */
function conditionalAncestor(node, play) {
  let child = node;
  for (let parent = node.parent; parent && parent !== play; ) {
    const conditional =
      (parent.type === 'IfStatement' && child !== parent.test) ||
      parent.type === 'SwitchCase' ||
      parent.type === 'CatchClause' ||
      (parent.type === 'ConditionalExpression' && child !== parent.test) ||
      (parent.type === 'LogicalExpression' && child === parent.right);
    if (conditional) {
      return parent;
    }
    child = parent;
    parent = parent.parent;
  }
  return undefined;
}

/** @type {import('eslint').Rule.RuleModule} */
export default {
  meta: {
    type: 'problem',
    docs: {
      description:
        'Disallow assertions inside `if`, `switch`, `catch`, `?:`, or `&&` in play functions. When the condition is false the assertion never runs and the test still passes.',
    },
    schema: assertionOptionsSchema,
    messages: {
      conditional:
        'This assertion only runs when a condition holds, so the test can pass without it. Assert the condition itself, or split the cases into separate stories.',
    },
  },
  create(context) {
    const assertions = assertionNames(context);
    return {
      CallExpression(node) {
        if (!isAssertionCall(node, assertions)) {
          return;
        }
        const play = enclosingPlay(node);
        if (play && conditionalAncestor(node, play)) {
          context.report({ node, messageId: 'conditional' });
        }
      },
    };
  },
};
