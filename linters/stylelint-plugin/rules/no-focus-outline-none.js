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

import { parseSelector, ruleUrl, selectorsOf } from '../utils.js';

const {
  createPlugin,
  utils: { report, ruleMessages, validateOptions },
} = stylelint;

const ruleName = 'swc/no-focus-outline-none';

const messages = ruleMessages(ruleName, {
  rejected: (declaration) =>
    `"${declaration}" on ":focus" removes the focus indicator for keyboard users. Remove it and style ":focus-visible" instead.`,
});

const NO_OUTLINE = /^(none|0(px)?)$/i;

const hasFocusPseudo = (selector) => {
  let found = false;
  parseSelector(selector)?.walkPseudos((pseudo) => {
    if (pseudo.value === ':focus') {
      found = true;
    }
  });
  return found;
};

/**
 * Disallows `outline: none`, `outline: 0`, and `outline-style: none` in a rule
 * that matches `:focus`. See
 * `CONTRIBUTOR-DOCS/02_style-guide/01_css/05_anti-patterns.md` section 11.
 */
const ruleFunction = (primary) => (root, result) => {
  if (!validateOptions(result, ruleName, { actual: primary })) {
    return;
  }

  root.walkRules((rule) => {
    if (!selectorsOf(rule).some(hasFocusPseudo)) {
      return;
    }
    rule.each((node) => {
      if (node.type !== 'decl') {
        return;
      }
      const prop = node.prop.toLowerCase();
      if (
        (prop === 'outline' || prop === 'outline-style') &&
        NO_OUTLINE.test(node.value.trim())
      ) {
        report({
          result,
          ruleName,
          message: messages.rejected(`${node.prop}: ${node.value}`),
          node,
        });
      }
    });
  });
};

ruleFunction.ruleName = ruleName;
ruleFunction.messages = messages;
ruleFunction.meta = { url: ruleUrl('no-focus-outline-none') };

export default createPlugin(ruleName, ruleFunction);
