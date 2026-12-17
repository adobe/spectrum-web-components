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
import { render } from 'lit';
import { isTemplateResult } from 'lit/directive-helpers.js';
import type { StoryContext } from '@storybook/web-components';

import customElements from '../../dist/custom-elements.json';

const PATTERN_TITLE_PREFIX = 'Patterns/AI Toolkit/';
// Lit leaves marker comments in rendered markup; they are noise in a snippet.
const LIT_MARKER_COMMENTS = /<!--\?lit\$[0-9]+\$-->|<!--\??-->/g;

// Attribute names declared as `boolean` on every custom element that has them.
const BOOLEAN_ATTRIBUTE_NAMES = computeBooleanAttributeNames(customElements);

/**
 * Format source snippets for the Storybook Code panel and docs source blocks.
 *
 * Storybook 11's server snippet is built from the story source, so it doesn't
 * follow args changes and can show JavaScript. Instead, a story with its own
 * `render` is rendered with its current args and shown as the resulting HTML,
 * as the Storybook 10 dynamic source did, and a story on Storybook's built-in
 * render shows markup written from its current args. A story that can't be
 * rendered here keeps the server snippet, with the `html` template extracted
 * for AI Toolkit patterns.
 */
export async function transformDocsSource(
  source: string,
  storyContext?: StoryContext
): Promise<string> {
  const rendered = renderStoryHtml(storyContext);
  const normalizedSource =
    rendered === BUILT_IN_RENDER
      ? builtInRenderSnippet(
          storyContext?.component as string,
          storyContext?.args ?? {}
        )
      : (rendered ??
        (shouldNormalizePatternSource(storyContext)
          ? extractHtmlTemplate(source)
          : source));

  const formatted = await formatHtml(normalizedSource);
  return collapseBooleanAttributes(formatted);
}

// Marks a story on Storybook's built-in render, whose snippet is written from
// its args.
const BUILT_IN_RENDER = Symbol('built-in render');

// Renders the undecorated story into a detached container and returns its
// markup, `BUILT_IN_RENDER` for a story on Storybook's built-in render, or
// `undefined` when the story can't be rendered outside the canvas.
function renderStoryHtml(
  storyContext?: StoryContext
): string | typeof BUILT_IN_RENDER | undefined {
  const storyFn = (
    storyContext as
      | { originalStoryFn?: (args: unknown, context: unknown) => unknown }
      | undefined
  )?.originalStoryFn;
  if (!storyContext || typeof storyFn !== 'function') {
    return undefined;
  }
  try {
    const result = storyFn(storyContext.args, storyContext);
    if (typeof result === 'string') {
      return result.replace(LIT_MARKER_COMMENTS, '').trim();
    }
    // Storybook's built-in render returns a fragment whose element still has
    // property args to reflect, so its snippet is written from the args.
    if (result instanceof DocumentFragment) {
      return BUILT_IN_RENDER;
    }
    const container = document.createElement('div');
    if (result instanceof Node) {
      container.append(result.cloneNode(true));
    } else if (isTemplateResult(result)) {
      render(result, container);
    } else {
      return undefined;
    }
    return container.innerHTML.replace(LIT_MARKER_COMMENTS, '').trim();
  } catch {
    return undefined;
  }
}

// Markup for a story on Storybook's built-in render, written from its current
// args by the render's own rules (`renderFromArgs`, `bindArgs`), so the
// snippet matches the canvas and follows the controls. Storybook's server
// snippet can't: it reads the story source, so args built from variables or
// template literals come out as JavaScript, and it adds a `<script>` per event
// arg and a `<span>` around slotted elements.
function builtInRenderSnippet(
  tagName: string,
  args: Record<string, unknown>
): string {
  const element = globalThis.customElements.get(tagName);
  const observed = new Set<string>(
    (element as { observedAttributes?: string[] } | undefined)
      ?.observedAttributes ?? []
  );
  const declares = (key: string): boolean =>
    observed.has(key) || (element !== undefined && key in element.prototype);
  const attributes: string[] = [];
  const styles: string[] = [];
  const children: string[] = [];
  for (const [key, value] of Object.entries(args)) {
    // An `aria-*` boolean is a "true"/"false" token, as `renderFromArgs` writes.
    if (key.startsWith('aria-') && typeof value === 'boolean') {
      attributes.push(`${key}="${value}"`);
      continue;
    }
    if (
      value == null ||
      value === '' ||
      value === false ||
      typeof value === 'object' ||
      typeof value === 'function'
    ) {
      continue;
    }
    const text = String(value);
    if (key.startsWith('--')) {
      styles.push(`${key}: ${text}`);
    } else if (key === 'default-slot') {
      children.push(text);
    } else if (key.endsWith('-slot') && !declares(key)) {
      children.push(namedSlotMarkup(key.slice(0, -'-slot'.length), text));
    } else if (/-(event|method|part|state)$/.test(key) && !declares(key)) {
      continue;
    } else {
      attributes.push(
        value === true ? key : `${key}="${escapeAttribute(text)}"`
      );
    }
  }
  if (styles.length > 0) {
    attributes.push(`style="${escapeAttribute(styles.join('; '))}"`);
  }
  const opening = [tagName, ...attributes].join(' ');
  // One child per line, so the formatter doesn't keep them inline.
  const content = children.map((child) => `\n${child}`).join('');
  return `<${opening}>${content}${content ? '\n' : ''}</${tagName}>`;
}

// Gives each top-level element of `markup` the slot, and wraps bare text in a
// `<span>` with it, as Storybook's built-in render does for `<name>-slot` args.
function namedSlotMarkup(name: string, markup: string): string {
  const template = document.createElement('template');
  template.innerHTML = markup;
  return Array.from(template.content.childNodes)
    .map((node) => {
      if (node instanceof Element) {
        node.setAttribute('slot', name);
        return node.outerHTML;
      }
      const text = node.textContent?.trim();
      return text ? `<span slot="${name}">${text}</span>` : '';
    })
    .join('');
}

function escapeAttribute(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
}

function computeBooleanAttributeNames(
  manifest: typeof customElements
): Set<string> {
  const booleanNames = new Set<string>();
  const nonBooleanNames = new Set<string>();

  for (const mod of manifest.modules ?? []) {
    for (const decl of mod.declarations ?? []) {
      for (const attr of 'attributes' in decl ? (decl.attributes ?? []) : []) {
        const type = attr.type?.text?.trim();
        if (type === 'boolean') {
          booleanNames.add(attr.name);
        } else {
          nonBooleanNames.add(attr.name);
        }
      }
    }
  }

  for (const name of nonBooleanNames) {
    booleanNames.delete(name);
  }

  return booleanNames;
}

function collapseBooleanAttributes(source: string): string {
  let result = source;
  for (const name of BOOLEAN_ATTRIBUTE_NAMES) {
    const pattern = new RegExp(`(^|\\s)${name}=""`, 'gm');
    result = result.replace(pattern, `$1${name}`);
  }
  return result;
}

function shouldNormalizePatternSource(storyContext?: StoryContext): boolean {
  return storyContext?.title?.startsWith(PATTERN_TITLE_PREFIX) ?? false;
}

function extractHtmlTemplate(source: string): string {
  const primaryMatch = source.match(
    /\brender\s*:\s*\([^)]*\)\s*=>\s*html`([\s\S]*?)`\s*[},]/m
  );
  if (primaryMatch?.[1]) {
    return primaryMatch[1].trim();
  }

  const fallbackMatch = source.match(/\bhtml`([\s\S]*?)`/m);
  if (fallbackMatch?.[1]) {
    return fallbackMatch[1].trim();
  }

  return source;
}

async function formatHtml(source: string): Promise<string> {
  try {
    const prettier = await import('prettier/standalone');
    const prettierPluginHtml = await import('prettier/plugins/html');
    const prettierPluginBabel = await import('prettier/plugins/babel');
    const prettierPluginEstree = await import('prettier/plugins/estree');

    return prettier.format(source, {
      parser: 'html',
      plugins: [
        prettierPluginHtml.default,
        prettierPluginBabel.default,
        prettierPluginEstree.default,
      ],
      tabWidth: 2,
      useTabs: false,
      singleQuote: true,
      printWidth: 80,
    });
  } catch {
    return source;
  }
}
