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
 * Apply token reference fixes to a CSS, TS, JS, MDX or Markdown string.
 *
 * Each `token("name")` call is inspected against the renamed and deleted maps and
 * replaced according to one of four rules:
 *
 *   - Renamed:  token("old")  →  token("new")
 *   - Zero:     token("zero") →  0
 *   - Replaced: token("old")  →  token("suggestion")
 *   - TODO:     token("old")  →  token("old") /∗ TODO ∗/
 *
 * When Spectrum provides a `deprecated_comment` for a deleted token with no replacement,
 * the TODO carries that comment so the design rationale stays next to the reference.
 * With `annotate: false` (used for non-CSS files, where an inserted CSS comment could
 * land inside code or prose), the reference is left as-is and reported for review.
 *
 * Generated custom property references, such as `var(--swc-old)` or an override like
 * `--swc-old: 4px`, are also checked:
 *
 *   - Renamed:  --swc-old  →  --swc-new
 *   - Replaced: --swc-old  →  --swc-suggestion
 *   - Zero or no replacement: left as-is and reported for review, since `0` isn't a
 *     valid replacement for a custom property name
 *
 * @param {string} content - Source to transform
 * @param {Record<string, string>} renamed - deprecated+renamed token map { old → new }
 * @param {Record<string, string | null>} deleted - curated deleted token map
 * @param {Record<string, string>} [deprecatedComments] - Spectrum `deprecated_comment` text keyed by token name
 * @param {{ prefix?: string, annotate?: boolean, normalizeQuotes?: boolean }} [options] - Custom property prefix (default `swc`), whether to insert TODO comments (default `true`), and whether to rewrite `token()` calls with double quotes (default `true`; pass `false` to keep each call's original quote style)
 * @returns {{ result: string, replacements: Array<{kind: string, from: string, to?: string, comment?: string, form?: string}> }} The transformed source and the list of replacements applied.
 */
export function fixContent(
  content,
  renamed,
  deleted,
  deprecatedComments = {},
  { prefix = 'swc', annotate = true, normalizeQuotes = true } = {}
) {
  const tokenRe = /token\(\s*(['"])([\w-]+)\1\s*\)/g;
  const propertyRe = new RegExp(
    `(?<![\\w-])--${prefix}-([a-z0-9]+(?:-[a-z0-9]+)*)(?![\\w-])`,
    'g'
  );
  const replacements = [];

  const afterTokens = content.replace(
    tokenRe,
    (match, originalQuote, tokenName) => {
      const quote = normalizeQuotes ? '"' : originalQuote;
      if (tokenName in renamed) {
        const newName = renamed[tokenName];
        replacements.push({ kind: 'renamed', from: tokenName, to: newName });
        return `token(${quote}${newName}${quote})`;
      }

      if (tokenName in deleted) {
        const replacement = deleted[tokenName];

        if (replacement === '0') {
          replacements.push({ kind: 'zero', from: tokenName });
          return '0';
        }

        if (typeof replacement === 'string') {
          replacements.push({
            kind: 'replaced',
            from: tokenName,
            to: replacement,
          });
          return `token(${quote}${replacement}${quote})`;
        }

        // null: no known replacement — flag for manual review
        const comment = deprecatedComments[tokenName]?.replaceAll('*/', '* /');
        if (!annotate) {
          replacements.push({ kind: 'review', from: tokenName, comment });
          return match;
        }
        replacements.push({ kind: 'todo', from: tokenName, comment });
        return comment
          ? `${match} /* TODO: removed token — ${comment} */`
          : `${match} /* TODO: removed token — no known replacement, check Spectrum changelog */`;
      }

      return match;
    }
  );

  const result = afterTokens.replace(propertyRe, (match, tokenName) => {
    const form = 'custom-property';

    if (tokenName in renamed) {
      const newName = renamed[tokenName];
      replacements.push({
        kind: 'renamed',
        from: tokenName,
        to: newName,
        form,
      });
      return `--${prefix}-${newName}`;
    }

    if (tokenName in deleted) {
      const replacement = deleted[tokenName];

      if (typeof replacement === 'string' && replacement !== '0') {
        replacements.push({
          kind: 'replaced',
          from: tokenName,
          to: replacement,
          form,
        });
        return `--${prefix}-${replacement}`;
      }

      replacements.push({
        kind: 'review',
        from: tokenName,
        comment: deprecatedComments[tokenName],
        form,
      });
    }

    return match;
  });

  return { result, replacements };
}
