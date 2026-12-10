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
 * Helpers for replay cases built from merged migration pull requests. The
 * merge commit, its parent (the case base), and the files by kind are read
 * from git history at run time, so they need the full history
 * (`fetch-depth: 0` in CI).
 */

import path from 'node:path';

import { git } from './workspace.mjs';

/**
 * Merged gen2 migration pull requests: number and component folder. Add a
 * pull request here after a migration merges.
 */
const PULL_REQUESTS = [
  [6370, 'meter'],
  [6387, 'tooltip'],
  [6410, 'close-button'],
  [6480, 'color-handle'],
  [6488, 'progress-bar'],
  [6444, 'action-group'],
  [6555, 'card'],
  [6563, 'infield-button'],
  [6726, 'thumbnail'],
  [6896, 'menu-separator'],
  [6914, 'radio-group'],
  [6949, 'menu-item'],
  [6823, 'menu'],
  [6724, 'text-field'],
  [6356, 'popover'],
  [6340, 'action-button'],
];

/**
 * The kind of a file a migration added or changed, or `null` to skip it.
 *
 * @param {string} file - Repository-relative path.
 * @returns {string | null} Kind.
 */
function kindOf(file) {
  if (/^1st-gen\//.test(file)) {
    return null;
  }
  if (/migration-plan\.md$/.test(file)) {
    return 'plans';
  }
  if (/component-accessibility-specification\.md$/.test(file)) {
    return 'specs';
  }
  if (/migration-guide\.mdx$/.test(file)) {
    return 'guides';
  }
  if (/\/test\/.*\.(test|spec|vrt)\.ts$|\.a11y\.spec\.ts$/.test(file)) {
    return 'tests';
  }
  if (/\/stories\//.test(file)) {
    return 'stories';
  }
  if (/\.mdx$/.test(file)) {
    return 'mdx';
  }
  if (/packages\/swc\/components\/.*\.css$/.test(file)) {
    return 'css';
  }
  if (/packages\/core\/components\/.*\.ts$/.test(file)) {
    return 'core';
  }
  if (/packages\/swc\/components\/.*\.ts$/.test(file)) {
    return 'swc';
  }
  return null;
}

/** @type {Record<string, any>[] | undefined} */
let migrations;

/**
 * The merged migrations, read from git history once per run.
 *
 * @returns {Record<string, any>[]} Migrations.
 */
export function loadMigrations() {
  migrations ??= PULL_REQUESTS.flatMap(([pr, component]) => {
    const line = git([
      'log',
      '--all',
      '--format=%H %P',
      `--grep=(#${pr})`,
      '-1',
    ]);
    if (!line) {
      console.warn(`#${pr}: merge commit not found, skipped`);
      return [];
    }
    const [commit, base] = line.split(' ');
    if (!base) {
      console.warn(
        `#${pr}: the parent of the merge commit isn't fetched, skipped`
      );
      return [];
    }
    /** @type {Record<string, string[]>} */
    const files = {};
    for (const row of git([
      'diff',
      '--name-status',
      '--no-renames',
      base,
      commit,
    ]).split('\n')) {
      const [status, file] = row.split('\t');
      const kind = status !== 'D' ? kindOf(file) : null;
      if (kind) {
        (files[kind] ??= []).push(file);
      }
    }
    const prefix = (files.core ?? files.swc ?? [''])[0].startsWith('2nd-gen/')
      ? '2nd-gen'
      : 'gen2';
    return [
      {
        id: component,
        pr,
        component,
        commit: commit.slice(0, 12),
        base: base.slice(0, 12),
        subject: git(['log', '-1', '--format=%s', commit]),
        prefix,
        files,
      },
    ];
  });
  return migrations;
}

/**
 * Whether a path exists at a commit.
 *
 * @param {string} ref - Commit.
 * @param {string} file - Repository-relative path.
 * @returns {boolean} Whether it exists.
 */
export function existsAt(ref, file) {
  try {
    git(['cat-file', '-e', `${ref}:${file}`]);
    return true;
  } catch {
    return false;
  }
}

/**
 * File contents at a commit, skipping files that don't exist there.
 *
 * @param {string} ref - Commit.
 * @param {string[]} files - Repository-relative paths.
 * @returns {{ path: string, text: string }[]} Contents.
 */
export function filesAt(ref, files) {
  return files
    .filter((file) => existsAt(ref, file))
    .map((file) => ({ path: file, text: git(['show', `${ref}:${file}`]) }));
}

/**
 * Operations that copy planning inputs (plan and accessibility specification)
 * from the merge commit when the base commit doesn't have them yet, so the
 * agent replays the build from the same contract the team had.
 *
 * @param {Record<string, any>} migration - Dataset entry.
 * @param {string[]} [kinds] - File kinds to copy.
 * @returns {object[]} Operations.
 */
export function planningInputs(migration, kinds = ['plans', 'specs']) {
  return kinds
    .flatMap((kind) => migration.files[kind] ?? [])
    .map((file) => ({ op: 'show', ref: migration.commit, path: file }));
}

/**
 * The reference solution: the merge commit's version of the given kinds.
 *
 * @param {Record<string, any>} migration - Dataset entry.
 * @param {string[]} kinds - File kinds.
 * @returns {object} An `apply-commit` operation.
 */
export function referenceOp(migration, kinds) {
  return {
    op: 'apply-commit',
    ref: migration.commit,
    paths: kinds.flatMap((kind) => migration.files[kind] ?? []),
  };
}

/**
 * Component source files in a workspace: TypeScript under the core and swc
 * component folders the migration touched, outside tests and stories.
 *
 * @param {import('./workspace.mjs').Workspace} ws - Workspace.
 * @param {Record<string, any>} migration - Dataset entry.
 * @returns {{ path: string, text: string }[]} Sources.
 */
export function componentSources(ws, migration) {
  const dirs = [
    ...new Set(
      [...(migration.files.core ?? []), ...(migration.files.swc ?? [])].map(
        (f) => path.dirname(f)
      )
    ),
  ];
  const listed = ws
    .git([
      'ls-files',
      '--cached',
      '--others',
      '--exclude-standard',
      '--',
      ...dirs,
    ])
    .split('\n')
    .filter(
      (f) =>
        f.endsWith('.ts') &&
        !/\/(test|stories)\//.test(f) &&
        !f.endsWith('.d.ts')
    );
  return [...new Set(listed)]
    .map((file) => ({ path: file, text: ws.read(file) }))
    .filter((f) => f.text !== null);
}

/**
 * The gen1 package folder for a component, by convention.
 *
 * @param {Record<string, any>} migration - Dataset entry.
 * @returns {string} Folder.
 */
export function firstGenDir(migration) {
  const name =
    { 'menu-item': 'menu', 'menu-separator': 'menu', 'radio-group': 'radio' }[
      migration.component
    ] ?? migration.component;
  return `1st-gen/packages/${name}`;
}
