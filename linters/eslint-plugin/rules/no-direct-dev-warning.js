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

const unwrap = (node) =>
  node?.type === 'ChainExpression' ? node.expression : node;

const propertyName = (node) =>
  !node.computed && node.property.type === 'Identifier'
    ? node.property.name
    : undefined;

/**
 * Whether `node` is `window.__swc` or `globalThis.__swc`.
 *
 * @param {import('estree').Node} node - The node.
 * @returns {boolean} Whether it reads the dev-mode API object.
 */
function isSwcGlobal(node) {
  const target = unwrap(node);
  return (
    target?.type === 'MemberExpression' &&
    propertyName(target) === '__swc' &&
    target.object.type === 'Identifier' &&
    ['window', 'globalThis', 'self'].includes(target.object.name)
  );
}

/** @type {import('eslint').Rule.RuleModule} */
export default {
  meta: {
    type: 'suggestion',
    docs: {
      description:
        'Disallow reading `window.__swc.warn` or `window.__swc.DEBUG` directly. Use the dev-validation helpers so warnings stay gated and stripped from production builds.',
    },
    schema: [],
    messages: {
      warn: 'Use `warnIf()`, `validateEnum()`, or another helper from `@adobe/spectrum-wc-core/utils/dev-validation.js` instead of calling `window.__swc.warn` directly.',
      debug:
        'Use `isDebug()` from `@adobe/spectrum-wc-core/utils/dev-validation.js` instead of reading `window.__swc.DEBUG`. It also returns false in production builds.',
    },
  },
  create(context) {
    return {
      MemberExpression(node) {
        if (!isSwcGlobal(node.object)) {
          return;
        }
        const name = propertyName(node);
        if (name === 'warn' || name === 'DEBUG') {
          context.report({
            node,
            messageId: name === 'warn' ? 'warn' : 'debug',
          });
        }
      },
    };
  },
};
