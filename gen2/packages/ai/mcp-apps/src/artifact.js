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

import { readFileSync } from 'node:fs';

/**
 * Default `@adobe/spectrum-wc` and `@adobe/spectrum-wc-icons` version used by
 * the zero-build jsDelivr CDN artifact shell.
 */
export const SWC_DEFAULT_VERSION = '2.0.0-beta.7';

/**
 * Base jsDelivr npm CDN origin.
 */
export const SWC_JSDELIVR_BASE = 'https://cdn.jsdelivr.net/npm';

/**
 * Exact registering module subpaths in `@adobe/spectrum-wc` for every Gen 2
 * custom element tag. Importing these side-effect modules calls `defineElement`.
 */
export const SWC_TAG_SUBPATHS = Object.freeze({
  'swc-accordion': 'components/accordion/swc-accordion.js',
  'swc-accordion-item': 'components/accordion/swc-accordion-item.js',
  'swc-action-button': 'components/action-button/swc-action-button.js',
  'swc-action-group': 'components/action-group/swc-action-group.js',
  'swc-ai-button': 'patterns/ai-toolkit/ai-button/swc-ai-button.js',
  'swc-asset': 'components/asset/swc-asset.js',
  'swc-avatar': 'components/avatar/swc-avatar.js',
  'swc-badge': 'components/badge/swc-badge.js',
  'swc-button': 'components/button/swc-button.js',
  'swc-button-group': 'components/button-group/swc-button-group.js',
  'swc-card': 'components/card/swc-card.js',
  'swc-close-button': 'components/close-button/swc-close-button.js',
  'swc-color-handle': 'components/color-handle/swc-color-handle.js',
  'swc-color-loupe': 'components/color-loupe/swc-color-loupe.js',
  'swc-conversation-thread':
    'patterns/ai-toolkit/conversation-thread/swc-conversation-thread.js',
  'swc-conversation-turn':
    'patterns/ai-toolkit/conversation-turn/swc-conversation-turn.js',
  'swc-divider': 'components/divider/swc-divider.js',
  'swc-dropzone': 'components/dropzone/swc-dropzone.js',
  'swc-icon': 'components/icon/swc-icon.js',
  'swc-illustrated-message':
    'components/illustrated-message/swc-illustrated-message.js',
  'swc-infield-button': 'components/infield-button/swc-infield-button.js',
  'swc-menu': 'components/menu/swc-menu.js',
  'swc-menu-item': 'components/menu/swc-menu-item.js',
  'swc-message-feedback':
    'patterns/ai-toolkit/message-feedback/swc-message-feedback.js',
  'swc-message-sources':
    'patterns/ai-toolkit/message-sources/swc-message-sources.js',
  'swc-meter': 'components/meter/swc-meter.js',
  'swc-permission-request':
    'patterns/ai-toolkit/permission-request/swc-permission-request.js',
  'swc-pixel-loader': 'patterns/ai-toolkit/pixel-loader/swc-pixel-loader.js',
  'swc-popover': 'components/popover/swc-popover.js',
  'swc-progress-bar': 'components/progress-bar/swc-progress-bar.js',
  'swc-progress-circle': 'components/progress-circle/swc-progress-circle.js',
  'swc-prompt-field': 'patterns/ai-toolkit/prompt-field/swc-prompt-field.js',
  'swc-radio': 'components/radio-group/swc-radio.js',
  'swc-radio-group': 'components/radio-group/swc-radio-group.js',
  'swc-response-status':
    'patterns/ai-toolkit/response-status/swc-response-status.js',
  'swc-response-status-step':
    'patterns/ai-toolkit/response-status/response-status-step/swc-response-status-step.js',
  'swc-status-light': 'components/status-light/swc-status-light.js',
  'swc-suggestion-group':
    'patterns/ai-toolkit/suggestion/swc-suggestion-group.js',
  'swc-suggestion-item':
    'patterns/ai-toolkit/suggestion-item/swc-suggestion-item.js',
  'swc-system-message':
    'patterns/ai-toolkit/system-message/swc-system-message.js',
  'swc-tab': 'components/tabs/swc-tab.js',
  'swc-tab-panel': 'components/tabs/swc-tab-panel.js',
  'swc-tabs': 'components/tabs/swc-tabs.js',
  'swc-text-field': 'components/text-field/swc-text-field.js',
  'swc-thread-alert': 'patterns/ai-toolkit/thread-alert/swc-thread-alert.js',
  'swc-thumbnail': 'components/thumbnail/swc-thumbnail.js',
  'swc-tool-call': 'patterns/ai-toolkit/tool-call/swc-tool-call.js',
  'swc-tooltip': 'components/tooltip/swc-tooltip.js',
  'swc-ui-icon': 'components/ui-icons/swc-ui-icon.js',
  'swc-upload-attachment':
    'patterns/ai-toolkit/upload-attachment/swc-upload-attachment.js',
  'swc-user-message': 'patterns/ai-toolkit/user-message/swc-user-message.js',
});

/**
 * Raw HTML shell template read from `templates/artifact-shell.html`.
 */
export const ARTIFACT_SHELL_TEMPLATE = readFileSync(
  new URL('../templates/artifact-shell.html', import.meta.url),
  'utf8'
);

/**
 * Escape text content for safe insertion inside an HTML element such as `<title>`.
 *
 * @param {string} value - Raw text value to escape.
 * @returns {string} Escaped HTML text.
 */
function escapeHtmlText(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Normalize a Spectrum 2 theme name into `light`, `dark`, or `adaptive`.
 *
 * @param {string | undefined} theme - Requested theme identifier.
 * @returns {'light' | 'dark' | 'adaptive'} Normalized Spectrum 2 theme token.
 */
function normalizeArtifactTheme(theme) {
  const raw = String(theme ?? 'light')
    .trim()
    .toLowerCase()
    .replace(/^swc-theme--/, '');
  if (raw === 'dark' || raw === 'adaptive') {
    return raw;
  }
  return 'light';
}

/**
 * Normalize a Spectrum 2 scale value.
 *
 * @param {string | undefined} scale - Requested scale (`medium` or `large`).
 * @returns {'medium' | 'large'} Normalized scale value.
 */
function normalizeArtifactScale(scale) {
  const raw = String(scale ?? 'medium')
    .trim()
    .toLowerCase();
  if (raw === 'large' || raw === 'l' || raw === 'swc-theme--sizel') {
    return 'large';
  }
  return 'medium';
}

/**
 * Validate and sanitize an npm semver-like version string used in CDN URLs.
 *
 * @param {string | undefined} version - Requested package version.
 * @returns {string} Safe version identifier.
 */
function sanitizeVersion(version) {
  const candidate = String(version ?? SWC_DEFAULT_VERSION).trim();
  if (!candidate || !/^[0-9a-zA-Z._+-]+$/.test(candidate)) {
    return SWC_DEFAULT_VERSION;
  }
  return candidate;
}

/**
 * Extract all unique `<swc-*>` custom element tag names used in an HTML snippet.
 * Ignores matches inside HTML comments.
 *
 * @param {string} html - HTML markup to scan for `<swc-*>` tags.
 * @returns {string[]} Ordered list of unique lowercase `<swc-*>` tag names.
 */
export function extractSwcTags(html) {
  if (!html || typeof html !== 'string') {
    return [];
  }
  const withoutComments = html.replace(/<!--[\s\S]*?-->/g, '');
  const seen = new Set();
  const tagRegex = /<\s*(swc-[a-z0-9-]+)(?=[\s/>])/gi;
  let match = tagRegex.exec(withoutComments);
  while (match !== null) {
    seen.add(match[1].toLowerCase());
    match = tagRegex.exec(withoutComments);
  }
  return [...seen];
}

/**
 * Resolve a single component entry (tag name, short component name, or subpath)
 * to its npm specifier and jsDelivr ESM URL.
 *
 * @param {string} entry - Component identifier (`swc-button`, `button`, `swc-icon-star`, or subpath).
 * @param {string} version - Package version for jsDelivr URLs.
 * @returns {{ tag: string | null, specifier: string, cdnUrl: string } | null} Resolved import metadata.
 */
export function resolveComponentImport(entry, version = SWC_DEFAULT_VERSION) {
  if (!entry || typeof entry !== 'string') {
    return null;
  }
  const safeVer = sanitizeVersion(version);
  const trimmed = entry.trim();
  if (!trimmed) {
    return null;
  }

  if (
    trimmed.startsWith('components/') ||
    trimmed.startsWith('patterns/') ||
    trimmed.startsWith('@adobe/spectrum-wc/')
  ) {
    const subpath = trimmed.replace(/^@adobe\/spectrum-wc\//, '');
    return {
      tag: null,
      specifier: `@adobe/spectrum-wc/${subpath}`,
      cdnUrl: `${SWC_JSDELIVR_BASE}/@adobe/spectrum-wc@${safeVer}/${subpath}/+esm`,
    };
  }

  if (trimmed.startsWith('@adobe/spectrum-wc-icons/')) {
    const iconSubpath = trimmed.replace(/^@adobe\/spectrum-wc-icons\//, '');
    return {
      tag: iconSubpath.replace(/\.js$/, ''),
      specifier: `@adobe/spectrum-wc-icons/${iconSubpath}`,
      cdnUrl: `${SWC_JSDELIVR_BASE}/@adobe/spectrum-wc-icons@${safeVer}/${iconSubpath}/+esm`,
    };
  }

  const normalizedTag = trimmed.toLowerCase().startsWith('swc-')
    ? trimmed.toLowerCase()
    : `swc-${trimmed.toLowerCase()}`;

  if (normalizedTag.startsWith('swc-icon-') && normalizedTag !== 'swc-icon') {
    return {
      tag: normalizedTag,
      specifier: `@adobe/spectrum-wc-icons/${normalizedTag}.js`,
      cdnUrl: `${SWC_JSDELIVR_BASE}/@adobe/spectrum-wc-icons@${safeVer}/${normalizedTag}.js/+esm`,
    };
  }

  const knownSubpath = SWC_TAG_SUBPATHS[normalizedTag];
  if (knownSubpath) {
    return {
      tag: normalizedTag,
      specifier: `@adobe/spectrum-wc/${knownSubpath}`,
      cdnUrl: `${SWC_JSDELIVR_BASE}/@adobe/spectrum-wc@${safeVer}/${knownSubpath}/+esm`,
    };
  }

  const componentSlug = normalizedTag.replace(/^swc-/, '');
  if (!/^[a-z0-9-]+$/.test(componentSlug)) {
    return null;
  }
  const fallbackSubpath = `components/${componentSlug}/${normalizedTag}.js`;
  return {
    tag: normalizedTag,
    specifier: `@adobe/spectrum-wc/${fallbackSubpath}`,
    cdnUrl: `${SWC_JSDELIVR_BASE}/@adobe/spectrum-wc@${safeVer}/${fallbackSubpath}/+esm`,
  };
}

/**
 * Compute deduplicated npm specifiers and jsDelivr ESM URLs for all `<swc-*>`
 * tags found in `bodyHtml` plus any explicit `components` entries.
 *
 * @param {object} [options] - Import resolution options.
 * @param {string} [options.bodyHtml] - HTML markup containing `<swc-*>` tags.
 * @param {string[]} [options.components] - Explicit tag names, slugs, or subpaths.
 * @param {string} [options.version] - Target `@adobe/spectrum-wc` version.
 * @returns {{ tags: string[], specifiers: string[], cdnUrls: string[] }} Resolved imports.
 */
export function resolveSwcImports({
  bodyHtml = '',
  components = [],
  version = SWC_DEFAULT_VERSION,
} = {}) {
  const safeVer = sanitizeVersion(version);
  const discoveredTags = extractSwcTags(bodyHtml);
  const explicitList = Array.isArray(components) ? components : [];
  const combinedEntries = [...discoveredTags, ...explicitList];

  const tags = [];
  const tagSet = new Set();
  const specifiers = [];
  const specifierSet = new Set();
  const cdnUrls = [];

  for (const item of combinedEntries) {
    const resolved = resolveComponentImport(item, safeVer);
    if (!resolved) {
      continue;
    }
    if (resolved.tag && !tagSet.has(resolved.tag)) {
      tagSet.add(resolved.tag);
      tags.push(resolved.tag);
    }
    if (!specifierSet.has(resolved.specifier)) {
      specifierSet.add(resolved.specifier);
      specifiers.push(resolved.specifier);
      cdnUrls.push(resolved.cdnUrl);
    }
  }

  return { tags, specifiers, cdnUrls };
}

/**
 * Create a complete, single-file zero-build HTML document for Claude Artifacts,
 * Codex/GPT Sites, and rapid browser prototyping using jsDelivr ESM imports.
 *
 * Automatically scans `bodyHtml` for `<swc-*>` custom elements (including
 * AI Toolkit patterns and `<swc-icon-*>` workflow icons) and injects their
 * exact registering jsDelivr ESM imports.
 *
 * @param {object} [options] - Artifact configuration.
 * @param {string} [options.title] - Document `<title>`.
 * @param {'light' | 'dark' | 'adaptive'} [options.theme] - Spectrum 2 color theme.
 * @param {'medium' | 'large'} [options.scale] - Optional Spectrum 2 scale context.
 * @param {string} [options.bodyHtml] - Markup rendered inside `<main class="swc-artifact">`.
 * @param {string[]} [options.components] - Additional components to import explicitly.
 * @param {string} [options.version] - `@adobe/spectrum-wc` package version on jsDelivr.
 * @returns {string} Ready-to-paste self-contained HTML document.
 */
export function createArtifactHtml({
  title = 'Spectrum Web Components Artifact',
  theme = 'light',
  scale = 'medium',
  bodyHtml = '',
  components = [],
  version = SWC_DEFAULT_VERSION,
} = {}) {
  const safeVer = sanitizeVersion(version);
  const normalizedTheme = normalizeArtifactTheme(theme);
  const normalizedScale = normalizeArtifactScale(scale);
  const htmlClasses = [
    'swc-theme',
    `swc-theme--${normalizedTheme}`,
    ...(normalizedScale === 'large' ? ['swc-theme--sizeL'] : []),
  ].join(' ');

  const effectiveBody =
    typeof bodyHtml === 'string' && bodyHtml.trim().length > 0
      ? bodyHtml.trim()
      : `<swc-card>
        <div style="display: flex; flex-direction: column; gap: var(--swc-spacing-200, 12px); padding: var(--swc-spacing-300, 16px);">
          <swc-badge variant="accent">Spectrum 2</swc-badge>
          <swc-button variant="accent">Get started</swc-button>
        </div>
      </swc-card>`;

  const { cdnUrls } = resolveSwcImports({
    bodyHtml: effectiveBody,
    components,
    version: safeVer,
  });

  const importLines =
    cdnUrls.length > 0
      ? cdnUrls.map((url) => `      import '${url}';`).join('\n')
      : '      /* No <swc-*> components detected in bodyHtml */';

  return ARTIFACT_SHELL_TEMPLATE.replace(
    /<html lang="en" class="[^"]*">/,
    `<html lang="en" class="${htmlClasses}">`
  )
    .replace(
      /<title>[\s\S]*?<\/title>/,
      `<title>${escapeHtmlText(title)}</title>`
    )
    .replaceAll(
      `@adobe/spectrum-wc@${SWC_DEFAULT_VERSION}`,
      `@adobe/spectrum-wc@${safeVer}`
    )
    .replace(
      /\/\* swc:imports:start \*\/[\s\S]*?\/\* swc:imports:end \*\//,
      `/* swc:imports:start */\n${importLines}\n      /* swc:imports:end */`
    )
    .replace(
      /<!-- swc:body:start -->[\s\S]*?<!-- swc:body:end -->/,
      `<!-- swc:body:start -->\n      ${effectiveBody}\n      <!-- swc:body:end -->`
    );
}
