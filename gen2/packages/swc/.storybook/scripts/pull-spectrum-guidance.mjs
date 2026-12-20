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
 * Pulls component design guidance (usage guidelines, content standards, and
 * internationalization) from spectrum.adobe.com and writes it as structured
 * JSON for the `SpectrumGuidance` docs block.
 *
 * Source: the public Markdown version of each SWC component page
 * (`/web/swc/components/<slug>.md`). A section is either authored inline on
 * the page or referenced as a fragment, which is fetched from
 * `/fragments/components/<slug>/<section>.md`. Rendered HTML is never scraped.
 *
 * Output is gitignored. When it's missing, docs pages render without the
 * guidance section. A failed pull never fails the build.
 *
 * Usage: node .storybook/scripts/pull-spectrum-guidance.mjs
 */

import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));

const ORIGIN = 'https://spectrum.adobe.com';

// The authored Markdown references the AEM preview host, which requires
// authentication. The same paths are public on the production origin.
const PREVIEW_HOST = /^https:\/\/main--spectrum-hub--adobe\.aem\.(page|live)/;

const OUTPUT_FILE = resolve(
  __dirname,
  '../blocks/generated/spectrum-guidance.json'
);

/**
 * Docs page key (the kebab-case Storybook title under `Components/`) to the
 * spectrum.adobe.com SWC page slug. Components with no Spectrum page (asset,
 * icon, infield-button, opacity-checkerboard, typography, ui-icons) are left
 * out, so their docs pages render unchanged.
 */
const COMPONENTS = {
  accordion: 'accordion',
  'action-button': 'action-button',
  'action-group': 'action-group',
  avatar: 'avatar',
  badge: 'badge',
  button: 'button',
  'button-group': 'button-group',
  card: 'cards',
  'close-button': 'close-button',
  'color-handle': 'color-handle-and-loupe',
  'color-loupe': 'color-handle-and-loupe',
  divider: 'divider',
  'drop-zone': 'drop-zone',
  'illustrated-message': 'illustrated-message',
  link: 'link',
  menu: 'menu',
  meter: 'meter',
  popover: 'popover',
  'progress-bar': 'progress-bar',
  'progress-circle': 'progress-circle',
  'status-light': 'status-light',
  tabs: 'tabs',
  'text-field': 'text-field',
  thumbnail: 'thumbnail',
  tooltip: 'tooltip',
};

/** Page sections to pull, in render order. Matched on the `##` heading. */
const SECTIONS = [
  { id: 'usage-guidelines', title: 'Usage guidelines' },
  { id: 'content-standards', title: 'Content standards' },
  { id: 'internationalization', title: 'Internationalization' },
];

/** Spectrum slug to the docs page key that links resolve to. */
const DOCS_KEY_BY_SLUG = Object.entries(COMPONENTS).reduce(
  (bySlug, [key, slug]) => ({ [slug]: key, ...bySlug }),
  {}
);

// ────────────────────────────────────────────────────────────────────────────
//   Links
// ────────────────────────────────────────────────────────────────────────────

const COMPONENT_PATH =
  /^(?:https:\/\/spectrum\.adobe\.com)?\/web\/[a-z]+\/components\/([a-z0-9-]+)\/?(?:#.*)?$/;

/**
 * Points component links at our docs page when we have one, and every other
 * site-relative link at spectrum.adobe.com. Fragments shared across
 * implementations link to `/web/rsp/…`, so the implementation segment is
 * ignored when matching a component.
 */
function resolveHref(href) {
  // Undo Markdown backslash escapes, such as `\&` in query strings.
  const url = href.replace(/\\(.)/g, '$1').replace(PREVIEW_HOST, ORIGIN);
  const component = COMPONENT_PATH.exec(url);
  const docsKey = component && DOCS_KEY_BY_SLUG[component[1]];
  if (docsKey) {
    return `/docs/components-${docsKey}--docs`;
  }
  return url.startsWith('/') ? `${ORIGIN}${url}` : url;
}

const rewriteLinks = (markdown) =>
  markdown.replace(
    /\]\(([^)\s]+)(\s+"[^"]*")?\)/g,
    (_match, href, title = '') => `](${resolveHref(href)}${title})`
  );

// ────────────────────────────────────────────────────────────────────────────
//   Grid tables
// ────────────────────────────────────────────────────────────────────────────

const isSeparator = (line) => /^\+[-=:+]+\+$/.test(line);

/**
 * Splits one grid-table row (all lines between two separators) into cells.
 * Column boundaries are the positions where every line has a `|`.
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
    cells.push(
      chars
        .map((line) =>
          line.slice(start, end).join('').replace(/^ /, '').trimEnd()
        )
        .join('\n')
        .trim()
    );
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

/** Splits a section body into grid tables and loose Markdown. */
function tokenize(body) {
  const tokens = [];
  const lines = body.split('\n').map((line) => line.trimEnd());
  let index = 0;
  while (index < lines.length) {
    if (lines[index].startsWith('+')) {
      const table = [];
      while (index < lines.length && /^[+|]/.test(lines[index])) {
        table.push(lines[index]);
        index += 1;
      }
      tokens.push({ type: 'table', rows: parseGridTable(table) });
      continue;
    }
    const line = lines[index];
    if (line && line !== '---') {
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

// ────────────────────────────────────────────────────────────────────────────
//   Guidance items
// ────────────────────────────────────────────────────────────────────────────

const stripIcons = (text) => text.replace(/:[a-z0-9-]+:/g, '').trim();

const LIST_ITEM = /^\s*(?:[-*+]|\d+\.)\s/;

/**
 * Joins the hard-wrapped lines of each paragraph. Paragraphs that contain
 * list items keep their line breaks.
 */
const unwrap = (markdown) =>
  markdown
    .split(/\n{2,}/)
    .map((paragraph) =>
      paragraph.split('\n').some((line) => LIST_ITEM.test(line))
        ? paragraph
        : paragraph.replace(/\s*\n\s*/g, ' ')
    )
    .join('\n\n')
    .trim();

/** A cell is a `### Title` heading followed by its Markdown body. */
function toItem(cell) {
  const heading = /^#{1,6}\s+(.+)$/m.exec(cell);
  const title = heading ? stripIcons(heading[1]) : undefined;
  const body = rewriteLinks(
    unwrap(heading ? cell.replace(heading[0], '') : cell)
  );
  return title || body ? { ...(title && { title }), body } : undefined;
}

/**
 * Turns a section body into guidance items. Only `Columns` blocks hold
 * guidance; other blocks, such as page `Metadata`, are skipped.
 */
function toItems(body, warn) {
  const items = [];
  let intro = '';
  for (const token of tokenize(body)) {
    if (token.type === 'markdown') {
      intro = [intro, rewriteLinks(unwrap(token.markdown))]
        .filter(Boolean)
        .join('\n\n');
      continue;
    }
    const [header = [], ...rows] = token.rows;
    const block = header.length === 1 ? header[0].trim() : '';
    if (block !== 'Columns') {
      if (block !== 'Metadata') {
        warn(`skipped unsupported block "${block || 'untitled table'}"`);
      }
      continue;
    }
    for (const row of rows) {
      for (const cell of row) {
        const item = cell && toItem(cell);
        if (item) {
          items.push(item);
        }
      }
    }
  }
  return { intro, items };
}

// ────────────────────────────────────────────────────────────────────────────
//   Fetching
// ────────────────────────────────────────────────────────────────────────────

async function fetchMarkdown(url) {
  const response = await fetch(url, {
    headers: { 'User-Agent': 'spectrum-web-components-docs' },
  });
  if (!response.ok) {
    throw new Error(`${response.status} ${response.statusText} for ${url}`);
  }
  const text = await response.text();
  // Edge Delivery answers some missing paths with an HTML shell.
  if (/^\s*<(!doctype|html)/i.test(text)) {
    throw new Error(`HTML instead of Markdown for ${url}`);
  }
  return text;
}

/** Splits a page into `##` sections keyed by their icon-free heading. */
function splitSections(page) {
  const sections = new Map();
  let current;
  for (const line of page.split('\n')) {
    const heading = /^##\s+(.+)$/.exec(line);
    if (heading) {
      current = stripIcons(heading[1]).toLowerCase();
      sections.set(current, '');
    } else if (current) {
      sections.set(current, `${sections.get(current)}${line}\n`);
    }
  }
  return sections;
}

// A section references a fragment either as a bare autolink or inside a
// `Fragment` block table.
const FRAGMENT_LINK =
  /<https:\/\/[^>\s]+?(\/fragments\/components\/[a-z0-9-]+\/[a-z0-9-]+)>/;

async function pullSection(pageSections, { id, title }, pageUrl, warn) {
  const body = pageSections.get(title.toLowerCase());
  if (body === undefined) {
    return undefined;
  }
  const fragment = FRAGMENT_LINK.exec(body);
  const sourceUrl = fragment ? `${ORIGIN}${fragment[1]}` : pageUrl;
  const markdown = fragment ? await fetchMarkdown(`${sourceUrl}.md`) : body;
  const { intro, items } = toItems(markdown, (message) =>
    warn(`${id}: ${message}`)
  );
  if (!intro && !items.length) {
    warn(`${id}: section has no guidance items`);
    return undefined;
  }
  return { id, title, sourceUrl, ...(intro && { intro }), items };
}

async function pullSlug(slug) {
  const warnings = [];
  const warn = (message) => warnings.push(message);
  const sourceUrl = `${ORIGIN}/web/swc/components/${slug}`;
  const pageSections = splitSections(await fetchMarkdown(`${sourceUrl}.md`));
  const results = await Promise.allSettled(
    SECTIONS.map((section) =>
      pullSection(pageSections, section, sourceUrl, warn)
    )
  );
  const sections = results.flatMap((result, index) => {
    if (result.status === 'rejected') {
      warn(`${SECTIONS[index].id}: ${result.reason.message}`);
      return [];
    }
    return result.value ? [result.value] : [];
  });
  return { slug, sourceUrl, sections, warnings };
}

async function main() {
  const slugs = [...new Set(Object.values(COMPONENTS))];
  const results = await Promise.allSettled(slugs.map(pullSlug));
  const bySlug = {};
  let failures = 0;

  results.forEach((result, index) => {
    const slug = slugs[index];
    if (result.status === 'rejected') {
      failures += 1;
      console.warn(`⚠ ${slug}: ${result.reason.message}`);
      return;
    }
    const { warnings, ...guidance } = result.value;
    bySlug[slug] = guidance;
    const summary = guidance.sections
      .map(({ id, items }) => `${id} (${items.length})`)
      .join(', ');
    console.log(`✓ ${slug}: ${summary || 'no guidance sections'}`);
    warnings.forEach((message) => console.warn(`  ⚠ ${slug}: ${message}`));
  });

  const components = Object.fromEntries(
    Object.entries(COMPONENTS)
      .filter(([, slug]) => bySlug[slug]?.sections.length)
      .map(([key, slug]) => [key, bySlug[slug]])
  );

  await mkdir(dirname(OUTPUT_FILE), { recursive: true });
  await writeFile(
    OUTPUT_FILE,
    `${JSON.stringify(
      { origin: ORIGIN, pulledAt: new Date().toISOString(), components },
      null,
      2
    )}\n`
  );
  console.log(
    `Wrote guidance for ${Object.keys(components).length} docs pages (${failures} pages failed) to ${OUTPUT_FILE}`
  );
}

main();
