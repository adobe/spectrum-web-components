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

import { defineRule } from '../core/rule-factory.js';
import { describeToken, satisfiesToken } from './shared.js';

function matchesCondition(element, when) {
  if (when.hasAttribute && !element.attributes.has(when.hasAttribute)) {
    return false;
  }
  if (when.hasAttributes?.some((name) => !element.attributes.has(name))) {
    return false;
  }
  for (const [name, expected] of Object.entries(when.attributeEquals ?? {})) {
    if (element.attributes.get(name)?.value !== expected) {
      return false;
    }
  }
  return true;
}

export default defineRule({
  name: 'accessible-component',
  meta: {
    type: 'problem',
    description:
      'Require an accessible name (text, label slot, or label attribute) on Spectrum components that need one.',
    category: 'starter',
    presets: { recommended: 'error', strict: 'error', migration: 'error' },
  },
  check({ descriptors, report, walk }) {
    walk((element) => {
      const a11y = descriptors.components[element.tagName]?.accessibility;
      if (!a11y || element.hasSpread) {
        return;
      }
      const has = (token) => satisfiesToken(element, token, descriptors);
      if (a11y.requireOneOf && !a11y.requireOneOf.some(has)) {
        report({
          at: element,
          message:
            a11y.message ??
            `<${element.tagName}> requires ${a11y.requireOneOf.map(describeToken).join(', or ')} for accessibility.`,
          suggestion: `Add ${describeToken(a11y.requireOneOf.find((t) => !t.startsWith('@')) ?? a11y.requireOneOf[0])}.`,
        });
      }
      const missing = (a11y.requireAll ?? []).filter((token) => !has(token));
      if (missing.length) {
        report({
          at: element,
          message: `<${element.tagName}> requires ${missing.map(describeToken).join(' and ')} for accessibility.`,
        });
      }
      for (const rule of a11y.conditionalRules ?? []) {
        if (
          matchesCondition(element, rule.when) &&
          rule.requireOneOf &&
          !rule.requireOneOf.some(has)
        ) {
          report({
            at: element,
            message:
              rule.message ??
              `<${element.tagName}> requires ${rule.requireOneOf.map(describeToken).join(', or ')} for accessibility.`,
          });
        }
      }
    });
  },
});
