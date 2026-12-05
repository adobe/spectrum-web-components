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
  CURATED_COLOR_TOKENS,
  CURATED_ROUNDED_TOKENS,
  CURATED_SPACING_TOKENS,
  CURATED_TYPOGRAPHY_SCALES,
} from './design-md.js';
import {
  DEFAULT_ROOT_DIR,
  loadDesignSources,
  renderMarkdownTable,
  resolveColorPair,
  resolveDimensionToken,
  resolveTokenPrimitive,
  resolveTypographyScale,
  toCssVarName,
} from './sources.js';

const COLOR_CATEGORY_GROUPS = [
  {
    title: 'Surfaces and layers',
    filter: (key) =>
      key.startsWith('background-') || key === 'disabled-background-color',
  },
  {
    title: 'Semantic interactive and status colors',
    filter: (key) =>
      /^(?:accent|neutral|negative|positive|notice|informative)-(?:background|subdued-background|subtle-background|visual)/.test(
        key
      ),
  },
  {
    title: 'Text, content, border, and focus colors',
    filter: (key) =>
      /(?:-content-color|-border-color|^heading-color$|^title-color$|^body-color$|^detail-color$|^code-color$|^focus-indicator-color$|^gray-)/.test(
        key
      ),
  },
];

const BORDER_AND_MOTION_TOKENS = [
  'border-width-100',
  'border-width-200',
  'border-width-400',
  'focus-indicator-thickness',
  'focus-indicator-gap',
  'animation-duration-100',
  'animation-duration-200',
  'animation-duration-300',
  'animation-duration-400',
  'animation-duration-500',
];

/**
 * Generate `dist/context/tokens.md`: categorized Spectrum 2 `--swc-*` semantic tokens reference.
 *
 * @param {Awaited<ReturnType<typeof loadDesignSources>>} sources - Loaded design sources.
 * @returns {string} Distilled `tokens.md` content.
 */
export function generateTokensMd(sources) {
  const { tokens, renamedTokens, cssTokens } = sources;

  const colorSections = COLOR_CATEGORY_GROUPS.map(({ title, filter }) => {
    const matchingKeys = CURATED_COLOR_TOKENS.filter(filter);
    const rows = matchingKeys.map((key) => {
      const resolved = resolveColorPair(tokens, key, renamedTokens);
      return [
        `\`${resolved.cssVar}\``,
        `\`${resolved.light}\``,
        `\`${resolved.dark}\``,
      ];
    });
    return `### ${title}\n\n${renderMarkdownTable(['Token', 'Light value', 'Dark value'], rows)}`;
  });

  const typographyRows = CURATED_TYPOGRAPHY_SCALES.map((scaleConfig) => {
    const resolved = resolveTypographyScale(tokens, scaleConfig);
    return [
      `\`${resolved.cssVar}\``,
      `\`${resolved.fontSize}\``,
      `\`${resolved.mobileFontSize}\``,
      `\`${resolved.fontWeight}\``,
      `\`${resolved.lineHeight}\``,
    ];
  });

  const fontStackRows = [
    'sans-font-family-stack',
    'serif-font-family-stack',
    'code-font-family-stack',
  ].map((key) => [
    `\`${toCssVarName(key)}\``,
    `\`${String(resolveTokenPrimitive(tokens, tokens[key]) ?? '')
      .replace(/\s+/g, ' ')
      .trim()}\``,
  ]);

  const spacingRows = CURATED_SPACING_TOKENS.map((key) => {
    const dim = resolveDimensionToken(tokens, key, renamedTokens);
    return [`\`${dim.cssVar}\``, `\`${dim.desktop}\``];
  });

  const radiusRows = CURATED_ROUNDED_TOKENS.map((key) => {
    const dim = resolveDimensionToken(tokens, key, renamedTokens);
    return [`\`${dim.cssVar}\``, `\`${dim.desktop}\``];
  });

  const borderMotionRows = BORDER_AND_MOTION_TOKENS.filter(
    (key) => key in tokens
  ).map((key) => {
    const dim = resolveDimensionToken(tokens, key, renamedTokens);
    return [`\`${dim.cssVar}\``, `\`${dim.desktop}\``];
  });

  const shadowKeys = [
    'drop-shadow-emphasized',
    'drop-shadow-elevated',
    'drop-shadow-dragged',
  ].filter((key) => cssTokens.has(key) || key in tokens);
  const shadowRows = shadowKeys.map((key) => {
    const cssVal =
      cssTokens.get(key)?.value ??
      resolveTokenPrimitive(tokens, tokens[key], { scheme: 'light' }) ??
      '';
    return [`\`${toCssVarName(key)}\``, `\`${cssVal}\``];
  });

  return (
    [
      '# Spectrum 2 design tokens (`@adobe/spectrum-wc`)',
      `Distilled semantic reference generated from \`@adobe/swc-tokens\` (\`${Object.keys(tokens).length}\` live Spectrum 2 tokens). Import \`@adobe/spectrum-wc/swc.css\` once at your application root and apply \`class="swc-theme swc-theme--light"\` (\`--dark\` or \`--adaptive\`) on \`<html>\` or a root container.`,
      `> ⚠️ **Important:** Always reference \`var(--swc-*)\` custom properties in CSS so light, dark, adaptive, and mobile scale (\`swc-theme--sizeL\`) contexts resolve dynamically. Never hardcode resolved \`rgb()\` values in application CSS.`,
      '## Color tokens',
      ...colorSections,
      '## Typography tokens',
      '### Font family stacks',
      renderMarkdownTable(['Token', 'Resolved stack'], fontStackRows),
      '### Type scale tokens',
      renderMarkdownTable(
        [
          'Token',
          'Desktop (`sizeM`)',
          'Mobile (`sizeL`)',
          'Font weight',
          'Line height (`sizeM`)',
        ],
        typographyRows
      ),
      '## Spacing scale',
      renderMarkdownTable(['Token', 'Value'], spacingRows),
      '## Corner radius scale',
      renderMarkdownTable(['Token', 'Value'], radiusRows),
      '## Border, focus, and animation tokens',
      renderMarkdownTable(['Token', 'Value'], borderMotionRows),
      '## Elevation shadow tokens',
      renderMarkdownTable(['Token', 'CSS value'], shadowRows),
    ].join('\n\n') + '\n'
  );
}

/**
 * Generate `dist/context/icons.md`: complete workflow and UI icon inventory with usage snippets.
 *
 * @param {Awaited<ReturnType<typeof loadDesignSources>>} sources - Loaded design sources.
 * @returns {string} Distilled `icons.md` content.
 */
export function generateIconsMd(sources) {
  const {
    iconsVersion,
    workflowIcons,
    workflowIconSetMeta,
    uiIcons,
    uiIconSetMeta,
    uiSizeSteps,
  } = sources;

  const uiStepsTable = renderMarkdownTable(
    ['T-shirt `size`', 'Numeral optical step'],
    uiSizeSteps.map(({ size, step }) => [`\`${size}\``, `\`${step}\``])
  );

  const uiIconRows = uiIcons.map((icon) => [
    `\`${icon.name}\``,
    `\`<swc-ui-icon icon="${icon.name}"></swc-ui-icon>\``,
    `\`${icon.importPath}\``,
  ]);

  const aiWorkflowIcons = workflowIcons.filter((icon) =>
    /^(?:AI|Chat|Comment|Prompt|Send|StopProcessing|Thumb|Attach|Sparkle)/i.test(
      icon.name
    )
  );
  const aiIconRows = aiWorkflowIcons.map((icon) => [
    `\`${icon.name}\``,
    `\`<${icon.tagName}>\``,
    `\`${icon.elementImport}\``,
    `\`${icon.fnName}()\``,
  ]);

  const workflowInventoryRows = workflowIcons.map((icon) => [
    `\`${icon.name}\``,
    `\`<${icon.tagName}>\``,
    `\`${icon.elementImport}\``,
    `\`${icon.fnName}()\``,
  ]);

  return (
    [
      '# Spectrum 2 icons (`@adobe/spectrum-wc-icons` and `<swc-ui-icon>`)',
      `Authoritative icon inventory for Spectrum 2 Web Components: **${workflowIcons.length} workflow icons** (\`${workflowIconSetMeta.set}\` \`v${workflowIconSetMeta.version}\`, package \`@adobe/spectrum-wc-icons@${iconsVersion}\`) and **${uiIcons.length} optical UI icons** (\`${uiIconSetMeta.set}\` \`v${uiIconSetMeta.version}\`, shipped in \`@adobe/spectrum-wc\`).`,
      `## Choosing the right icon mechanism

1. **Workflow icons (\`@adobe/spectrum-wc-icons\`)**: general-purpose product and AI iconography (\`<swc-icon-add>\`, \`<swc-icon-search>\`, \`<swc-icon-ai-mark>\`). Import only the icons you render so bundles tree-shake cleanly.
2. **UI icons (\`<swc-ui-icon>\` in \`@adobe/spectrum-wc\`)**: small control-chrome glyphs (chevrons, checkmarks, cross/dismiss, arrows) that switch optical numeral drawings across sizes.
3. **Custom SVG frame (\`<swc-icon>\` in \`@adobe/spectrum-wc\`)**: wrapper for product-specific non-Spectrum \`<svg>\` art only.`,
      `## Usage and accessibility

### Workflow icon custom element (recommended)

\`\`\`ts
import '@adobe/spectrum-wc-icons/swc-icon-star.js';
import '@adobe/spectrum-wc/components/button/swc-button.js';
\`\`\`

\`\`\`html
<!-- Decorative icon inside a labeled control: omit accessible-label -->
<swc-button variant="primary">
  <swc-icon-star slot="icon"></swc-icon-star>
  Favorite
</swc-button>

<!-- Standalone semantic icon: provide accessible-label (renders role="img") -->
<swc-icon-star size="m" accessible-label="Favorite item"></swc-icon-star>
\`\`\`

### Workflow icon SVG-string function (SSR and non-custom-element pipelines)

\`\`\`ts
import { Icon_Star } from '@adobe/spectrum-wc-icons/Star.js';

container.innerHTML = Icon_Star();
\`\`\`

### UI icon (\`<swc-ui-icon>\`)

\`\`\`ts
import '@adobe/spectrum-wc/components/ui-icons/swc-ui-icon.js';
\`\`\`

\`\`\`html
<swc-ui-icon
  icon="chevron"
  size="m"
  accessible-label="Expand section"
></swc-ui-icon>
\`\`\`

> ⚠️ **Important:** Never set \`aria-hidden\` manually on \`<swc-icon-*>\`, \`<swc-ui-icon>\`, or \`<swc-icon>\`; \`IconBase\` manages \`aria-hidden="true"\` automatically whenever \`accessible-label\` is omitted. Valid \`size\` values are \`xs\`, \`s\`, \`m\` (default), \`l\`, and \`xl\`.`,
      '## UI icon inventory (`<swc-ui-icon>`)',
      'Each UI icon selects an optically-tuned drawing matching its `size` attribute:',
      uiStepsTable,
      renderMarkdownTable(
        ['`icon` value', 'Markup', 'Registering import'],
        uiIconRows
      ),
      '## Common AI and conversational workflow icons',
      renderMarkdownTable(
        [
          'Logical name',
          'Custom element',
          'Registering import',
          'SVG function',
        ],
        aiIconRows
      ),
      `## Complete workflow icon inventory (${workflowIcons.length} icons)`,
      renderMarkdownTable(
        [
          'Logical name',
          'Custom element',
          'Registering import',
          'SVG function',
        ],
        workflowInventoryRows
      ),
    ].join('\n\n') + '\n'
  );
}

/**
 * Generate `dist/context/patterns.md`: AI Toolkit and Forms composition guide derived from CEM.
 *
 * @param {Awaited<ReturnType<typeof loadDesignSources>>} sources - Loaded design sources.
 * @returns {string} Distilled `patterns.md` content.
 */
export function generatePatternsMd(sources) {
  const patternElements = sources.elements.filter(
    (element) => element.category === 'pattern'
  );
  const formTagSet = new Set([
    'swc-text-field',
    'swc-radio-group',
    'swc-radio',
    'swc-button',
    'swc-button-group',
  ]);
  const formElements = sources.elements.filter((element) =>
    formTagSet.has(element.tagName)
  );

  const patternRows = patternElements.map((element) => [
    `\`<${element.tagName}>\``,
    `\`${element.registerImport}\``,
    element.slots.length
      ? element.slots.map((slot) => `\`${slot}\``).join(', ')
      : 'None',
    element.attributes.length
      ? element.attributes
          .slice(0, 6)
          .map((attr) => `\`${attr}\``)
          .join(', ')
      : 'None',
  ]);

  const formRows = formElements.map((element) => [
    `\`<${element.tagName}>\``,
    `\`${element.registerImport}\``,
    element.slots.length
      ? element.slots.map((slot) => `\`${slot}\``).join(', ')
      : 'None',
    element.attributes.length
      ? element.attributes
          .slice(0, 6)
          .map((attr) => `\`${attr}\``)
          .join(', ')
      : 'None',
  ]);

  return (
    [
      '# Spectrum 2 patterns guide: AI Toolkit and Forms',
      `Composable multi-element patterns shipped in \`@adobe/spectrum-wc@${sources.swcVersion}\`. Import only the registering \`swc-<name>.js\` entrypoints your view renders.`,
      '## AI Toolkit pattern (`@adobe/spectrum-wc/patterns/ai-toolkit/*`)',
      '### Shipped AI Toolkit elements',
      renderMarkdownTable(
        ['Element', 'Registering import', 'Slots', 'Key attributes'],
        patternRows
      ),
      `### Conversational thread and prompt composer tree

Place \`<swc-conversation-thread>\` above \`<swc-prompt-field>\`. Inside the thread, group consecutive messages per participant inside \`<swc-conversation-turn type="user">\` or \`<swc-conversation-turn type="system">\`:

\`\`\`ts
import '@adobe/spectrum-wc/swc.css';
import '@adobe/spectrum-wc/typography.css';
import '@adobe/spectrum-wc/patterns/ai-toolkit/conversation-thread/swc-conversation-thread.js';
import '@adobe/spectrum-wc/patterns/ai-toolkit/conversation-turn/swc-conversation-turn.js';
import '@adobe/spectrum-wc/patterns/ai-toolkit/user-message/swc-user-message.js';
import '@adobe/spectrum-wc/patterns/ai-toolkit/system-message/swc-system-message.js';
import '@adobe/spectrum-wc/patterns/ai-toolkit/response-status/swc-response-status.js';
import '@adobe/spectrum-wc/patterns/ai-toolkit/response-status/response-status-step/swc-response-status-step.js';
import '@adobe/spectrum-wc/patterns/ai-toolkit/message-feedback/swc-message-feedback.js';
import '@adobe/spectrum-wc/patterns/ai-toolkit/message-sources/swc-message-sources.js';
import '@adobe/spectrum-wc/patterns/ai-toolkit/suggestion/swc-suggestion-group.js';
import '@adobe/spectrum-wc/patterns/ai-toolkit/suggestion-item/swc-suggestion-item.js';
import '@adobe/spectrum-wc/patterns/ai-toolkit/prompt-field/swc-prompt-field.js';
import '@adobe/spectrum-wc/patterns/ai-toolkit/upload-attachment/swc-upload-attachment.js';
\`\`\`

\`\`\`html
<swc-conversation-thread>
  <swc-conversation-turn type="user">
    <swc-user-message type="copy">
      Summarize Q3 token contrast updates across dark surfaces.
    </swc-user-message>
  </swc-conversation-turn>

  <swc-conversation-turn type="system">
    <swc-system-message>
      <swc-response-status slot="status" status="complete">
        <span slot="label">Completed in 3 steps</span>
        <swc-response-status-step status="complete">
          <span slot="label">Loaded Spectrum 2 semantic color tokens</span>
        </swc-response-status-step>
      </swc-response-status>

      <div class="swc-Typography--prose">
        <p>
          Layer 2 and elevated surfaces use gray-75 in dark mode for separation.
        </p>
      </div>

      <swc-message-feedback slot="feedback"></swc-message-feedback>

      <swc-message-sources slot="sources" label="Sources (2)">
        <a href="https://spectrum-web-components.adobe.com">
          Spectrum 2 tokens reference
        </a>
        <a
          href="https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html"
        >
          WCAG 1.4.3
        </a>
      </swc-message-sources>

      <swc-suggestion-group slot="suggestions">
        <span slot="heading">Follow-up prompts</span>
        <swc-suggestion-item>Compare Layer 1 and Layer 2</swc-suggestion-item>
        <swc-suggestion-item>
          Generate a dark-theme card snippet
        </swc-suggestion-item>
      </swc-suggestion-group>
    </swc-system-message>
  </swc-conversation-turn>
</swc-conversation-thread>

<swc-prompt-field placeholder="Ask about Spectrum 2...">
  <swc-upload-attachment slot="attachment" type="card" dismissible>
    <span slot="title">tokens-audit.json</span>
    <span slot="subtitle">24 KB</span>
  </swc-upload-attachment>
  <p slot="legal" class="swc-Typography--links">
    AI responses can be inaccurate; verify outputs before shipping.
  </p>
</swc-prompt-field>
\`\`\``,
      `### Agentic tool calls, permission requests, and thread alerts

Use \`<swc-tool-call>\` for individual tool executions, \`<swc-permission-request>\` for scoped human-in-the-loop authorization, and \`<swc-thread-alert>\` for inline recoverable banners:

\`\`\`ts
import '@adobe/spectrum-wc/patterns/ai-toolkit/tool-call/swc-tool-call.js';
import '@adobe/spectrum-wc/patterns/ai-toolkit/permission-request/swc-permission-request.js';
import '@adobe/spectrum-wc/patterns/ai-toolkit/thread-alert/swc-thread-alert.js';
\`\`\`

\`\`\`html
<swc-tool-call
  tool-name="api_validate"
  status="complete"
  duration="120ms"
  summary="0 lint errors"
  expanded
>
  <code slot="parameters">{"path": "src/app.html"}</code>
  <p slot="result">All Spectrum 2 elements and tokens validated cleanly.</p>
</swc-tool-call>

<swc-permission-request
  heading="Approve file write"
  resource="fs.write: DESIGN.md"
  risk="medium"
>
  <p>Regenerate DESIGN.md from live @adobe/swc-tokens.</p>
  <p slot="details">Writes repo-root DESIGN.md only.</p>
</swc-permission-request>

<swc-thread-alert variant="notice">
  Rate limit approaching; queued requests will resume automatically.
</swc-thread-alert>
\`\`\`

### AI Toolkit composition rules

- **Attachment homogeneity**: do not mix \`type="card"\` and \`type="media"\` inside the same \`<swc-prompt-field>\` attachment strip or \`<swc-user-message>\` group.
- **Latest-turn suggestions**: render \`slot="suggestions"\` only on the latest system turn and remove it from earlier turns when conversation state advances.
- **Application-owned security**: \`<swc-tool-call>\` (\`swc-tool-call-approve\` / \`swc-tool-call-deny\`) and \`<swc-permission-request>\` (\`swc-permission-allow\` / \`swc-permission-deny\`) collect UI intent only. Validate request IDs in application state, never trust \`tool-name\` or \`resource\` as an auth token, and treat tool output as untrusted text.`,
      '## Forms pattern (native `<form>` + `ElementInternals`)',
      '### Core form elements',
      renderMarkdownTable(
        ['Element', 'Registering import', 'Slots', 'Key attributes'],
        formRows
      ),
      `### Accessible inline-validated form composition tree

Combine native \`<form novalidate>\` and \`FormData\` with Spectrum 2 form-associated custom elements (\`name\`, \`required\`, \`slot="label"\`, \`slot="description"\`, \`slot="error-text"\`, and \`fieldStatus = 'invalid'\`):

\`\`\`ts
import '@adobe/spectrum-wc/swc.css';
import '@adobe/spectrum-wc/components/text-field/swc-text-field.js';
import '@adobe/spectrum-wc/components/radio-group/swc-radio-group.js';
import '@adobe/spectrum-wc/components/radio-group/swc-radio.js';
import '@adobe/spectrum-wc/components/button-group/swc-button-group.js';
import '@adobe/spectrum-wc/components/button/swc-button.js';
\`\`\`

\`\`\`html
<form id="workspace-form" novalidate>
  <swc-text-field name="workspace" required minlength="3">
    <span slot="label">Workspace name</span>
    <span slot="description">Use at least 3 characters.</span>
    <span slot="error-text">
      Enter a workspace name with 3 or more characters.
    </span>
  </swc-text-field>

  <swc-radio-group name="visibility" selected="private" required>
    <span slot="label">Visibility</span>
    <swc-radio value="private">
      <span slot="label">Private</span>
    </swc-radio>
    <swc-radio value="team">
      <span slot="label">Team</span>
    </swc-radio>
  </swc-radio-group>

  <swc-button-group>
    <swc-button variant="secondary" fill-style="outline" type="reset">
      Reset
    </swc-button>
    <swc-button variant="accent" type="submit">Create workspace</swc-button>
  </swc-button-group>

  <output role="status"></output>
</form>
\`\`\`

\`\`\`js
const form = document.querySelector('#workspace-form');
const fields = [...form.querySelectorAll('swc-text-field, swc-radio-group')];
const statusOutput = form.querySelector('output');

async function validateField(field) {
  if (!field.willValidate) {
    return true;
  }
  if (field.fieldStatus === 'invalid') {
    field.fieldStatus = undefined;
    await field.updateComplete;
  }
  if (!field.checkValidity()) {
    field.fieldStatus = 'invalid';
    await field.updateComplete;
    return false;
  }
  return true;
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  let firstInvalid = null;
  for (const field of fields) {
    const valid = await validateField(field);
    if (!valid && !firstInvalid) {
      firstInvalid = field;
    }
  }
  if (firstInvalid) {
    firstInvalid.focus();
    return;
  }
  const data = new FormData(form, event.submitter);
  statusOutput.textContent = \`Created \${data.get('workspace')} (\${data.get('visibility')})\`;
});
\`\`\`

### Forms rules

- Always supply \`<span slot="label">\` (never rely on \`placeholder\` alone).
- Validate on completed edits (\`change\`) and \`submit\`, not on every keystroke, unless immediate feedback such as password strength requires \`input\`.
- Keep the submit button enabled so keyboard and screen-reader users can trigger validation and move focus to the first invalid control.`,
    ].join('\n\n') + '\n'
  );
}

/**
 * Generate `dist/context/cdn.md`: zero-build CDN and HTML artifact guide + bundler tradeoffs.
 *
 * @param {Awaited<ReturnType<typeof loadDesignSources>>} sources - Loaded design sources.
 * @returns {string} Distilled `cdn.md` content.
 */
export function generateCdnMd(sources) {
  const { swcVersion, iconsVersion } = sources;

  const tradeoffsTable = renderMarkdownTable(
    [
      'Dimension',
      'Zero-build CDN (`esm.sh` + `jsDelivr`)',
      'Bundled package manager (`npm` / `yarn` / `pnpm`)',
    ],
    [
      [
        'Target environment',
        'Claude Artifacts, ChatGPT/Codex previews, CodePen, MCP Apps, quick single-file demos',
        'Production web applications, SSR/SSG pipelines, enterprise deployments',
      ],
      [
        'Module resolution',
        'Rewrites bare specifiers (`lit`, `@adobe/spectrum-wc-core`) on the fly via `esm.sh` or `<script type="importmap">`',
        'Resolved locally from `node_modules` by Vite, Rollup, Webpack, or esbuild',
      ],
      [
        'Bundle size and deduplication',
        'HTTP/2 per-module caching; risk of duplicate `lit` instances if versions drift across URLs',
        'Deterministic lockfile deduplication, minification, and dead-code tree-shaking',
      ],
      [
        'TypeScript and IDE tooling',
        'Runtime-only unless paired with local `@adobe/swc-cli` validation',
        'Full `.d.ts` types, Custom Elements Manifest (`customElements`), and VS Code HTML/CSS Custom Data',
      ],
      [
        'Security, CSP, and offline',
        'Requires external CDN network access and permissive `script-src`/`style-src` origins',
        'Self-hosted first-party assets, strict CSP nonces/hashes, SRI, and offline builds',
      ],
    ]
  );

  return (
    [
      '# Zero-build CDN and single-file HTML artifact guide',
      `Use this guide when producing a standalone zero-build HTML document (Claude Artifacts, Codex/ChatGPT previews, MCP Apps, CodePen, or rapid prototypes) with \`@adobe/spectrum-wc\` (current release \`v${swcVersion}\`) and \`@adobe/spectrum-wc-icons\` (\`v${iconsVersion}\`).`,
      `## Critical CDN rules

1. **Stylesheets via jsDelivr**: load \`swc.css\` once from \`https://cdn.jsdelivr.net/npm/@adobe/spectrum-wc@${swcVersion}/dist/swc.css\` (plus \`typography.css\` from the same \`dist/\` folder when using \`.swc-Heading\`, \`.swc-Body\`, \`.swc-Detail\`, or \`.swc-Code\`).
2. **JavaScript modules via \`esm.sh\` (not raw jsDelivr \`.js\`)**: published SWC modules import \`lit\` and \`@adobe/spectrum-wc-core\` by bare specifier. Load registering component modules from \`https://esm.sh/@adobe/spectrum-wc@${swcVersion}/components/<name>/swc-<name>.js\` (or configure an \`importmap\`) so bare specifiers resolve in the browser.
3. **Pin exact versions**: pin \`@${swcVersion}\` (and \`@${iconsVersion}\` for icons) across every URL in the document so \`lit\` and \`@adobe/spectrum-wc-core\` share a single custom-element registry instance. Use \`@beta\` only for throwaway scratchpads.
4. **Registering subpaths only**: always import \`.../swc-<name>.js\`, never \`index.js\`.`,
      `## Copy-paste zero-build HTML shell

\`\`\`html
<!doctype html>
<html lang="en" dir="ltr" class="swc-theme swc-theme--light swc-theme--sizeM">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Spectrum 2 artifact</title>

    <!-- 1. Spectrum 2 tokens, base theme rules, and typography utilities -->
    <link
      rel="stylesheet"
      href="https://cdn.jsdelivr.net/npm/@adobe/spectrum-wc@${swcVersion}/dist/swc.css"
    />
    <link
      rel="stylesheet"
      href="https://cdn.jsdelivr.net/npm/@adobe/spectrum-wc@${swcVersion}/dist/typography.css"
    />

    <!-- Optional: Adobe Fonts kit for Adobe Clean Spectrum VF -->
    <!-- <link rel="stylesheet" href="https://use.typekit.net/YOUR-KIT-ID.css" /> -->

    <!-- 2. Per-element registering imports via esm.sh -->
    <script type="module">
      import 'https://esm.sh/@adobe/spectrum-wc@${swcVersion}/components/button/swc-button.js';
      import 'https://esm.sh/@adobe/spectrum-wc@${swcVersion}/components/card/swc-card.js';
      import 'https://esm.sh/@adobe/spectrum-wc@${swcVersion}/components/status-light/swc-status-light.js';
      import 'https://esm.sh/@adobe/spectrum-wc@${swcVersion}/components/text-field/swc-text-field.js';
      import 'https://esm.sh/@adobe/spectrum-wc-icons@${iconsVersion}/swc-icon-add.js';
    </script>

    <style>
      main {
        display: grid;
        gap: var(--swc-spacing-300);
        max-inline-size: 42rem;
        margin-inline: auto;
        padding: var(--swc-spacing-400);
      }
    </style>
  </head>
  <body>
    <main>
      <h1 class="swc-Heading swc-Heading--sizeL">Service configuration</h1>
      <swc-status-light variant="positive">Connected</swc-status-light>

      <swc-text-field id="endpoint-field" name="endpoint" type="url" required>
        <span slot="label">Endpoint URL</span>
        <span slot="description">Include https:// in the origin.</span>
      </swc-text-field>

      <div>
        <swc-button id="save-btn" variant="accent">
          <swc-icon-add slot="icon"></swc-icon-add>
          Save endpoint
        </swc-button>
      </div>
    </main>

    <script type="module">
      document.querySelector('#save-btn').addEventListener('click', () => {
        const status = document.querySelector('swc-status-light');
        status.textContent = 'Saved';
      });
    </script>
  </body>
</html>
\`\`\``,
      `## Import map alternative (keeps bare package specifiers)

When you want standard \`@adobe/spectrum-wc/...\` specifiers inside inline \`<script type="module">\` blocks, declare an \`importmap\` before any module script:

\`\`\`html
<script type="importmap">
  {
    "imports": {
      "@adobe/spectrum-wc/": "https://esm.sh/@adobe/spectrum-wc@${swcVersion}/",
      "@adobe/spectrum-wc-icons/": "https://esm.sh/@adobe/spectrum-wc-icons@${iconsVersion}/"
    }
  }
</script>
<script type="module">
  import '@adobe/spectrum-wc/components/button/swc-button.js';
  import '@adobe/spectrum-wc-icons/swc-icon-star.js';
</script>
\`\`\``,
      '## Tradeoffs: zero-build CDN vs npm / Yarn bundler workflow',
      tradeoffsTable,
      `## Pre-handoff artifact checklist

- \`swc.css\` loads once in \`<head>\`, and \`<html>\` carries \`swc-theme\` plus one scheme class (\`swc-theme--light\`, \`swc-theme--dark\`, or \`swc-theme--adaptive\`).
- Every \`<swc-*>\` tag has a matching \`swc-<name>.js\` import pinned to the same package version.
- Layout spacing, colors, and radii use \`var(--swc-*)\` tokens only, with zero Tailwind classes or hardcoded palette values.
- All interactive controls have accessible labels and bind events in \`<script type="module">\` rather than inline \`onclick\` attributes.
- Run \`swc api.validate <artifact.html>\` when the CLI or MCP server is available.`,
    ].join('\n\n') + '\n'
  );
}

/**
 * Generate all portable context Markdown documents keyed by filename.
 *
 * @param {{ rootDir?: string, sources?: Awaited<ReturnType<typeof loadDesignSources>> }} [options] - Generation options.
 * @returns {Promise<Record<'tokens.md' | 'icons.md' | 'patterns.md' | 'cdn.md', string>>} Map of context filenames to Markdown contents.
 */
export async function generateContextDocs(options = {}) {
  const sources =
    options.sources ??
    (await loadDesignSources({ rootDir: options.rootDir ?? DEFAULT_ROOT_DIR }));

  return {
    'tokens.md': generateTokensMd(sources),
    'icons.md': generateIconsMd(sources),
    'patterns.md': generatePatternsMd(sources),
    'cdn.md': generateCdnMd(sources),
  };
}
