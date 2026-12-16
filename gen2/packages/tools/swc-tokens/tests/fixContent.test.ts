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

import { describe, expect, it } from 'vitest';

import { fixContent } from '../src/fix-content.js';

const RENAMED = { 'old-spacing': 'spacing-300' };
const DELETED = {
  'zero-value-token': '0',
  'removed-with-replacement': 'replacement-token',
  'removed-no-replacement': null,
};

describe('fixContent', () => {
  it('leaves untouched tokens unchanged', () => {
    const { result, replacements } = fixContent(
      'padding: token("active-token");',
      {},
      {}
    );
    expect(result).toBe('padding: token("active-token");');
    expect(replacements).toHaveLength(0);
  });

  it('replaces a renamed token with its new name', () => {
    const { result, replacements } = fixContent(
      'margin: token("old-spacing");',
      RENAMED,
      {}
    );
    expect(result).toBe('margin: token("spacing-300");');
    expect(replacements).toEqual([
      { kind: 'renamed', from: 'old-spacing', to: 'spacing-300' },
    ]);
  });

  it('replaces a zero-value deleted token with bare 0', () => {
    const { result, replacements } = fixContent(
      'gap: token("zero-value-token");',
      {},
      DELETED
    );
    expect(result).toBe('gap: 0;');
    expect(replacements).toEqual([{ kind: 'zero', from: 'zero-value-token' }]);
  });

  it('does not produce token("0") for zero-value tokens', () => {
    const { result } = fixContent(
      'gap: token("zero-value-token");',
      {},
      DELETED
    );
    expect(result).not.toContain('token("0")');
  });

  it('replaces a deleted token with its curated suggestion', () => {
    const { result, replacements } = fixContent(
      'color: token("removed-with-replacement");',
      {},
      DELETED
    );
    expect(result).toBe('color: token("replacement-token");');
    expect(replacements).toEqual([
      {
        kind: 'replaced',
        from: 'removed-with-replacement',
        to: 'replacement-token',
      },
    ]);
  });

  it('adds a TODO comment for deleted tokens with no known replacement', () => {
    const { result, replacements } = fixContent(
      'padding: token("removed-no-replacement");',
      {},
      DELETED
    );
    expect(result).toContain(
      'token("removed-no-replacement") /* TODO: removed token'
    );
    expect(result).not.toBe('padding: token("removed-no-replacement");');
    expect(replacements).toEqual([
      { kind: 'todo', from: 'removed-no-replacement' },
    ]);
  });

  it('carries the Spectrum deprecation comment into the TODO when one exists', () => {
    const { result, replacements } = fixContent(
      'max-inline-size: token("removed-no-replacement");',
      {},
      DELETED,
      {
        'removed-no-replacement':
          'Governed by container + padding; no token needed. Avoid */ here.',
      }
    );
    expect(result).toBe(
      'max-inline-size: token("removed-no-replacement") /* TODO: removed token — Governed by container + padding; no token needed. Avoid * / here. */;'
    );
    expect(replacements).toEqual([
      {
        kind: 'todo',
        from: 'removed-no-replacement',
        comment:
          'Governed by container + padding; no token needed. Avoid * / here.',
      },
    ]);
  });

  it('keeps single quotes when normalizeQuotes is false', () => {
    const { result } = fixContent(
      "margin: token('old-spacing'); padding: token('removed-with-replacement');",
      RENAMED,
      DELETED,
      {},
      { normalizeQuotes: false }
    );
    expect(result).toBe(
      "margin: token('spacing-300'); padding: token('replacement-token');"
    );
  });

  it('renames generated custom property references and overrides', () => {
    const { result, replacements } = fixContent(
      '--swc-action-button-icon-size: var(--swc-old-spacing); --swc-old-spacing: 4px;',
      RENAMED,
      {}
    );
    expect(result).toBe(
      '--swc-action-button-icon-size: var(--swc-spacing-300); --swc-spacing-300: 4px;'
    );
    expect(replacements).toEqual([
      {
        kind: 'renamed',
        from: 'old-spacing',
        to: 'spacing-300',
        form: 'custom-property',
      },
      {
        kind: 'renamed',
        from: 'old-spacing',
        to: 'spacing-300',
        form: 'custom-property',
      },
    ]);
  });

  it('only matches complete custom property names', () => {
    const css =
      'a { inline-size: var(--swc-old-spacing-large); --x: var(--mod-swc-old-spacing); }';
    const { result, replacements } = fixContent(css, RENAMED, {});
    expect(result).toBe(css);
    expect(replacements).toHaveLength(0);
  });

  it('replaces custom properties with a curated replacement and reports the rest', () => {
    const { result, replacements } = fixContent(
      'a: var(--swc-removed-with-replacement); b: var(--swc-removed-no-replacement); c: var(--swc-zero-value-token);',
      {},
      DELETED,
      { 'removed-no-replacement': 'No token needed.' }
    );
    expect(result).toBe(
      'a: var(--swc-replacement-token); b: var(--swc-removed-no-replacement); c: var(--swc-zero-value-token);'
    );
    expect(replacements).toEqual([
      {
        kind: 'replaced',
        from: 'removed-with-replacement',
        to: 'replacement-token',
        form: 'custom-property',
      },
      {
        kind: 'review',
        from: 'removed-no-replacement',
        comment: 'No token needed.',
        form: 'custom-property',
      },
      { kind: 'review', from: 'zero-value-token', form: 'custom-property' },
    ]);
  });

  it('reports instead of annotating when annotate is false', () => {
    const md = 'Use `token("removed-no-replacement")` here.';
    const { result, replacements } = fixContent(
      md,
      {},
      DELETED,
      {},
      {
        annotate: false,
      }
    );
    expect(result).toBe(md);
    expect(replacements).toEqual([
      { kind: 'review', from: 'removed-no-replacement', comment: undefined },
    ]);
  });

  it('handles multiple token() calls in one string', () => {
    const css = 'padding: token("zero-value-token") token("old-spacing");';
    const { result, replacements } = fixContent(css, RENAMED, DELETED);
    expect(result).toBe('padding: 0 token("spacing-300");');
    expect(replacements).toHaveLength(2);
  });

  it('handles single-quoted token() calls', () => {
    const { result } = fixContent("margin: token('old-spacing');", RENAMED, {});
    expect(result).toBe('margin: token("spacing-300");');
  });

  it('handles token() with whitespace inside the parens', () => {
    const { result } = fixContent(
      'margin: token( "old-spacing" );',
      RENAMED,
      {}
    );
    expect(result).toBe('margin: token("spacing-300");');
  });

  it('renamed takes precedence over deleted when a token appears in both', () => {
    const { result, replacements } = fixContent(
      'padding: token("old-spacing");',
      RENAMED,
      { 'old-spacing': 'other-token' }
    );
    // Renamed is checked first
    expect(result).toBe('padding: token("spacing-300");');
    expect(replacements[0].kind).toBe('renamed');
  });

  it('returns unchanged content when no token() calls are present', () => {
    const css = 'color: var(--swc-color-neutral-100);';
    const { result, replacements } = fixContent(css, RENAMED, DELETED);
    expect(result).toBe(css);
    expect(replacements).toHaveLength(0);
  });
});
