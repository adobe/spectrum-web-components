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

import selectorParser from 'postcss-selector-parser';

export const ruleUrl = (name) =>
  `https://github.com/adobe/spectrum-web-components/tree/main/linters/stylelint-plugin/rules/${name}.js`;

/**
 * Parses one selector (no commas) into a postcss-selector-parser `Selector`.
 * Returns `undefined` when the selector can't be parsed, for example when it
 * contains preprocessor syntax.
 *
 * @param {string} selector - The selector text.
 * @returns {import('postcss-selector-parser').Selector | undefined} The parsed selector.
 */
export function parseSelector(selector) {
  try {
    return selectorParser().astSync(selector).nodes[0];
  } catch {
    // Unparseable selectors are reported by stylelint's own syntax rules.
    return undefined;
  }
}

/**
 * Whether the selector targets the host element itself: one compound that
 * starts with `:host` or `:host(...)`, with no combinator and no
 * pseudo-element, such as `:host`, `:host([size="s"])`, or `:host:has(.x)`.
 *
 * @param {string} selector - The selector text.
 * @returns {boolean} Whether the host element is the subject.
 */
export function isHostSubject(selector) {
  const parsed = parseSelector(selector.trim());
  if (!parsed || parsed.nodes.length === 0) {
    return false;
  }
  const [first] = parsed.nodes;
  if (first.type !== 'pseudo' || first.value !== ':host') {
    return false;
  }
  return parsed.nodes.every(
    (node) =>
      node.type !== 'combinator' &&
      !(node.type === 'pseudo' && node.value.startsWith('::'))
  );
}

/**
 * Returns the rule's selectors, or an empty list when they can't be read.
 *
 * @param {import('postcss').Rule} rule - The rule.
 * @returns {string[]} The selectors.
 */
export function selectorsOf(rule) {
  try {
    return rule.selectors ?? [];
  } catch {
    // postcss throws on selectors it can't split; treat them as unknown.
    return [];
  }
}

/**
 * Whether `rule` is nested in another style rule (CSS nesting).
 *
 * @param {import('postcss').Rule} rule - The rule.
 * @returns {boolean} Whether a style rule encloses `rule`.
 */
export function isNestedRule(rule) {
  for (let parent = rule.parent; parent; parent = parent.parent) {
    if (parent.type === 'rule') {
      return true;
    }
  }
  return false;
}

/**
 * Returns the nearest enclosing style rule of a node.
 *
 * @param {import('postcss').Node} node - The node.
 * @returns {import('postcss').Rule | undefined} The nearest style rule.
 */
export function closestRule(node) {
  for (let parent = node.parent; parent; parent = parent.parent) {
    if (parent.type === 'rule') {
      return parent;
    }
  }
  return undefined;
}
