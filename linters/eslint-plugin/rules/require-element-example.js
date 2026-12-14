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
 * Returns the JSDoc block directly above a class declaration, looking past
 * `export` and decorators.
 *
 * @param {import('eslint').SourceCode} sourceCode - The source.
 * @param {import('estree').Node} node - The class node.
 * @returns {import('estree').Comment | undefined} The JSDoc comment.
 */
function classJsdoc(sourceCode, node) {
  let declaration =
    node.parent.type === 'ExportNamedDeclaration' ||
    node.parent.type === 'ExportDefaultDeclaration'
      ? node.parent
      : node;
  const firstDecorator = node.decorators?.[0];
  if (firstDecorator && firstDecorator.range[0] < declaration.range[0]) {
    declaration = firstDecorator;
  }
  return sourceCode
    .getCommentsBefore(declaration)
    .reverse()
    .find(
      (comment) => comment.type === 'Block' && comment.value.startsWith('*')
    );
}

/** @type {import('eslint').Rule.RuleModule} */
export default {
  meta: {
    type: 'suggestion',
    docs: {
      description:
        'Require an `@example` in the JSDoc of every concrete custom element class (a class documented with `@element`).',
    },
    schema: [],
    messages: {
      missing:
        'Add an `@example` with the element\'s markup to the JSDoc of "{{name}}". Concrete element classes document `@element` and `@example` (07_jsdoc-standards.md).',
    },
  },
  create(context) {
    const check = (node) => {
      if (node.abstract) {
        return;
      }
      const comment = classJsdoc(context.sourceCode, node);
      if (
        !comment ||
        !/@element\b/.test(comment.value) ||
        /@example\b/.test(comment.value)
      ) {
        return;
      }
      context.report({
        node: node.id ?? node,
        messageId: 'missing',
        data: { name: node.id?.name ?? 'class' },
      });
    };
    return {
      ClassDeclaration: check,
    };
  },
};
