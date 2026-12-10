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

/** @type {import('eslint').Rule.RuleModule} */
export default {
  meta: {
    type: 'suggestion',
    docs: {
      description:
        'Disallow JSDoc above story exports. Story prose lives in the per-unit MDX; only the meta object keeps JSDoc.',
    },
    schema: [],
    messages: {
      rejected:
        "Move this prose to the per-unit MDX next to `<Canvas of={Stories.{{name}}} />`. Story exports don't carry JSDoc (stories-format.md). Use a `//` comment for notes to maintainers.",
    },
  },
  create(context) {
    const sourceCode = context.sourceCode;
    return {
      'Program > ExportNamedDeclaration > VariableDeclaration'(node) {
        const exportNode = node.parent;
        const comment = sourceCode
          .getCommentsBefore(exportNode)
          .reverse()
          .find((c) => c.type === 'Block' && c.value.startsWith('*'));
        if (!comment) {
          return;
        }
        // Only line comments may sit between the JSDoc and the export.
        const between = sourceCode.text
          .slice(comment.range[1], exportNode.range[0])
          .replace(/\/\/[^\n]*/g, '');
        if (between.trim() !== '') {
          return;
        }
        const [declarator] = node.declarations;
        const name =
          declarator?.id.type === 'Identifier' ? declarator.id.name : '';
        // The meta object keeps its JSDoc: it renders the docs page lead.
        if (name === 'meta') {
          return;
        }
        context.report({
          loc: comment.loc,
          messageId: 'rejected',
          data: { name },
        });
      },
    };
  },
};
