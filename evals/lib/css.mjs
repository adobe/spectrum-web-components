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
 * CSS analysis for the CSS lessons. Each function returns problem strings that
 * stay stable across unrelated edits, so `noNewProblems` can diff them.
 */

import postcss from 'postcss';

function parse(css) {
  try {
    return { root: postcss.parse(css) };
  } catch (error) {
    return { error };
  }
}

/**
 * Selectors that use attribute syntax on a class, such as `:not([.swc-Badge--x])`,
 * which never match.
 *
 * @param {string} css - Stylesheet.
 * @returns {string[]} Problems.
 */
export function bracketClassSelectors(css) {
  const problems = [];
  for (const match of css.matchAll(/\[\s*\.[\w-]+\s*\]/g)) {
    problems.push(`attribute syntax on a class: ${match[0]}`);
  }
  return problems;
}

/**
 * Custom properties that the stylesheet sets but nothing in it reads with
 * `var()`. A property in `publicHooks` (read by descendants or documented) is
 * allowed.
 *
 * @param {string} css - Stylesheet.
 * @param {Set<string>} [publicHooks] - Properties read elsewhere.
 * @returns {string[]} Problems.
 */
export function setNeverRead(css, publicHooks = new Set()) {
  const { root, error } = parse(css);
  if (error) {
    return [`parse error: ${error.reason}`];
  }
  const read = new Set(
    [...css.matchAll(/var\(\s*(--[\w-]+)/g)].map((m) => m[1])
  );
  const problems = new Set();
  root.walkDecls(/^--/, (decl) => {
    if (!read.has(decl.prop) && !publicHooks.has(decl.prop)) {
      problems.add(`${decl.prop} is set but never read`);
    }
  });
  return [...problems];
}
