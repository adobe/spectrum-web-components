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

const ruleName = 'swc/no-host-compound-nesting';

const messages = ruleMessages(ruleName, {
  rejected: (selector) =>
    `"${selector}" nested in a ":host" rule expands to ":host(...)${selector.slice(1)}", which browsers ignore. Move the condition inside ":host()".`,
});

// `&` directly followed by a class, ID, attribute, or pseudo-class (not a
// pseudo-element) compounds onto the parent selector.
const COMPOUND = /^&(?:[.#[]|:(?!:))/;

/**
 * Disallows `&:pseudo`, `&[attr]`, and `&.class` nested directly in a rule
 * whose subject is the host, such as `:host([open]) { &:dir(rtl) {} }`. The
 * expansion `:host([open]):dir(rtl)` silently never matches. See
 * `CONTRIBUTOR-DOCS/02_style-guide/01_css/05_anti-patterns.md` section 9.
 */
const ruleFunction = (primary) => (root, result) => {
  if (!validateOptions(result, ruleName, { actual: primary })) {
    return;
  }

  root.walkRules((rule) => {
    let parent = rule.parent;
    while (parent && parent.type === 'atrule') {
      parent = parent.parent;
    }
    if (!parent || parent.type !== 'rule') {
      return;
    }
    if (!selectorsOf(parent).some(isHostSubject)) {
      return;
    }
    for (const selector of selectorsOf(rule)) {
      if (COMPOUND.test(selector.trim())) {
        report({
          result,
          ruleName,
          message: messages.rejected(selector.trim()),
          node: rule,
          word: selector.trim(),
        });
      }
    }
  });
};

ruleFunction.ruleName = ruleName;
ruleFunction.messages = messages;
ruleFunction.meta = { url: ruleUrl('no-host-compound-nesting') };

export default createPlugin(ruleName, ruleFunction);
