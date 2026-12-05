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
 * Escape HTML special characters for safe interpolation in markup and attributes.
 *
 * @param {unknown} value - Value to escape.
 * @returns {string} Escaped string.
 */
export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Escape text content rendered inside `<pre>` or `<code>` blocks while keeping
 * single and double quotes readable in copyable code snippets.
 *
 * @param {unknown} value - Code text to escape.
 * @returns {string} Escaped HTML text content.
 */
export function escapeCodeText(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/**
 * Safely serialize arbitrary data for embedding inside an inline `<script>` block
 * without allowing `</script>` or HTML comment breakouts.
 *
 * @param {unknown} data - Value to serialize.
 * @returns {string} Script-safe JSON string.
 */
export function safeJsonForScript(data) {
  return JSON.stringify(data ?? {})
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

/**
 * Normalize a Spectrum 2 theme string.
 *
 * @param {unknown} theme - Theme value (`light`, `dark`, `adaptive`, or `swc-theme--*`).
 * @returns {'light' | 'dark' | 'adaptive'} Normalized theme identifier.
 */
export function normalizeTheme(theme) {
  const cleaned = String(theme ?? 'light')
    .trim()
    .toLowerCase()
    .replace(/^swc-theme--/, '');
  if (cleaned === 'dark' || cleaned === 'adaptive') {
    return cleaned;
  }
  return 'light';
}

/**
 * Normalize a Spectrum 2 scale string (`medium` or `large`).
 *
 * @param {unknown} scale - Scale value (`medium`, `large`, `m`, `l`, `sizeM`, `sizeL`).
 * @returns {'medium' | 'large'} Normalized scale identifier.
 */
export function normalizeScale(scale) {
  const cleaned = String(scale ?? 'medium')
    .trim()
    .toLowerCase()
    .replace(/^swc-theme--/, '');
  if (
    cleaned === 'large' ||
    cleaned === 'l' ||
    cleaned === 'sizel' ||
    cleaned === 'mobile'
  ) {
    return 'large';
  }
  return 'medium';
}

/**
 * Map a normalized scale (`medium` | `large`) to its Spectrum 2 theme class.
 *
 * @param {'medium' | 'large'} scale - Normalized scale.
 * @returns {'swc-theme--sizeM' | 'swc-theme--sizeL'} Spectrum 2 scale class.
 */
export function scaleToThemeClass(scale) {
  return normalizeScale(scale) === 'large'
    ? 'swc-theme--sizeL'
    : 'swc-theme--sizeM';
}

/**
 * Core Spectrum 2 CSS custom properties (`--swc-*`), theme classes
 * (`swc-theme--light`, `swc-theme--dark`, `swc-theme--adaptive`), cyclic scale
 * toggles (`swc-theme--sizeM`, `swc-theme--sizeL`), and shared MCP App shell styles.
 */
export const SHARED_SWC_APP_CSS = `
:root,
.swc-theme,
.swc-theme--sizeM {
  --swc-theme-size: var(--swc-theme--sizeM,);
  --swc-theme--sizeM: var(--swc-theme-size,);
  --swc-theme--sizeL: var(--swc-theme-size,);
}

.swc-theme--sizeL {
  --swc-theme-size: var(--swc-theme--sizeL);
}

:root,
.swc-theme--light {
  color-scheme: light;
}

.swc-theme--dark {
  color-scheme: dark;
}

.swc-theme--adaptive {
  color-scheme: light dark;
}

:root {
  --swc-sans-font-family-stack:
    adobe-clean-spectrum-vf, 'Adobe Clean Spectrum VF', adobe-clean,
    'Adobe Clean', 'Source Sans Pro', -apple-system, BlinkMacSystemFont,
    'Segoe UI', Roboto, Ubuntu, 'Trebuchet MS', 'Lucida Grande', sans-serif;
  --swc-code-font-family-stack:
    source-code-pro, 'Source Code Pro', 'SFMono-Regular', Menlo, Monaco,
    Consolas, monospace;

  --swc-gray-25: light-dark(rgb(255 255 255), rgb(17 17 17));
  --swc-gray-50: light-dark(rgb(248 248 248), rgb(27 27 27));
  --swc-gray-75: light-dark(rgb(243 243 243), rgb(34 34 34));
  --swc-gray-100: light-dark(rgb(233 233 233), rgb(44 44 44));
  --swc-gray-200: light-dark(rgb(225 225 225), rgb(50 50 50));
  --swc-gray-300: light-dark(rgb(218 218 218), rgb(57 57 57));
  --swc-gray-400: light-dark(rgb(198 198 198), rgb(68 68 68));
  --swc-gray-500: light-dark(rgb(143 143 143), rgb(109 109 109));
  --swc-gray-600: light-dark(rgb(113 113 113), rgb(138 138 138));
  --swc-gray-700: light-dark(rgb(80 80 80), rgb(175 175 175));
  --swc-gray-800: light-dark(rgb(41 41 41), rgb(219 219 219));
  --swc-gray-900: light-dark(rgb(19 19 19), rgb(242 242 242));
  --swc-gray-1000: light-dark(rgb(0 0 0), rgb(255 255 255));

  --swc-blue-200: light-dark(rgb(229 240 254), rgb(15 28 82));
  --swc-blue-300: light-dark(rgb(206 226 254), rgb(20 38 110));
  --swc-blue-700: light-dark(rgb(93 137 255), rgb(52 91 248));
  --swc-blue-800: light-dark(rgb(75 117 255), rgb(64 105 253));
  --swc-blue-900: light-dark(rgb(59 99 251), rgb(86 129 255));
  --swc-blue-1000: light-dark(rgb(39 77 234), rgb(105 149 254));

  --swc-green-200: light-dark(rgb(215 247 225), rgb(0 38 29));
  --swc-green-800: light-dark(rgb(7 147 85), rgb(6 136 80));
  --swc-green-900: light-dark(rgb(5 131 78), rgb(9 157 89));

  --swc-red-200: light-dark(rgb(255 235 232), rgb(68 13 5));
  --swc-red-800: light-dark(rgb(240 56 35), rgb(223 52 34));
  --swc-red-900: light-dark(rgb(215 50 32), rgb(252 67 46));

  --swc-orange-200: light-dark(rgb(255 236 207), rgb(61 21 0));
  --swc-orange-600: light-dark(rgb(252 125 0), rgb(162 59 0));
  --swc-orange-800: light-dark(rgb(212 91 0), rgb(199 82 0));
  --swc-orange-900: light-dark(rgb(194 78 0), rgb(224 100 0));

  --swc-indigo-800: light-dark(rgb(122 106 253), rgb(116 91 252));
  --swc-purple-800: light-dark(rgb(166 92 231), rgb(157 78 228));
  --swc-magenta-800: light-dark(rgb(240 45 110), rgb(224 38 101));
  --swc-celery-700: light-dark(rgb(82 161 25), rgb(60 122 15));
  --swc-cyan-800: light-dark(rgb(18 134 205), rgb(13 125 186));
  --swc-turquoise-800: light-dark(rgb(10 141 153), rgb(9 131 142));
  --swc-yellow-400: light-dark(rgb(245 199 0), rgb(83 52 0));

  --swc-background-base-color: var(--swc-gray-25);
  --swc-background-layer-1-color: var(--swc-gray-50);
  --swc-background-layer-2-color: light-dark(var(--swc-gray-25), var(--swc-gray-75));
  --swc-background-elevated-color: light-dark(var(--swc-gray-25), var(--swc-gray-75));
  --swc-background-pasteboard-color: light-dark(var(--swc-gray-100), var(--swc-gray-25));

  --swc-neutral-content-color-default: var(--swc-gray-800);
  --swc-neutral-subdued-content-color-default: var(--swc-gray-700);
  --swc-accent-background-color-default: light-dark(var(--swc-blue-900), var(--swc-blue-800));
  --swc-accent-background-color-hover: light-dark(var(--swc-blue-1000), var(--swc-blue-700));
  --swc-accent-content-color-default: var(--swc-blue-900);
  --swc-informative-background-color-default: light-dark(var(--swc-blue-900), var(--swc-blue-800));
  --swc-positive-background-color-default: light-dark(var(--swc-green-900), var(--swc-green-800));
  --swc-negative-background-color-default: light-dark(var(--swc-red-900), var(--swc-red-800));
  --swc-notice-background-color-default: light-dark(var(--swc-orange-600), var(--swc-orange-900));
  --swc-focus-indicator-color: var(--swc-blue-800);

  --swc-border-width-100: 1px;
  --swc-border-width-200: 2px;
  --swc-border-width-400: 4px;

  --swc-corner-radius-0: 0px;
  --swc-corner-radius-75: 3px;
  --swc-corner-radius-100: 4px;
  --swc-corner-radius-200: 5px;
  --swc-corner-radius-300: 6px;
  --swc-corner-radius-400: 7px;
  --swc-corner-radius-500: 8px;
  --swc-corner-radius-700: 10px;
  --swc-corner-radius-800: 16px;
  --swc-corner-radius-full: 9999px;

  --swc-spacing-50: 2px;
  --swc-spacing-75: 4px;
  --swc-spacing-85: 6px;
  --swc-spacing-100: 8px;
  --swc-spacing-200: 12px;
  --swc-spacing-300: 16px;
  --swc-spacing-350: 20px;
  --swc-spacing-400: 24px;
  --swc-spacing-500: 32px;
  --swc-spacing-600: 40px;
  --swc-spacing-700: 48px;
  --swc-spacing-800: 64px;

  --swc-font-size-50: var(--swc-theme--sizeM, 11px) var(--swc-theme--sizeL, 13px);
  --swc-font-size-75: var(--swc-theme--sizeM, 12px) var(--swc-theme--sizeL, 15px);
  --swc-font-size-100: var(--swc-theme--sizeM, 14px) var(--swc-theme--sizeL, 17px);
  --swc-font-size-200: var(--swc-theme--sizeM, 16px) var(--swc-theme--sizeL, 19px);
  --swc-font-size-300: var(--swc-theme--sizeM, 18px) var(--swc-theme--sizeL, 22px);
  --swc-font-size-400: var(--swc-theme--sizeM, 20px) var(--swc-theme--sizeL, 24px);
  --swc-font-size-500: var(--swc-theme--sizeM, 22px) var(--swc-theme--sizeL, 27px);
  --swc-font-size-700: var(--swc-theme--sizeM, 28px) var(--swc-theme--sizeL, 34px);
  --swc-font-size: var(--swc-font-size-100);

  --swc-workflow-icon-small: var(--swc-theme--sizeM, 16px) var(--swc-theme--sizeL, 18px);
  --swc-workflow-icon-medium: var(--swc-theme--sizeM, 18px) var(--swc-theme--sizeL, 24px);
  --swc-workflow-icon-large: var(--swc-theme--sizeM, 20px) var(--swc-theme--sizeL, 28px);
  --swc-workflow-icon-extra-large: var(--swc-theme--sizeM, 22px) var(--swc-theme--sizeL, 30px);

  --swc-drop-shadow-ambient-color: light-dark(rgb(0 0 0 / 8%), rgb(0 0 0 / 24%));
  --swc-drop-shadow-transition-color: light-dark(rgb(0 0 0 / 4%), rgb(0 0 0 / 12%));
  --swc-drop-shadow-emphasized:
    0px 2px 8px 0px var(--swc-drop-shadow-ambient-color),
    0px 1px 4px 0px var(--swc-drop-shadow-transition-color),
    0px 0px 1px 0px light-dark(rgb(0 0 0 / 8%), rgb(0 0 0 / 24%));
  --swc-drop-shadow-elevated:
    0px 4px 12px 0px var(--swc-drop-shadow-ambient-color),
    0px 2px 6px 0px var(--swc-drop-shadow-transition-color),
    0px 0px 2px 0px light-dark(rgb(0 0 0 / 12%), rgb(0 0 0 / 36%));
  --swc-drop-shadow-dragged:
    0px 12px 16px 0px var(--swc-drop-shadow-ambient-color),
    0px 6px 8px 0px var(--swc-drop-shadow-transition-color),
    0px 0px 6px 0px light-dark(rgb(0 0 0 / 16%), rgb(0 0 0 / 48%));
}

*,
*::before,
*::after {
  box-sizing: border-box;
}

html,
body {
  margin: 0;
  padding: 0;
  font-family: var(--swc-sans-font-family-stack);
  font-size: var(--swc-font-size);
  line-height: 1.45;
  color: var(--swc-neutral-content-color-default);
  background-color: var(--swc-background-base-color);
}

.swc-mcp-shell {
  display: flex;
  flex-direction: column;
  gap: var(--swc-spacing-200);
  width: 100%;
  max-width: var(--swc-mcp-container-max-width, var(--swc-mcp-container-width, 100%));
  padding: var(--swc-spacing-300);
}

.swc-mcp-header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--swc-spacing-200);
  padding-block-end: var(--swc-spacing-200);
  border-block-end: var(--swc-border-width-100) solid var(--swc-gray-200);
}

.swc-mcp-title-group {
  display: flex;
  flex-direction: column;
  gap: var(--swc-spacing-50);
}

.swc-mcp-title-row {
  display: flex;
  align-items: center;
  gap: var(--swc-spacing-100);
}

.swc-mcp-title {
  margin: 0;
  font-size: var(--swc-font-size-200);
  font-weight: 700;
  color: var(--swc-gray-900);
}

.swc-mcp-subtitle {
  margin: 0;
  font-size: var(--swc-font-size-75);
  color: var(--swc-neutral-subdued-content-color-default);
}

.swc-mcp-pill {
  display: inline-flex;
  align-items: center;
  padding: 2px var(--swc-spacing-100);
  font-family: var(--swc-code-font-family-stack);
  font-size: var(--swc-font-size-50);
  font-weight: 600;
  color: var(--swc-accent-content-color-default);
  background-color: var(--swc-blue-200);
  border-radius: var(--swc-corner-radius-full);
}

.swc-mcp-controls {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--swc-spacing-100);
}

.swc-segmented {
  display: inline-flex;
  align-items: center;
  padding: 2px;
  background-color: var(--swc-gray-100);
  border: var(--swc-border-width-100) solid var(--swc-gray-200);
  border-radius: var(--swc-corner-radius-500);
}

.swc-segmented button {
  appearance: none;
  border: 0;
  background: transparent;
  color: var(--swc-neutral-subdued-content-color-default);
  font-family: inherit;
  font-size: var(--swc-font-size-75);
  font-weight: 600;
  padding: var(--swc-spacing-75) var(--swc-spacing-200);
  border-radius: var(--swc-corner-radius-300);
  cursor: pointer;
  transition: background-color 120ms ease, color 120ms ease;
}

.swc-segmented button:hover {
  color: var(--swc-gray-900);
}

.swc-segmented button[aria-pressed="true"] {
  background-color: var(--swc-background-elevated-color);
  color: var(--swc-gray-900);
  box-shadow: var(--swc-drop-shadow-emphasized);
}

.swc-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--swc-spacing-75);
  font-family: inherit;
  font-size: var(--swc-font-size-75);
  font-weight: 600;
  padding: var(--swc-spacing-85) var(--swc-spacing-200);
  border-radius: var(--swc-corner-radius-full);
  border: var(--swc-border-width-100) solid var(--swc-gray-300);
  background-color: var(--swc-background-layer-2-color);
  color: var(--swc-gray-900);
  cursor: pointer;
  transition: background-color 120ms ease, border-color 120ms ease;
}

.swc-btn:hover {
  background-color: var(--swc-gray-100);
  border-color: var(--swc-gray-400);
}

.swc-btn--accent {
  background-color: var(--swc-accent-background-color-default);
  border-color: transparent;
  color: rgb(255 255 255);
}

.swc-btn--accent:hover {
  background-color: var(--swc-accent-background-color-hover);
  border-color: transparent;
}

.swc-input,
.swc-select {
  font-family: inherit;
  font-size: var(--swc-font-size-100);
  color: var(--swc-gray-900);
  background-color: var(--swc-background-layer-2-color);
  border: var(--swc-border-width-100) solid var(--swc-gray-300);
  border-radius: var(--swc-corner-radius-500);
  padding: var(--swc-spacing-85) var(--swc-spacing-200);
}

.swc-segmented button:focus-visible,
.swc-btn:focus-visible,
.swc-input:focus-visible,
.swc-select:focus-visible {
  outline: var(--swc-border-width-200) solid var(--swc-focus-indicator-color);
  outline-offset: 2px;
}

.swc-toast {
  position: fixed;
  inset-block-end: var(--swc-spacing-300);
  inset-inline-end: var(--swc-spacing-300);
  padding: var(--swc-spacing-100) var(--swc-spacing-200);
  font-size: var(--swc-font-size-75);
  font-weight: 600;
  color: rgb(255 255 255);
  background-color: rgb(19 19 19);
  border-radius: var(--swc-corner-radius-500);
  box-shadow: var(--swc-drop-shadow-elevated);
  opacity: 0;
  pointer-events: none;
  transform: translateY(6px);
  transition: opacity 140ms ease, transform 140ms ease;
  z-index: 100;
}

.swc-toast[data-visible="true"] {
  opacity: 1;
  transform: translateY(0);
}
`;

/**
 * Render the Spectrum 2 MCP App header bar with Light / Dark / Adaptive theme
 * switcher and Medium / Large scale toggle.
 *
 * @param {object} options - Header rendering options.
 * @param {string} options.title - View title.
 * @param {string} options.subtitle - Concise description under title.
 * @param {string} options.uri - MCP App URI (`ui://swc/*`).
 * @param {'light' | 'dark' | 'adaptive'} [options.theme] - Active Spectrum 2 theme.
 * @param {'medium' | 'large'} [options.scale] - Active Spectrum 2 scale.
 * @param {{ medium: string, large: string }} [options.scaleLabels] - Button labels for scale toggle.
 * @param {string} [options.extraControlsHtml] - Optional view-specific toolbar buttons.
 * @returns {string} Rendered header HTML.
 */
export function renderAppHeader({
  title,
  subtitle,
  uri,
  theme = 'light',
  scale = 'medium',
  scaleLabels = { medium: 'Medium', large: 'Large' },
  extraControlsHtml = '',
}) {
  const activeTheme = normalizeTheme(theme);
  const activeScale = normalizeScale(scale);

  return `
    <header class="swc-mcp-header">
      <div class="swc-mcp-title-group">
        <div class="swc-mcp-title-row">
          <h1 class="swc-mcp-title">${escapeHtml(title)}</h1>
          <span class="swc-mcp-pill">${escapeHtml(uri)}</span>
        </div>
        <p class="swc-mcp-subtitle">${escapeHtml(subtitle)}</p>
      </div>
      <div class="swc-mcp-controls">
        ${extraControlsHtml}
        <div class="swc-segmented" role="group" aria-label="Spectrum 2 theme">
          <button
            type="button"
            data-theme-btn="light"
            data-theme-class="swc-theme--light"
            aria-pressed="${activeTheme === 'light'}"
          >Light</button>
          <button
            type="button"
            data-theme-btn="dark"
            data-theme-class="swc-theme--dark"
            aria-pressed="${activeTheme === 'dark'}"
          >Dark</button>
          <button
            type="button"
            data-theme-btn="adaptive"
            data-theme-class="swc-theme--adaptive"
            aria-pressed="${activeTheme === 'adaptive'}"
          >Adaptive</button>
        </div>
        <div class="swc-segmented" role="group" aria-label="Spectrum 2 scale">
          <button
            type="button"
            data-scale-btn="medium"
            data-scale-class="swc-theme--sizeM"
            aria-pressed="${activeScale === 'medium'}"
          >${escapeHtml(scaleLabels.medium)}</button>
          <button
            type="button"
            data-scale-btn="large"
            data-scale-class="swc-theme--sizeL"
            aria-pressed="${activeScale === 'large'}"
          >${escapeHtml(scaleLabels.large)}</button>
        </div>
      </div>
    </header>
  `;
}

/**
 * Shared client-side helpers for theme/scale toggling and clipboard feedback.
 */
export const SHARED_TOOLBAR_RUNTIME_JS = `
  function createSwcShellController({ onThemeChange, onScaleChange } = {}) {
    const root = document.documentElement;
    const toast = document.getElementById('swc-toast');
    let toastTimer = null;
    let userPickedTheme = false;

    function applyTheme(nextTheme, fromHost = false) {
      if (fromHost && userPickedTheme) {
        return;
      }
      const normalized =
        nextTheme === 'dark' || nextTheme === 'adaptive' ? nextTheme : 'light';
      root.classList.add('swc-theme');
      root.classList.remove('swc-theme--light', 'swc-theme--dark', 'swc-theme--adaptive');
      root.classList.add('swc-theme--' + normalized);
      document.querySelectorAll('[data-theme-btn]').forEach((btn) => {
        btn.setAttribute('aria-pressed', String(btn.dataset.themeBtn === normalized));
      });
      if (typeof onThemeChange === 'function') {
        onThemeChange(normalized);
      }
    }

    function applyScale(nextScale) {
      const normalized = nextScale === 'large' ? 'large' : 'medium';
      root.classList.add('swc-theme');
      root.classList.remove('swc-theme--sizeM', 'swc-theme--sizeL');
      root.classList.add(normalized === 'large' ? 'swc-theme--sizeL' : 'swc-theme--sizeM');
      document.querySelectorAll('[data-scale-btn]').forEach((btn) => {
        btn.setAttribute('aria-pressed', String(btn.dataset.scaleBtn === normalized));
      });
      if (typeof onScaleChange === 'function') {
        onScaleChange(normalized);
      }
    }

    document.querySelectorAll('[data-theme-btn]').forEach((btn) => {
      btn.addEventListener('click', () => {
        userPickedTheme = true;
        applyTheme(btn.dataset.themeBtn);
      });
    });

    document.querySelectorAll('[data-scale-btn]').forEach((btn) => {
      btn.addEventListener('click', () => {
        applyScale(btn.dataset.scaleBtn);
      });
    });

    function showToast(message) {
      if (!toast) {
        return;
      }
      toast.textContent = message;
      toast.dataset.visible = 'true';
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => {
        toast.dataset.visible = 'false';
      }, 1800);
    }

    async function copyText(text, label = 'Copied to clipboard') {
      try {
        if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
          await navigator.clipboard.writeText(text);
        } else {
          const fallbackArea = document.createElement('textarea');
          fallbackArea.value = text;
          fallbackArea.setAttribute('readonly', '');
          fallbackArea.style.position = 'fixed';
          fallbackArea.style.opacity = '0';
          document.body.appendChild(fallbackArea);
          fallbackArea.select();
          document.execCommand('copy');
          fallbackArea.remove();
        }
        showToast(label);
        return true;
      } catch {
        showToast('Copy unavailable in this frame');
        return false;
      }
    }

    return { applyTheme, applyScale, copyText, showToast };
  }
`;
