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

/** Maps fenced code block info strings to a document language. */
const FENCE_LANGS = {
  html: 'html',
  htm: 'html',
  xml: 'html',
  svg: 'html',
  js: 'js',
  javascript: 'js',
  mjs: 'js',
  jsx: 'jsx',
  ts: 'ts',
  typescript: 'ts',
  tsx: 'tsx',
  css: 'css',
};

/**
 * @typedef {object} CodeBlock
 * @property {string} lang Document language (`html`, `js`, `jsx`, `ts`, `tsx`, `css`).
 * @property {string} info Original info string.
 * @property {string} content
 * @property {number} offset Absolute offset of the first content character.
 */

/**
 * Extracts fenced code blocks (```html, ```xml, ```jsx, ```tsx, ```ts, ...)
 * from Markdown or MDX, with their absolute offsets so diagnostics point at
 * the right line of the `.md` file.
 *
 * @param {string} source
 * @returns {CodeBlock[]}
 */
export function extractCodeBlocks(source) {
  /** @type {CodeBlock[]} */
  const blocks = [];
  const lines = source.split('\n');
  let offset = 0;
  /** @type {{ fence: string, info: string, contentStart: number } | null} */
  let open = null;

  for (const line of lines) {
    const lineStart = offset;
    offset += line.length + 1;
    const match = /^ {0,3}(`{3,}|~{3,})\s*([^\s`]*)/.exec(line);
    if (!open) {
      if (match) {
        open = {
          fence: match[1],
          info: match[2].toLowerCase(),
          contentStart: offset,
        };
      }
      continue;
    }
    const closing = new RegExp(
      `^ {0,3}${open.fence[0]}{${open.fence.length},}\\s*$`
    );
    if (closing.test(line)) {
      const lang =
        FENCE_LANGS[open.info.replace(/^language-/, '').split(/[{:]/)[0]];
      if (lang) {
        blocks.push({
          lang,
          info: open.info,
          content: source.slice(
            open.contentStart,
            Math.max(open.contentStart, lineStart - 1)
          ),
          offset: open.contentStart,
        });
      }
      open = null;
    }
  }
  return blocks;
}
