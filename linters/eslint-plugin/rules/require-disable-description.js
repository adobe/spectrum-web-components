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

const DIRECTIVE = /^\s*(eslint-disable(?:-next-line|-line)?)(?:\s|$)/;
// ESLint splits the description off at whitespace, two or more dashes, and
// whitespace.
const DESCRIPTION = /\s-{2,}\s+\S/;

/**
 * A blanket `eslint-disable` with no rule names also silences this rule, so
 * it can't report that comment. `reportUnusedDisableDirectives` and review
 * catch those.
 *
 * @type {import('eslint').Rule.RuleModule}
 */
export default {
  meta: {
    type: 'suggestion',
    docs: {
      description:
        'Require a reason (`-- reason`) on every `eslint-disable` comment.',
    },
    schema: [],
    messages: {
      missing:
        'Explain why the rule is disabled: add " -- <reason>" to this {{directive}} comment.',
    },
  },
  create(context) {
    return {
      Program() {
        for (const comment of context.sourceCode.getAllComments()) {
          const match = DIRECTIVE.exec(comment.value);
          if (match && !DESCRIPTION.test(comment.value)) {
            context.report({
              loc: comment.loc,
              messageId: 'missing',
              data: { directive: match[1] },
            });
          }
        }
      },
    };
  },
};
