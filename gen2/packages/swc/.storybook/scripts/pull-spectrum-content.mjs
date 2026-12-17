#!/usr/bin/env node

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
 * Pulls Spectrum design guidance from spectrum.adobe.com at build time and
 * writes it as structured JSON for the `SpectrumContent` block to render.
 *
 * Source: the public Markdown version of each page (`<path>.md`), which AEM
 * Edge Delivery serves from the authored document. Rendered HTML is never
 * scraped. Output is gitignored, so guidance text is not committed to this
 * repository; the docs page shows a link-out fallback when it's missing.
 *
 * Usage: node .storybook/scripts/pull-spectrum-content.mjs
 */

import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));

const ORIGIN = 'https://spectrum.adobe.com';

// The authored Markdown references media on the AEM preview host, which
// requires authentication. The same media is public on the production origin.
const PREVIEW_HOST = /^https:\/\/main--spectrum-hub--adobe\.aem\.(page|live)/;

const OUTPUT_DIR = resolve(__dirname, '../guides/foundations/generated');

/** Pages to mirror. `id` names the output file and is what the block reads. */
const PAGES = [
  { id: 'colors', path: '/foundations/color/colors' },
  { id: 'grays', path: '/foundations/color/grays' },
  { id: 'background-layers', path: '/foundations/color/background-layers' },
];

// Image-only headings hold either principle icons (400px square) or full
// illustrations; only the former render at icon size.
const MAX_ICON_WIDTH = 400;

// Blocks that carry page metadata rather than content.
const SKIPPED_BLOCKS = new Set(['metadata']);

const ICON_LABELS = {
  docheck: 'do',
  dontcross: 'dont',
};

/**
 * Splits trailing reference definitions (`[image0]: https://…`) from the body.
 */
function extractReferences(markdown) {
  const references = {};
  const body = markdown.replace(
    /^\[([^\]]+)\]:\s*(\S+)\s*$/gm,
    (_match, key, url) => {
      references[key] = url;
      return '';
    }
  );
  return { body, references };
}

function toPublicMediaUrl(url) {
  const [withoutHash] = url.split('#');
  const publicUrl = withoutHash.replace(PREVIEW_HOST, ORIGIN);
  // Edge Delivery resizes and re-encodes media from these query parameters.
  return /\/media_[^/?]+$/.test(publicUrl)
    ? `${publicUrl}?width=1200&format=webply&optimize=medium`
    : publicUrl;
}

function parseMediaSize(url) {
  const width = /[#&]width=(\d+)/.exec(url)?.[1];
  const height = /[#&]height=(\d+)/.exec(url)?.[1];
  return width && height
    ? { width: Number(width), height: Number(height) }
    : {};
}

/**
 * Inlines reference-style images and links so each cell is self-contained
 * Markdown, and rewrites media to the public origin.
 */
function resolveReferences(markdown, references) {
  return markdown
    .replace(/!\[([^\]]*)\]\[([^\]]+)\]/g, (match, alt, key) =>
      references[key]
        ? `![${alt}](${toPublicMediaUrl(references[key])})`
        : match
    )
    .replace(/(?<!!)\[([^\]]+)\]\[([^\]]+)\]/g, (match, text, key) =>
      references[key] ? `[${text}](${references[key]})` : match
    )
    .replace(/\]\((\/[^)\s]*)\)/g, (_match, path) => `](${ORIGIN}${path})`);
}

const isSeparator = (line) => /^\+[-=:+]+\+$/.test(line);

/**
 * Splits one grid-table row (all lines between two separators) into cells.
 * Column boundaries are the positions where every line has a `|`, which is
 * stable even when rows in the same table have different column counts.
 */
function splitRow(lines) {
  const chars = lines.map((line) => Array.from(line));
  const width = Math.max(...chars.map((line) => line.length));
  const boundaries = [];
  for (let index = 0; index < width; index += 1) {
    if (chars.every((line) => line[index] === '|')) {
      boundaries.push(index);
    }
  }
  const cells = [];
  for (let index = 0; index < boundaries.length - 1; index += 1) {
    const start = boundaries[index] + 1;
    const end = boundaries[index + 1];
    const text = chars
      .map((line) =>
        line.slice(start, end).join('').replace(/^ /, '').trimEnd()
      )
      .join('\n')
      .trim();
    cells.push(text);
  }
  return cells;
}

function parseGridTable(lines) {
  const rows = [];
  let current = [];
  for (const line of lines) {
    if (isSeparator(line)) {
      if (current.length) {
        rows.push(splitRow(current));
      }
      current = [];
    } else {
      current.push(line);
    }
  }
  return rows;
}

/**
 * Tokenizes the page into grid tables, section breaks, and loose Markdown.
 */
function tokenize(body) {
  const tokens = [];
  const lines = body.split('\n');
  let index = 0;
  while (index < lines.length) {
    const line = lines[index].trimEnd();
    if (line.startsWith('+')) {
      const table = [];
      while (index < lines.length && /^[+|]/.test(lines[index].trimEnd())) {
        table.push(lines[index].trimEnd());
        index += 1;
      }
      tokens.push({ type: 'table', rows: parseGridTable(table) });
      continue;
    }
    if (line === '---') {
      tokens.push({ type: 'break' });
    } else if (line) {
      const last = tokens.at(-1);
      if (last?.type === 'markdown') {
        last.markdown += `\n${line}`;
      } else {
        tokens.push({ type: 'markdown', markdown: line });
      }
    }
    index += 1;
  }
  return tokens;
}

function parseBlockName(cell) {
  const match = /^([A-Za-z][\w -]*?)(?:\s*\(([^)]*)\))?$/.exec(cell.trim());
  if (!match) {
    return undefined;
  }
  return {
    name: match[1].trim().toLowerCase(),
    options: (match[2] ?? '')
      .split(',')
      .map((option) => option.trim().toLowerCase().replace(/\s+/g, '-'))
      .filter(Boolean),
  };
}

const IMAGE_ONLY = /^!\[([^\]]*)\]\(([^)\s]+)\)$/;

function toImage(cell, references) {
  const match = IMAGE_ONLY.exec(cell.trim());
  if (!match) {
    return undefined;
  }
  const original = Object.values(references).find(
    (url) => toPublicMediaUrl(url) === match[2]
  );
  return {
    src: match[2],
    alt: match[1],
    ...parseMediaSize(original ?? ''),
  };
}

function iconLabel(cell) {
  const match = /^:([a-z-]+):$/.exec(cell.trim());
  return match ? ICON_LABELS[match[1]] : undefined;
}

/**
 * Usage blocks pair guidance with examples: a heading and text cell beside an
 * example image, then further example images. Each example is followed by an
 * icon row (`:docheck:` or `:dontcross:`) that marks it as a do or a don't.
 */
function toUsageSection(rows, references) {
  const [first = [], ...rest] = rows;
  const [guidance = '', ...firstMedia] = first;
  const examples = [];
  let pending = firstMedia
    .map((cell) => toImage(cell, references))
    .filter(Boolean);
  for (const row of rest) {
    const cells = row.filter(Boolean);
    if (!cells.length) {
      continue;
    }
    const label = cells.length === 1 ? iconLabel(cells[0]) : undefined;
    if (label) {
      for (const image of pending) {
        examples.push({ ...image, kind: label });
      }
      pending = [];
      continue;
    }
    pending.push(
      ...cells.map((cell) => toImage(cell, references)).filter(Boolean)
    );
  }
  for (const image of pending) {
    examples.push({ ...image, kind: 'example' });
  }
  return { type: 'usage', markdown: guidance, examples };
}

/**
 * Drops the page title (the docs page renders its own) and the authoring
 * size hints (`:size-l:`) in headings. Image-only headings become plain
 * images, so they don't add empty entries to the TOC; small ones are icons.
 */
const normalizeMarkdown = (markdown, references) =>
  markdown
    .replace(/^# .*$/gm, '')
    .replace(/^(#{2,6}) :size-[a-z]+:\s*/gm, '$1 ')
    .replace(
      /^#{2,6} (!\[([^\]]*)\]\(([^)\s]+)\))\s*$/gm,
      (_match, image, alt, src) => {
        const { width } = toImage(image, references) ?? {};
        return width && width <= MAX_ICON_WIDTH
          ? `<img class="swc-SpectrumContent-icon" src="${src}" alt="${alt.replace(/"/g, '&quot;')}" />`
          : image;
      }
    )
    .trim();

const escapeTableCell = (cell) =>
  cell.replace(/\s*\n\s*/g, ' ').replace(/\|/g, '\\|');

/** Converts a `Table` block's rows to a GFM table; the first row is the header. */
function toMarkdownTable([header = [], ...rows]) {
  const line = (cells) => `| ${cells.map(escapeTableCell).join(' | ')} |`;
  return [
    line(header.map((cell) => cell.replace(/^\*\*(.*)\*\*$/s, '$1'))),
    line(header.map(() => '---')),
    ...rows.map(line),
  ].join('\n');
}

const slugify = (text) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9 _-]/g, '')
    .trim()
    .replace(/\s+/g, '-');

/**
 * Pages repeat subheadings across sections (each context has a "Layer 2"),
 * which would give them duplicate ids. Repeats become HTML headings with a
 * numbered id, so every TOC entry links to its own section.
 */
function dedupeHeadingIds(sections) {
  const seen = new Map();
  const rewrite = (markdown) =>
    markdown.replace(/^(#{2,6}) (.+)$/gm, (match, hashes, text) => {
      const slug = slugify(text);
      const count = (seen.get(slug) ?? 0) + 1;
      seen.set(slug, count);
      const level = hashes.length;
      return count === 1
        ? match
        : `<h${level} id="${slug}-${count}">${text}</h${level}>`;
    });
  for (const section of sections) {
    if (section.type === 'columns') {
      section.rows = section.rows.map((row) => row.map(rewrite));
    } else if (section.markdown) {
      section.markdown = rewrite(section.markdown);
    }
  }
  return sections;
}

function toSections(tokens, references) {
  const sections = [];
  for (const token of tokens) {
    if (token.type === 'break') {
      sections.push({ type: 'break' });
      continue;
    }
    if (token.type === 'markdown') {
      const markdown = normalizeMarkdown(
        resolveReferences(token.markdown, references),
        references
      );
      if (markdown) {
        sections.push({ type: 'markdown', markdown });
      }
      continue;
    }
    const resolvedRows = token.rows.map((row) =>
      row.map((cell) =>
        normalizeMarkdown(resolveReferences(cell, references), references)
      )
    );
    const [header = [], ...rows] = resolvedRows;
    const block = header.length === 1 ? parseBlockName(header[0]) : undefined;
    if (block && SKIPPED_BLOCKS.has(block.name)) {
      continue;
    }
    if (block?.name === 'usage') {
      sections.push(toUsageSection(rows, references));
      continue;
    }
    if (block?.name === 'table') {
      sections.push({ type: 'markdown', markdown: toMarkdownTable(rows) });
      continue;
    }
    const contentRows = (block ? rows : resolvedRows)
      .map((row) => row.filter(Boolean))
      .filter((row) => row.length);
    if (contentRows.length) {
      sections.push({
        type: 'columns',
        options: block?.options ?? [],
        rows: contentRows,
      });
    }
  }
  // Collapse leading, trailing, and repeated breaks.
  return sections.filter(
    (section, index, all) =>
      section.type !== 'break' ||
      (index > 0 && index < all.length - 1 && all[index - 1].type !== 'break')
  );
}

// Sorted keys keep the generated file clean under the `jsonc/sort-keys` lint.
const sortKeys = (_key, value) =>
  value && typeof value === 'object' && !Array.isArray(value)
    ? Object.fromEntries(
        Object.entries(value).sort(([a], [b]) => a.localeCompare(b))
      )
    : value;

async function fetchText(url) {
  const response = await fetch(url, {
    headers: { 'User-Agent': 'spectrum-web-components-docs' },
  });
  if (!response.ok) {
    throw new Error(`${response.status} ${response.statusText} for ${url}`);
  }
  return response.text();
}

async function fetchIndex() {
  try {
    return JSON.parse(await fetchText(`${ORIGIN}/query-index.json`));
  } catch {
    return undefined;
  }
}

async function pullPage({ id, path }, index) {
  const sourceUrl = `${ORIGIN}${path}`;
  const markdown = await fetchText(`${sourceUrl}.md`);
  const { body, references } = extractReferences(markdown);
  const entry = index?.data?.find((item) => item.path === path);
  const page = {
    id,
    title: entry?.title ?? /^# (.+)$/m.exec(body)?.[1] ?? id,
    description: entry?.description ?? '',
    sourceUrl,
    lastModified: entry?.lastModified
      ? new Date(Number(entry.lastModified) * 1000).toISOString()
      : undefined,
    pulledAt: new Date().toISOString(),
    sections: dedupeHeadingIds(toSections(tokenize(body), references)),
  };
  const file = resolve(OUTPUT_DIR, `${id}.json`);
  await writeFile(file, await format(JSON.stringify(page, sortKeys), file));
  return page;
}

/**
 * Formats with the repository's Prettier config so the generated file passes
 * `yarn lint`, which also checks gitignored files.
 */
async function format(source, filepath) {
  const prettier = await import('prettier');
  const options = await prettier.resolveConfig(filepath);
  return prettier.format(source, { ...options, filepath });
}

async function main() {
  await mkdir(OUTPUT_DIR, { recursive: true });
  const index = await fetchIndex();
  const results = await Promise.allSettled(
    PAGES.map((page) => pullPage(page, index))
  );
  results.forEach((result, index) => {
    const { id, path } = PAGES[index];
    if (result.status === 'fulfilled') {
      console.log(
        `✓ ${id}: ${result.value.sections.length} sections from ${ORIGIN}${path}`
      );
    } else {
      // A failed pull must not break the Storybook build; the page falls
      // back to a link to spectrum.adobe.com.
      console.warn(`⚠ ${id}: ${result.reason.message}`);
    }
  });
}

main();
