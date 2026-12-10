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

import stylelint from 'stylelint';

import {
  isHostSubject,
  parseSelector,
  ruleUrl,
  selectorsOf,
} from '../utils.js';

const {
  createPlugin,
  utils: { report, ruleMessages, validateOptions },
} = stylelint;

const ruleName = 'swc/host-hidden';

const messages = ruleMessages(ruleName, {
  missing: (value) =>
    `":host" sets "display: ${value}", which overrides the hidden attribute. Add ":host([hidden]) { display: none; }" outside any at-rule.`,
  overridden: (value) =>
    `This ":host(...)" rule sets "display: ${value}" and wins over ":host([hidden])" (higher specificity, "!important", or a later rule). Move ":host([hidden])" below it, or use "display: none !important" there.`,
});

const HIDDEN_SELECTOR = ':host([hidden])';

const normalize = (selector) => selector.replace(/\s+/g, '');

const mentionsHidden = (selector) => /\[hidden\]/.test(selector);

const isDisplay = (node) =>
  node.type === 'decl' && node.prop.toLowerCase() === 'display';

const isNone = (decl) => decl.value.trim().toLowerCase() === 'none';

/**
 * Specificity of a parsed selector as `[ids, classes, types]`. `:host(x)`
 * counts as one pseudo-class plus the specificity of `x`.
 *
 * @param {import('postcss-selector-parser').Node} node - The selector node.
 * @returns {number[]} The specificity.
 */
function specificity(node) {
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const max = (list) =>
    list.reduce(
      (best, value) => (compare(value, best) > 0 ? value : best),
      [0, 0, 0]
    );
  switch (node.type) {
    case 'selector':
      return node.nodes.reduce(
        (sum, child) => add(sum, specificity(child)),
        [0, 0, 0]
      );
    case 'id':
      return [1, 0, 0];
    case 'class':
    case 'attribute':
      return [0, 1, 0];
    case 'tag':
      return [0, 0, 1];
    case 'pseudo': {
      const value = node.value.toLowerCase();
      if (value.startsWith('::')) {
        return [0, 0, 1];
      }
      const args = max(node.nodes.map(specificity));
      if (value === ':where') {
        return [0, 0, 0];
      }
      if ([':is', ':not', ':has', ':matches'].includes(value)) {
        return args;
      }
      return add([0, 1, 0], value.startsWith(':host') ? args : [0, 0, 0]);
    }
    default:
      return [0, 0, 0];
  }
}

function compare(a, b) {
  return a[0] - b[0] || a[1] - b[1] || a[2] - b[2];
}

const specificityOf = (selector) => {
  const parsed = parseSelector(selector.trim());
  return parsed ? specificity(parsed) : [0, 0, 0];
};

const HIDDEN_SPECIFICITY = specificityOf(HIDDEN_SELECTOR);

/**
 * Returns the last unconditional `:host([hidden]) { display: none }` rule:
 * a top-level rule, so no media query, support query, or container query
 * can switch it off.
 *
 * @param {import('postcss').Root} root - The stylesheet.
 * @returns {{ rule: import('postcss').Rule, important: boolean } | undefined} The rule that hides the host.
 */
function findHiddenRule(root) {
  let found;
  root.each((rule) => {
    if (
      rule.type !== 'rule' ||
      !selectorsOf(rule).some((s) => normalize(s) === HIDDEN_SELECTOR)
    ) {
      return;
    }
    rule.each((node) => {
      if (isDisplay(node) && isNone(node)) {
        found = { rule, important: Boolean(node.important) };
      }
    });
  });
  return found;
}

const offsetOf = (node) => node.source?.start?.offset ?? 0;

/**
 * Whether `decl` keeps the host displayed over a `display: none` rule with
 * the hidden selector's specificity, at `hiddenOffset`.
 *
 * @param {import('postcss').Declaration} decl - A `display` declaration on the host.
 * @param {number[]} hostSpecificity - The highest specificity of its host selectors.
 * @param {{ important: boolean, offset: number }} hidden - The hidden rule.
 * @returns {boolean} Whether `decl` wins.
 */
function wins(decl, hostSpecificity, hidden) {
  if (Boolean(decl.important) !== hidden.important) {
    return Boolean(decl.important);
  }
  const order = compare(hostSpecificity, HIDDEN_SPECIFICITY);
  return order > 0 || (order === 0 && offsetOf(decl) > hidden.offset);
}

/**
 * Requires `:host([hidden]) { display: none; }` in every stylesheet whose
 * `:host` rules set `display`. An author `display` on `:host` beats the user
 * agent's `[hidden] { display: none }`, so without the rule the `hidden`
 * attribute stops hiding the element (fixed in #6896, missing elsewhere).
 * The hidden rule must sit outside any at-rule, and no `:host(...)` rule may
 * win over it through higher specificity, `!important`, or a later position
 * at the same specificity.
 */
const ruleFunction = (primary) => (root, result) => {
  if (!validateOptions(result, ruleName, { actual: primary })) {
    return;
  }

  /** @type {{ decl: import('postcss').Declaration, specificity: number[] }[]} */
  const displays = [];
  root.walkRules((rule) => {
    const hostSelectors = selectorsOf(rule).filter(
      (selector) => isHostSubject(selector) && !mentionsHidden(selector)
    );
    if (hostSelectors.length === 0) {
      return;
    }
    const hostSpecificity = hostSelectors
      .map(specificityOf)
      .reduce((best, value) => (compare(value, best) > 0 ? value : best));
    rule.each((node) => {
      if (isDisplay(node) && !isNone(node)) {
        displays.push({ decl: node, specificity: hostSpecificity });
      }
    });
  });

  if (displays.length === 0) {
    return;
  }

  const hidden = findHiddenRule(root);
  if (hidden) {
    const position = {
      important: hidden.important,
      offset: offsetOf(hidden.rule),
    };
    for (const { decl, specificity: spec } of displays) {
      if (wins(decl, spec, position)) {
        report({
          result,
          ruleName,
          message: messages.overridden(decl.value),
          node: decl,
          word: decl.prop,
        });
      }
    }
    return;
  }

  const firstDisplay = displays[0].decl;
  const lastDisplay = displays[displays.length - 1].decl;
  report({
    result,
    ruleName,
    message: messages.missing(firstDisplay.value),
    node: firstDisplay,
    word: firstDisplay.prop,
    fix: () => {
      let anchor = lastDisplay.parent;
      while (anchor.parent && anchor.parent.type !== 'root') {
        anchor = anchor.parent;
      }
      // The new rule follows every display rule, so only higher
      // specificity or `!important` can still beat a plain one.
      const plain = { important: false, offset: Infinity };
      const important = displays.some(({ decl, specificity: spec }) =>
        wins(decl, spec, plain)
      );
      anchor.after(
        `\n\n${HIDDEN_SELECTOR} {\n  display: none${important ? ' !important' : ''};\n}`
      );
      // postcss drops `source` from inserted nodes; other rules need it.
      const inserted = anchor.next();
      inserted.source = anchor.source;
      inserted.walk((node) => {
        node.source = anchor.source;
      });
    },
  });
};

ruleFunction.ruleName = ruleName;
ruleFunction.messages = messages;
ruleFunction.meta = { url: ruleUrl('host-hidden'), fixable: true };

export default createPlugin(ruleName, ruleFunction);
