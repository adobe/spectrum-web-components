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

const REASON = /test-exempt:\s*\S/;

/** @type {import('eslint').Rule.RuleModule} */
export default {
  meta: {
    type: 'problem',
    docs: {
      description:
        "Require a `// test-exempt: <reason>` comment next to every `'!test'` story tag. The tag removes the story from Vitest and from the axe accessibility scan.",
    },
    schema: [],
    messages: {
      missing:
        "`'!test'` removes this story from Vitest and from the axe scan. Add a `// test-exempt: <reason>` comment on the line above or at the end of this line. For a single axe rule, prefer `parameters.a11y.exclude` or `parameters.a11y.disabledRules`.",
    },
  },
  create(context) {
    const sourceCode = context.sourceCode;
    return {
      Literal(node) {
        if (
          node.value !== '!test' ||
          node.parent?.type !== 'ArrayExpression' ||
          node.parent.parent?.type !== 'Property'
        ) {
          return;
        }
        const property = node.parent.parent;
        const line = node.loc.start.line;
        const nearby = sourceCode
          .getAllComments()
          .filter(
            (comment) =>
              comment.loc.end.line === property.loc.start.line - 1 ||
              comment.loc.start.line === line ||
              (comment.loc.start.line >= property.loc.start.line &&
                comment.loc.end.line <= property.loc.end.line)
          );
        if (!nearby.some((comment) => REASON.test(comment.value))) {
          context.report({ node, messageId: 'missing' });
        }
      },
    };
  },
};
