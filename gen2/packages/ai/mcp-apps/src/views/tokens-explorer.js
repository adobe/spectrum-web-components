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

import { createClientBridgeScript } from '../client-bridge.js';
import {
  escapeHtml,
  normalizeScale,
  normalizeTheme,
  renderAppHeader,
  safeJsonForScript,
  scaleToThemeClass,
  SHARED_SWC_APP_CSS,
  SHARED_TOOLBAR_RUNTIME_JS,
} from '../shared-styles.js';

export const TOKENS_EXPLORER_URI = 'ui://swc/tokens-explorer';

export const TOKEN_CATEGORIES = Object.freeze([
  'all',
  'color',
  'spacing',
  'typography',
  'radius',
  'elevation',
]);

/**
 * Curated Spectrum 2 `--swc-*` design tokens sourced directly from
 * `gen2/packages/swc/stylesheets/tokens.css`.
 */
export const DEFAULT_SWC_TOKENS = Object.freeze([
  // Color tokens (with authentic light and dark RGB values)
  Object.freeze({
    name: '--swc-background-base-color',
    category: 'color',
    value: 'var(--swc-gray-25)',
    lightValue: 'rgb(255 255 255)',
    darkValue: 'rgb(17 17 17)',
    description: 'Primary application canvas background surface.',
  }),
  Object.freeze({
    name: '--swc-background-layer-1-color',
    category: 'color',
    value: 'var(--swc-gray-50)',
    lightValue: 'rgb(248 248 248)',
    darkValue: 'rgb(27 27 27)',
    description: 'First elevated or sunken structural container surface.',
  }),
  Object.freeze({
    name: '--swc-background-layer-2-color',
    category: 'color',
    value: 'light-dark(var(--swc-gray-25), var(--swc-gray-75))',
    lightValue: 'rgb(255 255 255)',
    darkValue: 'rgb(34 34 34)',
    description: 'Card, panel, and control surface atop layer 1.',
  }),
  Object.freeze({
    name: '--swc-background-pasteboard-color',
    category: 'color',
    value: 'light-dark(var(--swc-gray-100), var(--swc-gray-25))',
    lightValue: 'rgb(233 233 233)',
    darkValue: 'rgb(17 17 17)',
    description: 'Canvas pasteboard backdrop behind artboards and stages.',
  }),
  Object.freeze({
    name: '--swc-neutral-content-color-default',
    category: 'color',
    value: 'var(--swc-gray-800)',
    lightValue: 'rgb(41 41 41)',
    darkValue: 'rgb(219 219 219)',
    description: 'Default high-contrast body and control text color.',
  }),
  Object.freeze({
    name: '--swc-neutral-subdued-content-color-default',
    category: 'color',
    value: 'var(--swc-gray-700)',
    lightValue: 'rgb(80 80 80)',
    darkValue: 'rgb(175 175 175)',
    description: 'Secondary labels, captions, and supporting metadata text.',
  }),
  Object.freeze({
    name: '--swc-accent-background-color-default',
    category: 'color',
    value: 'light-dark(var(--swc-blue-900), var(--swc-blue-800))',
    lightValue: 'rgb(59 99 251)',
    darkValue: 'rgb(64 105 253)',
    description: 'Primary accent CTA button and emphasized badge fill.',
  }),
  Object.freeze({
    name: '--swc-accent-background-color-hover',
    category: 'color',
    value: 'light-dark(var(--swc-blue-1000), var(--swc-blue-700))',
    lightValue: 'rgb(39 77 234)',
    darkValue: 'rgb(52 91 248)',
    description: 'Hovered accent interactive fill color.',
  }),
  Object.freeze({
    name: '--swc-informative-background-color-default',
    category: 'color',
    value: 'light-dark(var(--swc-blue-900), var(--swc-blue-800))',
    lightValue: 'rgb(59 99 251)',
    darkValue: 'rgb(64 105 253)',
    description: 'Semantic informative status fill.',
  }),
  Object.freeze({
    name: '--swc-positive-background-color-default',
    category: 'color',
    value: 'light-dark(var(--swc-green-900), var(--swc-green-800))',
    lightValue: 'rgb(5 131 78)',
    darkValue: 'rgb(6 136 80)',
    description: 'Semantic positive and healthy status fill.',
  }),
  Object.freeze({
    name: '--swc-negative-background-color-default',
    category: 'color',
    value: 'light-dark(var(--swc-red-900), var(--swc-red-800))',
    lightValue: 'rgb(215 50 32)',
    darkValue: 'rgb(223 52 34)',
    description: 'Semantic error, destructive, and critical alert fill.',
  }),
  Object.freeze({
    name: '--swc-notice-background-color-default',
    category: 'color',
    value: 'light-dark(var(--swc-orange-600), var(--swc-orange-900))',
    lightValue: 'rgb(252 125 0)',
    darkValue: 'rgb(224 100 0)',
    description: 'Semantic warning and attention status fill.',
  }),
  Object.freeze({
    name: '--swc-focus-indicator-color',
    category: 'color',
    value: 'var(--swc-blue-800)',
    lightValue: 'rgb(75 117 255)',
    darkValue: 'rgb(64 105 253)',
    description: 'Keyboard focus ring indicator color (WCAG 2.2 compliant).',
  }),

  // Spacing tokens
  Object.freeze({
    name: '--swc-spacing-75',
    category: 'spacing',
    value: '4px',
    px: 4,
    description: 'Tight inline icon-to-label gap.',
  }),
  Object.freeze({
    name: '--swc-spacing-100',
    category: 'spacing',
    value: '8px',
    px: 8,
    description: 'Compact control group gap and popover padding.',
  }),
  Object.freeze({
    name: '--swc-spacing-200',
    category: 'spacing',
    value: '12px',
    px: 12,
    description: 'Standard stack spacing inside cards and toolbars.',
  }),
  Object.freeze({
    name: '--swc-spacing-300',
    category: 'spacing',
    value: '16px',
    px: 16,
    description: 'Default container padding and section rhythm.',
  }),
  Object.freeze({
    name: '--swc-spacing-400',
    category: 'spacing',
    value: '24px',
    px: 24,
    description: 'Spacious panel padding and layout gutter.',
  }),
  Object.freeze({
    name: '--swc-spacing-500',
    category: 'spacing',
    value: '32px',
    px: 32,
    description: 'Major section separation.',
  }),

  // Typography tokens
  Object.freeze({
    name: '--swc-font-size-75',
    category: 'typography',
    value: '12px (M) / 15px (L)',
    description: 'Detail, badge, and compact control label size.',
  }),
  Object.freeze({
    name: '--swc-font-size-100',
    category: 'typography',
    value: '14px (M) / 17px (L)',
    description: 'Default Spectrum 2 body and medium control font size.',
  }),
  Object.freeze({
    name: '--swc-font-size-200',
    category: 'typography',
    value: '16px (M) / 19px (L)',
    description: 'Body M and card title font size.',
  }),
  Object.freeze({
    name: '--swc-font-size-300',
    category: 'typography',
    value: '18px (M) / 22px (L)',
    description: 'Heading XS and emphasized section title font size.',
  }),
  Object.freeze({
    name: '--swc-font-size-500',
    category: 'typography',
    value: '22px (M) / 27px (L)',
    description: 'Heading M page header font size.',
  }),

  // Corner radius tokens
  Object.freeze({
    name: '--swc-corner-radius-100',
    category: 'radius',
    value: '4px',
    description: 'Small corner rounding for compact badges and tags.',
  }),
  Object.freeze({
    name: '--swc-corner-radius-500',
    category: 'radius',
    value: '8px',
    description: 'Medium default corner rounding for inputs and menus.',
  }),
  Object.freeze({
    name: '--swc-corner-radius-700',
    category: 'radius',
    value: '10px',
    description: 'Large corner rounding for cards and dialogs.',
  }),
  Object.freeze({
    name: '--swc-corner-radius-800',
    category: 'radius',
    value: '16px',
    description: 'Extra-large rounding for sheets and callout containers.',
  }),
  Object.freeze({
    name: '--swc-corner-radius-full',
    category: 'radius',
    value: '9999px',
    description: 'Pill rounding for Spectrum 2 buttons and action chips.',
  }),

  // Elevation tokens
  Object.freeze({
    name: '--swc-drop-shadow-emphasized',
    category: 'elevation',
    value: '0px 2px 8px ambient + 0px 1px 4px key',
    description: 'Subtle elevation for segmented active pills and cards.',
  }),
  Object.freeze({
    name: '--swc-drop-shadow-elevated',
    category: 'elevation',
    value: '0px 4px 12px ambient + 0px 2px 6px key',
    description: 'Popover, menu, and floating tray elevation.',
  }),
  Object.freeze({
    name: '--swc-drop-shadow-dragged',
    category: 'elevation',
    value: '0px 12px 16px ambient + 0px 6px 8px key',
    description: 'High elevation for dragged items and modal overlays.',
  }),
]);

const TOKENS_EXPLORER_CSS = `
.swc-tokens-filter-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--swc-spacing-100);
}

.swc-tokens-search {
  flex: 1 1 240px;
  min-inline-size: 200px;
}

.swc-tokens-meta {
  font-size: var(--swc-font-size-75);
  color: var(--swc-neutral-subdued-content-color-default);
}

.swc-tokens-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(290px, 1fr));
  gap: var(--swc-spacing-200);
}

.swc-token-card {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: var(--swc-spacing-200);
  padding: var(--swc-spacing-200) var(--swc-spacing-300);
  background-color: var(--swc-background-layer-2-color);
  border: var(--swc-border-width-100) solid var(--swc-gray-200);
  border-radius: var(--swc-corner-radius-700);
}

.swc-token-card-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--swc-spacing-100);
}

.swc-token-name {
  font-family: var(--swc-code-font-family-stack);
  font-size: var(--swc-font-size-75);
  font-weight: 600;
  color: var(--swc-gray-900);
  word-break: break-all;
}

.swc-token-category-badge {
  flex-shrink: 0;
  padding: 2px var(--swc-spacing-75);
  border-radius: var(--swc-corner-radius-100);
  background-color: var(--swc-gray-100);
  color: var(--swc-neutral-subdued-content-color-default);
  font-size: var(--swc-font-size-50);
  font-weight: 600;
  text-transform: uppercase;
}

.swc-swatch-compare {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--swc-spacing-100);
}

.swc-swatch-pane {
  display: flex;
  align-items: center;
  gap: var(--swc-spacing-100);
  padding: var(--swc-spacing-100);
  border-radius: var(--swc-corner-radius-500);
  border: var(--swc-border-width-100) solid var(--swc-gray-200);
}

.swc-swatch-pane--light {
  background-color: rgb(255 255 255);
  color: rgb(41 41 41);
}

.swc-swatch-pane--dark {
  background-color: rgb(17 17 17);
  color: rgb(242 242 242);
}

.swc-swatch-chip {
  inline-size: 28px;
  block-size: 28px;
  border-radius: var(--swc-corner-radius-300);
  border: 1px solid rgb(128 128 128 / 32%);
  flex-shrink: 0;
}

.swc-swatch-label {
  display: flex;
  flex-direction: column;
  font-size: var(--swc-font-size-50);
  line-height: 1.3;
  overflow: hidden;
}

.swc-swatch-label code {
  font-family: var(--swc-code-font-family-stack);
  opacity: 0.82;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.swc-visual-demo {
  display: flex;
  align-items: center;
  gap: var(--swc-spacing-200);
  min-block-size: 44px;
  padding: var(--swc-spacing-100) var(--swc-spacing-200);
  background-color: var(--swc-background-layer-1-color);
  border-radius: var(--swc-corner-radius-500);
}

.swc-spacing-bar {
  block-size: 14px;
  border-radius: var(--swc-corner-radius-100);
  background-color: var(--swc-accent-background-color-default);
}

.swc-radius-box {
  inline-size: 36px;
  block-size: 36px;
  background-color: var(--swc-blue-200);
  border: var(--swc-border-width-200) solid var(--swc-accent-background-color-default);
}

.swc-elevation-box {
  inline-size: 64px;
  block-size: 32px;
  border-radius: var(--swc-corner-radius-300);
  background-color: var(--swc-background-elevated-color);
}

.swc-token-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--swc-spacing-100);
}

.swc-token-desc {
  margin: 0;
  font-size: var(--swc-font-size-75);
  color: var(--swc-neutral-subdued-content-color-default);
}
`;

/**
 * Render a single token card's visual specimen HTML.
 *
 * @param {object} token - Token descriptor.
 * @returns {string} HTML markup for the token preview specimen.
 */
function renderTokenPreviewHtml(token) {
  if (token.category === 'color') {
    const lightBg = token.lightValue || `var(${token.name})`;
    const darkBg = token.darkValue || `var(${token.name})`;
    return `
      <div class="swc-swatch-compare" aria-label="Light and dark color swatch comparison">
        <div class="swc-swatch-pane swc-swatch-pane--light swc-theme swc-theme--light">
          <span class="swc-swatch-chip" style="background: ${escapeHtml(lightBg)};"></span>
          <span class="swc-swatch-label">
            <strong>Light</strong>
            <code>${escapeHtml(token.lightValue || token.value)}</code>
          </span>
        </div>
        <div class="swc-swatch-pane swc-swatch-pane--dark swc-theme swc-theme--dark">
          <span class="swc-swatch-chip" style="background: ${escapeHtml(darkBg)};"></span>
          <span class="swc-swatch-label">
            <strong>Dark</strong>
            <code>${escapeHtml(token.darkValue || token.value)}</code>
          </span>
        </div>
      </div>
    `;
  }

  if (token.category === 'spacing') {
    return `
      <div class="swc-visual-demo">
        <span class="swc-spacing-bar" style="inline-size: var(${escapeHtml(token.name)}, ${escapeHtml(token.value)});"></span>
        <code>${escapeHtml(token.value)}</code>
      </div>
    `;
  }

  if (token.category === 'typography') {
    return `
      <div class="swc-visual-demo">
        <span style="font-size: var(${escapeHtml(token.name)}); font-weight: 700;">Spectrum Aa</span>
        <code>${escapeHtml(token.value)}</code>
      </div>
    `;
  }

  if (token.category === 'radius') {
    return `
      <div class="swc-visual-demo">
        <span class="swc-radius-box" style="border-radius: var(${escapeHtml(token.name)}, ${escapeHtml(token.value)});"></span>
        <code>${escapeHtml(token.value)}</code>
      </div>
    `;
  }

  return `
    <div class="swc-visual-demo">
      <span class="swc-elevation-box" style="box-shadow: var(${escapeHtml(token.name)});"></span>
      <code>${escapeHtml(token.value)}</code>
    </div>
  `;
}

/**
 * Render the self-contained `ui://swc/tokens-explorer` MCP App HTML document.
 *
 * @param {object} [data] - Initial filter/search/tokens payload.
 * @returns {string} Complete HTML document (`text/html;profile=mcp-app`).
 */
export function renderTokensExplorerApp(data = {}) {
  const activeTheme = normalizeTheme(data.theme);
  const activeScale = normalizeScale(data.scale);
  const scaleClass = scaleToThemeClass(activeScale);

  const tokens =
    Array.isArray(data.tokens) && data.tokens.length > 0
      ? data.tokens
      : DEFAULT_SWC_TOKENS;

  const initialQuery = typeof data.query === 'string' ? data.query.trim() : '';
  const requestedCategory = String(data.category ?? 'all')
    .trim()
    .toLowerCase();
  const initialCategory = TOKEN_CATEGORIES.includes(requestedCategory)
    ? requestedCategory
    : 'all';

  const headerHtml = renderAppHeader({
    title: 'Spectrum 2 Tokens Explorer',
    subtitle:
      'Search semantic --swc-* custom properties, compare light and dark swatches, and copy CSS variables.',
    uri: TOKENS_EXPLORER_URI,
    theme: activeTheme,
    scale: activeScale,
    scaleLabels: { medium: 'Medium', large: 'Large' },
  });

  const categoryButtonsHtml = TOKEN_CATEGORIES.map((category) => {
    const label = category.charAt(0).toUpperCase() + category.slice(1);
    return `<button
      type="button"
      data-category-btn="${escapeHtml(category)}"
      aria-pressed="${category === initialCategory}"
    >${escapeHtml(label)}</button>`;
  }).join('\n');

  const initialCardsHtml = tokens
    .map((token) => {
      const cssVar = `var(${token.name})`;
      return `
        <article class="swc-token-card" data-token-name="${escapeHtml(token.name)}" data-token-category="${escapeHtml(token.category)}">
          <div class="swc-token-card-top">
            <code class="swc-token-name">${escapeHtml(token.name)}</code>
            <span class="swc-token-category-badge">${escapeHtml(token.category)}</span>
          </div>
          ${renderTokenPreviewHtml(token)}
          <p class="swc-token-desc">${escapeHtml(token.description ?? '')}</p>
          <div class="swc-token-footer">
            <code class="swc-mcp-subtitle">${escapeHtml(cssVar)}</code>
            <button
              type="button"
              class="swc-btn"
              data-copy-var="${escapeHtml(cssVar)}"
              aria-label="Copy ${escapeHtml(cssVar)}"
            >Copy var()</button>
          </div>
        </article>
      `;
    })
    .join('\n');

  const initialState = {
    tokens,
    query: initialQuery,
    category: initialCategory,
  };

  return `<!doctype html>
<html lang="en" class="swc-theme swc-theme--${activeTheme} ${scaleClass}">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Spectrum 2 Tokens Explorer</title>
    <style>${SHARED_SWC_APP_CSS}\n${TOKENS_EXPLORER_CSS}</style>
  </head>
  <body>
    <div class="swc-mcp-shell" data-swc-mcp-app="tokens-explorer">
      ${headerHtml}

      <div class="swc-tokens-filter-bar">
        <input
          id="token-search"
          type="search"
          class="swc-input swc-tokens-search"
          placeholder="Search --swc-* tokens (e.g. accent, spacing-300, radius)..."
          value="${escapeHtml(initialQuery)}"
          aria-label="Search Spectrum 2 design tokens"
        />
        <div class="swc-segmented" role="group" aria-label="Filter tokens by category">
          ${categoryButtonsHtml}
        </div>
        <span id="token-count" class="swc-tokens-meta">${tokens.length} tokens</span>
      </div>

      <section id="tokens-grid" class="swc-tokens-grid" aria-label="Spectrum 2 design tokens">
        ${initialCardsHtml}
      </section>
    </div>

    <div id="swc-toast" class="swc-toast" role="status" aria-live="polite"></div>

    <script>${createClientBridgeScript({
      appName: 'swc-tokens-explorer',
      appVersion: '0.1.0',
    })}</script>
    <script type="module">
      ${SHARED_TOOLBAR_RUNTIME_JS}

      const STATE = ${safeJsonForScript(initialState)};
      const searchInput = document.getElementById('token-search');
      const gridEl = document.getElementById('tokens-grid');
      const countEl = document.getElementById('token-count');
      let searchDebounce = null;

      function escapeClient(val) {
        return String(val ?? '')
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;');
      }

      function buildSpecimenHtml(token) {
        const name = escapeClient(token.name);
        const val = escapeClient(token.value || '');
        if (token.category === 'color') {
          const lightVal = escapeClient(token.lightValue || 'var(' + token.name + ')');
          const darkVal = escapeClient(token.darkValue || 'var(' + token.name + ')');
          return (
            '<div class="swc-swatch-compare" aria-label="Light and dark color swatch comparison">' +
              '<div class="swc-swatch-pane swc-swatch-pane--light swc-theme swc-theme--light">' +
                '<span class="swc-swatch-chip" style="background:' + lightVal + ';"></span>' +
                '<span class="swc-swatch-label"><strong>Light</strong><code>' + escapeClient(token.lightValue || token.value || '') + '</code></span>' +
              '</div>' +
              '<div class="swc-swatch-pane swc-swatch-pane--dark swc-theme swc-theme--dark">' +
                '<span class="swc-swatch-chip" style="background:' + darkVal + ';"></span>' +
                '<span class="swc-swatch-label"><strong>Dark</strong><code>' + escapeClient(token.darkValue || token.value || '') + '</code></span>' +
              '</div>' +
            '</div>'
          );
        }
        if (token.category === 'spacing') {
          return (
            '<div class="swc-visual-demo">' +
              '<span class="swc-spacing-bar" style="inline-size: var(' + name + ', ' + val + ');"></span>' +
              '<code>' + val + '</code>' +
            '</div>'
          );
        }
        if (token.category === 'typography') {
          return (
            '<div class="swc-visual-demo">' +
              '<span style="font-size: var(' + name + '); font-weight: 700;">Spectrum Aa</span>' +
              '<code>' + val + '</code>' +
            '</div>'
          );
        }
        if (token.category === 'radius') {
          return (
            '<div class="swc-visual-demo">' +
              '<span class="swc-radius-box" style="border-radius: var(' + name + ', ' + val + ');"></span>' +
              '<code>' + val + '</code>' +
            '</div>'
          );
        }
        return (
          '<div class="swc-visual-demo">' +
            '<span class="swc-elevation-box" style="box-shadow: var(' + name + ');"></span>' +
            '<code>' + val + '</code>' +
          '</div>'
        );
      }

      function renderFilteredTokens() {
        const needle = STATE.query.toLowerCase();
        const filtered = STATE.tokens.filter((token) => {
          const matchesCat =
            STATE.category === 'all' || token.category === STATE.category;
          if (!matchesCat) {
            return false;
          }
          if (!needle) {
            return true;
          }
          const haystack = [
            token.name,
            token.category,
            token.value,
            token.description,
          ]
            .filter(Boolean)
            .join(' ')
            .toLowerCase();
          return haystack.includes(needle);
        });

        countEl.textContent =
          filtered.length === 1 ? '1 token' : filtered.length + ' tokens';

        gridEl.innerHTML = filtered
          .map((token) => {
            const cssVar = 'var(' + token.name + ')';
            return (
              '<article class="swc-token-card" data-token-name="' + escapeClient(token.name) + '" data-token-category="' + escapeClient(token.category) + '">' +
                '<div class="swc-token-card-top">' +
                  '<code class="swc-token-name">' + escapeClient(token.name) + '</code>' +
                  '<span class="swc-token-category-badge">' + escapeClient(token.category) + '</span>' +
                '</div>' +
                buildSpecimenHtml(token) +
                '<p class="swc-token-desc">' + escapeClient(token.description || '') + '</p>' +
                '<div class="swc-token-footer">' +
                  '<code class="swc-mcp-subtitle">' + escapeClient(cssVar) + '</code>' +
                  '<button type="button" class="swc-btn" data-copy-var="' + escapeClient(cssVar) + '">Copy var()</button>' +
                '</div>' +
              '</article>'
            );
          })
          .join('');
      }

      function inferTokenCategory(name) {
        if (/spacing/.test(name)) {
          return 'spacing';
        }
        if (/font|line-height|letter-spacing/.test(name)) {
          return 'typography';
        }
        if (/radius/.test(name)) {
          return 'radius';
        }
        if (/shadow|elevation/.test(name)) {
          return 'elevation';
        }
        if (/color|-(gray|blue|red|orange|yellow|green|seafoam|cyan|indigo|purple|fuchsia|magenta|celery|chartreuse|pink|turquoise|brown|cinnamon|silver)-[0-9]+$/.test(name)) {
          return 'color';
        }
        return 'other';
      }

      function applyHostTokens(payload) {
        if (!payload || !Array.isArray(payload.tokens) || payload.tokens.length === 0) {
          return;
        }
        STATE.tokens = payload.tokens
          .filter((token) => token && typeof token.name === 'string')
          .map((token) =>
            token.category ? token : { ...token, category: inferTokenCategory(token.name) }
          );
        renderFilteredTokens();
      }

      const shell = createSwcShellController();

      const bridge = window.__createSwcMcpBridge({
        onHostContext(context) {
          if (context && context.theme) {
            shell.applyTheme(context.theme, true);
          }
        },
        onToolInput(input) {
          if (!input || typeof input !== 'object') {
            return;
          }
          if (typeof input.query === 'string') {
            STATE.query = input.query;
            searchInput.value = input.query;
          }
          if (typeof input.category === 'string') {
            STATE.category = input.category.toLowerCase();
            document.querySelectorAll('[data-category-btn]').forEach((btn) => {
              btn.setAttribute(
                'aria-pressed',
                String(btn.dataset.categoryBtn === STATE.category)
              );
            });
          }
          renderFilteredTokens();
        },
        onToolResult(payload) {
          applyHostTokens(payload);
        },
      });

      function requestHostSearch() {
        if (!bridge.isEmbedded()) {
          return;
        }
        clearTimeout(searchDebounce);
        searchDebounce = setTimeout(async () => {
          try {
            // api_tokens_list only accepts query; category filters locally.
            const result = await bridge.callTool('api_tokens_list', {
              query: STATE.query,
            });
            applyHostTokens(result);
          } catch {
            /* Keep embedded Spectrum 2 token catalog */
          }
        }, 220);
      }

      searchInput.addEventListener('input', () => {
        STATE.query = searchInput.value.trim();
        renderFilteredTokens();
        requestHostSearch();
      });

      document.querySelectorAll('[data-category-btn]').forEach((btn) => {
        btn.addEventListener('click', () => {
          STATE.category = btn.dataset.categoryBtn;
          document.querySelectorAll('[data-category-btn]').forEach((other) => {
            other.setAttribute(
              'aria-pressed',
              String(other.dataset.categoryBtn === STATE.category)
            );
          });
          renderFilteredTokens();
          requestHostSearch();
        });
      });

      gridEl.addEventListener('click', (event) => {
        const copyBtn = event.target.closest('[data-copy-var]');
        if (!copyBtn) {
          return;
        }
        const cssVar = copyBtn.dataset.copyVar;
        shell.copyText(cssVar, 'Copied ' + cssVar);
      });

      renderFilteredTokens();
    </script>
  </body>
</html>`;
}
