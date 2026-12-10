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

import { literalText } from '../utils/ast.js';

const LEGACY = [
  {
    pattern: /--spectrum-[\w-]+/,
    hint: 'gen2 tokens are `--swc-*` (for example `--swc-gray-300`) or `token("...")` in CSS.',
  },
  {
    pattern: /--mod-[\w-]+/,
    hint: 'gen2 components expose `--swc-*` custom properties, not `--mod-*`.',
  },
  {
    pattern: /<\/?sp-[a-z][\w-]*/,
    hint: '`sp-*` are gen1 elements. Use the `swc-*` element.',
  },
];

const TAG_NAME = /^sp-[a-z][a-z0-9]*(-[a-z0-9]+)*$/;

/** @type {import('eslint').Rule.RuleModule} */
export default {
  meta: {
    type: 'problem',
    docs: {
      description:
        'Disallow gen1 names in gen2 code: `--spectrum-*` and `--mod-*` custom properties, and `sp-*` elements in templates, strings, and JSDoc.',
    },
    schema: [],
    messages: {
      legacy: '"{{name}}" is a gen1 name. {{hint}}',
    },
  },
  create(context) {
    const check = (text, report) => {
      for (const { pattern, hint } of LEGACY) {
        const match = pattern.exec(text);
        if (match) {
          report({ name: match[0].replace(/^<\/?/, '<'), hint });
          return;
        }
      }
      if (TAG_NAME.test(text)) {
        report({ name: text, hint: LEGACY[2].hint });
      }
    };

    return {
      Literal(node) {
        const text = literalText(node);
        if (text !== undefined) {
          check(text, (data) =>
            context.report({ node, messageId: 'legacy', data })
          );
        }
      },
      TemplateLiteral(node) {
        for (const quasi of node.quasis) {
          check(quasi.value.raw, (data) =>
            context.report({ node: quasi, messageId: 'legacy', data })
          );
        }
      },
      Program() {
        for (const comment of context.sourceCode.getAllComments()) {
          if (comment.type === 'Block' && comment.value.startsWith('*')) {
            check(comment.value, (data) =>
              context.report({ loc: comment.loc, messageId: 'legacy', data })
            );
          }
        }
      },
    };
  },
};
