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
 * Builds a function that maps absolute offsets to 1-based line and column.
 *
 * @param {string} source
 * @returns {(offset: number) => { offset: number, line: number, column: number }}
 */
export function createLineIndex(source) {
  const starts = [0];
  for (let i = 0; i < source.length; i++) {
    if (source.charCodeAt(i) === 10) {
      starts.push(i + 1);
    }
  }
  return (offset) => {
    let low = 0;
    let high = starts.length - 1;
    while (low < high) {
      const mid = (low + high + 1) >> 1;
      if (starts[mid] <= offset) {
        low = mid;
      } else {
        high = mid - 1;
      }
    }
    return { offset, line: low + 1, column: offset - starts[low] + 1 };
  };
}

/**
 * `fillStyle` -> `fill-style`, `ariaLabel` -> `aria-label`.
 *
 * @param {string} name
 * @returns {string}
 */
export function camelToKebab(name) {
  return name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
}

/**
 * `SwcButton` -> `swc-button`, `SpActionMenu` -> `sp-action-menu`.
 *
 * @param {string} name
 * @returns {string}
 */
export function pascalToKebab(name) {
  return name
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .replace(/([A-Z])([A-Z][a-z])/g, '$1-$2')
    .toLowerCase();
}

/**
 * Levenshtein edit distance.
 *
 * @param {string} a
 * @param {string} b
 * @returns {number}
 */
export function editDistance(a, b) {
  if (a === b) {
    return 0;
  }
  let previous = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const current = [i];
    for (let j = 1; j <= b.length; j++) {
      current[j] = Math.min(
        previous[j] + 1,
        current[j - 1] + 1,
        previous[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
      );
    }
    previous = current;
  }
  return previous[b.length];
}

/**
 * Returns the closest candidate, or `undefined` when nothing is close enough.
 *
 * @param {string} input
 * @param {Iterable<string>} candidates
 * @param {{ maxDistance?: number }} [options]
 * @returns {string | undefined}
 */
export function closestMatch(input, candidates, options = {}) {
  const maxDistance =
    options.maxDistance ?? Math.max(2, Math.floor(input.length / 3));
  let best;
  let bestScore = Infinity;
  for (const candidate of candidates) {
    let score = editDistance(input, candidate);
    if (
      candidate.length > 2 &&
      (candidate.startsWith(input) || input.startsWith(candidate))
    ) {
      score = Math.min(score, 1.5);
    }
    if (score < bestScore) {
      bestScore = score;
      best = candidate;
    }
  }
  return bestScore <= maxDistance ? best : undefined;
}

/**
 * Formats a list of names as `` `a`, `b`, or `c` ``.
 *
 * @param {string[]} values
 * @param {string} [conjunction]
 * @returns {string}
 */
export function formatList(values, conjunction = 'or') {
  const quoted = values.map((v) => `\`${v}\``);
  if (quoted.length <= 2) {
    return quoted.join(` ${conjunction} `);
  }
  return `${quoted.slice(0, -1).join(', ')}, ${conjunction} ${quoted.at(-1)}`;
}

/** Matches Spectrum Web Components tags of both generations. */
export const SWC_TAG = /^swc-[a-z0-9]+(-[a-z0-9]+)*$/;
export const SP_TAG = /^sp-[a-z0-9]+(-[a-z0-9]+)*$/;

/**
 * @param {string} tagName
 * @returns {boolean}
 */
export function isGen2Tag(tagName) {
  return SWC_TAG.test(tagName);
}

/**
 * @param {string} tagName
 * @returns {boolean}
 */
export function isGen1Tag(tagName) {
  return SP_TAG.test(tagName) || tagName === 'overlay-trigger';
}
