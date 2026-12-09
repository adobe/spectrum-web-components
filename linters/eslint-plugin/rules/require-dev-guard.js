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
 * The dev-mode warning helpers from `utils/dev-validation.ts`, plus the local
 * wrapper in the color controller. Their arguments (messages, codes, URLs)
 * stay in production bundles unless the call itself is dead code there.
 */
const DEFAULT_HELPERS = [
  'validateAllowedChildren',
  'validateEnum',
  'validateFinite',
  'validateRequiredSlot',
  'warnIf',
  'debugWarn',
];

const unwrap = (node) =>
  node?.type === 'ChainExpression' ? node.expression : node;

const propertyName = (node) =>
  !node.computed && node.property.type === 'Identifier'
    ? node.property.name
    : undefined;

/**
 * Whether `node` is `process.env.NODE_ENV`.
 *
 * @param {import('estree').Node} node - The node.
 * @returns {boolean} Whether it reads `process.env.NODE_ENV`.
 */
function isNodeEnv(node) {
  const target = unwrap(node);
  if (
    target?.type !== 'MemberExpression' ||
    propertyName(target) !== 'NODE_ENV'
  ) {
    return false;
  }
  const env = unwrap(target.object);
  return (
    env?.type === 'MemberExpression' &&
    propertyName(env) === 'env' &&
    env.object.type === 'Identifier' &&
    env.object.name === 'process'
  );
}

/**
 * Whether `node` compares `process.env.NODE_ENV` with `'production'`, and how.
 *
 * @param {import('estree').Node} node - The node.
 * @returns {'dev' | 'prod' | undefined} `dev` for `!== 'production'`, `prod`
 *   for `=== 'production'`.
 */
function productionCheck(node) {
  if (node?.type !== 'BinaryExpression') {
    return undefined;
  }
  const isProduction = (side) =>
    side.type === 'Literal' && side.value === 'production';
  const matches =
    (isNodeEnv(node.left) && isProduction(node.right)) ||
    (isNodeEnv(node.right) && isProduction(node.left));
  if (!matches) {
    return undefined;
  }
  if (node.operator === '!==' || node.operator === '!=') {
    return 'dev';
  }
  if (node.operator === '===' || node.operator === '==') {
    return 'prod';
  }
  return undefined;
}

/**
 * Whether `test` is true only outside production: a dev check, or a `&&`
 * chain that includes one.
 *
 * @param {import('estree').Node} test - The condition.
 * @returns {boolean} Whether the condition implies a development build.
 */
function impliesDevelopment(test) {
  if (productionCheck(test) === 'dev') {
    return true;
  }
  return (
    test?.type === 'LogicalExpression' &&
    test.operator === '&&' &&
    (impliesDevelopment(test.left) || impliesDevelopment(test.right))
  );
}

/**
 * Whether `test` is true in production: a prod check, or a `||` chain that
 * includes one.
 *
 * @param {import('estree').Node} test - The condition.
 * @returns {boolean} Whether the condition holds in every production build.
 */
function holdsInProduction(test) {
  if (productionCheck(test) === 'prod') {
    return true;
  }
  return (
    test?.type === 'LogicalExpression' &&
    test.operator === '||' &&
    (holdsInProduction(test.left) || holdsInProduction(test.right))
  );
}

const returns = (statement) =>
  statement.type === 'ReturnStatement' ||
  (statement.type === 'BlockStatement' &&
    statement.body.some((inner) => inner.type === 'ReturnStatement'));

/**
 * Whether the function body returns early in production before `statement`.
 *
 * @param {import('estree').Node} fn - The function.
 * @param {import('estree').Node} statement - The body statement that holds the call.
 * @returns {boolean} Whether an earlier statement returns in production.
 */
function returnsEarlyInProduction(fn, statement) {
  if (fn.body?.type !== 'BlockStatement') {
    return false;
  }
  for (const earlier of fn.body.body) {
    if (earlier === statement) {
      return false;
    }
    if (
      earlier.type === 'IfStatement' &&
      holdsInProduction(earlier.test) &&
      returns(earlier.consequent)
    ) {
      return true;
    }
  }
  return false;
}

/**
 * Whether `node` is `window.__swc.warn` (optionally chained).
 *
 * @param {import('estree').Node} node - The callee.
 * @returns {boolean} Whether it is the dev-mode warn function.
 */
function isSwcWarn(node) {
  const target = unwrap(node);
  if (target?.type !== 'MemberExpression' || propertyName(target) !== 'warn') {
    return false;
  }
  const swc = unwrap(target.object);
  return swc?.type === 'MemberExpression' && propertyName(swc) === '__swc';
}

/** @type {import('eslint').Rule.RuleModule} */
export default {
  meta: {
    type: 'problem',
    docs: {
      description:
        'Require dev-mode warning calls to be dead code in production builds, so their messages and codes are stripped.',
    },
    schema: [
      {
        type: 'object',
        properties: {
          helpers: { type: 'array', items: { type: 'string' } },
        },
        additionalProperties: false,
      },
    ],
    messages: {
      unguarded:
        "Wrap `{{name}}()` in `if (process.env.NODE_ENV !== 'production') { ... }`, or return early with `if (process.env.NODE_ENV === 'production') { return; }` at the top of the function, so production builds drop its message and warning code.",
    },
  },
  create(context) {
    const helpers = new Set(context.options[0]?.helpers ?? DEFAULT_HELPERS);
    return {
      CallExpression(node) {
        const callee = unwrap(node.callee);
        const name =
          callee.type === 'Identifier' && helpers.has(callee.name)
            ? callee.name
            : isSwcWarn(callee)
              ? 'window.__swc.warn'
              : undefined;
        if (!name) {
          return;
        }
        let child = node;
        for (const ancestor of [
          ...context.sourceCode.getAncestors(node),
        ].reverse()) {
          if (
            ancestor.type === 'IfStatement' &&
            ((ancestor.consequent === child &&
              impliesDevelopment(ancestor.test)) ||
              (ancestor.alternate === child &&
                holdsInProduction(ancestor.test)))
          ) {
            return;
          }
          if (
            ancestor.type === 'LogicalExpression' &&
            ancestor.operator === '&&' &&
            ancestor.right === child &&
            impliesDevelopment(ancestor.left)
          ) {
            return;
          }
          if (
            (ancestor.type === 'FunctionDeclaration' ||
              ancestor.type === 'FunctionExpression' ||
              ancestor.type === 'ArrowFunctionExpression') &&
            ancestor.body.type === 'BlockStatement'
          ) {
            const statement = ancestor.body.body.find(
              (candidate) =>
                candidate.range[0] <= node.range[0] &&
                candidate.range[1] >= node.range[1]
            );
            if (statement && returnsEarlyInProduction(ancestor, statement)) {
              return;
            }
          }
          child = ancestor;
        }
        context.report({ node, messageId: 'unguarded', data: { name } });
      },
    };
  },
};
