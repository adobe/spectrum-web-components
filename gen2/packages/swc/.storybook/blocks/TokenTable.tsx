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

import React, { useId, useMemo, useState } from 'react';

// ────────────────────────────
//   Types
// ────────────────────────────

export type TokenTier = 'global' | 'alias' | 'component';

export type TokenValue = {
  value: string;
  /** The token this value aliases, if any. */
  ref?: string;
};

export type ReferenceToken = {
  name: string;
  /** `null` when `stylesheets/tokens.css` doesn't declare the token. */
  cssVar: string | null;
  tier: TokenTier;
  sourceFile: string;
  component?: string;
  private?: boolean;
  deprecated: boolean;
  renamed?: string;
  deprecatedComment?: string;
  /** Keyed by set, such as `light` and `dark`, or `default` for one value. */
  values: Record<string, TokenValue>;
};

export type TokenReference = {
  source: string;
  tiers: string[];
  tokens: ReferenceToken[];
};

const TIER_LABELS: Record<TokenTier, string> = {
  global: 'Global',
  alias: 'Alias',
  component: 'Component',
};

const SET_LABELS: Record<string, string> = {
  default: 'All themes',
  light: 'Light',
  dark: 'Dark',
};

const SET_ORDER = Object.keys(SET_LABELS);

const orderedValues = (values: Record<string, TokenValue>) =>
  Object.entries(values).sort(
    ([a], [b]) =>
      (SET_ORDER.indexOf(a) + 1 || Infinity) -
      (SET_ORDER.indexOf(b) + 1 || Infinity)
  );

// ────────────────────────────
//   Styles
// ────────────────────────────

const controlsStyle: React.CSSProperties = {
  display: 'flex',
  flexWrap: 'wrap',
  gap: 16,
  alignItems: 'flex-start',
  marginBlock: 16,
};

const fieldStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 4,
};

const inputStyle: React.CSSProperties = {
  boxSizing: 'border-box',
  blockSize: 36,
  font: 'inherit',
  color: 'inherit',
  backgroundColor: 'transparent',
  border: '1px solid var(--swc-gray-500)',
  borderRadius: 8,
  paddingBlock: 0,
  paddingInline: 10,
  minWidth: 240,
};

// Native select styling ignores height on some platforms, so draw a chevron.
const selectStyle: React.CSSProperties = {
  ...inputStyle,
  appearance: 'none',
  minWidth: 180,
  paddingInlineEnd: 32,
  backgroundImage:
    'linear-gradient(45deg, transparent 50%, currentColor 50%), linear-gradient(135deg, currentColor 50%, transparent 50%)',
  backgroundPosition: 'right 16px center, right 11px center',
  backgroundSize: '5px 5px',
  backgroundRepeat: 'no-repeat',
};

const scrollStyle: React.CSSProperties = {
  overflowX: 'auto',
  width: '100%',
};

const valueListStyle: React.CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'auto 1fr',
  columnGap: 8,
  rowGap: 4,
  margin: 0,
};

const cellFlexStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'flex-start',
  gap: 12,
};

const noWrapStyle: React.CSSProperties = { whiteSpace: 'nowrap' };

const cellStyle: React.CSSProperties = {
  textAlign: 'start',
  verticalAlign: 'top',
};

// Checkerboard under the color, so transparent values stay visible.
const swatchStyle = (color: string): React.CSSProperties => ({
  flex: 'none',
  inlineSize: 32,
  blockSize: 32,
  borderRadius: 4,
  border: '1px solid var(--swc-gray-400)',
  backgroundImage: `linear-gradient(${color}, ${color}), repeating-conic-gradient(var(--swc-gray-200) 0 25%, var(--swc-gray-50) 0 50%)`,
  backgroundSize: '100% 100%, 8px 8px',
});

// ────────────────────────────
//   Helpers
// ────────────────────────────

/**
 * The swatch color. Uses the token's custom property so it follows the
 * Theme toolbar. Tokens with no custom property, such as deprecated ones,
 * fall back to `light-dark()` of their literal values, which also follows
 * the theme.
 */
function swatchColor(token: ReferenceToken): string {
  if (token.cssVar) {
    return `var(${token.cssVar})`;
  }
  const { default: only, light, dark } = token.values;
  if (light && dark) {
    return `light-dark(${light.value}, ${dark.value})`;
  }
  return (only ?? light ?? dark)?.value ?? 'transparent';
}

function matchesQuery(token: ReferenceToken, query: string): boolean {
  if (!query) {
    return true;
  }
  const haystack = [
    token.name,
    token.cssVar,
    token.component,
    token.renamed,
    token.sourceFile,
    ...Object.values(token.values).flatMap(({ value, ref }) => [value, ref]),
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
  return haystack.includes(query);
}

// ────────────────────────────
//   Rows
// ────────────────────────────

const TokenRow = ({ token }: { token: ReferenceToken }) => (
  <tr>
    <th scope="row" style={{ ...cellStyle, fontWeight: 'inherit' }}>
      <code className="swc-Code swc-Code--sizeS">{token.name}</code>
      <div>
        {token.cssVar ? (
          <code className="swc-Code swc-Code--sizeS">{token.cssVar}</code>
        ) : (
          <span className="swc-Detail swc-Detail--sizeS">
            No custom property
          </span>
        )}
      </div>
      {token.deprecated && (
        <div className="swc-Detail swc-Detail--sizeS">
          Deprecated
          {token.renamed ? (
            <>
              {'. Use '}
              <code className="swc-Code swc-Code--sizeS">{token.renamed}</code>
              {'.'}
            </>
          ) : (
            '.'
          )}
        </div>
      )}
    </th>
    <td style={cellStyle}>
      <div style={cellFlexStyle}>
        <span aria-hidden="true" style={swatchStyle(swatchColor(token))} />
        <dl style={valueListStyle}>
          {orderedValues(token.values).map(([set, { value, ref }]) => (
            <React.Fragment key={set}>
              <dt style={{ margin: 0, padding: 0, fontWeight: 'bold' }}>
                {SET_LABELS[set] ?? set}
              </dt>
              <dd style={{ margin: 0, padding: 0 }}>
                <code className="swc-Code swc-Code--sizeS" style={noWrapStyle}>
                  {value}
                </code>
                {ref && (
                  <div className="swc-Detail swc-Detail--sizeS">
                    {'from '}
                    <code className="swc-Code swc-Code--sizeS">{ref}</code>
                  </div>
                )}
              </dd>
            </React.Fragment>
          ))}
        </dl>
      </div>
    </td>
    <td style={cellStyle}>
      {TIER_LABELS[token.tier]}
      <div className="swc-Detail swc-Detail--sizeS">{token.sourceFile}</div>
    </td>
  </tr>
);

// ────────────────────────────
//   Table
// ────────────────────────────

/**
 * Renders a filterable reference table of design tokens, generated by
 * `swc-tokens/scripts/generate-token-reference.js`.
 *
 * ```mdx
 * import colorTokens from './color-tokens.json';
 * import { TokenTable } from '../../blocks/TokenTable';
 *
 * <TokenTable reference={colorTokens} caption="Color tokens" />
 * ```
 */
export const TokenTable = ({
  reference,
  caption,
}: {
  reference: TokenReference;
  caption: string;
}) => {
  const id = useId();
  const [query, setQuery] = useState('');
  const [tier, setTier] = useState<'all' | TokenTier>('all');

  const tiers = reference.tiers.filter((t): t is TokenTier => t in TIER_LABELS);

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return reference.tokens.filter(
      (token) =>
        (tier === 'all' || token.tier === tier) &&
        matchesQuery(token, normalized)
    );
  }, [reference.tokens, query, tier]);

  return (
    <div className="swc-Body swc-Body--sizeM">
      <div style={controlsStyle}>
        <div style={fieldStyle}>
          <label htmlFor={`${id}-query`}>Filter tokens</label>
          <input
            id={`${id}-query`}
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            aria-describedby={`${id}-query-help`}
            style={inputStyle}
          />
          <span
            id={`${id}-query-help`}
            className="swc-Detail swc-Detail--sizeS"
          >
            Matches names, custom properties, values, and aliases.
          </span>
        </div>
        <div style={fieldStyle}>
          <label htmlFor={`${id}-tier`}>Tier</label>
          <select
            id={`${id}-tier`}
            value={tier}
            onChange={(event) =>
              setTier(event.target.value as 'all' | TokenTier)
            }
            style={selectStyle}
          >
            <option value="all">All tiers</option>
            {tiers.map((t) => (
              <option key={t} value={t}>
                {TIER_LABELS[t]}
              </option>
            ))}
          </select>
        </div>
      </div>

      <p role="status">
        Showing {filtered.length} of {reference.tokens.length} tokens.
      </p>

      <div style={scrollStyle}>
        <table style={{ width: '100%' }} className="swc-ApiTable">
          <caption style={{ textAlign: 'start' }}>
            {caption}, from <code>{reference.source}</code>
          </caption>
          <thead>
            <tr>
              <th scope="col">Token</th>
              <th scope="col">Value</th>
              <th scope="col">Tier</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((token) => (
              <TokenRow
                key={`${token.sourceFile}:${token.name}`}
                token={token}
              />
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={3}>No tokens match these filters.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
