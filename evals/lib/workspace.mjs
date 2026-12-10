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
 * Case workspaces: one detached `git worktree` per case, outside the repository,
 * with dependencies made available without a full install, and removed afterwards.
 */

import { spawnSync } from 'node:child_process';
import {
  copyFileSync,
  existsSync,
  lstatSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  readlinkSync,
  rmSync,
  symlinkSync,
} from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { run, runSync } from './exec.mjs';

export const REPO_ROOT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../..'
);

/** Where case worktrees go unless `--workdir` or `SWC_EVALS_WORKDIR` says otherwise. */
export function defaultWorkdir() {
  return (
    process.env.SWC_EVALS_WORKDIR ??
    path.join(
      process.env.XDG_CACHE_HOME ?? path.join(os.homedir(), '.cache'),
      'swc-evals'
    )
  );
}

/**
 * @param {string[]} args - Git arguments.
 * @param {string} [cwd] - Working directory; defaults to the repository root.
 * @returns {string} Trimmed stdout.
 */
export function git(args, cwd = REPO_ROOT) {
  return runSync('git', args, { cwd });
}

/**
 * Resolves a ref to a full SHA in the source repository.
 *
 * @param {string} ref - A ref, such as `HEAD` or an abbreviated SHA.
 * @returns {string} The full SHA.
 */
export function resolveSha(ref) {
  return git(['rev-parse', '--verify', `${ref}^{commit}`]);
}

/**
 * Lists `node_modules` folders in the source checkout (the root one and nested
 * workspace ones), relative to the repository root.
 *
 * @param {string} root - Source checkout root.
 * @returns {string[]} Relative folder paths.
 */
export function findNodeModules(root) {
  const found = [];
  const skip = new Set(['.git', 'dist', 'storybook-static', '.yarn']);
  const walk = (dir, depth) => {
    if (depth > 5) {
      return;
    }
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (!entry.isDirectory() || skip.has(entry.name)) {
        continue;
      }
      const full = path.join(dir, entry.name);
      if (entry.name === 'node_modules') {
        found.push(path.relative(root, full));
        continue;
      }
      walk(full, depth + 1);
    }
  };
  walk(root, 0);
  return found;
}

/**
 * Mirrors one `node_modules` folder with links. Symlinks are copied with their
 * link text, so relative workspace links (`@adobe/spectrum-wc-core ->
 * ../../gen2/packages/core`) resolve inside the case worktree, not the source
 * checkout. Other entries link to the source by absolute path. Yarn state files
 * are copied, so `yarn <script>` treats the worktree as installed and never
 * writes through a link into the source checkout.
 *
 * @param {string} source - Source `node_modules` folder.
 * @param {string} target - Folder to create.
 */
export function mirrorNodeModules(source, target) {
  mkdirSync(target, { recursive: true });
  for (const entry of readdirSync(source, { withFileTypes: true })) {
    const from = path.join(source, entry.name);
    const to = path.join(target, entry.name);
    if (existsSync(to) || isLink(to)) {
      continue;
    }
    if (entry.isSymbolicLink()) {
      symlinkSync(readlinkSync(from), to);
    } else if (
      entry.isDirectory() &&
      (entry.name.startsWith('@') || entry.name === '.bin')
    ) {
      mirrorNodeModules(from, to);
    } else if (entry.name === '.yarn-state.yml') {
      copyFileSync(from, to);
    } else {
      symlinkSync(from, to);
    }
  }
}

function isLink(file) {
  try {
    return lstatSync(file).isSymbolicLink();
  } catch {
    return false;
  }
}

/**
 * A case workspace. Create it with {@link createWorkspace}.
 */
export class Workspace {
  /**
   * @param {{ dir: string, baseSha: string, setup: string }} options - Workspace fields.
   */
  constructor({ dir, baseSha, setup }) {
    this.dir = dir;
    this.originSha = baseSha;
    this.baseSha = baseSha;
    this.setup = setup;
  }

  /**
   * Commits the case inputs (prepared files, canaries) in the worktree, so the
   * agent starts from a clean tree and the case diff holds only its own changes.
   */
  commitInputs() {
    const status = this.git(['status', '--porcelain', '--untracked-files=all']);
    if (!status) {
      return;
    }
    this.git(['add', '--all']);
    this.git([
      '-c',
      'user.name=swc-evals',
      '-c',
      'user.email=swc-evals@localhost',
      'commit',
      '--quiet',
      '--no-verify',
      '-m',
      'eval: case inputs',
    ]);
    this.baseSha = this.git(['rev-parse', 'HEAD']);
  }

  /**
   * @param {string} rel - Repository-relative path.
   * @returns {string} Absolute path inside the worktree.
   */
  path(rel) {
    return path.join(this.dir, rel);
  }

  /**
   * @param {string} rel - Repository-relative path.
   * @returns {string | null} File contents, or `null` when the file doesn't exist.
   */
  read(rel) {
    const file = this.path(rel);
    return existsSync(file) ? readFileSync(file, 'utf8') : null;
  }

  /**
   * @param {string} rel - Repository-relative path.
   * @returns {boolean} Whether the file exists.
   */
  exists(rel) {
    return existsSync(this.path(rel));
  }

  /**
   * @param {string[]} args - Git arguments.
   * @returns {string} Trimmed stdout.
   */
  git(args) {
    return git(args, this.dir);
  }

  /**
   * Runs a command in the worktree.
   *
   * @param {string} command - Executable.
   * @param {string[]} args - Arguments.
   * @param {{ timeoutMs?: number, env?: NodeJS.ProcessEnv }} [options] - Run options.
   * @returns {ReturnType<typeof run>} The result.
   */
  run(command, args, options = {}) {
    return run(command, args, { cwd: this.dir, ...options });
  }

  /**
   * Runs a Node script from the worktree with the current Node binary.
   *
   * @param {string[]} args - Script path and arguments.
   * @param {{ timeoutMs?: number }} [options] - Run options.
   * @returns {ReturnType<typeof run>} The result.
   */
  node(args, options = {}) {
    return this.run(process.execPath, args, options);
  }

  /**
   * Runs a binary from `node_modules/.bin` in the worktree.
   *
   * @param {string} name - Binary name, such as `stylelint`.
   * @param {string[]} args - Arguments.
   * @param {{ timeoutMs?: number }} [options] - Run options.
   * @returns {ReturnType<typeof run>} The result.
   */
  bin(name, args, options = {}) {
    return this.run(this.path(`node_modules/.bin/${name}`), args, options);
  }

  /**
   * Files that differ from the base commit, including untracked files, as
   * repository-relative paths.
   *
   * @returns {{ status: string, path: string }[]} Changed files.
   */
  changedFiles() {
    const out = runSync(
      'git',
      ['status', '--porcelain=v1', '--untracked-files=all', '--no-renames'],
      { cwd: this.dir, trim: false }
    );
    const files = new Map();
    for (const line of out.split('\n').filter(Boolean)) {
      const status = line.slice(0, 2).trim();
      const file = line.slice(3);
      if (file === 'node_modules' || file.startsWith('node_modules/')) {
        continue;
      }
      files.set(file, status);
    }
    const committed = this.git([
      'diff',
      '--name-status',
      '--no-renames',
      this.baseSha,
      'HEAD',
    ]);
    for (const line of committed.split('\n').filter(Boolean)) {
      const [status, file] = line.split('\t');
      if (!files.has(file)) {
        files.set(file, status);
      }
    }
    return [...files].map(([file, status]) => ({ status, path: file }));
  }

  /**
   * The diff from the base commit to the working tree, untracked files included.
   *
   * @returns {string} A unified diff.
   */
  diff() {
    const parts = [
      this.git(['diff', this.baseSha, '--', '.', ':!node_modules']),
    ];
    const untracked = this.git([
      'ls-files',
      '--others',
      '--exclude-standard',
      '--',
      '.',
      ':!node_modules',
    ]);
    for (const file of untracked.split('\n').filter(Boolean)) {
      const result = spawnSync(
        'git',
        ['diff', '--no-index', '--', '/dev/null', file],
        { cwd: this.dir, encoding: 'utf8' }
      );
      parts.push(result.stdout.trim());
    }
    return parts.filter(Boolean).join('\n');
  }

  /**
   * Restores the worktree to the base commit, keeping dependencies.
   */
  reset() {
    this.baseSha = this.originSha;
    this.git(['checkout', '--quiet', '--force', '--detach', this.baseSha]);
    this.git(['reset', '--quiet', '--hard', this.baseSha]);
    this.git(['clean', '-fdxq', '-e', 'node_modules', '-e', '.yarn']);
    hideEvals(this.dir);
  }
}

/**
 * Where a source `node_modules` folder goes in a worktree: the same path, or
 * the `2nd-gen/` path at a base from before the rename to `gen2/`. Returns
 * `undefined` when the package folder doesn't exist at the base, so no
 * folder is created for it.
 *
 * @param {string} rel - Source folder, relative to the repository root.
 * @param {string} dir - Worktree root.
 * @returns {string | undefined} Target folder, relative to the worktree.
 */
export function mirrorTarget(rel, dir) {
  let target = rel;
  if (
    rel.startsWith('gen2/') &&
    !existsSync(path.join(dir, 'gen2')) &&
    existsSync(path.join(dir, '2nd-gen'))
  ) {
    target = `2nd-gen/${rel.slice('gen2/'.length)}`;
  }
  return existsSync(path.dirname(path.join(dir, target))) ? target : undefined;
}

/**
 * Creates a detached worktree at a commit and makes dependencies available.
 *
 * Setup modes:
 * - `none`: no dependencies.
 * - `mirror` (default): link the source checkout's `node_modules` folders, so
 *   validators, linters, and `tsc` run without an install. Fast, but the
 *   dependencies are the source checkout's, not the base commit's.
 * - `install`: run `yarn install` in the worktree. Slow, exact for old commits.
 *
 * @param {{ workdir: string, runId: string, name: string, baseSha: string, setup?: string }} options - Workspace options.
 * @returns {Promise<Workspace>} The workspace.
 */
export async function createWorkspace({
  workdir,
  runId,
  name,
  baseSha,
  setup = 'mirror',
}) {
  const dir = path.join(workdir, runId, name);
  mkdirSync(path.dirname(dir), { recursive: true });
  if (existsSync(dir)) {
    await removeWorkspace(dir);
  }
  git(['worktree', 'add', '--quiet', '--detach', dir, baseSha]);
  hideEvals(dir);
  if (setup === 'mirror') {
    for (const rel of findNodeModules(REPO_ROOT)) {
      const target = mirrorTarget(rel, dir);
      if (target) {
        mirrorNodeModules(path.join(REPO_ROOT, rel), path.join(dir, target));
      }
    }
    const state = path.join(REPO_ROOT, '.yarn/install-state.gz');
    if (existsSync(state)) {
      mkdirSync(path.join(dir, '.yarn'), { recursive: true });
      copyFileSync(state, path.join(dir, '.yarn/install-state.gz'));
    }
  } else if (setup === 'install') {
    const result = await run('yarn', ['install'], {
      cwd: dir,
      timeoutMs: 15 * 60_000,
    });
    if (result.code !== 0) {
      throw new Error(
        `yarn install failed in ${dir}: ${result.stderr || result.stdout}`
      );
    }
  }
  return new Workspace({ dir, baseSha, setup });
}

/**
 * Removes `evals/` from a case worktree, so answer keys stay out of the agent's
 * view (an agent that can read the graders could game them), and marks the
 * files skip-worktree so the removal isn't part of the case diff.
 *
 * @param {string} dir - Worktree folder.
 */
function hideEvals(dir) {
  const files = git(['ls-files', '--', 'evals'], dir);
  if (files) {
    git(['update-index', '--skip-worktree', '--', ...files.split('\n')], dir);
  }
  rmSync(path.join(dir, 'evals'), { recursive: true, force: true });
}

/**
 * Removes a case worktree and its folder.
 *
 * @param {string} dir - Worktree folder.
 */
export async function removeWorkspace(dir) {
  try {
    git(['worktree', 'remove', '--force', dir]);
  } catch {
    // Not registered, or already gone: remove the folder below.
  }
  rmSync(dir, { recursive: true, force: true });
  try {
    git(['worktree', 'prune']);
  } catch {
    // Nothing to prune.
  }
}
