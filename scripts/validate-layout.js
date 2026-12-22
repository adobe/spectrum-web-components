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
 * Layout checker for gen2 units, driven by `gen2/components.manifest.json`.
 *
 * Every gen2 unit (core component, swc component, pattern) has an entry with a `kind`, its
 * `elements`, and `exceptions` for intentional deviations from the Badge layout. Known gaps
 * that should be filled are listed in `todo`. The checker derives the expected files from
 * the kind and elements and reports (rule IDs in brackets):
 *
 * - [layout/missing] an expected file that doesn't exist and isn't an exception or todo
 * - [layout/unlisted] a unit directory that the manifest doesn't list
 * - [layout/stale-exception] an exception or todo for a file that now exists, or a check
 *   that doesn't apply to the unit's kind
 * - [layout/manifest] a malformed entry (unknown kind or genre, missing elements, missing
 *   directory)
 *
 * Kinds:
 * - `full`: one element, with a core base class
 * - `multi-element`: two or more elements in one folder, each with its own files
 * - `css-only`: no custom element; styles ship as CSS classes (link, typography)
 * - `composition`: no custom element; documents how other elements compose (forms)
 * - `internal`: dev-only docs (`*.internal.mdx`, `*.internal.stories.ts`), not published
 * - `core-only`: a core base class with no swc element yet
 *
 * Usage:
 *   node scripts/validate-layout.js
 */

import { execFileSync } from 'child_process';
import { existsSync, readFileSync } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const MANIFEST_FILE = path.join(ROOT, 'gen2/components.manifest.json');

export const GENRES = new Set(['component', 'pattern']);

export const KINDS = new Set([
  'full',
  'multi-element',
  'css-only',
  'composition',
  'internal',
  'core-only',
]);

/** Folders that hold units. Every direct child must be listed in the manifest. */
export const UNIT_ROOTS = [
  'gen2/packages/swc/components',
  'gen2/packages/core/components',
  'gen2/packages/swc/patterns/*',
];

const pascal = (tag) =>
  tag
    .replace(/^swc-/, '')
    .split('-')
    .map((part) => part[0].toUpperCase() + part.slice(1))
    .join('');

const normalizeElement = (element) =>
  typeof element === 'string'
    ? { tag: element, dir: '' }
    : { dir: '', ...element };

/**
 * Expected files for one unit, as `[{ check, file }]`. `check` names the requirement so an
 * exception can waive it, for example `css:swc-icon` or `migration-guide`.
 */
export function expectedFiles(unit) {
  const expected = [];
  const add = (check, file) => expected.push({ check, file });
  const stem = unit.stem ?? path.posix.basename(unit.path ?? unit.core);
  const dir = unit.path;
  const elements = (unit.elements ?? []).map(normalizeElement);

  if (unit.kind === 'core-only') {
    for (const { tag } of elements) {
      add(`core:${tag}`, `${unit.core}/${pascal(tag)}.base.ts`);
    }
    return expected;
  }

  for (const { tag, dir: sub } of elements) {
    const base = sub ? `${dir}/${sub}` : dir;
    add(`class:${tag}`, `${base}/${pascal(tag)}.ts`);
    add(`css:${tag}`, `${base}/${tag.replace(/^swc-/, '')}.css`);
    add(`register:${tag}`, `${base}/${tag}.ts`);
  }
  if (elements.length) {
    // The class barrel is a sibling file next to the unit folder (`components/badge.ts`).
    add('index', `${path.posix.dirname(dir)}/${path.posix.basename(dir)}.ts`);
  }

  const internal = unit.kind === 'internal' ? '.internal' : '';
  add('stories', `${dir}/stories/${stem}${internal}.stories.ts`);
  add('mdx', `${dir}/${stem}${internal}.mdx`);
  add('vrt', `${dir}/test/vrt/${stem}.vrt.ts`);
  if (unit.kind !== 'internal' || elements.length) {
    add('test', `${dir}/test/${stem}.test.ts`);
    add('a11y', `${dir}/test/${stem}.a11y.spec.ts`);
  }
  if (unit.genre === 'component' && unit.kind !== 'internal') {
    add('migration-guide', `${dir}/migration-guide.mdx`);
  }
  const needsCore =
    unit.genre === 'component' &&
    (unit.kind === 'full' || unit.kind === 'multi-element');
  if (needsCore && !unit.core) {
    // Without `core`, the base class is expected in the default folder; one `core`
    // exception waives the whole base. Core components have no barrel.
    const core = `gen2/packages/core/components/${stem}`;
    for (const { tag } of elements) {
      add('core', `${core}/${pascal(tag)}.base.ts`);
    }
  }
  if (unit.core) {
    for (const { tag } of elements) {
      add(`core:${tag}`, `${unit.core}/${pascal(tag)}.base.ts`);
    }
  }
  return expected;
}

/**
 * Check a manifest against the tracked files. `files` is a list of repository-relative
 * paths. Returns error strings.
 */
export function checkLayout(manifest, files) {
  const errors = [];
  const fileSet = new Set(files);
  const dirSet = new Set();
  for (const file of files) {
    let dir = path.posix.dirname(file);
    while (dir !== '.' && !dirSet.has(dir)) {
      dirSet.add(dir);
      dir = path.posix.dirname(dir);
    }
  }
  const where = 'gen2/components.manifest.json';
  const listed = new Set(manifest.supportDirs ?? []);

  for (const [name, unit] of Object.entries(manifest.units)) {
    const label = `${where}: ${name}`;
    if (!KINDS.has(unit.kind)) {
      errors.push(`${label}: layout/manifest: unknown kind '${unit.kind}'`);
      continue;
    }
    if (!GENRES.has(unit.genre)) {
      errors.push(
        `${label}: layout/manifest: genre must be one of ${[...GENRES].join(', ')}, not '${unit.genre}'`
      );
      continue;
    }
    for (const key of ['path', 'core']) {
      if (unit[key]) {
        listed.add(unit[key]);
        if (!dirSet.has(unit[key])) {
          errors.push(
            `${label}: layout/manifest: ${key} '${unit[key]}' doesn't exist`
          );
        }
      }
    }
    if (unit.kind === 'core-only' ? !unit.core || unit.path : !unit.path) {
      errors.push(
        `${label}: layout/manifest: kind '${unit.kind}' needs ${unit.kind === 'core-only' ? '`core` and no `path`' : '`path`'}`
      );
      continue;
    }
    const count = (unit.elements ?? []).length;
    const needs = {
      full: count === 1,
      'multi-element': count >= 2,
      'css-only': count === 0,
      composition: count === 0,
      'core-only': count >= 1,
      internal: true,
    };
    if (!needs[unit.kind]) {
      errors.push(
        `${label}: layout/manifest: kind '${unit.kind}' doesn't match ${count} element(s)`
      );
    }

    const expected = expectedFiles(unit);
    const waived = new Map([
      ...Object.entries(unit.exceptions ?? {}).map(([check, reason]) => [
        check,
        { type: 'exception', reason },
      ]),
      ...Object.entries(unit.todo ?? {}).map(([check, reason]) => [
        check,
        { type: 'todo', reason },
      ]),
    ]);
    const checks = new Set(expected.map((entry) => entry.check));
    for (const { check, file } of expected) {
      const present =
        check === 'vrt'
          ? files.some(
              (f) =>
                f.startsWith(`${unit.path}/test/vrt/`) && f.endsWith('.vrt.ts')
            )
          : fileSet.has(file);
      const waiver = waived.get(check);
      if (!present && !waiver) {
        errors.push(
          `${file}: layout/missing: expected by kind '${unit.kind}' (check '${check}'); add the file, or record an exception or todo for '${check}' in ${where}`
        );
      } else if (present && waiver) {
        errors.push(
          `${label}: layout/stale-exception: '${check}' is listed as ${waiver.type}, but ${file} exists; remove the entry`
        );
      }
    }
    for (const [check, waiver] of waived) {
      if (!checks.has(check)) {
        errors.push(
          `${label}: layout/stale-exception: ${waiver.type} '${check}' doesn't apply to kind '${unit.kind}'`
        );
      }
    }
  }

  const roots = UNIT_ROOTS.flatMap((pattern) =>
    pattern.endsWith('/*')
      ? [...dirSet].filter(
          (d) => path.posix.dirname(d) === pattern.slice(0, -2)
        )
      : [pattern]
  );
  // A pattern family folder that is itself a unit (forms) has no unit subfolders.
  for (const root of roots.filter((r) => !listed.has(r))) {
    for (const dir of [...dirSet].filter(
      (d) => path.posix.dirname(d) === root
    )) {
      if (!listed.has(dir)) {
        errors.push(
          `${dir}: layout/unlisted: directory isn't a unit in ${where}; add an entry with its kind`
        );
      }
    }
  }
  return errors;
}

export function validateLayout() {
  const manifest = JSON.parse(readFileSync(MANIFEST_FILE, 'utf8'));
  const files = execFileSync('git', ['ls-files', '-z', 'gen2/packages'], {
    cwd: ROOT,
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  })
    .split('\0')
    .filter((f) => f && existsSync(path.join(ROOT, f)));
  return {
    errors: checkLayout(manifest, files),
    unitCount: Object.keys(manifest.units).length,
  };
}

if (
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  const { errors, unitCount } = validateLayout();
  errors.forEach((error) => console.error(error));
  console.log(`${unitCount} unit(s), ${errors.length} error(s)`);
  process.exit(errors.length ? 1 : 0);
}
