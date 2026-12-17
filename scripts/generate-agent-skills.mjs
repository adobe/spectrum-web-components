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
 * Generates Agent Skills for Spectrum Web Components.
 *
 * Follows the same format used by React Aria / React Spectrum:
 *   - Discovery endpoint: .well-known/agent-skills/index.json
 *   - Each skill is a directory of loose files: SKILL.md + references/
 *   - index.json entry has { name, description, files: [...] } — no archives
 *
 * Prose for each skill is authored in dedicated source files:
 *   gen2/packages/ai/skills/swc-skill/SKILL.md
 *   gen2/packages/ai/skills/gen2-migration/SKILL.md
 *   gen2/packages/ai/skills/spectrum-wc-skill/SKILL.md
 *
 * The spectrum-wc skill's component/pattern references end with an API section
 * (Properties, Slots, Events, CSS Custom Properties, CSS Parts) rendered as
 * Markdown tables from gen2/packages/swc/dist/custom-elements.json, the
 * same manifest the live Storybook `<ApiTable />` block reads at runtime. Run
 * `yarn build` (or `yarn workspace @adobe/spectrum-wc build`) before this
 * script so that manifest exists.
 *
 * The script resolves {{TOKEN}} placeholders with generated component and
 * guide lists, then writes the skill directories under .well-known/agent-skills/
 * in the gen2 Storybook public dir.
 *
 * Usage:
 *   node scripts/generate-agent-skills.mjs
 *
 * Install (once the site is deployed):
 *   npx skills add https://spectrum-web-components.adobe.com
 */

import {
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from 'fs';
import { dirname, join, relative, resolve } from 'path';
import { fileURLToPath } from 'url';
import vm from 'vm';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const ROOT = join(__dirname, '..');

// ---------------------------------------------------------------------------
// Paths
// ---------------------------------------------------------------------------

const FIRST_GEN_PACKAGES = join(ROOT, '1st-gen/packages');
const FIRST_GEN_CONTENT = join(ROOT, '1st-gen/projects/documentation/content');
const FIRST_GEN_REF_DIR = join(FIRST_GEN_CONTENT, 'reference');
const GEN2_SWC = join(ROOT, 'gen2/packages/swc');
const GEN2_COMPONENTS = join(ROOT, 'gen2/packages/swc/components');
const GEN2_PATTERNS = join(ROOT, 'gen2/packages/swc/patterns');

/**
 * Custom Elements Manifest emitted by `cem analyze` (`yarn workspace
 * @adobe/spectrum-wc analyze`), which runs as part of that package's `build`
 * script. Not checked in; generate:skills must run after a full `yarn build`.
 */
const GEN2_CEM_PATH = join(ROOT, 'gen2/packages/swc/dist/custom-elements.json');
const SKILL_SOURCE_DIR = join(ROOT, 'gen2/packages/ai/skills');

/**
 * Storybook's staticDirs root — files here are served verbatim at the site root.
 * Skills are written under .well-known/agent-skills/ so `npx skills add <domain>` works.
 */
const OUTPUT_DIR = join(ROOT, 'gen2/packages/swc/public');

// ---------------------------------------------------------------------------
// Guide definitions
// ---------------------------------------------------------------------------

/**
 * Guides bundled into the spectrum-web-components skill.
 * sourcePath is relative to ROOT; refPath is the path inside references/.
 */
const GEN1_GUIDES = [
  {
    sourcePath: '1st-gen/projects/documentation/content/getting-started.md',
    refPath: 'guides/getting-started.md',
    title: 'Getting started',
    description:
      'Set up a new project and start using Spectrum Web Components.',
    stripFn: 'eleventy',
  },
  {
    sourcePath: '1st-gen/projects/documentation/content/what-is-a-theme.md',
    refPath: 'guides/what-is-a-theme.md',
    title: 'What is a theme?',
    description:
      'Understand sp-theme: system, color, scale, direction, and language.',
    stripFn: 'eleventy',
  },
  {
    sourcePath: '1st-gen/projects/documentation/content/using-swc-react.md',
    refPath: 'guides/using-swc-react.md',
    title: 'Using SWC with React',
    description:
      'Use @swc-react/* wrapper components to integrate sp-* elements into React apps.',
    stripFn: 'eleventy',
  },
  {
    sourcePath:
      '1st-gen/projects/documentation/content/support-and-compatibility.md',
    refPath: 'guides/support-and-compatibility.md',
    title: 'Support and compatibility',
    description:
      'Browser support, versioning policy, and SLA for Spectrum Web Components.',
    stripFn: 'eleventy',
  },
  {
    sourcePath: '1st-gen/projects/documentation/content/registry-conflicts.md',
    refPath: 'guides/registry-conflicts.md',
    title: 'Registry conflicts',
    description: 'Diagnose and resolve custom element registry conflicts.',
    stripFn: 'eleventy',
  },
  {
    sourcePath: '1st-gen/projects/documentation/content/dev-mode.md',
    refPath: 'guides/dev-mode.md',
    title: 'Dev mode',
    description:
      'Enable dev mode for additional warnings and debugging information.',
    stripFn: 'eleventy',
  },
  {
    sourcePath: '1st-gen/projects/documentation/content/deprecation.md',
    refPath: 'guides/deprecation.md',
    title: 'Deprecation',
    description: 'What is deprecated in Spectrum 1 and what to use instead.',
    stripFn: 'eleventy',
  },
  {
    sourcePath:
      '1st-gen/projects/documentation/content/migrating-to-spectrum2.md',
    refPath: 'guides/migrating-to-spectrum2.md',
    title: 'Migrating to Spectrum 2 (sp-theme bridge)',
    description:
      'Apply the spectrum-two theme to sp-* components as a visual bridge while migrating.',
    stripFn: 'eleventy',
  },
];

/**
 * Guides bundled into the migrate-swc-gen1-to-gen2 skill.
 */
const GEN2_MIGRATION_GUIDES = [
  {
    sourcePath: 'gen2/packages/swc/.storybook/resources/migrate-from-gen1.mdx',
    refPath: 'guides/migrate-from-gen1.md',
    title: 'Migrate from Gen1',
    description:
      'Complete step-by-step walkthrough: coexist sp-* and swc-*, swap themes and fonts, map --mod-* overrides to --swc-*, then decommission Gen1.',
    stripFn: 'mdx',
  },
  {
    sourcePath: 'gen2/packages/swc/.storybook/learn-about-swc/gen1-vs-gen2.mdx',
    refPath: 'guides/gen1-vs-gen2.md',
    title: 'Gen1 vs Gen2',
    description:
      'Side-by-side comparison of package names, architecture, styling, and long-term support.',
    stripFn: 'mdx',
  },
  {
    sourcePath: 'gen2/packages/swc/.storybook/learn-about-swc/get-started.mdx',
    refPath: 'guides/get-started.md',
    title: 'Get started (Gen2)',
    description:
      'Install @adobe/spectrum-wc, add the stylesheet, and use your first swc-* component.',
    stripFn: 'mdx',
  },
  {
    sourcePath:
      'gen2/packages/swc/.storybook/guides/customization/getting-started.mdx',
    refPath: 'guides/customization-getting-started.md',
    title: 'Customization: getting started',
    description:
      'Required stylesheet setup, PostCSS configuration, and application background color.',
    stripFn: 'mdx',
  },
  {
    sourcePath:
      'gen2/packages/swc/.storybook/guides/customization/theme-scales.mdx',
    refPath: 'guides/customization-theme-scales.md',
    title: 'Customization: theme and scales',
    description:
      'Apply light/dark/adaptive themes and medium/large scale via CSS classes.',
    stripFn: 'mdx',
  },
  {
    sourcePath: 'gen2/packages/swc/.storybook/guides/customization/fonts.mdx',
    refPath: 'guides/customization-fonts.md',
    title: 'Customization: fonts',
    description:
      'Load Adobe Clean Spectrum VF via Adobe Fonts (Typekit), CDN, or self-hosted setup.',
    stripFn: 'mdx',
  },
  {
    sourcePath:
      'gen2/packages/swc/.storybook/guides/customization/component-styles.mdx',
    refPath: 'guides/customization-component-styles.md',
    title: 'Customization: component styles',
    description:
      'Customise swc-* components via --swc-* CSS custom properties.',
    stripFn: 'mdx',
  },
  {
    sourcePath:
      'gen2/packages/swc/.storybook/resources/support-and-compatibility.mdx',
    refPath: 'guides/support-and-compatibility.md',
    title: 'Support and compatibility (Gen2)',
    description:
      'Browser support, versioning, and semantic versioning policy for @adobe/spectrum-wc.',
    stripFn: 'mdx',
  },
];

// ---------------------------------------------------------------------------
// Content strippers
// ---------------------------------------------------------------------------

/**
 * Strip Eleventy-specific syntax from 1st-gen Markdown content files.
 *
 * Removes:
 *   - YAML frontmatter (--- ... ---)
 *   - <iframe> elements (live demo embeds, not useful as text)
 *   - <style> blocks
 *   - <sp-link> wrapper tags, keeping inner text
 */
function stripEleventy(content) {
  return (
    content
      // Remove YAML frontmatter
      .replace(/^---[\s\S]*?---\s*\n/, '')
      // Remove <iframe> blocks
      .replace(/<iframe[\s\S]*?<\/iframe>/gi, '')
      // Remove <style> blocks
      .replace(/<style[\s\S]*?<\/style>/gi, '')
      // Unwrap <sp-link> and similar inline elements, keeping inner text
      .replace(/<sp-link[^>]*>([\s\S]*?)<\/sp-link>/gi, '$1')
      // Collapse runs of 3+ blank lines
      .replace(/\n{3,}/g, '\n\n')
      .replace(/^\n+/, '')
      .trimEnd() + '\n'
  );
}

/**
 * Strip MDX-specific syntax leaving plain Markdown.
 *
 * Removes:
 *   - import statements
 *   - <Meta .../> single-line self-closing tags
 *   - <img src={expr}> tags with JS expression sources
 *   - JSX block comments
 *   - Multi-line JSX elements whose opening tag contains a JS expression
 *     (e.g. callout divs with inline style={{...}})
 *   - JSX string/expression containers: {' '}, {'text'} etc.
 *
 * Note on the tag-stripping regexes: we use (?:\{[^}]*\}|[^}])* inside {}
 * to handle one level of brace nesting (covers {{...}} double-brace JSX
 * expressions). This avoids the greedy-match bug where [^>]* inside {} would
 * stop at the first > in an expression such as style={{ padding: 4 > 0 }}.
 *
 * Fenced ```code blocks``` are swapped for placeholders before any of the
 * above run, and restored verbatim afterward, so an example snippet's own
 * `import ...` line (or any other MDX-looking text inside a fence) survives
 * intact instead of being mistaken for real MDX syntax.
 */
export function stripMdx(content, { mdxPath = null, examples = null } = {}) {
  const codeBlocks = [];
  const withPlaceholders = content.replace(/```[\s\S]*?```/g, (match) => {
    codeBlocks.push(match);
    return `CODE_BLOCK_${codeBlocks.length - 1}`;
  });
  const storiesImports = mdxPath
    ? readMdxStoriesImports(content, mdxPath)
    : new Map();
  const rawImports = mdxPath ? readMdxRawImports(content, mdxPath) : new Map();

  const stripped =
    withPlaceholders
      // Inline `<Markdown>{name}</Markdown>` blocks whose source is a `?raw`
      // Markdown import (e.g. the changelog page), before imports are dropped.
      .replace(/<Markdown>\s*\{(\w+)\}\s*<\/Markdown>/g, (match, name) => {
        const text = rawImports.get(name);
        if (text == null) {
          return '';
        }
        codeBlocks.push(text.trim());
        return `\uE000CODE_BLOCK_${codeBlocks.length - 1}\uE000`;
      })
      // Remove import statements
      .replace(/^import\s+.*?from\s+['"][^'"]+['"]\s*;?\s*\n/gm, '')
      // Remove <Meta .../> (single-line self-closing)
      .replace(/^<Meta\s[^>]*\/>\s*\n/gm, '')
      // Remove <DocsHeader /> / <DocsFooter /> — Storybook chrome rendered
      // from the unit's stories.ts meta and a live CEM-backed API table
      // (the former is rebuilt as Markdown by buildDocsHeader, the latter
      // by buildApiSection, both from the same stories.ts / CEM sources).
      .replace(/^<DocsHeader\s*\/>\s*\n?/gm, '')
      .replace(/^<DocsFooter\s*\/>\s*\n?/gm, '')
      .replace(/^<FiveLayersDiagram\s*\/>\s*\n?/gm, '')
      // Replace Storybook-only Canvas examples with the story's rendered
      // HTML (see renderStoryExamples), or drop them when none is available.
      // [\s\S]*? spans multi-line <Canvas> whose props contain `>` (e.g. an
      // `onClick: () =>` arrow), stopping at the first self-closing `/>`.
      .replace(/<Canvas\b[\s\S]*?\/>\s*\n?/g, (match) => {
        const snippet = canvasExample(match, storiesImports, examples);
        if (!snippet) {
          return '';
        }
        codeBlocks.push('```html\n' + snippet + '\n```');
        return `\uE000CODE_BLOCK_${codeBlocks.length - 1}\uE000\n\n`;
      })
      // Remove <img> tags with a JS expression source (can't resolve at build time)
      .replace(/<img\s[^>]*\{[^}]*\}[^>]*\/?>/gi, '')
      // Remove JSX block comments
      .replace(/\{\/\*[\s\S]*?\*\/\}/g, '')
      // Convert <code>{'token'}</code> to inline code before tag stripping
      .replace(/<code>\{['"`]([^'"`]*)['"`]\}<\/code>/g, '`$1`')
      // Strip JSX string/expression containers used for spacing or inline text
      .replace(/\{['"`][^'"`]*['"`]\}/g, '')
      // Remove JSX elements whose opening tag contains a JS expression {}.
      // (?:\{[^}]*\}|[^}])* handles one level of brace nesting inside {}.
      .replace(
        /<[A-Z][A-Za-z]*\s[^>]*\{(?:\{[^}]*\}|[^}])*\}>[\s\S]*?<\/[A-Z][A-Za-z]*>\s*\n?/g,
        ''
      )
      .replace(
        /<[a-z]+\s[^>]*\{(?:\{[^}]*\}|[^}])*\}>[\s\S]*?<\/[a-z]+>\s*\n?/g,
        ''
      )
      // Collapse runs of 3+ blank lines introduced by removals
      .replace(/\n{3,}/g, '\n\n')
      .replace(/^\n+/, '')
      .trimEnd() + '\n';

  return stripped.replace(
    /CODE_BLOCK_(\d+)/g,
    (_, i) => codeBlocks[Number(i)]
  );
}

function stripContent(content, stripFn, options = {}) {
  if (stripFn === 'eleventy') {
    return stripEleventy(content);
  }
  if (stripFn === 'mdx') {
    return stripMdx(content, options);
  }
  return content;
}

// ---------------------------------------------------------------------------
// Storybook stories → static HTML examples
// ---------------------------------------------------------------------------

/**
 * Storybook `<Canvas of={Stories.X} />` blocks render live stories that a
 * Markdown reader can't see. To keep real, copyable Spectrum 2 markup in the
 * generated docs, each referenced stories.ts is bundled with esbuild (with
 * `lit`, Storybook, wc-toolkit, and element registrations swapped for small
 * string-rendering stubs), evaluated in an isolated `vm` context, and its
 * story's render output is serialized to HTML and formatted with Prettier.
 * A story that fails to load or render is skipped rather than guessed at.
 */

/** Rendered examples longer than this are skipped as too noisy for docs. */
const MAX_EXAMPLE_LINES = 80;

const RAW_HTML = Symbol('raw-html');
const NOTHING = Symbol('nothing');
const TEMPLATE_RESULT = Symbol('template-result');

const rawHtml = (text) => ({ [RAW_HTML]: String(text) });

function litHtml(strings, ...values) {
  return { [TEMPLATE_RESULT]: true, strings, values };
}

const escapeHtmlText = (text) =>
  String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

const escapeHtmlAttr = (text) =>
  String(text).replace(/&/g, '&amp;').replace(/"/g, '&quot;');

const isObjectLike = (value) =>
  value !== null && (typeof value === 'object' || typeof value === 'function');

function renderChildValue(value) {
  if (value == null || value === NOTHING || typeof value === 'boolean') {
    return '';
  }
  if (typeof value === 'string' || typeof value === 'number') {
    return escapeHtmlText(value);
  }
  if (typeof value !== 'object') {
    return '';
  }
  if (value[TEMPLATE_RESULT]) {
    return renderTemplateResult(value);
  }
  if (RAW_HTML in value) {
    return value[RAW_HTML];
  }
  if (typeof value[Symbol.iterator] === 'function') {
    return [...value].map(renderChildValue).join('');
  }
  return '';
}

function renderAttrValue(value) {
  if (value == null || value === NOTHING) {
    return null;
  }
  if (isObjectLike(value) && typeof value !== 'function') {
    if (value[TEMPLATE_RESULT] || RAW_HTML in value) {
      return renderChildValue(value);
    }
    if (typeof value[Symbol.iterator] === 'function') {
      return [...value].map((v) => renderAttrValue(v) ?? '').join('');
    }
    return null;
  }
  return typeof value === 'function' ? null : String(value);
}

/**
 * Serialize a lit `html` template result the way lit renders it: attribute
 * bindings become attributes, `?bool` bindings toggle, `.prop` / `@event` /
 * element-level directive bindings are dropped (they have no HTML form).
 */
function renderTemplateResult({ strings, values }) {
  let out = '';
  let pendingQuote = null;
  for (let i = 0; i < strings.length; i++) {
    let chunk = strings[i];
    if (pendingQuote && chunk.startsWith(pendingQuote)) {
      chunk = chunk.slice(1);
    }
    pendingQuote = null;
    out += chunk;
    if (i >= values.length) {
      break;
    }
    const value = values[i];
    const tagStart = out.lastIndexOf('<');
    const inTag =
      tagStart > out.lastIndexOf('>') && /^<[a-zA-Z]/.test(out.slice(tagStart));
    if (!inTag) {
      out += renderChildValue(value);
      continue;
    }
    const next = strings[i + 1] ?? '';
    const binding = out.match(/([.?@]?)([^\s"'<>/=]+)=(["']?)$/);
    if (binding && (!binding[3] || next.startsWith(binding[3]))) {
      const [whole, prefix, name, quote] = binding;
      out = out.slice(0, -whole.length);
      pendingQuote = quote || null;
      if (prefix === '?') {
        if (value && value !== NOTHING) {
          out += name;
        }
      } else if (!prefix) {
        const text = renderAttrValue(value);
        if (text !== null) {
          out += `${name}="${escapeHtmlAttr(text)}"`;
        }
      }
      continue;
    }
    const quotes = (out.slice(tagStart).match(/"/g) ?? []).length;
    if (quotes % 2 === 1) {
      out += escapeHtmlAttr(renderAttrValue(value) ?? '');
    }
  }
  return out;
}

/** A callable, constructible, infinitely-nested no-op used for unknown imports. */
function createAnyStub() {
  const stub = new Proxy(function () {}, {
    get(target, key) {
      if (key === Symbol.toPrimitive) {
        return () => '';
      }
      if (key === Symbol.iterator) {
        return function* () {};
      }
      if (key === 'then') {
        return undefined;
      }
      if (key === 'prototype') {
        return target.prototype;
      }
      return stub;
    },
    apply: () => stub,
    construct: () => stub,
  });
  return stub;
}

function withFallback(object, fallback) {
  return new Proxy(object, {
    get: (target, key) => (key in target ? target[key] : fallback),
  });
}

/** Add `slot="name"` to each top-level element of a named-slot arg value. */
function assignSlot(markup, slotName) {
  const text = String(markup);
  if (!/<[a-zA-Z]/.test(text)) {
    return text.trim() ? `<span slot="${slotName}">${text}</span>` : '';
  }
  const voidTags =
    /^(area|base|br|col|embed|hr|img|input|link|meta|source|track|wbr)$/i;
  let depth = 0;
  return text.replace(
    /<(\/?)([a-zA-Z][\w-]*)([^>]*?)(\/?)>/g,
    (tag, closing, name, attrs, selfClosing) => {
      if (closing) {
        depth--;
        return tag;
      }
      const result =
        depth === 0 && !/\sslot=/.test(attrs)
          ? `<${name} slot="${slotName}"${attrs}${selfClosing}>`
          : tag;
      if (!selfClosing && !voidTags.test(name)) {
        depth++;
      }
      return result;
    }
  );
}

/**
 * Stand-in for `@wc-toolkit/storybook-helpers`' `template(args)`: renders
 * `<tag>` with every attribute arg the story sets (attribute names and
 * boolean handling from the CEM) and the `*-slot` args as slotted content.
 */
function createToolkitTemplate(cem) {
  return (tagName, args = {}, slot) => {
    const decl = findCemDeclaration(cem, tagName);
    const attributes = new Map(
      (decl?.attributes ?? []).map((attr) => [attr.name, attr])
    );
    const propertyOnly = new Set(
      (decl?.members ?? [])
        .filter((m) => m.kind === 'field' && !m.attribute)
        .map((m) => m.name)
    );
    const orderedKeys = [
      ...[...attributes.keys()].filter((key) => key in args),
      ...Object.keys(args).filter((key) => !attributes.has(key)),
    ];

    let attrs = '';
    for (const key of orderedKeys) {
      const value = args[key];
      if (
        value == null ||
        value === '' ||
        value === false ||
        value === 'false' ||
        typeof value === 'function' ||
        isObjectLike(value) ||
        key.startsWith('on') ||
        key.startsWith('--') ||
        /-(slot|part|state)$/.test(key) ||
        propertyOnly.has(key)
      ) {
        continue;
      }
      const attr = attributes.get(key);
      const type = attr?.parsedType?.text ?? attr?.type?.text ?? '';
      const isBoolean = type === 'boolean' || value === true;
      attrs += isBoolean
        ? ` ${key}`
        : ` ${key}="${escapeHtmlAttr(String(value))}"`;
    }

    const slotKeys = [
      ...(decl?.slots ?? []).map((s) => `${s.name || 'default'}-slot`),
      ...Object.keys(args).filter((key) => key.endsWith('-slot')),
    ].filter((key, i, all) => all.indexOf(key) === i);
    let content = '';
    for (const key of slotKeys) {
      const value = args[key];
      if (value == null || value === '') {
        continue;
      }
      content +=
        key === 'default-slot'
          ? String(value)
          : assignSlot(value, key.slice(0, -'-slot'.length));
    }
    content += slot ? renderChildValue(slot) : '';

    return rawHtml(`<${tagName}${attrs}>${content}</${tagName}>`);
  };
}

function createStubModules(cem) {
  const anyStub = createAnyStub();
  const toolkitTemplate = createToolkitTemplate(cem);
  const noopDecorator = () => () => undefined;
  class StubElement {}

  const lit = {
    html: litHtml,
    svg: litHtml,
    mathml: litHtml,
    nothing: NOTHING,
    noChange: NOTHING,
    css: () => '',
    unsafeCSS: () => '',
    render: () => undefined,
    LitElement: StubElement,
    ReactiveElement: StubElement,
    isServer: true,
  };
  const staticHtml = {
    ...lit,
    unsafeStatic: rawHtml,
    literal: (strings, ...values) =>
      rawHtml(
        strings.reduce(
          (acc, s, i) =>
            acc +
            s +
            (i < values.length
              ? (values[i]?.[RAW_HTML] ?? String(values[i]))
              : ''),
          ''
        )
      ),
  };
  const directives = {
    ifDefined: (value) => value ?? NOTHING,
    classMap: (classes) =>
      Object.entries(classes ?? {})
        .filter(([, on]) => on)
        .map(([name]) => name)
        .join(' '),
    styleMap: (styles) =>
      Object.entries(styles ?? {})
        .filter(([, v]) => v != null && v !== '' && v !== false)
        .map(
          ([k, v]) =>
            `${k.startsWith('--') ? k : k.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}: ${v}`
        )
        .join('; '),
    unsafeHTML: (value) =>
      value == null || value === NOTHING ? NOTHING : rawHtml(value),
    unsafeSVG: (value) =>
      value == null || value === NOTHING ? NOTHING : rawHtml(value),
    repeat: (items, keyFn, template) =>
      [...(items ?? [])].map((item, i) => (template ?? keyFn)(item, i)),
    map: (items, fn) => [...(items ?? [])].map((item, i) => fn(item, i)),
    join: (items, joiner) =>
      [...(items ?? [])].flatMap((item, i) =>
        i === 0
          ? [item]
          : [typeof joiner === 'function' ? joiner(i) : joiner, item]
      ),
    when: (condition, whenTrue, whenFalse) =>
      condition ? whenTrue(condition) : whenFalse?.(condition),
    choose: (value, cases, fallback) => {
      const match = cases.find(([key]) => key === value);
      return match ? match[1]() : fallback?.();
    },
    guard: (deps, fn) => fn(),
    cache: (value) => value,
    live: (value) => value,
    keyed: (key, value) => value,
    ref: () => NOTHING,
    createRef: () => ({ value: undefined }),
  };
  const toolkit = {
    getStorybookHelpers: (tagName) => ({
      args: {},
      argTypes: {},
      events: [],
      reactArgs: {},
      reactArgTypes: {},
      logEvent: () => undefined,
      styleTemplate: () => NOTHING,
      template: (args, slot) => toolkitTemplate(tagName, args, slot),
    }),
    setStorybookHelpersConfig: () => undefined,
  };

  return (spec) => {
    if (/^lit(-html)?\/static/.test(spec)) {
      return withFallback(staticHtml, anyStub);
    }
    if (/^(lit|lit-html|@lit\/[^/]+)(\/.*)?\/directives?\//.test(spec)) {
      return withFallback(directives, anyStub);
    }
    if (/^(lit|@lit\/reactive-element)(\/.*)?\/decorators/.test(spec)) {
      return new Proxy({}, { get: () => noopDecorator });
    }
    if (/^(lit|lit-html|lit-element)(\/index\.js)?$/.test(spec)) {
      return withFallback(lit, anyStub);
    }
    if (spec.startsWith('@wc-toolkit/storybook-helpers')) {
      return withFallback(toolkit, anyStub);
    }
    return anyStub;
  };
}

/** Imports that are swapped for stubs instead of being bundled. */
const STUBBED_IMPORT =
  /^(lit|lit-html|lit-element|@lit\/|@lit-labs\/|storybook\/|@storybook\/|@wc-toolkit\/|@adobe\/spectrum-wc-icons(\/|$)|@adobe\/spectrum-wc(\/|$))|(^|\/)swc-[\w-]+\.js$|\.(css|png|jpe?g|gif|svg|webp|avif|woff2?)$|\?(raw|url|inline)$/;

/**
 * The named (value) bindings `importer` pulls from `spec`, so a stub module
 * can export exactly those names.
 */
function importedBindings(importerSource, spec) {
  const escaped = spec.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = new RegExp(
    `(?:import|export)\\s+(type\\s+)?([^;'"]*?)\\s*from\\s*['"]${escaped}['"]`,
    'g'
  );
  const names = new Set();
  for (const [, typeOnly, clause] of importerSource.matchAll(pattern)) {
    if (typeOnly) {
      continue;
    }
    const braces = clause.match(/\{([^}]*)\}/);
    for (const part of braces ? braces[1].split(',') : []) {
      const name = part
        .trim()
        .split(/\s+as\s+/)[0]
        .trim();
      if (name && !name.startsWith('type ') && name !== 'default') {
        names.add(name);
      }
    }
  }
  return [...names].filter((name) => /^[A-Za-z_$][\w$]*$/.test(name)).sort();
}

const storyStubPlugin = {
  name: 'swc-story-stubs',
  setup(build) {
    build.onResolve({ filter: STUBBED_IMPORT }, (args) => {
      if (args.namespace === 'story-stub') {
        return undefined;
      }
      let names = [];
      try {
        names = importedBindings(
          readFileSync(args.importer, 'utf8'),
          args.path
        );
      } catch {
        // Unreadable importer: the stub still provides a default export.
      }
      return {
        path: `${args.path}|${names.join(',')}`,
        namespace: 'story-stub',
      };
    });
    build.onLoad({ filter: /.*/, namespace: 'story-stub' }, (args) => {
      const [spec, list] = args.path.split('|');
      const names = list ? list.split(',') : [];
      return {
        contents: [
          `const stub = globalThis.__storyStub(${JSON.stringify(spec)});`,
          'export default stub;',
          ...names.map((name) => `export const ${name} = stub.${name};`),
        ].join('\n'),
        loader: 'js',
      };
    });
  },
};

function createStorySandbox(cem) {
  const anyStub = createAnyStub();
  class Stub {}
  class StubObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  const context = vm.createContext({
    console: { log() {}, warn() {}, error() {}, info() {}, debug() {} },
    __storyStub: createStubModules(cem),
    setTimeout: () => 0,
    clearTimeout: () => undefined,
    setInterval: () => 0,
    clearInterval: () => undefined,
    queueMicrotask: () => undefined,
    requestAnimationFrame: () => 0,
    cancelAnimationFrame: () => undefined,
    document: anyStub,
    navigator: { userAgent: 'node', language: 'en-US', languages: ['en-US'] },
    location: { href: 'http://localhost/', search: '', hash: '' },
    customElements: {
      define: () => undefined,
      get: () => undefined,
      whenDefined: () => Promise.resolve(),
    },
    matchMedia: () => ({
      matches: false,
      addEventListener() {},
      removeEventListener() {},
    }),
    HTMLElement: Stub,
    Element: Stub,
    Node: Stub,
    Text: Stub,
    Event: Stub,
    CustomEvent: Stub,
    CSSStyleSheet: class {
      replaceSync() {}
    },
    MutationObserver: StubObserver,
    ResizeObserver: StubObserver,
    IntersectionObserver: StubObserver,
    URL,
    URLSearchParams,
  });
  vm.runInContext(
    'globalThis.window = globalThis; globalThis.self = globalThis;',
    context
  );
  return context;
}

function evaluateStoryModule(code, context) {
  const module = { exports: {} };
  vm.runInContext(`(function (module, exports) {\n${code}\n})`, context, {
    timeout: 5000,
  })(module, module.exports);
  return module.exports;
}

function renderStoryHtml(storyModule, exportName, toolkitTemplate) {
  const meta = storyModule.default ?? {};
  const story = storyModule[exportName];
  if (!story) {
    return null;
  }
  const isFunction = typeof story === 'function';
  const args = { ...(meta.args ?? {}), ...(story.args ?? {}) };
  const render = isFunction
    ? story
    : (story.render ??
      meta.render ??
      (meta.component
        ? (storyArgs) => toolkitTemplate(meta.component, storyArgs)
        : null));
  if (!render) {
    return null;
  }
  const context = {
    args,
    argTypes: {},
    globals: {},
    parameters: { ...(meta.parameters ?? {}), ...(story.parameters ?? {}) },
    name: exportName,
    title: meta.title,
    viewMode: 'docs',
    loaded: {},
  };
  return renderChildValue(render(args, context));
}

async function formatExampleHtml(markup, prettier) {
  const cleaned = markup
    .replace(/<!--\?lit\$[\s\S]*?-->/g, '')
    .replace(/\s(style|class)=""/g, '')
    .trim();
  if (!/<[a-z]+-[\w-]*|<[a-z]+[\s>]/i.test(cleaned)) {
    return null;
  }
  let formatted;
  try {
    formatted = await prettier.format(cleaned, {
      parser: 'html',
      printWidth: 80,
      htmlWhitespaceSensitivity: 'ignore',
    });
  } catch {
    return null;
  }
  formatted = formatted.trim();
  if (!formatted || formatted.split('\n').length > MAX_EXAMPLE_LINES) {
    return null;
  }
  return formatted;
}

export const storyExampleKey = (storiesPath, exportName) =>
  `${storiesPath}#${exportName}`;

/**
 * Render static HTML for a set of `{ storiesPath, exportName }` story refs.
 * Returns a Map keyed by `storyExampleKey` with formatted HTML; refs whose
 * story can't be bundled, evaluated, or rendered are absent from the map.
 */
export async function renderStoryExamples(refs, cem) {
  const examples = new Map();
  if (!cem || refs.length === 0) {
    return examples;
  }
  let esbuild;
  let prettier;
  try {
    esbuild = await import('esbuild');
    prettier = await import('prettier');
  } catch (err) {
    console.warn(`  ⚠ story examples skipped (${err.message})`);
    return examples;
  }

  const byFile = new Map();
  for (const { storiesPath, exportName } of refs) {
    if (!byFile.has(storiesPath)) {
      byFile.set(storiesPath, new Set());
    }
    byFile.get(storiesPath).add(exportName);
  }

  const toolkitTemplate = createToolkitTemplate(cem);
  await Promise.all(
    [...byFile].map(async ([storiesPath, exportNames]) => {
      if (!existsSync(storiesPath)) {
        return;
      }
      let storyModule;
      try {
        const result = await esbuild.build({
          entryPoints: [storiesPath],
          bundle: true,
          write: false,
          format: 'cjs',
          platform: 'browser',
          target: 'es2022',
          logLevel: 'silent',
          plugins: [storyStubPlugin],
        });
        storyModule = evaluateStoryModule(
          result.outputFiles[0].text,
          createStorySandbox(cem)
        );
      } catch {
        return;
      }
      for (const exportName of exportNames) {
        try {
          const markup = renderStoryHtml(
            storyModule,
            exportName,
            toolkitTemplate
          );
          const formatted = markup
            ? await formatExampleHtml(markup, prettier)
            : null;
          if (formatted) {
            examples.set(storyExampleKey(storiesPath, exportName), formatted);
          }
        } catch {
          // A story that throws while rendering just gets no example.
        }
      }
    })
  );
  return examples;
}

/**
 * Map each `import * as NS from './stories/x.stories'` in an MDX file to the
 * absolute stories.ts path, so `<Canvas of={NS.Story} />` can be resolved.
 */
export function readMdxStoriesImports(content, mdxPath) {
  const imports = new Map();
  for (const [, namespace, spec] of content.matchAll(
    /^import\s+\*\s+as\s+(\w+)\s+from\s+['"]([^'"]+\.stories(?:\.ts)?)['"]/gm
  )) {
    imports.set(
      namespace,
      resolve(dirname(mdxPath), spec.endsWith('.ts') ? spec : `${spec}.ts`)
    );
  }
  return imports;
}

/** Map `import name from './file.md?raw'` bindings to the file's text. */
function readMdxRawImports(content, mdxPath) {
  const imports = new Map();
  for (const [, name, spec] of content.matchAll(
    /^import\s+(\w+)\s+from\s+['"]([^'"]+\.md)\?raw['"]/gm
  )) {
    const path = resolve(dirname(mdxPath), spec);
    if (existsSync(path)) {
      imports.set(name, readFileSync(path, 'utf8'));
    }
  }
  return imports;
}

function canvasStoryRef(canvasTag, storiesImports) {
  const match = canvasTag.match(/\bof=\{\s*(\w+)\.(\w+)\s*\}/);
  const storiesPath = match && storiesImports.get(match[1]);
  return storiesPath ? { storiesPath, exportName: match[2] } : null;
}

function canvasExample(canvasTag, storiesImports, examples) {
  const ref = examples && canvasStoryRef(canvasTag, storiesImports);
  return ref
    ? (examples.get(storyExampleKey(ref.storiesPath, ref.exportName)) ?? null)
    : null;
}

/** Every `<Canvas of={NS.Story} />` story ref in an MDX file. */
export function collectCanvasRefs(mdxPath) {
  const content = readFileSync(mdxPath, 'utf8');
  const imports = readMdxStoriesImports(content, mdxPath);
  return [...content.matchAll(/<Canvas\b[\s\S]*?\/>/g)]
    .map(([tag]) => canvasStoryRef(tag, imports))
    .filter(Boolean);
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Collect all file paths under a directory, relative to that directory.
 * Returns paths with forward slashes, SKILL.md first.
 */
function collectFiles(dir, base = dir) {
  const entries = readdirSync(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectFiles(full, base));
    } else {
      files.push(relative(base, full).replace(/\\/g, '/'));
    }
  }
  // SKILL.md always first
  files.sort((a, b) => {
    if (a === 'SKILL.md') {
      return -1;
    }
    if (b === 'SKILL.md') {
      return 1;
    }
    return a.localeCompare(b);
  });
  return files;
}

/**
 * Extract the first sentence of the Overview section from a 1st-gen README
 * for use as an inline description in the component list.
 */
function readmeDescription(packageDir) {
  const readmePath = join(FIRST_GEN_PACKAGES, packageDir, 'README.md');
  if (!existsSync(readmePath)) {
    return '';
  }
  const content = readFileSync(readmePath, 'utf8');
  const match = content.match(/## Overview\s*\n\s*\n([^#]+)/);
  if (!match) {
    return '';
  }
  const raw = match[1]
    .replace(/```[\s\S]*?```/g, '')
    .replace(/`([^`]*)`/g, '$1')
    .replace(/<\/[^>]+>/g, '')
    .replace(/<([a-z][a-z0-9-]*)(?:\s[^>]*)?\s*\/?>/gi, '$1 ')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
  return raw.match(/^(.*?[.!?])(?:\s|$).*/s)?.[1]?.trim() ?? raw.slice(0, 120);
}

/**
 * Read the pre-generated CEM-based per-component reference for a 1st-gen tag.
 * Falls back to a minimal reference built from the component's README when the
 * pre-generated file is absent (e.g. when docs:analyze hasn't run yet).
 */
function readGen1Reference(tagName, packageDir) {
  const pregenPath = join(FIRST_GEN_REF_DIR, `${tagName}.md`);
  if (existsSync(pregenPath)) {
    return readFileSync(pregenPath, 'utf8');
  }

  const readmePath = join(FIRST_GEN_PACKAGES, packageDir, 'README.md');
  if (!existsSync(readmePath)) {
    return null;
  }

  const readme = readFileSync(readmePath, 'utf8');
  return (
    [
      `# ${tagName}`,
      '',
      `**Package**: \`@spectrum-web-components/${packageDir}\``,
      '',
      '```js',
      `import '@spectrum-web-components/${packageDir}/${tagName}.js';`,
      '```',
      '',
      '---',
      '',
      readme.trim(),
    ].join('\n') + '\n'
  );
}

/**
 * List all 1st-gen packages that have a README.
 * Returns [{ packageDir, tagName }] sorted by tagName.
 */
function listGen1Components() {
  const components = [];
  for (const dir of readdirSync(FIRST_GEN_PACKAGES)) {
    const readmePath = join(FIRST_GEN_PACKAGES, dir, 'README.md');
    if (!existsSync(readmePath)) {
      continue;
    }

    let tagName = `sp-${dir}`;
    const pkgJsonPath = join(FIRST_GEN_PACKAGES, dir, 'package.json');
    if (existsSync(pkgJsonPath)) {
      try {
        const pkg = JSON.parse(readFileSync(pkgJsonPath, 'utf8'));
        const inferred = pkg.name?.replace('@spectrum-web-components/', 'sp-');
        if (inferred?.startsWith('sp-')) {
          tagName = inferred;
        }
      } catch {
        // ignore
      }
    }
    components.push({ packageDir: dir, tagName });
  }
  return components.sort((a, b) => a.tagName.localeCompare(b.tagName));
}

/**
 * List all gen2 components that have a migration-guide.mdx.
 * Returns [{ componentDir, guidePath }] sorted by componentDir.
 */
function listMigrationComponents() {
  return readdirSync(GEN2_COMPONENTS)
    .map((dir) => ({
      componentDir: dir,
      guidePath: join(GEN2_COMPONENTS, dir, 'migration-guide.mdx'),
    }))
    .filter((c) => existsSync(c.guidePath))
    .sort((a, b) => a.componentDir.localeCompare(b.componentDir));
}

/**
 * List all gen2 units (components or patterns) in `dir` that have a public
 * `<name>.mdx` doc page, tagged `swc-<name>`. The doc's own filename is the
 * source of truth for `<name>` (and its sibling `stories/<name>.stories.ts`):
 * most units name the folder after the doc, but some don't (e.g.
 * `patterns/ai-toolkit/suggestion/suggestion-group.mdx`). Prefer `<dir>.mdx`
 * when present, else fall back to the dir's single public doc. `migration-guide.mdx`
 * and `*.internal.mdx` are never the unit reference. Returns
 * [{ dir, mdxPath, tagName }] sorted by name.
 */
function listGen2Units(dir) {
  return readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => {
      const files = readdirSync(join(dir, entry.name));
      const mdxFile =
        (files.includes(`${entry.name}.mdx`) && `${entry.name}.mdx`) ||
        files
          .filter(
            (f) =>
              f.endsWith('.mdx') &&
              !f.endsWith('.internal.mdx') &&
              f !== 'migration-guide.mdx'
          )
          .sort()[0];
      if (!mdxFile) {
        return null;
      }
      const name = mdxFile.slice(0, -'.mdx'.length);
      const unit = {
        dir: name,
        mdxPath: join(dir, entry.name, mdxFile),
        tagName: `swc-${name}`,
      };
      // The stories meta `component` is the real tag when it differs from the
      // doc name (e.g. ui-icons.mdx documents `swc-ui-icon`).
      const component = readStoriesMeta(unit)?.component;
      if (component?.startsWith('swc-')) {
        unit.tagName = component;
      }
      return unit;
    })
    .filter(Boolean)
    .sort((a, b) => a.dir.localeCompare(b.dir));
}

/**
 * Patterns nest one level deeper than components: patterns/<group>/<unit>/<unit>.mdx.
 * `group` is kept alongside the unit (rather than folded into `dir`, which stays
 * the leaf name used to resolve stories.ts paths) so two groups can each contain
 * a same-named unit without one's generated reference overwriting the other's;
 * see `unitSlug`.
 */
function listGen2Patterns() {
  const units = [];
  for (const group of readdirSync(GEN2_PATTERNS, {
    withFileTypes: true,
  })) {
    if (!group.isDirectory()) {
      continue;
    }
    for (const unit of listGen2Units(join(GEN2_PATTERNS, group.name))) {
      units.push({ ...unit, group: group.name });
    }
  }
  return units.sort((a, b) => unitSlug(a).localeCompare(unitSlug(b)));
}

/**
 * Group-root pattern docs (e.g. `patterns/ai-toolkit/pattern-overview.mdx`): a
 * `<Meta>`-titled Storybook page with cross-component composition/anatomy
 * guidance, living beside the unit dirs rather than inside one. No custom
 * element tag, so no API table. Returns pseudo-units { dir, mdxPath, group }.
 */
function listGen2PatternOverviews() {
  const overviews = [];
  for (const group of readdirSync(GEN2_PATTERNS, { withFileTypes: true })) {
    if (!group.isDirectory()) {
      continue;
    }
    const groupDir = join(GEN2_PATTERNS, group.name);
    for (const file of readdirSync(groupDir)) {
      if (file.endsWith('.mdx') && !file.endsWith('.internal.mdx')) {
        overviews.push({
          dir: file.slice(0, -'.mdx'.length),
          mdxPath: join(groupDir, file),
          group: group.name,
        });
      }
    }
  }
  return overviews.sort((a, b) => unitSlug(a).localeCompare(unitSlug(b)));
}

/**
 * The path/filename segment for a unit's generated reference: namespaced under
 * its pattern group when it has one, otherwise just the leaf dir name.
 */
function unitSlug(unit) {
  return unit.group ? `${unit.group}/${unit.dir}` : unit.dir;
}

// ---------------------------------------------------------------------------
// Custom Elements Manifest → Markdown API tables
// ---------------------------------------------------------------------------

function loadCem() {
  if (!existsSync(GEN2_CEM_PATH)) {
    return null;
  }
  try {
    return JSON.parse(readFileSync(GEN2_CEM_PATH, 'utf8'));
  } catch {
    return null;
  }
}

/**
 * Find a tag's custom element declaration. The manifest also lists core base
 * classes (module paths under `../core/`) that share the tag name; prefer the
 * concrete `@adobe/spectrum-wc` declaration, which is what consumers register.
 */
export function findCemDeclaration(cem, tagName) {
  let fallback = null;
  for (const mod of cem.modules ?? []) {
    for (const decl of mod.declarations ?? []) {
      if (decl.customElement && decl.tagName === tagName) {
        if (!mod.path?.startsWith('../')) {
          return decl;
        }
        fallback ??= decl;
      }
    }
  }
  return fallback;
}

function escapeCell(value) {
  return String(value ?? '')
    .replace(/\|/g, '\\|')
    .replace(/\s*\n+\s*/g, ' ')
    .trim();
}

function mdTable(headers, rows) {
  if (rows.length === 0) {
    return null;
  }
  return [
    `| ${headers.join(' | ')} |`,
    `| ${headers.map(() => '---').join(' | ')} |`,
    ...rows.map((row) => `| ${row.map(escapeCell).join(' | ')} |`),
  ].join('\n');
}

const code = (text) => (text ? `\`${text}\`` : '');

/**
 * CEM analyzer output can include entries with no `name` (artifacts such as an
 * un-parseable `@fires`) and repeated entries for the same name. Drop nameless
 * entries (unless `keepNameless`, for the default slot) and dedupe by name —
 * first occurrence wins, but a later duplicate's non-empty description fills a
 * missing one — so API tables carry no blank or duplicate rows.
 */
function dedupeCemEntries(entries, { keepNameless = false } = {}) {
  const byName = new Map();
  for (const entry of entries ?? []) {
    const name = typeof entry?.name === 'string' ? entry.name.trim() : '';
    if (!name && !keepNameless) {
      continue;
    }
    const existing = byName.get(name);
    if (!existing) {
      byName.set(name, entry);
    } else if (!existing.description && entry.description) {
      byName.set(name, entry);
    }
  }
  return [...byName.values()];
}

/**
 * Build the Properties/Slots/Events/CSS Custom Properties/CSS Parts tables
 * for a single custom element tag, mirroring the categories rendered by the
 * live `<ApiTable />` Storybook block. Returns null if the tag isn't a
 * declared custom element in the manifest, or has no documentable members.
 */
function buildApiTables(tagName, cem, headingLevel) {
  const component = findCemDeclaration(cem, tagName);
  if (!component) {
    return null;
  }

  const attrByField = new Map(
    (component.attributes ?? [])
      .filter((attr) => attr.fieldName)
      .map((attr) => [attr.fieldName, attr])
  );

  const props = dedupeCemEntries(
    (component.members ?? []).filter(
      (m) =>
        m.kind === 'field' &&
        m.privacy !== 'private' &&
        m.privacy !== 'protected' &&
        !m.static
    )
  );

  const sections = [
    [
      'Properties',
      mdTable(
        ['Property', 'Attribute', 'Type', 'Default', 'Description'],
        props.map((prop) => {
          const attr = attrByField.get(prop.name);
          return [
            code(prop.name),
            attr ? code(attr.name) + (prop.reflects ? ' (reflects)' : '') : '-',
            code(prop.parsedType?.text ?? prop.type?.text),
            prop.default != null ? code(prop.default) : '-',
            prop.description,
          ];
        })
      ),
    ],
    [
      'Slots',
      mdTable(
        ['Name', 'Description'],
        dedupeCemEntries(component.slots, { keepNameless: true }).map(
          (slot) => [code(slot.name || '(default)'), slot.description]
        )
      ),
    ],
    [
      'Events',
      mdTable(
        ['Name', 'Description'],
        dedupeCemEntries(component.events).map((event) => [
          code(event.name),
          event.description,
        ])
      ),
    ],
    [
      'CSS custom properties',
      mdTable(
        ['Name', 'Default', 'Description'],
        dedupeCemEntries(component.cssProperties).map((prop) => [
          code(prop.name),
          prop.default != null ? code(prop.default) : '-',
          prop.description,
        ])
      ),
    ],
    [
      'CSS parts',
      mdTable(
        ['Name', 'Description'],
        dedupeCemEntries(component.cssParts).map((part) => [
          code(part.name),
          part.description,
        ])
      ),
    ],
  ].filter(([, table]) => table);

  if (sections.length === 0) {
    return null;
  }

  return sections
    .map(([title, table]) => `${headingLevel} ${title}\n\n${table}`)
    .join('\n\n');
}

/**
 * Multi-element units (e.g. accordion, tabs) declare sibling element tags via
 * `parameters.additionalApiTables` in their stories.ts meta, so DocsFooter
 * renders one API table per tag instead of just the unit's own tag. Extract
 * that array with a regex rather than a full TS parse — the value is always
 * a static string-literal array.
 */
const storiesSourceCache = new Map();

function readStoriesSource(storiesPath) {
  if (!existsSync(storiesPath)) {
    return null;
  }
  if (!storiesSourceCache.has(storiesPath)) {
    storiesSourceCache.set(storiesPath, readFileSync(storiesPath, 'utf8'));
  }
  return storiesSourceCache.get(storiesPath);
}

function readAdditionalApiTags(unit) {
  const storiesPath = join(
    dirname(unit.mdxPath),
    'stories',
    `${unit.dir}.stories.ts`
  );
  const source = readStoriesSource(storiesPath);
  if (source === null) {
    return [];
  }
  const match = source.match(/additionalApiTables:\s*\[([^\]]*)\]/);
  if (!match) {
    return [];
  }
  return [...match[1].matchAll(/['"`]([^'"`]+)['"`]/g)].map((m) => m[1]);
}

/**
 * Build a Markdown `## API` section for a unit, covering its own tag plus any
 * `additionalApiTables` siblings declared in its stories.ts (see
 * `readAdditionalApiTags`). Returns null when the CEM is unavailable or the
 * tag isn't a declared custom element (e.g. controllers, which hand-author
 * their own API section).
 */
function buildApiSection(unit, cem) {
  if (!cem) {
    return null;
  }
  const additionalTags = readAdditionalApiTags(unit);
  const isMultiElement = additionalTags.length > 0;
  const headingLevel = isMultiElement ? '####' : '###';

  const blocks = [unit.tagName, ...additionalTags]
    .map((tag) => {
      const tables = buildApiTables(tag, cem, headingLevel);
      if (!tables) {
        return null;
      }
      return isMultiElement ? `### ${tag}\n\n${tables}` : tables;
    })
    .filter(Boolean);

  if (blocks.length === 0) {
    return null;
  }

  return '## API\n\n' + blocks.join('\n\n');
}

/**
 * Read the fields off a unit's stories.ts meta object that `<DocsHeader />`
 * renders: `title`, `parameters.docs.subtitle`, `parameters.docs.packagePath`,
 * `tags`, and the meta-level JSDoc description (the block comment immediately
 * above `const meta`). Extracted with regexes rather than a full TS parse,
 * scoped to the text between `const meta` and the first `export const` so
 * story-level `tags`/`title`-like text further down the file can't match.
 */
function readStoriesMeta(unit) {
  return readStoriesMetaFile(
    join(dirname(unit.mdxPath), 'stories', `${unit.dir}.stories.ts`)
  );
}

export function readStoriesMetaFile(storiesPath) {
  const source = readStoriesSource(storiesPath);
  if (source === null) {
    return null;
  }

  // Match the meta declaration in either form — `const meta` or `export const
  // meta` — and start at the keyword so the JSDoc slice below ends at the
  // comment's `*/` rather than a dangling `export ` (which dropped the
  // description for the `export const meta` form).
  const metaDecl = source.match(/(?:export\s+)?const meta\b/);
  if (!metaDecl) {
    return null;
  }
  const metaStart = metaDecl.index;
  const nextExport = source.slice(metaStart).match(/\nexport const /);
  const metaBlock = nextExport
    ? source.slice(metaStart, metaStart + nextExport.index)
    : source.slice(metaStart);

  const titleMatch = metaBlock.match(/title:\s*['"`]([^'"`]+)['"`]/);
  const componentMatch = metaBlock.match(/component:\s*['"`]([^'"`]+)['"`]/);
  const subtitleMatch = metaBlock.match(/subtitle:\s*['"`]([^'"`]*)['"`]/);
  const packagePathMatch = metaBlock.match(
    /packagePath:\s*['"`]([^'"`]*)['"`]/
  );
  const tagsMatch = metaBlock.match(/tags:\s*\[([^\]]*)\]/);
  const tags = tagsMatch
    ? [...tagsMatch[1].matchAll(/['"`]([^'"`]+)['"`]/g)].map((m) => m[1])
    : [];

  // Meta-level JSDoc: the block comment immediately preceding `const meta`,
  // guarded against matching an earlier comment (e.g. the copyright header)
  // by disallowing `*/` inside the captured content.
  const jsdocMatch = source
    .slice(0, metaStart)
    .match(/\/\*\*((?:(?!\*\/)[\s\S])*)\*\/\s*$/);
  const description = jsdocMatch
    ? jsdocMatch[1]
        .split('\n')
        .map((line) => line.replace(/^\s*\*\s?/, ''))
        .join('\n')
        .trim()
    : null;

  return {
    title: titleMatch ? titleMatch[1] : null,
    component: componentMatch ? componentMatch[1] : null,
    subtitle: subtitleMatch ? subtitleMatch[1].trim() : null,
    packagePath: packagePathMatch ? packagePathMatch[1] : null,
    tags,
    description,
  };
}

const toPascalCase = (kebab) =>
  kebab
    .split('-')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join('');

/**
 * Rebuild the `## Getting started` block that `<GettingStarted />` renders,
 * mirroring its utility and migrated branches from
 * .storybook/blocks/GettingStarted.tsx. Controllers are internal (not a public
 * surface), so their branch is intentionally omitted.
 */
function buildGettingStarted(unit, meta) {
  if (meta.tags.includes('utility')) {
    return null;
  }

  const packageName = unit.dir;

  if (meta.tags.includes('migrated')) {
    const tagName = unit.tagName ?? `swc-${packageName}`;
    const baseClassName = toPascalCase(tagName.replace(/^swc-/, ''));
    // Default to the unit's real folder (e.g. `patterns/ai-toolkit/suggestion`
    // for swc-suggestion-group), not `components/<name>`, which doesn't exist
    // for patterns.
    const resolvedPackagePath =
      meta.packagePath ||
      relative(GEN2_SWC, dirname(unit.mdxPath)).replace(/\\/g, '/');
    // Units without a registering `<tag>.ts` (e.g. the CSS-only forms
    // pattern) have no side-effect import to document.
    if (!existsSync(join(GEN2_SWC, resolvedPackagePath, `${tagName}.ts`))) {
      return null;
    }

    return `## Getting started

Add the package to your project:

\`\`\`zsh
yarn add @adobe/spectrum-wc
\`\`\`

Import the side effectful registration of \`<${tagName}>\` via:

\`\`\`typescript
import '@adobe/spectrum-wc/${resolvedPackagePath}/${tagName}.js';
\`\`\`

To reference the \`${baseClassName}\` type, import it as a type-only import:

\`\`\`typescript
import type { ${baseClassName} } from '@adobe/spectrum-wc/${resolvedPackagePath}.js';
\`\`\`

> The class is exposed primarily for type purposes. Extending it is possible, but the internal shape is not part of the public API — if you choose to subclass, you do so at your own risk and may need to adjust your code between releases.
`;
  }

  return null;
}

/**
 * Rebuild the top-of-page Markdown that `<DocsHeader />` renders: title,
 * subtitle, description, and getting-started instructions. `<StatusBadge />`
 * and `<OverviewStory />` are visual-only (a badge, a live canvas) with no
 * textual equivalent, so they're skipped. Returns null when the unit's
 * stories.ts meta can't be read (readStoriesMeta already warned).
 */
function buildDocsHeader(unit, meta) {
  if (!meta) {
    return null;
  }

  const title = meta.title?.split('/').pop() ?? unit.dir;
  const blocks = [`# ${title}`];
  // The JSDoc description usually opens with the subtitle sentence; emitting
  // both would repeat the lead sentence.
  const flatten = (text) => text.replace(/\s+/g, ' ').trim();
  if (
    meta.subtitle &&
    !(
      meta.description &&
      flatten(meta.description).startsWith(flatten(meta.subtitle))
    )
  ) {
    blocks.push(meta.subtitle);
  }
  if (meta.description) {
    blocks.push(meta.description);
  }
  const gettingStarted = buildGettingStarted(unit, meta);
  if (gettingStarted) {
    blocks.push(gettingStarted);
  }

  return blocks.join('\n\n');
}

// ---------------------------------------------------------------------------
// Token resolution
// ---------------------------------------------------------------------------

function resolveTokens(template, tokens) {
  let result = template;
  for (const [token, value] of Object.entries(tokens)) {
    result = result.replaceAll(`{{${token}}}`, value);
  }
  return result;
}

function buildGuideList(guides) {
  return guides
    .map(
      (g) =>
        `- [${g.title}](references/${g.refPath})` +
        (g.description ? `: ${g.description}` : '')
    )
    .join('\n');
}

function buildComponentList(components) {
  return components
    .map((c) => {
      const desc = readmeDescription(c.packageDir);
      return (
        `- [${c.tagName}](references/components/${c.tagName}.md)` +
        (desc ? `: ${desc}` : '')
      );
    })
    .join('\n');
}

function buildMigrationComponentList(components) {
  return components
    .map(
      (c) => `- [${c.componentDir}](references/components/${c.componentDir}.md)`
    )
    .join('\n');
}

function buildGen2UnitList(units, subdir) {
  return units
    .map(
      (u) => `- [${u.tagName ?? u.dir}](references/${subdir}/${unitSlug(u)}.md)`
    )
    .join('\n');
}

// ---------------------------------------------------------------------------
// Skill builders
// ---------------------------------------------------------------------------

function buildSwcSkill(skillDir) {
  const refsDir = join(skillDir, 'references');
  mkdirSync(join(refsDir, 'guides'), { recursive: true });
  mkdirSync(join(refsDir, 'components'), { recursive: true });

  const components = listGen1Components();

  const sourceMd = readFileSync(
    join(SKILL_SOURCE_DIR, 'swc-skill', 'SKILL.md'),
    'utf8'
  );
  writeFileSync(
    join(skillDir, 'SKILL.md'),
    resolveTokens(sourceMd, {
      GUIDE_LIST: buildGuideList(GEN1_GUIDES),
      COMPONENT_NAMES: components.map((c) => `\`${c.tagName}\``).join(', '),
      COMPONENT_LIST: buildComponentList(components),
    })
  );

  let guideCount = 0;
  for (const guide of GEN1_GUIDES) {
    const src = join(ROOT, guide.sourcePath);
    if (!existsSync(src)) {
      console.warn(`  ⚠ guide not found: ${guide.sourcePath}`);
      continue;
    }
    writeFileSync(
      join(refsDir, guide.refPath),
      stripContent(readFileSync(src, 'utf8'), guide.stripFn)
    );
    guideCount++;
  }

  let componentCount = 0;
  for (const comp of components) {
    const content = readGen1Reference(comp.tagName, comp.packageDir);
    if (content) {
      writeFileSync(join(refsDir, 'components', `${comp.tagName}.md`), content);
      componentCount++;
    }
  }

  console.log(
    `  spectrum-web-components: ${guideCount} guides + ${componentCount} component references`
  );
}

function buildMigrationSkill(skillDir, { examples } = {}) {
  const refsDir = join(skillDir, 'references');
  mkdirSync(join(refsDir, 'guides'), { recursive: true });
  mkdirSync(join(refsDir, 'components'), { recursive: true });

  const components = listMigrationComponents();

  const sourceMd = readFileSync(
    join(SKILL_SOURCE_DIR, 'gen2-migration', 'SKILL.md'),
    'utf8'
  );
  writeFileSync(
    join(skillDir, 'SKILL.md'),
    resolveTokens(sourceMd, {
      MIGRATION_GUIDE_LIST: buildGuideList(GEN2_MIGRATION_GUIDES),
      MIGRATION_COMPONENT_NAMES: components
        .map((c) => `\`${c.componentDir}\``)
        .join(', '),
      MIGRATION_COMPONENT_LIST: buildMigrationComponentList(components),
    })
  );

  let guideCount = 0;
  for (const guide of GEN2_MIGRATION_GUIDES) {
    const src = join(ROOT, guide.sourcePath);
    if (!existsSync(src)) {
      console.warn(`  ⚠ guide not found: ${guide.sourcePath}`);
      continue;
    }
    writeFileSync(
      join(refsDir, guide.refPath),
      stripContent(readFileSync(src, 'utf8'), guide.stripFn, {
        mdxPath: src,
        examples,
      })
    );
    guideCount++;
  }

  for (const comp of components) {
    writeFileSync(
      join(refsDir, 'components', `${comp.componentDir}.md`),
      stripMdx(readFileSync(comp.guidePath, 'utf8'), {
        mdxPath: comp.guidePath,
        examples,
      })
    );
  }

  console.log(
    `  migrate-swc-gen1-to-gen2: ${guideCount} guides + ${components.length} migration guides`
  );
}

const DOCS_SITE = 'https://spectrum-web-components.adobe.com';

/**
 * Storybook derives a docs-page id from a meta `title` by lowercasing and
 * replacing runs of non-alphanumerics with `-` (e.g. 'Components/Action button'
 * → 'components-action-button'); the docs page id appends '--docs'.
 */
export function storybookDocSlug(title) {
  return (
    title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') + '--docs'
  );
}

/**
 * Rewrite Storybook doc links (`/docs/<id>`, `?path=/docs/<id>`,
 * `../?path=/docs/<id>`, with an optional `#anchor`) that break once the skill
 * is read as loose Markdown. Targets that resolve to a generated unit doc
 * become a relative `.md` link; the rest become absolute links to the live docs
 * site. `selfRef` and the `slugToRef` values are paths relative to `references/`.
 */
function rewriteDocLinks(content, selfRef, slugToRef) {
  return content.replace(/(\]\()([^)\s]+)(\))/g, (whole, open, href, close) => {
    const m = href.match(/\/docs\/([a-z0-9-]+)(#[^)]*)?$/i);
    if (!m) {
      return whole;
    }
    const [, slug, anchor = ''] = m;
    const targetRef = slugToRef.get(slug);
    if (targetRef) {
      let rel = relative(dirname(selfRef), targetRef);
      if (!rel.startsWith('.')) {
        rel = './' + rel;
      }
      return `${open}${rel}${anchor}${close}`;
    }
    return `${open}${DOCS_SITE}/?path=/docs/${slug}${anchor}${close}`;
  });
}

/**
 * Fail generation if the emitted Markdown has broken references: an unresolved
 * Storybook doc link, a relative `.md` link with no target file, a table row
 * with a blank name, or a duplicate name within one table. Guards the link
 * rewriting and CEM de-duplication above against silent regressions.
 */
function assertGeneratedDocsValid(refsDir) {
  const problems = [];
  for (const rel of collectFiles(refsDir)) {
    if (!rel.endsWith('.md')) {
      continue;
    }
    const file = join(refsDir, rel);
    const md = readFileSync(file, 'utf8');

    for (const [, href] of md.matchAll(/\]\(([^)\s]+)\)/g)) {
      if (/^(https?:|mailto:|#)/i.test(href)) {
        continue;
      }
      if (/\/docs\//i.test(href)) {
        problems.push(`${rel}: unresolved Storybook link (${href})`);
      } else if (href.split('#')[0].endsWith('.md')) {
        if (!existsSync(join(dirname(file), href.split('#')[0]))) {
          problems.push(`${rel}: broken relative link (${href})`);
        }
      }
    }

    let inFence = false;
    let names = null;
    for (const line of md.split('\n')) {
      if (/^\s*```/.test(line)) {
        inFence = !inFence;
        names = null;
        continue;
      }
      if (inFence || !/^\s*\|.*\|\s*$/.test(line)) {
        names = null;
        continue;
      }
      if (/^\s*\|(?:\s*:?-+:?\s*\|)+\s*$/.test(line)) {
        names = new Set();
        continue;
      }
      if (names === null) {
        continue;
      }
      const name = (line.split('|')[1] ?? '').replace(/`/g, '').trim();
      if (!name) {
        problems.push(`${rel}: blank table row name`);
      } else if (names.has(name)) {
        problems.push(`${rel}: duplicate table row (${name})`);
      } else {
        names.add(name);
      }
    }
  }
  if (problems.length > 0) {
    throw new Error(
      `Generated spectrum-wc docs failed validation:\n  ${problems.join('\n  ')}`
    );
  }
}

function buildGen2DocsSkill(skillDir, { cem, examples } = {}) {
  const refsDir = join(skillDir, 'references');
  mkdirSync(join(refsDir, 'components'), { recursive: true });
  mkdirSync(join(refsDir, 'patterns'), { recursive: true });

  if (!cem) {
    console.warn(
      '  ⚠ dist/custom-elements.json not found — run `yarn workspace @adobe/spectrum-wc build` first. API tables will be omitted.'
    );
  }

  const components = listGen2Units(GEN2_COMPONENTS);
  const patterns = listGen2Patterns();

  // The folder name is not always the element tag (for example `ui-icons/`
  // defines `swc-ui-icon`), so prefer the `component` declared in the story meta.
  for (const unit of [...components, ...patterns]) {
    const component = readStoriesMeta(unit)?.component;
    if (component?.startsWith('swc-')) {
      unit.tagName = component;
    }
  }
  const patternOverviews = listGen2PatternOverviews();

  // Map each unit's Storybook docs id → its generated reference path, so
  // in-skill cross-links can be rewritten to relative files (see rewriteDocLinks).
  // Storybook prepends a per-directory `titlePrefix` (see .storybook/main.ts) to
  // each story's bare `title`, so the docs id is kebab(`<section>/<title>`).
  const slugToRef = new Map();
  for (const [units, subdir, section] of [
    [components, 'components', 'Components'],
    [patterns, 'patterns', 'Patterns'],
  ]) {
    for (const unit of units) {
      const meta = readStoriesMeta(unit);
      if (meta?.title) {
        slugToRef.set(
          storybookDocSlug(`${section}/${meta.title}`),
          `${subdir}/${unitSlug(unit)}.md`
        );
      }
    }
  }

  const sourceMd = readFileSync(
    join(SKILL_SOURCE_DIR, 'spectrum-wc-skill', 'SKILL.md'),
    'utf8'
  );
  writeFileSync(
    join(skillDir, 'SKILL.md'),
    resolveTokens(sourceMd, {
      GEN2_COMPONENT_NAMES: components
        .map((c) => `\`${c.tagName}\``)
        .join(', '),
      GEN2_COMPONENT_LIST: buildGen2UnitList(components, 'components'),
      GEN2_PATTERN_NAMES: patterns.map((c) => `\`${c.tagName}\``).join(', '),
      GEN2_PATTERN_LIST: buildGen2UnitList(
        [...patternOverviews, ...patterns],
        'patterns'
      ),
    })
  );

  function writeUnitDocs(units, subdir) {
    for (const unit of units) {
      const meta = readStoriesMeta(unit);
      let content = stripMdx(readFileSync(unit.mdxPath, 'utf8'), {
        mdxPath: unit.mdxPath,
        examples,
      });
      const header = buildDocsHeader(unit, meta);
      if (header) {
        content = header + '\n\n' + content;
      }
      const api = unit.tagName ? buildApiSection(unit, cem) : null;
      if (api) {
        content = content.trimEnd() + '\n\n' + api + '\n';
      }
      const ref = `${subdir}/${unitSlug(unit)}.md`;
      content = rewriteDocLinks(content, ref, slugToRef);
      const outPath = join(refsDir, ref);
      mkdirSync(dirname(outPath), { recursive: true });
      writeFileSync(outPath, content);
    }
    return units.length;
  }

  const componentCount = writeUnitDocs(components, 'components');
  const patternCount = writeUnitDocs(patterns, 'patterns');
  const overviewCount = writeUnitDocs(patternOverviews, 'patterns');

  // Copy authored workflow playbooks (artifact.md, integration.md, doctor.md,
  // migration.md) from the skill source into references/ so SKILL.md links
  // resolve in the published skill package.
  const authoredRefsDir = join(
    SKILL_SOURCE_DIR,
    'spectrum-wc-skill',
    'references'
  );
  let playbookCount = 0;
  if (existsSync(authoredRefsDir)) {
    for (const rel of collectFiles(authoredRefsDir)) {
      if (!rel.endsWith('.md')) {
        continue;
      }
      const dest = join(refsDir, rel);
      mkdirSync(dirname(dest), { recursive: true });
      writeFileSync(dest, readFileSync(join(authoredRefsDir, rel), 'utf8'));
      playbookCount++;
    }
  }

  assertGeneratedDocsValid(refsDir);

  console.log(
    `  spectrum-wc: ${componentCount} components + ${patternCount} patterns + ${overviewCount} pattern overviews + ${playbookCount} playbooks`
  );
}

// ---------------------------------------------------------------------------
// Skill dispatch
// ---------------------------------------------------------------------------

const SKILL_CONFIGS = [
  {
    name: 'spectrum-web-components',
    description:
      "Build UIs with Spectrum Web Components (SWC), Adobe's Spectrum 1 web component library. " +
      'Use when developers are working with @spectrum-web-components/* packages or sp-* custom elements. ' +
      'Includes component API references, usage examples, accessibility guidance, and integration guides.',
    buildFn: buildSwcSkill,
  },
  {
    name: 'migrate-swc-gen1-to-gen2',
    description:
      'Upgrade Spectrum 1 (sp-* elements, @spectrum-web-components/*) to Spectrum 2 ' +
      '(swc-* elements, @adobe/spectrum-wc). Use when developers need to migrate from ' +
      'Spectrum 1 to Spectrum 2 web components.',
    kind: 'migration',
    buildFn: buildMigrationSkill,
  },
  {
    name: 'spectrum-wc',
    description:
      'Build UIs with Spectrum 2 Web Components (swc-* elements, @adobe/spectrum-wc). ' +
      'Use when developers are working with the @adobe/spectrum-wc package or swc-* ' +
      'custom elements. Includes component and pattern API references and usage guidance.',
    buildFn: buildGen2DocsSkill,
  },
];

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

/**
 * Every gen2 MDX page the skills render, so their `<Canvas>` stories can be
 * pre-rendered to HTML in one async pass before the synchronous writers run.
 */
function listGen2MdxSources() {
  return [
    ...listGen2Units(GEN2_COMPONENTS),
    ...listGen2Patterns(),
    ...listGen2PatternOverviews(),
  ]
    .map((unit) => unit.mdxPath)
    .concat(listMigrationComponents().map((c) => c.guidePath))
    .concat(GEN2_MIGRATION_GUIDES.map((guide) => join(ROOT, guide.sourcePath)))
    .filter((path) => existsSync(path));
}

async function main() {
  console.log('Generating Agent Skills for Spectrum Web Components…\n');

  const cem = loadCem();
  const examples = await renderStoryExamples(
    listGen2MdxSources().flatMap(collectCanvasRefs),
    cem
  );
  console.log(`Rendered ${examples.size} story examples to static HTML\n`);

  const skillsDir = join(OUTPUT_DIR, '.well-known', 'agent-skills');

  if (existsSync(skillsDir)) {
    try {
      rmSync(skillsDir, { recursive: true });
    } catch (err) {
      console.error(
        `Failed to remove existing skills directory: ${err.message}`
      );
      process.exit(1);
    }
  }
  try {
    mkdirSync(skillsDir, { recursive: true });
  } catch (err) {
    console.error(`Failed to create skills directory: ${err.message}`);
    process.exit(1);
  }

  const indexEntries = [];

  for (const config of SKILL_CONFIGS) {
    console.log(`Building skill: ${config.name}`);

    const skillDir = join(skillsDir, config.name);
    mkdirSync(skillDir, { recursive: true });

    config.buildFn(skillDir, { cem, examples });

    const files = collectFiles(skillDir);

    indexEntries.push({
      name: config.name,
      description: config.description,
      ...(config.kind ? { kind: config.kind } : {}),
      files,
    });

    console.log(`  → ${files.length} files\n`);
  }

  const indexPath = join(skillsDir, 'index.json');
  writeFileSync(
    indexPath,
    JSON.stringify({ skills: indexEntries }, null, 2) + '\n'
  );

  // Also bundle Gen 2 and migration skills inside @adobe/spectrum-wc/dist/skills/
  // so consumers can install version-locked skills straight from node_modules.
  const npmSkillsDir = join(GEN2_SWC, 'dist', 'skills');
  rmSync(npmSkillsDir, { recursive: true, force: true });
  mkdirSync(npmSkillsDir, { recursive: true });
  for (const name of ['spectrum-wc', 'migrate-swc-gen1-to-gen2']) {
    cpSync(join(skillsDir, name), join(npmSkillsDir, name), {
      recursive: true,
    });
  }

  console.log(`index.json → ${indexPath}`);
  console.log(`npm skills → ${npmSkillsDir}`);
  console.log(
    '\nInstall:\n  npx skills add https://spectrum-web-components.adobe.com\n  npx skills add ./node_modules/@adobe/spectrum-wc/dist/skills/spectrum-wc'
  );
}

const isEntryPoint =
  process.argv[1] && realpathSync(resolve(process.argv[1])) === __filename;
if (isEntryPoint) {
  await main();
}
