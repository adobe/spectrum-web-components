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
  assertionCalls,
  assertionNames,
  assertionOptionsSchema,
  isPlayFunction,
} from '../utils/play.js';

/** @type {import('eslint').Rule.RuleModule} */
export default {
  meta: {
    type: 'problem',
    docs: {
      description:
        'Require every Storybook `play` function in a test file to assert something, so the test fails when the feature breaks.',
    },
    schema: assertionOptionsSchema,
    messages: {
      missing:
        'This play function never calls `expect()`, so it passes even when the feature is broken. Assert the outcome, or delete the test.',
    },
  },
  create(context) {
    const assertions = assertionNames(context);
    const check = (node) => {
      if (!isPlayFunction(node)) {
        return;
      }
      if (assertionCalls(node, context.sourceCode, assertions).length === 0) {
        context.report({ node: node.parent.key, messageId: 'missing' });
      }
    };
    return {
      FunctionExpression: check,
      ArrowFunctionExpression: check,
    };
  },
};
