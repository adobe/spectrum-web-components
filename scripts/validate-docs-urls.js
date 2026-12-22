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
 * Validate the docs links in gen2 source (`gen2/packages/core` and
 * `gen2/packages/swc`, excluding tests and stories).
 *
 * 1. **No literal docs URLs.** Source builds docs links with `docsUrl(slug)`
 *    or `componentDocsHref(element)` from `core/utils/docs-href.ts`. A literal
 *    `https://spectrum-web-components.adobe.com/?path=...` anywhere else fails.
 * 2. **Every literal slug names a docs page.** Each `docsUrl('<slug>')` call
 *    and each `static docsSlug = '<slug>'` must match a Storybook docs id that
 *    exists, built from the stories `title` and MDX `<Meta title>` values.
 * 3. **Every element links to its own page.** For each class that declares
 *    `tagName = 'swc-<name>'`, the slug that `componentDocsHref()` derives
 *    (`docsSlug`, else `components-<name>`) must exist.
 *
 * Usage: `yarn validate:docs-urls`
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');

/** The only file allowed to contain the docs origin. */
export const HELPER_FILE = 'gen2/packages/core/utils/docs-href.ts';

const SOURCE_ROOTS = ['gen2/packages/core', 'gen2/packages/swc'];

const LITERAL_DOCS_URL = /spectrum-web-components\.adobe\.com\/\?path=/;

/**
 * Storybook title prefixes, matching `gen2/packages/swc/.storybook/main.ts`.
 * Each entry maps a directory (relative to the repo root) to its prefix.
 */
const TITLE_PREFIXES = [
  ['gen2/packages/swc/components', 'Components'],
  ['gen2/packages/swc/patterns', 'Patterns'],
  ['gen2/packages/core', 'Core'],
  ['gen2/packages/swc/.storybook/learn-about-swc', 'Learn about SWC'],
  ['gen2/packages/swc/.storybook/guides', 'Guides'],
  ['gen2/packages/swc/.storybook/resources', 'Resources'],
];

/**
 * Storybook's id sanitizer (`@storybook/csf` `sanitize`).
 *
 * @param {string} value - A title.
 * @returns {string} The kebab-case id segment.
 */
export function sanitize(value) {
  return value
    .toLowerCase()
    .replace(/[ ’–—―′¿'`~!@#$%^&*()_|+\-=?;:'",.<>{}[\]\\/]/gi, '-')
    .replace(/-+/g, '-')
    .replace(/^-+/, '')
    .replace(/-+$/, '');
}

function walk(dir, predicate, skipDirs, out = []) {
  let entries;
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return out;
  }
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!skipDirs.has(entry.name)) {
        walk(full, predicate, skipDirs, out);
      }
    } else if (entry.isFile() && predicate(full)) {
      out.push(full);
    }
  }
  return out;
}

/**
 * Collects the docs ids of every Storybook page from stories titles and MDX
 * `<Meta title>` values.
 *
 * @param {Array<{ relPath: string, content: string }>} files - Stories and MDX files.
 * @returns {Set<string>} Docs ids without the `--docs` suffix.
 */
export function collectDocsIds(files) {
  const ids = new Set();
  for (const { relPath, content } of files) {
    const prefix = TITLE_PREFIXES.find(([dir]) =>
      relPath.startsWith(`${dir}/`)
    )?.[1];
    if (!prefix) {
      continue;
    }
    const titles = relPath.endsWith('.mdx')
      ? [...content.matchAll(/<Meta\s+title=["']([^"']+)["']/g)]
      : [...content.matchAll(/^\s*title:\s*['"]([^'"]+)['"]/gm)];
    for (const [, title] of titles) {
      ids.add(sanitize(`${prefix}/${title}`));
    }
  }
  return ids;
}

/**
 * Checks one source file.
 *
 * @param {string} relPath - Path relative to the repo root.
 * @param {string} content - File content.
 * @param {Set<string>} docsIds - Known docs ids.
 * @returns {string[]} Error messages.
 */
export function checkSource(relPath, content, docsIds) {
  const errors = [];
  const lines = content.split('\n');
  if (relPath !== HELPER_FILE) {
    lines.forEach((line, index) => {
      if (LITERAL_DOCS_URL.test(line)) {
        errors.push(
          `${relPath}:${index + 1}: literal docs URL. Use docsUrl('<slug>') or componentDocsHref(this) from @adobe/spectrum-wc-core/utils.js.`
        );
      }
    });
  }
  const lineOf = (offset) => content.slice(0, offset).split('\n').length;
  for (const match of content.matchAll(
    /\bdocsUrl\(\s*['"]([^'"]+)['"]\s*\)/g
  )) {
    if (!docsIds.has(match[1])) {
      errors.push(
        `${relPath}:${lineOf(match.index)}: docsUrl('${match[1]}') names no docs page.`
      );
    }
  }
  const docsSlug = content.match(/\bdocsSlug\s*=\s*['"]([^'"]+)['"]/);
  if (docsSlug && !docsIds.has(docsSlug[1])) {
    errors.push(
      `${relPath}:${lineOf(docsSlug.index)}: docsSlug '${docsSlug[1]}' names no docs page.`
    );
  }
  const tagName = content.match(/\btagName\s*=\s*['"]swc-([a-z0-9-]+)['"]/);
  if (tagName && !docsSlug && !docsIds.has(`components-${tagName[1]}`)) {
    errors.push(
      `${relPath}:${lineOf(tagName.index)}: <swc-${tagName[1]}> would link to components-${tagName[1]}, which names no docs page. Declare \`static override readonly docsSlug = '<slug>'\`.`
    );
  }
  return errors;
}

function read(file) {
  return {
    relPath: path.relative(repoRoot, file).split(path.sep).join('/'),
    content: fs.readFileSync(file, 'utf8'),
  };
}

function main() {
  const skipDocs = new Set(['node_modules', 'dist']);
  const docsFiles = SOURCE_ROOTS.flatMap((root) =>
    walk(
      path.join(repoRoot, root),
      (file) => file.endsWith('.stories.ts') || file.endsWith('.mdx'),
      skipDocs
    )
  ).map(read);
  const docsIds = collectDocsIds(docsFiles);

  const skipSource = new Set([
    'node_modules',
    'dist',
    'test',
    'stories',
    '.storybook',
  ]);
  const sources = SOURCE_ROOTS.flatMap((root) =>
    walk(
      path.join(repoRoot, root),
      (file) =>
        file.endsWith('.ts') &&
        !file.endsWith('.d.ts') &&
        !file.endsWith('.stories.ts') &&
        !file.endsWith('.test.ts'),
      skipSource
    )
  ).map(read);

  const errors = sources.flatMap(({ relPath, content }) =>
    checkSource(relPath, content, docsIds)
  );
  if (errors.length) {
    console.error(`validate:docs-urls found ${errors.length} problem(s):\n`);
    for (const error of errors) {
      console.error(`  ${error}`);
    }
    process.exit(1);
  }
  console.log(
    `validate:docs-urls: ${sources.length} source files checked against ${docsIds.size} docs pages.`
  );
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main();
}
