// Copyright 2026 Adobe. All rights reserved.
// This file is licensed to you under the Apache License, Version 2.0 (the "License");
// you may not use this file except in compliance with the License. You may obtain a copy
// of the License at http://www.apache.org/licenses/LICENSE-2.0
//
// Unless required by applicable law or agreed to in writing, software distributed under
// the License is distributed on an "AS IS" BASIS, WITHOUT WARRANTIES OR REPRESENTATIONS
// OF ANY KIND, either express or implied. See the License for the specific language
// governing permissions and limitations under the License.

/**
 * Validates that the .cursor/ and .claude/ adapter symlinks correctly point to
 * their .ai/ canonical sources.
 *
 * Claude rules: a real directory (.claude/rules/) whose entries are symlinks to the
 *   generated Copilot files in .github/instructions/, written by `sync.js`. A directory
 *   symlink here makes the Copilot CLI load every rule twice and hides the memory lessons
 *   from Claude Code.
 * Claude skills: directory symlink (.claude/skills → ../.ai/skills)
 * Cursor skills: directory symlink (.cursor/skills → ../.ai/skills)
 *
 * Cursor rules (.cursor/rules/*.mdc) are generated files, not symlinks: `sync.js` writes
 * them and `sync.js --check` verifies them. A leftover per-file symlink tracked by git is
 * an error.
 *
 * Returns { errors, fileCount } for integration with validate.js.
 */

import { existsSync, lstatSync, readlinkSync } from 'fs';
import { dirname, join, posix, resolve } from 'path';

import { trackedFiles } from './ai-files.js';

const ROOT = new URL('../../', import.meta.url).pathname.replace(/\/$/, '');

function checkDirectorySymlink(linkPath, expectedTarget, errors) {
  const rel = linkPath.replace(ROOT + '/', '');
  if (!existsSync(linkPath)) {
    errors.push(
      `${rel} does not exist; recreate it with: ln -s ${expectedTarget} ${rel}`
    );
    return;
  }
  const stat = lstatSync(linkPath);
  if (!stat.isSymbolicLink()) {
    errors.push(`${rel} exists but is not a symlink`);
    return;
  }
  const actual = readlinkSync(linkPath);
  if (actual !== expectedTarget) {
    errors.push(`${rel} points to "${actual}", expected "${expectedTarget}"`);
  }
}

function checkNoCursorRuleSymlinks(errors) {
  // Only tracked entries: an untracked local file never reaches the repository.
  const files = trackedFiles().filter(
    (f) => posix.dirname(f) === '.cursor/rules'
  );
  for (const file of files) {
    let stat;
    try {
      stat = lstatSync(join(ROOT, file));
    } catch {
      continue;
    }
    if (stat.isSymbolicLink()) {
      errors.push(
        `${file} is a symlink; Cursor rules are generated now, so run \`yarn ai:sync\``
      );
    }
  }
  return files.length;
}

function checkClaudeRules(errors) {
  const dir = join(ROOT, '.claude/rules');
  if (!existsSync(dir)) {
    errors.push('.claude/rules does not exist; run `yarn ai:sync`');
    return 0;
  }
  if (lstatSync(dir).isSymbolicLink()) {
    errors.push(
      '.claude/rules is a directory symlink; run `yarn ai:sync` to replace it with per-file links'
    );
    return 0;
  }
  const files = trackedFiles().filter(
    (f) => posix.dirname(f) === '.claude/rules'
  );
  for (const file of files) {
    const abs = join(ROOT, file);
    let stat;
    try {
      stat = lstatSync(abs);
    } catch {
      continue;
    }
    const target = stat.isSymbolicLink() ? readlinkSync(abs) : null;
    if (
      !target ||
      !target.startsWith('../../.github/instructions/') ||
      !existsSync(resolve(dirname(abs), target))
    ) {
      errors.push(
        `${file} must be a symlink to a generated file in .github/instructions/; run \`yarn ai:sync\``
      );
    }
  }
  return files.length;
}

/**
 * Run validation across all adapter symlinks. Returns { errors, fileCount }.
 */
export function validateSymlinks() {
  const errors = [];

  const claudeRules = checkClaudeRules(errors);
  checkDirectorySymlink(join(ROOT, '.claude/skills'), '../.ai/skills', errors);
  checkDirectorySymlink(join(ROOT, '.cursor/skills'), '../.ai/skills', errors);
  const cursorRules = checkNoCursorRuleSymlinks(errors);

  return { errors, fileCount: 2 + claudeRules + cursorRules };
}
