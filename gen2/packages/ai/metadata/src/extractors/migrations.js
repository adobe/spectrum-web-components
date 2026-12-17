/**
 * Copyright 2026 Adobe. All rights reserved.
 * Licensed under the Apache License, Version 2.0.
 * You may obtain a copy at http://www.apache.org/licenses/LICENSE-2.0
 * Unless required by applicable law or agreed to in writing, software distributed
 * under the License is distributed on an "AS IS" BASIS, WITHOUT WARRANTIES OR
 * CONDITIONS OF ANY KIND, either express or implied.
 */

import { readFile } from 'node:fs/promises';
import { basename, dirname, join, relative } from 'node:path';

import {
  compareNames,
  defaultRootDir,
  readOptional,
  walkFiles,
} from '../paths.js';

const codeSpans = (text) =>
  [...text.matchAll(/`([^`]+)`/g)].map((match) => match[1]);
const attributeNames = (text) => [
  ...new Set(
    codeSpans(text).flatMap((code) => {
      const name = code.match(/^([a-z][\w-]*)(?:=.*)?$/)?.[1];
      return name && !/^(?:sp|swc)-/.test(name) ? [name] : [];
    })
  ),
];
const cssNames = (text) =>
  [...text.matchAll(/--(?:mod|spectrum|swc)-[\w*-]+/g)].map(
    (match) => match[0]
  );

export function parseMigration(markdown, { component, guidePath }) {
  const introduction = markdown
    .slice(markdown.search(/^# /m))
    .split(/^## /m)[0];
  const paragraphs = introduction.split(/\n\s*\n/).map((text) => text.trim());
  const summary =
    paragraphs.find((text) => text && !text.startsWith('#')) ?? '';
  const spTag =
    summary.match(/<\s*(sp-[\w-]+)/)?.[1] ??
    markdown.match(/<\s*(sp-[\w-]+)/)?.[1] ??
    markdown.match(/`(sp-[\w-]+)`/)?.[1] ??
    null;
  const swcTag =
    summary.match(/<\s*(swc-[\w-]+)/)?.[1] ??
    markdown.match(/<\s*(swc-[\w-]+)/)?.[1] ??
    markdown.match(/`(swc-[\w-]+)`/)?.[1] ??
    null;
  const attributeChanges = [];
  const cssVarMappings = [];
  let section = '';
  let headers = [];
  for (const line of markdown.split('\n')) {
    if (/^#{2,4} /.test(line)) {
      section = line.replace(/^#+\s*/, '');
      headers = [];
    }
    if (!line.startsWith('|')) {
      continue;
    }
    const cells = line
      .slice(1, line.lastIndexOf('|'))
      .split(/(?<!\\)\|/)
      .map((cell) => cell.trim().replace(/\\\|/g, '|'));
    if (cells.every((cell) => /^:?-+:?$/.test(cell))) {
      continue;
    }
    if (!headers.length) {
      headers = cells;
      continue;
    }
    const renamed =
      cells.length >= 3 &&
      /Spectrum 1/i.test(headers[1]) &&
      /Spectrum 2/i.test(headers[2]);
    const removed =
      /removed/i.test(section) || /removed.*Spectrum 1/i.test(headers[0]);
    const added = /added/i.test(section);
    const oldCell = renamed ? cells[1] : cells[0];
    const newCell = renamed ? cells[2] : (cells[1] ?? '');
    const oldCss = cssNames(oldCell).filter(
      (name) => !name.startsWith('--swc-')
    );
    const newCss = cssNames(newCell).filter((name) =>
      name.startsWith('--swc-')
    );
    for (const from of oldCss) {
      if (newCss.length === 1) {
        cssVarMappings.push({ from, to: newCss[0] });
      }
    }
    if (!renamed && !removed && !added) {
      continue;
    }
    if (oldCss.length || newCss.length) {
      continue;
    }
    const from = added ? [] : attributeNames(oldCell);
    const to = added ? attributeNames(oldCell) : attributeNames(newCell);
    const description = renamed ? cells[0] : newCell;
    if (added) {
      for (const name of to) {
        attributeChanges.push({
          kind: 'added',
          from: null,
          to: name,
          description,
        });
      }
    } else {
      for (const name of from) {
        attributeChanges.push({
          kind: removed ? 'removed' : 'renamed',
          from: name,
          to: to.length === 1 ? to[0] : null,
          description,
        });
      }
    }
  }
  const unique = (items) => [
    ...new Map(items.map((item) => [JSON.stringify(item), item])).values(),
  ];
  return {
    component,
    spTag,
    swcTag,
    guidePath,
    summary,
    attributeChanges: unique(attributeChanges),
    cssVarMappings: unique(cssVarMappings),
    markdown,
  };
}

export async function extractMigrations({ rootDir = defaultRootDir } = {}) {
  const directory = join(rootDir, 'gen2/packages/swc/components');
  const files = (await walkFiles(directory)).filter(
    (file) => basename(file) === 'migration-guide.mdx'
  );
  return (
    await Promise.all(
      files.map(async (file) => {
        const entry = parseMigration(await readFile(file, 'utf8'), {
          component: basename(dirname(file)),
          guidePath: relative(rootDir, file),
        });
        if (
          entry.swcTag &&
          (await readOptional(join(dirname(file), `${entry.swcTag}.ts`))) ===
            undefined
        ) {
          entry.swcTag = null;
        }
        return entry;
      })
    )
  ).sort(compareNames('component'));
}
