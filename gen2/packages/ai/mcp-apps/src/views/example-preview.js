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
  min-block-size: 168px;
  padding: var(--swc-spacing-400);
  background-color: var(--swc-background-base-color);
  color: var(--swc-neutral-content-color-default);
  border: var(--swc-border-width-100) solid var(--swc-gray-200);
  border-radius: var(--swc-corner-radius-500);
  box-shadow: var(--swc-drop-shadow-emphasized);
  transition: max-width 180ms ease, padding 150ms ease;
}

.swc-preview-stage[data-viewport="mobile"] {
  max-width: 390px;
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

/* Progressive Spectrum 2 fallback styles before custom element CDN upgrade */
.swc-preview-stage swc-button:not(:defined) {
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

.swc-preview-stage swc-button[variant="accent"]:not(:defined) {
  background-color: var(--swc-accent-background-color-default);
  color: rgb(255 255 255);
}

.swc-preview-stage swc-button[fill-style="outline"]:not(:defined) {
  background-color: transparent;
  border-color: var(--swc-gray-800);
}

.swc-preview-stage swc-button[treatment="quiet"]:not(:defined) {
  background-color: transparent;
}

.swc-preview-stage swc-button-group:not(:defined) {
  display: flex;
  flex-wrap: wrap;
  gap: var(--swc-spacing-100);
}

.swc-preview-stage swc-badge:not(:defined) {
  display: inline-flex;
  align-items: center;
  padding: 2px var(--swc-spacing-100);
  border-radius: var(--swc-corner-radius-300);
  font-size: var(--swc-font-size-75);
  font-weight: 600;
  background-color: var(--swc-accent-background-color-default);
  color: rgb(255 255 255);
}

.swc-preview-stage swc-badge[variant="positive"]:not(:defined) {
  background-color: var(--swc-positive-background-color-default);
}

.swc-preview-stage swc-badge[variant="negative"]:not(:defined) {
  background-color: var(--swc-negative-background-color-default);
}

.swc-preview-stage swc-card:not(:defined) {
  display: block;
  background-color: var(--swc-background-layer-2-color);
  border: var(--swc-border-width-100) solid var(--swc-gray-200);
  border-radius: var(--swc-corner-radius-700);
}

.swc-preview-stage swc-status-light:not(:defined) {
  display: inline-flex;
  align-items: center;
  gap: var(--swc-spacing-100);
  font-size: var(--swc-font-size-100);
}

.swc-preview-stage swc-status-light:not(:defined)::before {
  content: "";
  inline-size: 8px;
  block-size: 8px;
  border-radius: var(--swc-corner-radius-full);
  background-color: var(--swc-positive-background-color-default);
}

.swc-preview-stage swc-divider:not(:defined) {
  display: block;
  block-size: 1px;
  background-color: var(--swc-gray-200);
}

.swc-preview-stage swc-meter:not(:defined) {
  display: block;
  padding: var(--swc-spacing-75) 0;
  font-size: var(--swc-font-size-75);
  color: var(--swc-neutral-subdued-content-color-default);
}

.swc-preview-stage swc-meter:not(:defined)::before {
  content: attr(label) " (" attr(value) "%)";
  display: block;
  margin-block-end: var(--swc-spacing-75);
  font-weight: 600;
  color: var(--swc-gray-800);
}

.swc-preview-stage swc-meter:not(:defined)::after {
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

.swc-preview-stage swc-system-message:not(:defined) {
  display: block;
  padding: var(--swc-spacing-200);
  background-color: var(--swc-blue-200);
  border-radius: var(--swc-corner-radius-500);
  font-size: var(--swc-font-size-100);
}

.swc-preview-stage swc-suggestion-group:not(:defined) {
  display: flex;
  flex-wrap: wrap;
  gap: var(--swc-spacing-100);
}

.swc-preview-stage swc-suggestion-item:not(:defined) {
  display: inline-flex;
  padding: var(--swc-spacing-75) var(--swc-spacing-200);
  border: var(--swc-border-width-100) solid var(--swc-gray-300);
  border-radius: var(--swc-corner-radius-full);
  font-size: var(--swc-font-size-75);
}

.swc-preview-stage swc-prompt-field:not(:defined)::before {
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
 * Strip executable elements and inline event handlers from untrusted HTML
 * before rendering inside the server-rendered preview stage.
 *
 * @param {string} rawHtml - HTML markup to sanitize.
 * @returns {string} Sanitized HTML markup.
 */
export function sanitizePreviewHtml(rawHtml) {
  if (!rawHtml || typeof rawHtml !== 'string') {
    return '';
  }
  return rawHtml
    .replace(/<(script|iframe|object|embed|base|meta)\b[\s\S]*?<\/\1>/gi, '')
    .replace(/<(script|iframe|object|embed|base|meta)\b[^>]*\/?>/gi, '')
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(
      /\s(href|src|action)\s*=\s*(["'])\s*javascript:[\s\S]*?\2/gi,
      ' $1=$2#$2'
    )
    .trim();
}

/**
 * Format npm ESM import statements for `<swc-*>` elements used in an example.
 *
 * @param {string} html - Example HTML markup.
 * @returns {string} Copy-ready ESM import block.
 */
function buildImportBlock(html) {
  const { specifiers } = resolveSwcImports({ bodyHtml: html });
  const lines = ["import '@adobe/spectrum-wc/swc.css';"];
  for (const specifier of specifiers) {
    lines.push(`import '${specifier}';`);
  }
  return lines.join('\n');
}

/**
 * Render the self-contained `ui://swc/example-preview` MCP App HTML document.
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

  const customHtml =
    typeof data.html === 'string' && data.html.trim().length > 0
      ? data.html
      : typeof data.bodyHtml === 'string' && data.bodyHtml.trim().length > 0
        ? data.bodyHtml
        : null;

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
  const initialImports = buildImportBlock(initialHtml);

  const initialPayload = {
    examples,
    activeId: customHtml ? '__custom__' : (selectedPreset?.id ?? ''),
    title: initialTitle,
    summary: initialSummary,
    html: initialHtml,
    version: data.version ?? SWC_DEFAULT_VERSION,
    cdnBase: SWC_JSDELIVR_BASE,
    tagSubpaths: SWC_TAG_SUBPATHS,
  };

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
          class="swc-preview-stage swc-theme swc-theme--${activeTheme} ${scaleClass}"
          data-viewport="${activeScale === 'large' ? 'mobile' : 'desktop'}"
          aria-label="Live Spectrum 2 component preview stage"
        >${initialHtml}</section>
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
      const loadedCdnUrls = new Set();

      const stageEl = document.getElementById('preview-stage');
      const selectEl = document.getElementById('example-select');
      const subtitleEl = document.querySelector('.swc-mcp-subtitle');
      const sourcePanelEl = document.getElementById('source-panel');
      const toggleSourceBtn = document.getElementById('toggle-source-btn');
      const htmlViewerEl = document.getElementById('html-source-viewer');
      const importsViewerEl = document.getElementById('imports-source-viewer');
      const tagsCountEl = document.getElementById('detected-tags-count');

      function sanitizeClientHtml(raw) {
        const template = document.createElement('template');
        template.innerHTML = String(raw || '');
        template.content
          .querySelectorAll('script, iframe, object, embed, base, meta')
          .forEach((node) => node.remove());
        template.content.querySelectorAll('*').forEach((el) => {
          for (const attr of [...el.attributes]) {
            const attrName = attr.name.toLowerCase();
            if (attrName.startsWith('on')) {
              el.removeAttribute(attr.name);
            } else if (
              (attrName === 'href' || attrName === 'src' || attrName === 'action') &&
              /^\\s*javascript:/i.test(attr.value)
            ) {
              el.setAttribute(attr.name, '#');
            }
          }
        });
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

      function upgradeSwcElements(cdnUrls) {
        for (const url of cdnUrls) {
          if (loadedCdnUrls.has(url)) {
            continue;
          }
          loadedCdnUrls.add(url);
          import(url).catch(() => {
            /* Strict CSP or offline mode: fallback CSS remains active */
          });
        }
      }

      function renderHtmlSnippet(rawHtml, summaryText) {
        const safeHtml = sanitizeClientHtml(rawHtml);
        STATE.html = safeHtml;
        stageEl.innerHTML = safeHtml;
        htmlViewerEl.textContent = safeHtml;

        const { tags, importText, cdnUrls } = computeImports(safeHtml);
        importsViewerEl.textContent = importText;
        tagsCountEl.textContent =
          tags.length === 1
            ? '1 <swc-*> element'
            : tags.length + ' <swc-*> elements';

        if (summaryText && subtitleEl) {
          subtitleEl.textContent = summaryText;
        }

        upgradeSwcElements(cdnUrls);
      }

      const shell = createSwcShellController({
        onThemeChange(nextTheme) {
          stageEl.classList.remove(
            'swc-theme--light',
            'swc-theme--dark',
            'swc-theme--adaptive'
          );
          stageEl.classList.add('swc-theme--' + nextTheme);
        },
        onScaleChange(nextScale) {
          stageEl.classList.remove('swc-theme--sizeM', 'swc-theme--sizeL');
          stageEl.classList.add(
            nextScale === 'large' ? 'swc-theme--sizeL' : 'swc-theme--sizeM'
          );
          stageEl.dataset.viewport = nextScale === 'large' ? 'mobile' : 'desktop';
        },
      });

      const bridge = window.__createSwcMcpBridge({
        onHostContext(context) {
          if (context && context.theme) {
            shell.applyTheme(context.theme, true);
          }
        },
        onToolInput(input) {
          if (input && typeof input.html === 'string') {
            renderHtmlSnippet(input.html, input.title || 'Live agent preview');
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
          const nextHtml =
            payload.html || payload.bodyHtml || payload.example?.html;
          if (typeof nextHtml === 'string') {
            renderHtmlSnippet(
              nextHtml,
              payload.summary || payload.example?.summary || payload.title
            );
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
            if (result && typeof result.html === 'string') {
              renderHtmlSnippet(result.html, result.summary || result.title);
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

      renderHtmlSnippet(STATE.html, STATE.summary);
    </script>
  </body>
</html>`;
}
