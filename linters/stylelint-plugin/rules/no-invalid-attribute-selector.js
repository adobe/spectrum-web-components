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

const ruleName = 'swc/no-invalid-attribute-selector';

const messages = ruleMessages(ruleName, {
  rejected: (attribute) =>
    `"[${attribute}]" is an attribute selector, so it never matches a ${attribute.startsWith('.') ? 'class' : 'ID'}. Use "${attribute}" without brackets.`,
});

/**
 * Disallows attribute selectors whose name starts with `.` or `#`, such as
 * `:not([.swc-Badge--no-label])`. They parse, but always evaluate to false.
 */
const ruleFunction = (primary) => (root, result) => {
  if (!validateOptions(result, ruleName, { actual: primary })) {
    return;
  }

  root.walkRules((rule) => {
    for (const selector of selectorsOf(rule)) {
      parseSelector(selector)?.walkAttributes((attribute) => {
        if (/^[.#]/.test(attribute.attribute)) {
          report({
            result,
            ruleName,
            message: messages.rejected(attribute.attribute),
            node: rule,
            word: `[${attribute.attribute}`,
          });
        }
      });
    }
  });
};

ruleFunction.ruleName = ruleName;
ruleFunction.messages = messages;
ruleFunction.meta = { url: ruleUrl('no-invalid-attribute-selector') };

export default createPlugin(ruleName, ruleFunction);
