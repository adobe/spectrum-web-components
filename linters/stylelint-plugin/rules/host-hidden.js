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

import { isHostSubject, ruleUrl, selectorsOf } from '../utils.js';

const {
  createPlugin,
  utils: { report, ruleMessages, validateOptions },
} = stylelint;

const ruleName = 'swc/host-hidden';

const messages = ruleMessages(ruleName, {
  missing: (value) =>
    `":host" sets "display: ${value}", which overrides the hidden attribute. Add ":host([hidden]) { display: none; }".`,
  overridden: (value) =>
    `This ":host(...)" rule sets "display: ${value}" after ":host([hidden])" and overrides it. Move ":host([hidden])" below it.`,
});

const HIDDEN_SELECTOR = ':host([hidden])';

const normalize = (selector) => selector.replace(/\s+/g, '');

const mentionsHidden = (selector) => /\[hidden\]/.test(selector);

/**
 * Returns the first `:host([hidden]) { display: none }` rule, if any.
 *
 * @param {import('postcss').Root} root - The stylesheet.
 * @returns {import('postcss').Rule | undefined} The rule that hides the host.
 */
function findHiddenRule(root) {
  let found;
  root.walkRules((rule) => {
    if (
      found ||
      !selectorsOf(rule).some((s) => normalize(s) === HIDDEN_SELECTOR)
    ) {
      return;
    }
    rule.each((node) => {
      if (
        node.type === 'decl' &&
        node.prop.toLowerCase() === 'display' &&
        node.value.trim().toLowerCase() === 'none'
      ) {
        found = rule;
      }
    });
  });
  return found;
}

const offsetOf = (node) => node.source?.start?.offset ?? 0;

/**
 * Requires `:host([hidden]) { display: none; }` in every stylesheet whose
 * `:host` rules set `display`. An author `display` on `:host` beats the user
 * agent's `[hidden] { display: none }`, so without the rule the `hidden`
 * attribute stops hiding the element (fixed in #6896, missing elsewhere).
 * A `:host(...)` rule that sets `display` after the hidden rule has the same
 * specificity and wins, so it is reported too.
 */
const ruleFunction = (primary) => (root, result) => {
  if (!validateOptions(result, ruleName, { actual: primary })) {
    return;
  }

  /** @type {import('postcss').Declaration[]} */
  const displays = [];
  root.walkRules((rule) => {
    const hostSelectors = selectorsOf(rule).filter(
      (selector) => isHostSubject(selector) && !mentionsHidden(selector)
    );
    if (hostSelectors.length === 0) {
      return;
    }
    rule.each((node) => {
      if (
        node.type === 'decl' &&
        node.prop.toLowerCase() === 'display' &&
        node.value.trim().toLowerCase() !== 'none'
      ) {
        displays.push(node);
      }
    });
  });

  if (displays.length === 0) {
    return;
  }

  const hiddenRule = findHiddenRule(root);
  if (hiddenRule) {
    for (const decl of displays) {
      const qualified = selectorsOf(decl.parent).some(
        (selector) => normalize(selector) !== ':host'
      );
      if (qualified && offsetOf(decl) > offsetOf(hiddenRule)) {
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

  const [firstDisplay] = displays;
  const lastDisplay = displays[displays.length - 1];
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
      anchor.after(`\n\n${HIDDEN_SELECTOR} {\n  display: none;\n}`);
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
