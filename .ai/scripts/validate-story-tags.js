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
 * Validate Storybook stories files in every gen2 scope listed in `.ai/facts.json`
 * (`storyScopes`): swc components and patterns, core controllers and mixins, and icons.
 *
 * Checks (rule IDs in brackets):
 * - [story-tags/unknown] every tag is in `.ai/facts.json` `storyTags`
 * - [story-tags/meta-tag] every stories file declares its scope's meta tag
 *   (`migrated` or `controller`); `*.internal.stories.ts` files are exempt
 * - [story-tags/autodocs-with-mdx] no `autodocs` tag when a per-unit MDX page imports the
 *   stories module, because the MDX page is the docs page
 * - [story-tags/subtitle] the meta has a non-empty plain-text `parameters.docs.subtitle`
 *
 * Story-level JSDoc above story exports is not checked here; the lint workstream's ESLint
 * rule owns it.
 *
 * Only git-tracked stories files are checked (staged new files count).
 *
 * Usage:
 *   node .ai/scripts/validate-story-tags.js
 */

import fs from 'fs';
import path from 'path';
import ts from 'typescript';
import { fileURLToPath } from 'url';

import { readFacts, ROOT, trackedFiles } from './ai-files.js';

/** Every tag `.ai/facts.json` allows. */
export function allowedTags(facts = readFacts()) {
  return new Set(Object.values(facts.storyTags).flat());
}

/**
 * Extract all tag arrays from a file's source text.
 * Returns an array of { tags: string[], line: number } objects.
 */
export function extractTagDeclarations(source) {
  const declarations = [];
  const tagsPattern = /tags:\s*\[([^\]]*)\]/gs;
  let match;

  while ((match = tagsPattern.exec(source)) !== null) {
    const line = source.slice(0, match.index).split('\n').length;
    const tags = [...match[1].matchAll(/['"]([^'"]+)['"]/g)].map((m) => m[1]);
    if (tags.length > 0) {
      declarations.push({ tags, line });
    }
  }

  return declarations;
}

const lineOf = (source, index) => source.slice(0, index).split('\n').length;

/** The value of a named property in an object literal, or `undefined`. */
function propertyValue(object, name) {
  if (!object || !ts.isObjectLiteralExpression(object)) {
    return undefined;
  }
  const property = object.properties.find(
    (p) => ts.isPropertyAssignment(p) && p.name.getText() === name
  );
  return property && unwrap(property.initializer);
}

const unwrap = (node) =>
  ts.isAsExpression(node) ||
  ts.isSatisfiesExpression(node) ||
  ts.isParenthesizedExpression(node)
    ? unwrap(node.expression)
    : node;

/**
 * The `const meta` object literal and its `parameters.docs.subtitle` node, read from the
 * TypeScript AST so a `subtitle` elsewhere in the file doesn't count.
 */
export function findMetaSubtitle(source) {
  const file = ts.createSourceFile(
    'x.ts',
    source,
    ts.ScriptTarget.Latest,
    true
  );
  for (const statement of file.statements) {
    if (!ts.isVariableStatement(statement)) {
      continue;
    }
    for (const declaration of statement.declarationList.declarations) {
      if (declaration.name.getText() !== 'meta' || !declaration.initializer) {
        continue;
      }
      const meta = unwrap(declaration.initializer);
      const subtitle = propertyValue(
        propertyValue(propertyValue(meta, 'parameters'), 'docs'),
        'subtitle'
      );
      return { meta: declaration, subtitle, file };
    }
  }
  return null;
}

/**
 * Check one stories file. `metaTag` is the tag its scope requires; `mdx` is the path of the
 * per-unit MDX page that imports it, if any. Returns error strings.
 */
export function checkStoriesSource({ rel, source, metaTag, mdx, allowed }) {
  const errors = [];
  const declarations = extractTagDeclarations(source);

  if (declarations.length === 0) {
    return [`${rel}:1: story-tags/meta-tag: no tags declarations found`];
  }

  for (const { tags, line } of declarations) {
    for (const tag of tags) {
      if (!allowed.has(tag)) {
        errors.push(
          `${rel}:${line}: story-tags/unknown: unknown tag '${tag}'; allowed tags are listed in .ai/facts.json: ${[...allowed].sort().join(', ')}`
        );
      }
      if (tag === 'autodocs' && mdx) {
        errors.push(
          `${rel}:${line}: story-tags/autodocs-with-mdx: drop 'autodocs'; ${mdx} is the docs page, so autodocs would add a duplicate Docs entry`
        );
      }
    }
  }

  const isInternal = path.basename(rel).includes('.internal.');
  if (!isInternal && !declarations.some(({ tags }) => tags.includes(metaTag))) {
    errors.push(
      `${rel}:1: story-tags/meta-tag: missing required '${metaTag}' tag on the meta object`
    );
  }

  const found = findMetaSubtitle(source);
  if (found) {
    const { meta, subtitle, file } = found;
    const text =
      subtitle &&
      (ts.isStringLiteral(subtitle) ||
        ts.isNoSubstitutionTemplateLiteral(subtitle))
        ? subtitle.text
        : '';
    if (!text.trim()) {
      errors.push(
        `${rel}:${lineOf(source, meta.getStart(file))}: story-tags/subtitle: meta needs a plain-text \`parameters.docs.subtitle\``
      );
    } else if (/\]\(|<a\s/.test(text)) {
      errors.push(
        `${rel}:${lineOf(source, subtitle.getStart(file))}: story-tags/subtitle: \`parameters.docs.subtitle\` can't contain links; put links in the meta JSDoc`
      );
    }
  }

  return errors;
}

/**
 * Map each stories module (repository-relative path) to the MDX page that imports it with
 * `import * as Stories from './stories/<unit>.stories'`.
 */
export function mdxPagesByStories(files = trackedFiles()) {
  const pages = new Map();
  for (const mdx of files.filter(
    (f) => f.startsWith('gen2/') && f.endsWith('.mdx')
  )) {
    const abs = path.join(ROOT, mdx);
    if (!fs.existsSync(abs)) {
      continue;
    }
    const source = fs.readFileSync(abs, 'utf8');
    if (!/<Meta\s+of=/.test(source)) {
      continue;
    }
    for (const m of source.matchAll(
      /import\s+\*\s+as\s+\w+\s+from\s+['"]([^'"]+\.stories)(?:\.ts)?['"]/g
    )) {
      const target = path.posix.join(path.posix.dirname(mdx), `${m[1]}.ts`);
      pages.set(target, mdx);
    }
  }
  return pages;
}

/**
 * Run validation across all stories files in every scope. Returns { errors, fileCount }.
 */
export function validateStoryTags() {
  const facts = readFacts();
  const allowed = allowedTags(facts);
  const files = trackedFiles();
  const pages = mdxPagesByStories(files);
  const errors = [];
  let fileCount = 0;
  for (const { dir, metaTag } of facts.storyScopes) {
    for (const rel of files.filter(
      (f) => f.startsWith(`${dir}/`) && f.endsWith('.stories.ts')
    )) {
      const abs = path.join(ROOT, rel);
      if (!fs.existsSync(abs)) {
        continue;
      }
      fileCount++;
      errors.push(
        ...checkStoriesSource({
          rel,
          source: fs.readFileSync(abs, 'utf8'),
          metaTag,
          mdx: pages.get(rel),
          allowed,
        })
      );
    }
  }
  return { errors, fileCount };
}

if (
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  const { errors, fileCount } = validateStoryTags();
  errors.forEach((error) => console.error(error));
  console.log(`${fileCount} stories file(s), ${errors.length} error(s)`);
  process.exit(errors.length ? 1 : 0);
}
