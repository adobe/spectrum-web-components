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
 * Storybook 11 builds snippets on the server from the story file, which for
 * our stories is JavaScript (`template({ … })`) rather than markup, and does
 * not update when args change. This renders the story with its current args
 * and shows the resulting HTML instead, as the Storybook 10 dynamic source
 * did. When the story can't be rendered here, it falls back to the server
 * snippet, with the `html` template extracted for AI Toolkit patterns.
 */
export async function transformDocsSource(
  source: string,
  storyContext?: StoryContext
): Promise<string> {
  const rendered = renderStoryHtml(storyContext);
  const normalizedSource =
    rendered ??
    (shouldNormalizePatternSource(storyContext)
      ? extractHtmlTemplate(source)
      : source);

  const formatted = await formatHtml(normalizedSource);
  return collapseBooleanAttributes(formatted);
}

// Renders the undecorated story into a detached container and returns its
// markup, or `undefined` when the story can't be rendered outside the canvas.
function renderStoryHtml(storyContext?: StoryContext): string | undefined {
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
    // property args to reflect, so its own snippet, which follows the
    // controls, is the accurate source.
    if (result instanceof DocumentFragment) {
      return undefined;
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
