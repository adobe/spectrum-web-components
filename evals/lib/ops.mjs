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
 * File operations that cases use to prepare a workspace, and that dry runs use to
 * apply a reference ("gold") or a seeded bad solution instead of an agent.
 *
 * Each operation is a plain object, so cases can live in JSON:
 *
 * - `{ op: 'write', path, content }`: create or overwrite a file
 * - `{ op: 'append', path, text }`: append text to a file
 * - `{ op: 'replace', path, find, replace, all? }`: replace literal text; fails
 *   when `find` is missing, so a case can't silently go stale
 * - `{ op: 'regex', path, pattern, flags?, replace, optional? }`: regular
 *   expression replace; fails when nothing matches unless `optional`
 * - `{ op: 'delete', path }`: delete a file or folder
 * - `{ op: 'move', path, to }`: rename a file
 * - `{ op: 'show', ref, path, to? }`: write a file's content at a commit
 * - `{ op: 'apply-commit', ref, paths? }`: apply the diff from the base commit
 *   to `ref` (limited to `paths`), as a reference solution for a replay
 * - `{ op: 'node', args }`: run a Node script in the worktree
 * - `{ op: 'git', args }`: run git in the worktree
 * - `{ op: 'call', fn }`: run `await fn(workspace)` (JavaScript cases only)
 */

import {
  mkdirSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import path from 'node:path';

import { runSync } from './exec.mjs';

/**
 * Applies operations to a workspace, in order.
 *
 * @param {import('./workspace.mjs').Workspace} ws - Target workspace.
 * @param {object[]} ops - Operations.
 */
export async function applyOps(ws, ops = []) {
  for (const op of ops) {
    if (op.op === 'call') {
      await op.fn(ws);
    } else {
      applyOp(ws, op);
    }
  }
}

/**
 * Applies one operation.
 *
 * @param {import('./workspace.mjs').Workspace} ws - Target workspace.
 * @param {Record<string, any>} op - Operation.
 */
export function applyOp(ws, op) {
  const file = op.path ? ws.path(op.path) : null;
  switch (op.op) {
    case 'write':
      mkdirSync(path.dirname(file), { recursive: true });
      writeFileSync(file, op.content);
      return;
    case 'append':
      writeFileSync(file, readFileSync(file, 'utf8') + op.text);
      return;
    case 'replace': {
      const source = readFileSync(file, 'utf8');
      if (!source.includes(op.find)) {
        throw new Error(
          `replace: ${op.path} doesn't contain ${JSON.stringify(op.find)}`
        );
      }
      writeFileSync(
        file,
        op.all
          ? source.split(op.find).join(op.replace)
          : source.replace(op.find, () => op.replace)
      );
      return;
    }
    case 'regex': {
      const source = readFileSync(file, 'utf8');
      const pattern = new RegExp(op.pattern, op.flags ?? '');
      if (!pattern.test(source)) {
        if (op.optional) {
          return;
        }
        throw new Error(`regex: ${op.path} doesn't match /${op.pattern}/`);
      }
      writeFileSync(
        file,
        source.replace(new RegExp(op.pattern, op.flags ?? ''), op.replace)
      );
      return;
    }
    case 'delete':
      rmSync(file, { recursive: true, force: true });
      return;
    case 'move': {
      const to = ws.path(op.to);
      mkdirSync(path.dirname(to), { recursive: true });
      renameSync(file, to);
      return;
    }
    case 'show': {
      const to = ws.path(op.to ?? op.path);
      mkdirSync(path.dirname(to), { recursive: true });
      writeFileSync(to, ws.git(['show', `${op.ref}:${op.path}`]) + '\n');
      return;
    }
    case 'apply-commit': {
      const diff = runSync(
        'git',
        [
          'diff',
          '--binary',
          '--no-renames',
          ws.baseSha,
          op.ref,
          '--',
          ...(op.paths ?? ['.']),
        ],
        { cwd: ws.dir }
      );
      if (diff) {
        runSync('git', ['apply', '--whitespace=nowarn', '-'], {
          cwd: ws.dir,
          input: diff + '\n',
        });
      }
      return;
    }
    case 'node':
      runSync(process.execPath, op.args, { cwd: ws.dir });
      return;
    case 'git':
      runSync('git', op.args, { cwd: ws.dir });
      return;
    default:
      throw new Error(`Unknown operation: ${JSON.stringify(op)}`);
  }
}
