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

import React, { useCallback, useEffect, useRef, useState } from 'react';

import '@adobe/spectrum-wc-icons/swc-icon-copy.js';
import '@adobe/spectrum-wc-icons/swc-icon-checkmark.js';
import '@adobe/spectrum-wc-icons/swc-icon-open-in.js';

/** Maps a Storybook guide docs ID to its static `./reference/guides/<slug>.md` path. */
export function resolveGuideMarkdownPath(
  storyId: string | undefined
): string | null {
  if (!storyId || !storyId.endsWith('--docs')) {
    return null;
  }
  const base = storyId.slice(0, -'--docs'.length);
  if (base.startsWith('learn-about-swc-')) {
    return `./reference/guides/${base.slice('learn-about-swc-'.length)}.md`;
  }
  if (base.startsWith('guides-')) {
    return `./reference/guides/${base.slice('guides-'.length)}.md`;
  }
  if (base.startsWith('resources-')) {
    return `./reference/guides/${base.slice('resources-'.length)}.md`;
  }
  if (base.startsWith('ai-and-tooling-')) {
    return `./reference/guides/${base}.md`;
  }
  // The scoped AI Toolkit bundle is the overview page plus every element API.
  if (base === 'patterns-ai-toolkit-conversational-pattern-overview') {
    return './llms-ai-toolkit.txt';
  }
  return null;
}

/** Resolves a component tag name (for example `swc-button`) to `./reference/<tag>.md`. */
export function resolveComponentMarkdownPath(
  tagName: string | undefined
): string | null {
  if (!tagName || !tagName.startsWith('swc-')) {
    return null;
  }
  return `./reference/${tagName}.md`;
}

/**
 * Fallback serializer used in local `storybook dev` when static `/reference/*.md`
 * files have not been generated yet. Extracts clean Markdown from the current
 * docs page while skipping interactive story preview iframes and toolbars.
 */
function extractPageMarkdownFallback(): string {
  const root = document.querySelector('.sbdocs-content');
  if (!root) {
    return document.title;
  }
  const lines: string[] = [];
  const skipSelector =
    '.sbdocs-preview, .swc-DocsLlmBar, .docblock-argstable-head, button';

  const walk = (node: Element) => {
    if (node.matches(skipSelector)) {
      return;
    }
    const tag = node.tagName.toLowerCase();
    if (/^h[1-4]$/.test(tag)) {
      const level = Number(tag[1]);
      const text = node.textContent?.trim();
      if (text) {
        lines.push(`${'#'.repeat(level)} ${text}`, '');
      }
      return;
    }
    if (tag === 'pre') {
      const text = node.textContent?.trimEnd();
      if (text) {
        lines.push('```', text, '```', '');
      }
      return;
    }
    if (tag === 'p') {
      const text = node.textContent?.trim();
      if (text) {
        lines.push(text, '');
      }
      return;
    }
    if (tag === 'ul' || tag === 'ol') {
      const items = [...node.children].filter(
        (child) => child.tagName.toLowerCase() === 'li'
      );
      items.forEach((li, index) => {
        const text = li.textContent?.trim();
        if (text) {
          lines.push(`${tag === 'ol' ? `${index + 1}.` : '-'} ${text}`);
        }
      });
      if (items.length > 0) {
        lines.push('');
      }
      return;
    }
    if (tag === 'table') {
      const rows = [...node.querySelectorAll('tr')].map((tr) =>
        [...tr.children].map((cell) =>
          (cell.textContent ?? '')
            .replace(/\s+/g, ' ')
            .trim()
            .replace(/\|/g, '\\|')
        )
      );
      if (rows.length > 0 && rows[0].length > 0) {
        lines.push(`| ${rows[0].join(' | ')} |`);
        lines.push(`| ${rows[0].map(() => '---').join(' | ')} |`);
        for (const row of rows.slice(1)) {
          lines.push(`| ${row.join(' | ')} |`);
        }
        lines.push('');
      }
      return;
    }
    for (const child of node.children) {
      walk(child);
    }
  };

  walk(root);
  return lines.join('\n').trim() + '\n';
}

export interface CopyForLlmProps {
  /** Path to the static Markdown mirror, for example `/reference/swc-button.md`. */
  markdownPath: string;
  /** Optional accessible context label, for example `swc-button`. */
  label?: string;
}

/**
 * Toolbar rendered at the top of docs pages with a "Copy for LLM" button and a
 * direct "View Markdown" link, mirroring React Spectrum S2's LLM ergonomics.
 */
export const CopyForLlm = ({ markdownPath, label }: CopyForLlmProps) => {
  const [status, setStatus] = useState<'idle' | 'copying' | 'copied' | 'error'>(
    'idle'
  );
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleCopy = useCallback(async () => {
    setStatus('copying');
    try {
      let markdown = '';
      try {
        const response = await fetch(markdownPath, {
          headers: { Accept: 'text/markdown, text/plain;q=0.9' },
        });
        const contentType = response.headers.get('content-type') ?? '';
        if (response.ok && !contentType.includes('text/html')) {
          markdown = await response.text();
        }
      } catch {
        // Fall through to DOM extraction in local dev without static outputs.
      }

      if (!markdown.trim()) {
        markdown = extractPageMarkdownFallback();
      }

      await navigator.clipboard.writeText(markdown);
      setStatus('copied');
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
      timerRef.current = window.setTimeout(() => setStatus('idle'), 2000);
    } catch {
      setStatus('error');
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
      timerRef.current = window.setTimeout(() => setStatus('idle'), 2500);
    }
  }, [markdownPath]);

  const buttonText =
    status === 'copied'
      ? 'Copied Markdown'
      : status === 'error'
        ? 'Copy failed'
        : 'Copy for LLM';

  const buttonClass =
    'swc-Button swc-Button--secondary swc-Button--outline swc-Button--sizeS swc-Button--hasIcon sb-unstyled';

  return (
    <div
      className="swc-DocsLlmBar sb-unstyled"
      role="group"
      aria-label={label ? `LLM actions for ${label}` : 'LLM page actions'}
    >
      <button
        type="button"
        className={buttonClass}
        onClick={handleCopy}
        disabled={status === 'copying'}
      >
        {React.createElement(
          status === 'copied' ? 'swc-icon-checkmark' : 'swc-icon-copy',
          { class: 'swc-Button-icon', 'aria-hidden': 'true' }
        )}
        <span className="swc-Button-label">{buttonText}</span>
      </button>
      <a
        className={buttonClass}
        href={markdownPath}
        target="_blank"
        rel="noopener noreferrer"
      >
        {React.createElement('swc-icon-open-in', {
          class: 'swc-Button-icon',
          'aria-hidden': 'true',
        })}
        <span className="swc-Button-label">View Markdown</span>
      </a>
      <span className="swc-DocsLlmBar-live" aria-live="polite">
        {status === 'copied' ? 'Page Markdown copied to clipboard.' : ''}
      </span>
    </div>
  );
};
