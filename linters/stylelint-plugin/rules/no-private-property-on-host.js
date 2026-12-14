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

import { closestRule, isHostSubject, ruleUrl, selectorsOf } from '../utils.js';

const {
  createPlugin,
  utils: { report, ruleMessages, validateOptions },
} = stylelint;

const ruleName = 'swc/no-private-property-on-host';

const messages = ruleMessages(ruleName, {
  rejected: (property) =>
    `"${property}" is private but is set on ":host", where consumers can override it. Set it on the internal wrapper (".swc-ComponentName") instead.`,
});

const isTopLevelHostRule = (rule) =>
  Boolean(rule) && !closestRule(rule) && selectorsOf(rule).some(isHostSubject);

/**
 * Collects the private custom properties the host itself reads: in a
 * declaration of a `:host` rule, or in an `@container style()` query.
 *
 * @param {import('postcss').Root} root - The stylesheet.
 * @returns {Set<string>} The property names.
 */
function hostReadProperties(root) {
  const read = new Set();
  const collect = (text) => {
    for (const [, name] of text.matchAll(/(--_[\w-]+)/g)) {
      read.add(name);
    }
  };
  root.walkDecls((decl) => {
    if (isTopLevelHostRule(closestRule(decl))) {
      collect(decl.value);
    }
  });
  root.walkAtRules('container', (atRule) => collect(atRule.params));
  return read;
}

/**
 * Disallows declaring `--_swc-*` private custom properties in a rule whose
 * subject is the host, unless the host itself reads the property (in a
 * `:host` declaration or an `@container style()` query), which needs it on
 * the host. See `CONTRIBUTOR-DOCS/02_style-guide/01_css/02_custom-properties.md`.
 */
const ruleFunction = (primary) => (root, result) => {
  if (!validateOptions(result, ruleName, { actual: primary })) {
    return;
  }

  const hostRead = hostReadProperties(root);
  root.walkDecls(/^--_/, (decl) => {
    if (hostRead.has(decl.prop)) {
      return;
    }
    if (isTopLevelHostRule(closestRule(decl))) {
      report({
        result,
        ruleName,
        message: messages.rejected(decl.prop),
        node: decl,
        word: decl.prop,
      });
    }
  });
};

ruleFunction.ruleName = ruleName;
ruleFunction.messages = messages;
ruleFunction.meta = { url: ruleUrl('no-private-property-on-host') };

export default createPlugin(ruleName, ruleFunction);
