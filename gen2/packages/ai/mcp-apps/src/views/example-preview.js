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

import * as parse5 from 'parse5';

import {
  resolveSwcImports,
  SWC_DEFAULT_VERSION,
  SWC_JSDELIVR_BASE,
  SWC_TAG_SUBPATHS,
} from '../artifact.js';
import { createClientBridgeScript } from '../client-bridge.js';
import {
  escapeCodeText,
  escapeHtml,
  normalizeScale,
  normalizeTheme,
  renderAppHeader,
  safeJsonForScript,
  scaleToThemeClass,
  SHARED_SWC_APP_CSS,
  SHARED_TOOLBAR_RUNTIME_JS,
} from '../shared-styles.js';

export const EXAMPLE_PREVIEW_URI = 'ui://swc/example-preview';

/**
 * Curated Spectrum 2 stored examples available immediately inside the preview
 * stage even before a live `examples_get` or `examples_render` tool payload arrives.
 */
export const DEFAULT_SWC_EXAMPLES = Object.freeze([
  Object.freeze({
    id: 'button-variants',
    title: 'Primary and secondary actions',
    summary:
      'Spectrum 2 button hierarchy pairing an accent primary action with secondary and quiet actions.',
    html: `<div style="display: flex; flex-direction: column; gap: var(--swc-spacing-200);">
  <div style="display: flex; align-items: center; gap: var(--swc-spacing-100);">
    <swc-badge variant="accent">Spectrum 2</swc-badge>
    <swc-status-light variant="positive">Ready to publish</swc-status-light>
  </div>
  <swc-button-group>
    <swc-button variant="accent">Publish changes</swc-button>
    <swc-button variant="secondary" fill-style="outline">Save draft</swc-button>
    <swc-button variant="secondary" treatment="quiet">Cancel</swc-button>
  </swc-button-group>
</div>`,
  }),
  Object.freeze({
    id: 'service-health-card',
    title: 'Service health overview card',
    summary:
      'Card composition showing operational status, quota meter, divider, and action controls.',
    html: `<swc-card>
  <div style="display: flex; flex-direction: column; gap: var(--swc-spacing-200); padding: var(--swc-spacing-300);">
    <div style="display: flex; justify-content: space-between; align-items: center; gap: var(--swc-spacing-200);">
      <strong>Inference cluster us-west</strong>
      <swc-badge variant="positive">Healthy</swc-badge>
    </div>
    <swc-status-light variant="positive">All 12 replicas serving traffic</swc-status-light>
    <swc-divider size="s"></swc-divider>
    <swc-meter label="GPU memory utilization" value="68"></swc-meter>
    <div style="display: flex; justify-content: flex-end; gap: var(--swc-spacing-100);">
      <swc-button variant="secondary" fill-style="outline" size="s">Inspect logs</swc-button>
      <swc-button variant="accent" size="s">Scale cluster</swc-button>
    </div>
  </div>
</swc-card>`,
  }),
  Object.freeze({
    id: 'ai-prompt-composer',
    title: 'AI Toolkit prompt and suggestions',
    summary:
      'Conversational AI Toolkit pattern combining system guidance, suggestion chips, and prompt field.',
    html: `<div style="display: flex; flex-direction: column; gap: var(--swc-spacing-200);">
  <swc-system-message>
    Ask about Spectrum 2 tokens, accessibility patterns, or Gen 2 component APIs.
  </swc-system-message>
  <swc-suggestion-group label="Suggested prompts">
    <swc-suggestion-item>Audit dialog focus order</swc-suggestion-item>
    <swc-suggestion-item>Compare light and dark tokens</swc-suggestion-item>
    <swc-suggestion-item>Generate accessible form</swc-suggestion-item>
  </swc-suggestion-group>
  <swc-prompt-field placeholder="Describe the Spectrum 2 interface you want to build..."></swc-prompt-field>
</div>`,
  }),
]);

const EXAMPLE_PREVIEW_CSS = `
.swc-preview-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--swc-spacing-100);
}

.swc-preview-toolbar-left,
.swc-preview-toolbar-right {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--swc-spacing-100);
}

.swc-stage-shell {
  display: flex;
  justify-content: center;
  padding: var(--swc-spacing-300);
  background-color: var(--swc-background-pasteboard-color);
  border: var(--swc-border-width-100) solid var(--swc-gray-200);
  border-radius: var(--swc-corner-radius-700);
}

.swc-preview-stage {
  width: 100%;
  transition: max-width 180ms ease;
}

.swc-preview-stage[data-viewport="mobile"] {
  max-width: 390px;
}

.swc-preview-frame {
  display: block;
  inline-size: 100%;
  block-size: 240px;
  min-block-size: 168px;
  border: var(--swc-border-width-100) solid var(--swc-gray-200);
  border-radius: var(--swc-corner-radius-500);
  background-color: var(--swc-background-base-color);
  box-shadow: var(--swc-drop-shadow-emphasized);
}

.swc-source-panel {
  display: flex;
  flex-direction: column;
  border: var(--swc-border-width-100) solid var(--swc-gray-200);
  border-radius: var(--swc-corner-radius-500);
  background-color: var(--swc-background-layer-1-color);
  overflow: hidden;
}

.swc-source-panel[hidden] {
  display: none;
}

.swc-source-tabs {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--swc-spacing-100);
  padding: var(--swc-spacing-100) var(--swc-spacing-200);
  border-block-end: var(--swc-border-width-100) solid var(--swc-gray-200);
  background-color: var(--swc-background-layer-2-color);
}

.swc-code-block {
  margin: 0;
  padding: var(--swc-spacing-200) var(--swc-spacing-300);
  font-family: var(--swc-code-font-family-stack);
  font-size: var(--swc-font-size-75);
  line-height: 1.5;
  color: var(--swc-gray-900);
  overflow-x: auto;
  white-space: pre-wrap;
  word-break: break-word;
}

`;

/**
 * Styles for the sandboxed preview frame document. Includes progressive
 * Spectrum 2 fallback styles that apply before the CDN custom element upgrade.
 */
const PREVIEW_FRAME_CSS = `
html,
body {
  margin: 0;
  background-color: var(--swc-background-base-color);
  color: var(--swc-neutral-content-color-default);
}

.swc-frame-stage {
  box-sizing: border-box;
  min-block-size: 168px;
  padding: var(--swc-spacing-400);
}

/* Progressive Spectrum 2 fallback styles before custom element CDN upgrade */
.swc-frame-stage swc-button:not(:defined) {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: var(--swc-spacing-85) var(--swc-spacing-300);
  border-radius: var(--swc-corner-radius-full);
  font-weight: 700;
  font-size: var(--swc-font-size-100);
  background-color: var(--swc-gray-200);
  color: var(--swc-gray-900);
  border: var(--swc-border-width-200) solid transparent;
}

.swc-frame-stage swc-button[variant="accent"]:not(:defined) {
  background-color: var(--swc-accent-background-color-default);
  color: rgb(255 255 255);
}

.swc-frame-stage swc-button[fill-style="outline"]:not(:defined) {
  background-color: transparent;
  border-color: var(--swc-gray-800);
}

.swc-frame-stage swc-button[treatment="quiet"]:not(:defined) {
  background-color: transparent;
}

.swc-frame-stage swc-button-group:not(:defined) {
  display: flex;
  flex-wrap: wrap;
  gap: var(--swc-spacing-100);
}

.swc-frame-stage swc-badge:not(:defined) {
  display: inline-flex;
  align-items: center;
  padding: 2px var(--swc-spacing-100);
  border-radius: var(--swc-corner-radius-300);
  font-size: var(--swc-font-size-75);
  font-weight: 600;
  background-color: var(--swc-accent-background-color-default);
  color: rgb(255 255 255);
}

.swc-frame-stage swc-badge[variant="positive"]:not(:defined) {
  background-color: var(--swc-positive-background-color-default);
}

.swc-frame-stage swc-badge[variant="negative"]:not(:defined) {
  background-color: var(--swc-negative-background-color-default);
}

.swc-frame-stage swc-card:not(:defined) {
  display: block;
  background-color: var(--swc-background-layer-2-color);
  border: var(--swc-border-width-100) solid var(--swc-gray-200);
  border-radius: var(--swc-corner-radius-700);
}

.swc-frame-stage swc-status-light:not(:defined) {
  display: inline-flex;
  align-items: center;
  gap: var(--swc-spacing-100);
  font-size: var(--swc-font-size-100);
}

.swc-frame-stage swc-status-light:not(:defined)::before {
  content: "";
  inline-size: 8px;
  block-size: 8px;
  border-radius: var(--swc-corner-radius-full);
  background-color: var(--swc-positive-background-color-default);
}

.swc-frame-stage swc-divider:not(:defined) {
  display: block;
  block-size: 1px;
  background-color: var(--swc-gray-200);
}

.swc-frame-stage swc-meter:not(:defined) {
  display: block;
  padding: var(--swc-spacing-75) 0;
  font-size: var(--swc-font-size-75);
  color: var(--swc-neutral-subdued-content-color-default);
}

.swc-frame-stage swc-meter:not(:defined)::before {
  content: attr(label) " (" attr(value) "%)";
  display: block;
  margin-block-end: var(--swc-spacing-75);
  font-weight: 600;
  color: var(--swc-gray-800);
}

.swc-frame-stage swc-meter:not(:defined)::after {
  content: "";
  display: block;
  block-size: 6px;
  border-radius: var(--swc-corner-radius-full);
  background: linear-gradient(
    90deg,
    var(--swc-accent-background-color-default) 68%,
    var(--swc-gray-200) 68%
  );
}

.swc-frame-stage swc-system-message:not(:defined) {
  display: block;
  padding: var(--swc-spacing-200);
  background-color: var(--swc-blue-200);
  border-radius: var(--swc-corner-radius-500);
  font-size: var(--swc-font-size-100);
}

.swc-frame-stage swc-suggestion-group:not(:defined) {
  display: flex;
  flex-wrap: wrap;
  gap: var(--swc-spacing-100);
}

.swc-frame-stage swc-suggestion-item:not(:defined) {
  display: inline-flex;
  padding: var(--swc-spacing-75) var(--swc-spacing-200);
  border: var(--swc-border-width-100) solid var(--swc-gray-300);
  border-radius: var(--swc-corner-radius-full);
  font-size: var(--swc-font-size-75);
}

.swc-frame-stage swc-prompt-field:not(:defined)::before {
  content: attr(placeholder);
  display: block;
  padding: var(--swc-spacing-200) var(--swc-spacing-300);
  border: var(--swc-border-width-100) solid var(--swc-gray-300);
  border-radius: var(--swc-corner-radius-700);
  color: var(--swc-neutral-subdued-content-color-default);
  background-color: var(--swc-background-layer-2-color);
}
`;

/**
 * Allowlist-based policy for untrusted preview markup. Shared by the
 * server-side `parse5` sanitizer and the in-browser DOM sanitizer.
 */
export const PREVIEW_SANITIZE_POLICY = Object.freeze({
  droppedElements: Object.freeze([
    'animate',
    'animatemotion',
    'animatetransform',
    'applet',
    'base',
    'embed',
    'foreignobject',
    'form',
    'frame',
    'frameset',
    'iframe',
    'image',
    'link',
    'math',
    'meta',
    'noembed',
    'noframes',
    'noscript',
    'object',
    'plaintext',
    'portal',
    'script',
    'set',
    'style',
    'template',
    'use',
    'xmp',
  ]),
  allowedElements: Object.freeze([
    // HTML
    'a',
    'abbr',
    'article',
    'aside',
    'audio',
    'b',
    'bdi',
    'bdo',
    'blockquote',
    'br',
    'button',
    'caption',
    'cite',
    'code',
    'col',
    'colgroup',
    'data',
    'dd',
    'del',
    'details',
    'dfn',
    'div',
    'dl',
    'dt',
    'em',
    'fieldset',
    'figcaption',
    'figure',
    'footer',
    'h1',
    'h2',
    'h3',
    'h4',
    'h5',
    'h6',
    'header',
    'hgroup',
    'hr',
    'i',
    'img',
    'input',
    'ins',
    'kbd',
    'label',
    'legend',
    'li',
    'main',
    'mark',
    'menu',
    'meter',
    'nav',
    'ol',
    'optgroup',
    'option',
    'output',
    'p',
    'picture',
    'pre',
    'progress',
    'q',
    'rp',
    'rt',
    'ruby',
    's',
    'samp',
    'section',
    'select',
    'slot',
    'small',
    'source',
    'span',
    'strong',
    'sub',
    'summary',
    'sup',
    'table',
    'tbody',
    'td',
    'textarea',
    'tfoot',
    'th',
    'thead',
    'time',
    'tr',
    'track',
    'u',
    'ul',
    'var',
    'video',
    'wbr',
    // Inline SVG primitives
    'circle',
    'clippath',
    'defs',
    'desc',
    'ellipse',
    'g',
    'line',
    'lineargradient',
    'mask',
    'path',
    'polygon',
    'polyline',
    'radialgradient',
    'rect',
    'stop',
    'svg',
    'symbol',
    'text',
    'title',
    'tspan',
  ]),
  urlAttributes: Object.freeze([
    'action',
    'background',
    'cite',
    'href',
    'longdesc',
    'poster',
    'src',
  ]),
  blockedAttributes: Object.freeze([
    'formaction',
    'imagesrcset',
    'ping',
    'srcdoc',
    'srcset',
  ]),
});

/**
 * Check whether a URL-bearing attribute value is safe inside the preview.
 * Allows relative URLs, `http:`, `https:`, `mailto:`, and base64 raster
 * `data:image/(png|jpeg|gif|webp)` URLs. Rejects every other scheme, including
 * `javascript:`, `vbscript:`, `data:text/html`, and `data:image/svg+xml`.
 *
 * Self-contained so it can be serialized into the client runtime.
 *
 * @param {unknown} value - Decoded attribute value.
 * @returns {boolean} True when the URL is allowed.
 */
export function isSafePreviewUrl(value) {
  // Browsers ignore ASCII whitespace and control characters inside schemes.
  const normalized = String(value ?? '')
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0020\u007f-\u009f]/g, '')
    .toLowerCase();
  if (normalized === '' || /^(#|\/|\.\/|\.\.\/|\?)/.test(normalized)) {
    return true;
  }
  const schemeMatch = /^([a-z][a-z0-9+.-]*):/.exec(normalized);
  if (!schemeMatch) {
    return true;
  }
  const scheme = schemeMatch[1];
  if (scheme === 'http' || scheme === 'https' || scheme === 'mailto') {
    return true;
  }
  if (scheme === 'data') {
    return /^data:image\/(png|jpeg|gif|webp);base64,[a-z0-9+/=]*$/.test(
      normalized
    );
  }
  return false;
}

/**
 * Check whether an element may be kept in sanitized preview markup.
 *
 * Self-contained so it can be serialized into the client runtime.
 *
 * @param {string} tagName - Lowercase tag name.
 * @param {object} policy - `PREVIEW_SANITIZE_POLICY`-shaped policy.
 * @returns {boolean} True when the element is allowed.
 */
export function isAllowedPreviewElement(tagName, policy) {
  return (
    policy.allowedElements.includes(tagName) || /^swc-[a-z0-9-]+$/.test(tagName)
  );
}

/**
 * Resolve the sanitized value of one attribute.
 *
 * Self-contained apart from `isSafePreviewUrl`, which the client runtime
 * defines in the same scope.
 *
 * @param {string} name - Qualified attribute name (for example `xlink:href`).
 * @param {string} value - Decoded attribute value.
 * @param {object} policy - `PREVIEW_SANITIZE_POLICY`-shaped policy.
 * @returns {string | null} Value to keep, or `null` to drop the attribute.
 */
export function resolvePreviewAttribute(name, value, policy) {
  const attrName = String(name).toLowerCase();
  if (
    !/^[a-z_][a-z0-9_.:-]*$/.test(attrName) ||
    attrName.startsWith('on') ||
    attrName.startsWith('xlink:') ||
    policy.blockedAttributes.includes(attrName)
  ) {
    return null;
  }
  if (
    attrName === 'style' &&
    /expression\s*\(|javascript:|behavior\s*:|-moz-binding/i.test(value)
  ) {
    return null;
  }
  if (policy.urlAttributes.includes(attrName) && !isSafePreviewUrl(value)) {
    return '#';
  }
  return value;
}

/**
 * Pick the preview markup from a tool input or unwrapped tool result payload.
 *
 * Self-contained so it can be serialized into the client runtime.
 *
 * @param {unknown} payload - Tool input, tool result, or render data.
 * @returns {string | null} Markup, or `null` when the payload has none.
 */
export function pickPreviewHtml(payload) {
  if (!payload || typeof payload !== 'object') {
    return null;
  }
  const example =
    payload.example && typeof payload.example === 'object'
      ? payload.example
      : {};
  const candidates = [
    payload.html,
    payload.template,
    payload.bodyHtml,
    example.html,
    example.template,
  ];
  const match = candidates.find(
    (candidate) => typeof candidate === 'string' && candidate.trim().length > 0
  );
  return match ?? null;
}

function sanitizePreviewTree(parentNode) {
  const keptChildren = [];
  for (const child of parentNode.childNodes ?? []) {
    if (child.nodeName === '#text') {
      keptChildren.push(child);
      continue;
    }
    if (typeof child.tagName !== 'string') {
      // Comments and doctypes are dropped.
      continue;
    }
    const tagName = child.tagName.toLowerCase();
    if (PREVIEW_SANITIZE_POLICY.droppedElements.includes(tagName)) {
      continue;
    }
    sanitizePreviewTree(child);
    if (!isAllowedPreviewElement(tagName, PREVIEW_SANITIZE_POLICY)) {
      for (const grandchild of child.childNodes) {
        grandchild.parentNode = parentNode;
        keptChildren.push(grandchild);
      }
      continue;
    }
    child.attrs = (child.attrs ?? []).flatMap((attr) => {
      const qualifiedName = attr.prefix
        ? `${attr.prefix}:${attr.name}`
        : attr.name;
      const nextValue = resolvePreviewAttribute(
        qualifiedName,
        attr.value,
        PREVIEW_SANITIZE_POLICY
      );
      return nextValue === null ? [] : [{ ...attr, value: nextValue }];
    });
    keptChildren.push(child);
  }
  parentNode.childNodes = keptChildren;
}

/**
 * Sanitize untrusted preview markup with a real HTML parser (`parse5`).
 *
 * Keeps only allowlisted HTML, `swc-*` custom elements, and inline SVG
 * primitives. Drops executable and raw-text elements with their content,
 * unwraps other unknown elements, strips `on*`, `srcdoc`, `formaction`, and
 * `xlink:*` attributes, and replaces unsafe URLs with `#`. Character references
 * are decoded by the parser before URL checks.
 *
 * @param {string} rawHtml - HTML markup to sanitize.
 * @returns {string} Sanitized HTML markup.
 */
export function sanitizePreviewHtml(rawHtml) {
  if (!rawHtml || typeof rawHtml !== 'string') {
    return '';
  }
  const fragment = parse5.parseFragment(rawHtml);
  sanitizePreviewTree(fragment);
  return parse5.serialize(fragment).trim();
}

/**
 * Build the document loaded into the sandboxed preview `<iframe>` via
 * `srcdoc`. The frame has its own Spectrum 2 theme root, so theme and scale
 * changes rebuild this document instead of touching the bridge document.
 *
 * Self-contained so it can be serialized into the client runtime.
 *
 * @param {object} options - Frame options.
 * @param {string} [options.html] - Sanitized preview markup.
 * @param {string} [options.theme] - `light`, `dark`, or `adaptive`.
 * @param {string} [options.scale] - `medium` or `large`.
 * @param {string} [options.css] - Trusted stylesheet for the frame.
 * @param {string[]} [options.cdnUrls] - `https:` ESM URLs that register `<swc-*>` elements.
 * @returns {string} Complete HTML document for `srcdoc`.
 */
export function buildPreviewFrameDocument({
  html = '',
  theme = 'light',
  scale = 'medium',
  css = '',
  cdnUrls = [],
} = {}) {
  const themeName = theme === 'dark' || theme === 'adaptive' ? theme : 'light';
  const scaleClass =
    scale === 'large' ? 'swc-theme--sizeL' : 'swc-theme--sizeM';
  const closeScript = '</' + 'script>';
  const safeCss = String(css).replace(/<\/style/gi, '<\\/style');
  const safeUrls = (Array.isArray(cdnUrls) ? cdnUrls : []).filter(
    (url) => typeof url === 'string' && /^https:\/\/[^\s"'<>]+$/.test(url)
  );
  const urlsJson = JSON.stringify(safeUrls).replace(/</g, '\\u003c');
  const runtime = [
    'const urls = ' + urlsJson + ';',
    'for (const url of urls) { import(url).catch(() => {}); }',
    "const stage = document.getElementById('stage');",
    'const report = () => parent.postMessage(',
    "  { type: 'swc-preview-size', height: Math.ceil(stage.getBoundingClientRect().height) },",
    "  '*'",
    ');',
    "if (typeof ResizeObserver === 'function') { new ResizeObserver(report).observe(stage); }",
    "addEventListener('load', report);",
    'report();',
  ].join('\n');
  return (
    '<!doctype html><html lang="en" class="swc-theme swc-theme--' +
    themeName +
    ' ' +
    scaleClass +
    '"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><style>' +
    safeCss +
    '</style></head><body><div id="stage" class="swc-frame-stage">' +
    html +
    '</div><script type="module">' +
    runtime +
    closeScript +
    '</body></html>'
  );
}

/**
 * Render the self-contained `ui://swc/example-preview` MCP App HTML document.
 *
 * Untrusted preview markup renders inside `<iframe sandbox="allow-scripts">`
 * without `allow-same-origin`, so it cannot reach the MCP Apps bridge or the
 * host message channel.
 *
 * @param {object} [data] - Initial example or custom HTML payload.
 * @returns {string} Complete HTML document (`text/html;profile=mcp-app`).
 */
export function renderExamplePreviewApp(data = {}) {
  const activeTheme = normalizeTheme(data.theme);
  const activeScale = normalizeScale(data.scale);
  const scaleClass = scaleToThemeClass(activeScale);

  const examples =
    Array.isArray(data.examples) && data.examples.length > 0
      ? data.examples
      : DEFAULT_SWC_EXAMPLES;

  const customHtml = pickPreviewHtml(data);

  const selectedPreset =
    examples.find((item) => item.id === data.exampleId) ?? examples[0];

  const initialHtml = sanitizePreviewHtml(
    customHtml ?? selectedPreset?.html ?? ''
  );
  const initialTitle =
    data.title ??
    (customHtml
      ? 'Custom SWC markup'
      : (selectedPreset?.title ?? 'SWC Preview'));
  const initialSummary =
    data.summary ??
    (customHtml
      ? 'Live agent-authored Spectrum 2 Web Components preview.'
      : (selectedPreset?.summary ?? ''));
  const version = data.version ?? SWC_DEFAULT_VERSION;
  const { specifiers, cdnUrls } = resolveSwcImports({
    bodyHtml: initialHtml,
    version,
  });
  const initialImports = [
    "import '@adobe/spectrum-wc/swc.css';",
    ...specifiers.map((specifier) => `import '${specifier}';`),
  ].join('\n');
  const frameCss = `${SHARED_SWC_APP_CSS}\n${PREVIEW_FRAME_CSS}`;

  const initialPayload = {
    examples,
    activeId: customHtml ? '__custom__' : (selectedPreset?.id ?? ''),
    title: initialTitle,
    summary: initialSummary,
    html: initialHtml,
    theme: activeTheme,
    scale: activeScale,
    cdnUrls,
    frameCss,
    policy: PREVIEW_SANITIZE_POLICY,
    version,
    cdnBase: SWC_JSDELIVR_BASE,
    tagSubpaths: SWC_TAG_SUBPATHS,
  };

  const initialFrameDocument = buildPreviewFrameDocument({
    html: initialHtml,
    theme: activeTheme,
    scale: activeScale,
    css: frameCss,
    cdnUrls,
  });

  const headerHtml = renderAppHeader({
    title: 'SWC Example Preview',
    subtitle: initialSummary,
    uri: EXAMPLE_PREVIEW_URI,
    theme: activeTheme,
    scale: activeScale,
    scaleLabels: { medium: 'Desktop', large: 'Mobile' },
  });

  const optionsHtml = [
    ...(customHtml
      ? [
          `<option value="__custom__" selected>${escapeHtml(
            initialTitle
          )}</option>`,
        ]
      : []),
    ...examples.map(
      (item) =>
        `<option value="${escapeHtml(item.id)}"${
          !customHtml && item.id === selectedPreset?.id ? ' selected' : ''
        }>${escapeHtml(item.title)}</option>`
    ),
  ].join('\n');

  return `<!doctype html>
<html lang="en" class="swc-theme swc-theme--${activeTheme} ${scaleClass}">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Spectrum 2 Example Preview</title>
    <style>${SHARED_SWC_APP_CSS}\n${EXAMPLE_PREVIEW_CSS}</style>
  </head>
  <body>
    <div class="swc-mcp-shell" data-swc-mcp-app="example-preview">
      ${headerHtml}

      <div class="swc-preview-toolbar">
        <div class="swc-preview-toolbar-left">
          <label for="example-select" class="swc-mcp-subtitle">Example</label>
          <select id="example-select" class="swc-select" aria-label="Select SWC example">
            ${optionsHtml}
          </select>
        </div>
        <div class="swc-preview-toolbar-right">
          <button
            type="button"
            id="toggle-source-btn"
            class="swc-btn"
            aria-expanded="true"
            aria-controls="source-panel"
          >HTML Source</button>
          <button type="button" id="copy-html-btn" class="swc-btn">Copy HTML</button>
          <button type="button" id="copy-imports-btn" class="swc-btn swc-btn--accent">Copy Imports</button>
        </div>
      </div>

      <div class="swc-stage-shell">
        <section
          id="preview-stage"
          class="swc-preview-stage"
          data-viewport="${activeScale === 'large' ? 'mobile' : 'desktop'}"
          aria-label="Live Spectrum 2 component preview stage"
        >
          <iframe
            id="preview-frame"
            class="swc-preview-frame"
            title="Live Spectrum 2 component preview"
            sandbox="allow-scripts"
            referrerpolicy="no-referrer"
            srcdoc="${escapeHtml(initialFrameDocument)}"
          ></iframe>
        </section>
      </div>

      <section id="source-panel" class="swc-source-panel" aria-label="HTML source and ESM imports viewer">
        <div class="swc-source-tabs">
          <div class="swc-segmented" role="tablist" aria-label="Source view mode">
            <button
              type="button"
              role="tab"
              data-source-tab="html"
              aria-selected="true"
              aria-pressed="true"
            >HTML Markup</button>
            <button
              type="button"
              role="tab"
              data-source-tab="imports"
              aria-selected="false"
              aria-pressed="false"
            >ESM Imports</button>
          </div>
          <span id="detected-tags-count" class="swc-mcp-subtitle"></span>
        </div>
        <pre id="html-source-viewer" class="swc-code-block">${escapeCodeText(initialHtml)}</pre>
        <pre id="imports-source-viewer" class="swc-code-block" hidden>${escapeCodeText(initialImports)}</pre>
      </section>
    </div>

    <div id="swc-toast" class="swc-toast" role="status" aria-live="polite"></div>

    <script>${createClientBridgeScript({
      appName: 'swc-example-preview',
      appVersion: '0.1.0',
    })}</script>
    <script type="module">
      ${SHARED_TOOLBAR_RUNTIME_JS}

      const STATE = ${safeJsonForScript(initialPayload)};
      const isSafePreviewUrl = ${isSafePreviewUrl.toString()};
      const isAllowedPreviewElement = ${isAllowedPreviewElement.toString()};
      const resolvePreviewAttribute = ${resolvePreviewAttribute.toString()};
      const pickPreviewHtml = ${pickPreviewHtml.toString()};
      const buildPreviewFrameDocument = ${buildPreviewFrameDocument.toString()};

      const stageEl = document.getElementById('preview-stage');
      const frameEl = document.getElementById('preview-frame');
      const selectEl = document.getElementById('example-select');
      const subtitleEl = document.querySelector('.swc-mcp-subtitle');
      const sourcePanelEl = document.getElementById('source-panel');
      const toggleSourceBtn = document.getElementById('toggle-source-btn');
      const htmlViewerEl = document.getElementById('html-source-viewer');
      const importsViewerEl = document.getElementById('imports-source-viewer');
      const tagsCountEl = document.getElementById('detected-tags-count');

      function sanitizeClientTree(parentNode) {
        for (const child of [...parentNode.childNodes]) {
          if (child.nodeType === Node.TEXT_NODE) {
            continue;
          }
          if (child.nodeType !== Node.ELEMENT_NODE) {
            child.remove();
            continue;
          }
          const tagName = child.localName.toLowerCase();
          if (STATE.policy.droppedElements.includes(tagName)) {
            child.remove();
            continue;
          }
          sanitizeClientTree(child);
          if (!isAllowedPreviewElement(tagName, STATE.policy)) {
            child.replaceWith(...child.childNodes);
            continue;
          }
          for (const attr of [...child.attributes]) {
            const nextValue = resolvePreviewAttribute(
              attr.name,
              attr.value,
              STATE.policy
            );
            if (nextValue === null) {
              child.removeAttributeNode(attr);
            } else if (nextValue !== attr.value) {
              attr.value = nextValue;
            }
          }
        }
      }

      function sanitizeClientHtml(raw) {
        const template = document.createElement('template');
        template.innerHTML = String(raw || '');
        sanitizeClientTree(template.content);
        return template.innerHTML.trim();
      }

      function computeImports(html) {
        const seenTags = new Set();
        const regex = /<\\s*(swc-[a-z0-9-]+)(?=[\\s/>])/gi;
        let match = regex.exec(html);
        while (match !== null) {
          seenTags.add(match[1].toLowerCase());
          match = regex.exec(html);
        }

        const specifiers = ["import '@adobe/spectrum-wc/swc.css';"];
        const cdnUrls = [];

        for (const tag of seenTags) {
          if (tag.startsWith('swc-icon-') && tag !== 'swc-icon') {
            specifiers.push("import '@adobe/spectrum-wc-icons/" + tag + ".js';");
            cdnUrls.push(
              STATE.cdnBase +
                '/@adobe/spectrum-wc-icons@' +
                STATE.version +
                '/' +
                tag +
                '.js/+esm'
            );
            continue;
          }
          const subpath =
            STATE.tagSubpaths[tag] ||
            'components/' + tag.replace(/^swc-/, '') + '/' + tag + '.js';
          specifiers.push("import '@adobe/spectrum-wc/" + subpath + "';");
          cdnUrls.push(
            STATE.cdnBase +
              '/@adobe/spectrum-wc@' +
              STATE.version +
              '/' +
              subpath +
              '/+esm'
          );
        }

        return {
          tags: [...seenTags],
          importText: specifiers.join('\\n'),
          cdnUrls,
        };
      }

      function updateSourceViews(safeHtml) {
        const { tags, importText, cdnUrls } = computeImports(safeHtml);
        STATE.cdnUrls = cdnUrls;
        htmlViewerEl.textContent = safeHtml;
        importsViewerEl.textContent = importText;
        tagsCountEl.textContent =
          tags.length === 1
            ? '1 <swc-*> element'
            : tags.length + ' <swc-*> elements';
      }

      function renderFrame() {
        frameEl.srcdoc = buildPreviewFrameDocument({
          html: STATE.html,
          theme: STATE.theme,
          scale: STATE.scale,
          css: STATE.frameCss,
          cdnUrls: STATE.cdnUrls,
        });
      }

      function renderHtmlSnippet(rawHtml, summaryText) {
        STATE.html = sanitizeClientHtml(rawHtml);
        updateSourceViews(STATE.html);
        if (summaryText && subtitleEl) {
          subtitleEl.textContent = summaryText;
        }
        renderFrame();
      }

      window.addEventListener('message', (event) => {
        if (event.source !== frameEl.contentWindow) {
          return;
        }
        const message = event.data;
        if (!message || message.type !== 'swc-preview-size') {
          return;
        }
        const height = Number(message.height);
        if (!Number.isFinite(height)) {
          return;
        }
        frameEl.style.height =
          Math.min(Math.max(Math.ceil(height) + 2, 168), 2000) + 'px';
      });

      const shell = createSwcShellController({
        onThemeChange(nextTheme) {
          if (STATE.theme === nextTheme) {
            return;
          }
          STATE.theme = nextTheme;
          renderFrame();
        },
        onScaleChange(nextScale) {
          stageEl.dataset.viewport = nextScale === 'large' ? 'mobile' : 'desktop';
          if (STATE.scale === nextScale) {
            return;
          }
          STATE.scale = nextScale;
          renderFrame();
        },
      });

      const bridge = window.__createSwcMcpBridge({
        onHostContext(context) {
          if (context && context.theme) {
            shell.applyTheme(context.theme, true);
          }
        },
        onToolInput(input) {
          const inputHtml = pickPreviewHtml(input);
          if (inputHtml !== null) {
            renderHtmlSnippet(inputHtml, input.title || 'Live agent preview');
          } else if (input && typeof input.id === 'string') {
            const preset = STATE.examples.find((ex) => ex.id === input.id);
            if (preset) {
              selectEl.value = preset.id;
              renderHtmlSnippet(preset.html, preset.summary);
            }
          }
          if (input && input.theme) {
            shell.applyTheme(input.theme);
          }
          if (input && input.scale) {
            shell.applyScale(input.scale);
          }
        },
        onToolResult(payload) {
          if (!payload || typeof payload !== 'object') {
            return;
          }
          const nextHtml = pickPreviewHtml(payload);
          if (nextHtml !== null) {
            renderHtmlSnippet(
              nextHtml,
              payload.summary || payload.example?.summary || payload.title
            );
          }
          if (typeof payload.theme === 'string') {
            shell.applyTheme(payload.theme);
          }
        },
      });

      selectEl.addEventListener('change', async () => {
        const chosenId = selectEl.value;
        const localMatch = STATE.examples.find((item) => item.id === chosenId);
        if (localMatch) {
          renderHtmlSnippet(localMatch.html, localMatch.summary);
        }
        if (bridge.isEmbedded() && chosenId !== '__custom__') {
          try {
            const result = await bridge.callTool('examples_get', { id: chosenId });
            const resultHtml = pickPreviewHtml(result);
            if (resultHtml !== null) {
              renderHtmlSnippet(
                resultHtml,
                result.summary || result.example?.summary || result.title
              );
            }
          } catch {
            /* Keep local preset when host tool is unavailable */
          }
        }
      });

      toggleSourceBtn.addEventListener('click', () => {
        const isExpanded = toggleSourceBtn.getAttribute('aria-expanded') === 'true';
        const nextExpanded = !isExpanded;
        toggleSourceBtn.setAttribute('aria-expanded', String(nextExpanded));
        sourcePanelEl.hidden = !nextExpanded;
      });

      document.querySelectorAll('[data-source-tab]').forEach((tabBtn) => {
        tabBtn.addEventListener('click', () => {
          const targetTab = tabBtn.dataset.sourceTab;
          document.querySelectorAll('[data-source-tab]').forEach((btn) => {
            const active = btn.dataset.sourceTab === targetTab;
            btn.setAttribute('aria-selected', String(active));
            btn.setAttribute('aria-pressed', String(active));
          });
          htmlViewerEl.hidden = targetTab !== 'html';
          importsViewerEl.hidden = targetTab !== 'imports';
        });
      });

      document.getElementById('copy-html-btn').addEventListener('click', () => {
        shell.copyText(STATE.html, 'Copied HTML markup');
      });

      document.getElementById('copy-imports-btn').addEventListener('click', () => {
        shell.copyText(importsViewerEl.textContent, 'Copied SWC ESM imports');
      });

      updateSourceViews(STATE.html);
    </script>
  </body>
</html>`;
}
