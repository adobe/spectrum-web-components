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

import { walk } from '../utils/ast.js';
import {
  assertionCalls,
  assertionNames,
  assertionOptionsSchema,
  enclosingFunction,
  isPlayFunction,
} from '../utils/play.js';

/** @type {import('eslint').Rule.RuleModule} */
export default {
  meta: {
    type: 'problem',
    docs: {
      description:
        'Disallow `return` in a play function before its first assertion. The test then passes with no assertions, for example in browsers without a feature.',
    },
    schema: assertionOptionsSchema,
    messages: {
      early:
        'This `return` skips every assertion, so the test reports "passed" without checking anything. Assert the expected result for each browser, or exclude the story with a `!test` tag and a `test-exempt:` reason.',
    },
  },
  create(context) {
    const assertions = assertionNames(context);
    const check = (node) => {
      if (!isPlayFunction(node)) {
        return;
      }
      const [first] = assertionCalls(node, context.sourceCode, assertions);
      walk(node, context.sourceCode.visitorKeys, (child) => {
        if (
          child.type === 'ReturnStatement' &&
          enclosingFunction(child) === node &&
          (!first || child.range[1] <= first.range[0])
        ) {
          context.report({ node: child, messageId: 'early' });
        }
      });
    };
    return {
      FunctionExpression: check,
      ArrowFunctionExpression: check,
    };
  },
};
