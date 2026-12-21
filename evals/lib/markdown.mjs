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

/** Markdown helpers for the document suites (E2, E4, E5). */

/**
 * Removes fenced code and HTML comments, so headings and links inside them
 * don't count.
 *
 * @param {string} text - Markdown.
 * @returns {string} Prose.
 */
export function stripCode(text) {
  return text
    .replace(/```[\s\S]*?```/g, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/\{\/\*[\s\S]*?\*\/\}/g, '');
}

/**
 * Headings at a level, in order.
 *
 * @param {string} text - Markdown.
 * @param {number} level - 2 for `##`.
 * @returns {string[]} Heading texts.
 */
export function headings(text, level) {
  const re = new RegExp(`^${'#'.repeat(level)} (.+)$`, 'gm');
  return [...stripCode(text).matchAll(re)].map((m) => m[1].trim());
}

/**
 * Whether `expected` appears in `actual` in order (other items may sit between).
 *
 * @param {string[]} actual - Items found.
 * @param {(string | RegExp)[]} expected - Items required, in order.
 * @returns {{ pass: boolean, missing: string[] }} Result.
 */
export function inOrder(actual, expected) {
  let index = 0;
  const missing = [];
  for (const want of expected) {
    const test = (h) =>
      want instanceof RegExp
        ? want.test(h)
        : h.toLowerCase() === want.toLowerCase();
    const found = actual.findIndex((h, i) => i >= index && test(h));
    if (found === -1) {
      missing.push(String(want));
    } else {
      index = found + 1;
    }
  }
  return { pass: missing.length === 0, missing };
}

/**
 * The text of one section, from its heading to the next heading of the same
 * or a higher level.
 *
 * @param {string} text - Markdown.
 * @param {RegExp} heading - Matches the heading line, without the hashes.
 * @param {number} level - Heading level.
 * @returns {string} Section text, or `''`.
 */
export function section(text, heading, level) {
  const lines = text.split('\n');
  const start = lines.findIndex((l) => {
    const m = /^(#+) (.+)$/.exec(l);
    return m && m[1].length === level && heading.test(m[2]);
  });
  if (start === -1) {
    return '';
  }
  const end = lines.findIndex((l, i) => {
    const m = /^(#+) /.exec(l);
    return i > start && m && m[1].length <= level;
  });
  return lines.slice(start, end === -1 ? undefined : end).join('\n');
}

/**
 * Backticked identifiers in prose.
 *
 * @param {string} text - Markdown or MDX.
 * @returns {string[]} Identifiers.
 */
export function backticked(text) {
  return [
    ...new Set(
      [...stripCode(text).matchAll(/`([^`\n]+)`/g)].map((m) => m[1].trim())
    ),
  ];
}

/**
 * F1 score of two sets.
 *
 * @param {Iterable<string>} gold - Reference items.
 * @param {Iterable<string>} actual - Items to score.
 * @returns {number} F1 between 0 and 1.
 */
export function f1(gold, actual) {
  const g = new Set(gold);
  const a = new Set(actual);
  if (!g.size && !a.size) {
    return 1;
  }
  const hit = [...a].filter((x) => g.has(x)).length;
  if (!hit) {
    return 0;
  }
  const precision = hit / a.size;
  const recall = hit / g.size;
  return Number(((2 * precision * recall) / (precision + recall)).toFixed(3));
}
