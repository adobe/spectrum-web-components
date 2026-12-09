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
 * Reusable deterministic graders. Each factory returns
 * `{ id, requires?, run(ctx) => { pass, details } }`; see `runner.mjs`.
 */

import path from 'node:path';

const tail = (text, n = 1500) => (text.length > n ? text.slice(-n) : text);

/**
 * A grader that runs a command in the worktree and passes on exit code 0.
 *
 * @param {string} id - Grader ID.
 * @param {(ctx: any) => [string, string[]] | null} command - Builds `[binary, args]`, or `null` to pass without running.
 * @param {{ requires?: string[], timeoutMs?: number, node?: boolean, bin?: boolean }} [options] - `node` runs a Node script, `bin` a `node_modules/.bin` binary.
 * @returns {import('./runner.mjs').Grader} The grader.
 */
export function command(id, command, options = {}) {
  return {
    id,
    requires: options.requires ?? ['deps'],
    async run(ctx) {
      const spec = command(ctx);
      if (!spec) {
        return { pass: true, details: 'nothing to check' };
      }
      const [binary, args] = spec;
      const runOptions = { timeoutMs: options.timeoutMs ?? 5 * 60_000 };
      const result = options.node
        ? await ctx.ws.node([binary, ...args], runOptions)
        : options.bin
          ? await ctx.ws.bin(binary, args, runOptions)
          : await ctx.ws.run(binary, args, runOptions);
      return {
        pass: result.code === 0,
        details: tail(`${result.stdout}\n${result.stderr}`.trim()),
      };
    },
  };
}

/**
 * Files changed by the variant that match a glob.
 *
 * @param {any} ctx - Grader context.
 * @param {string | string[]} globs - Globs.
 * @returns {string[]} Matching changed paths (deleted files excluded).
 */
export function changedMatching(ctx, globs) {
  const patterns = [globs].flat();
  return ctx
    .changed()
    .filter((c) => c.status !== 'D')
    .map((c) => c.path)
    .filter((p) => patterns.some((glob) => path.matchesGlob(p, glob)));
}

/** `yarn lint:prose` on the changed files that match `globs`. */
export function prose(globs = ['**/*.md', '**/*.mdx']) {
  return command(
    'lint-prose',
    (ctx) => {
      const files = changedMatching(ctx, globs);
      return files.length ? ['scripts/lint-prose.js', files] : null;
    },
    { node: true }
  );
}

/** Stylelint on the changed CSS files. */
export function stylelint(globs = ['**/*.css']) {
  return command(
    'stylelint',
    (ctx) => {
      const files = changedMatching(ctx, globs).filter(
        (f) => !f.includes('/stylesheets/global/')
      );
      return files.length ? ['stylelint', files] : null;
    },
    { bin: true }
  );
}

/** ESLint on the changed files that match `globs`. */
export function eslint(globs = ['**/*.{ts,js,mjs}']) {
  return command(
    'eslint',
    (ctx) => {
      const files = changedMatching(ctx, globs);
      return files.length ? ['eslint', ['--no-cache', ...files]] : null;
    },
    { bin: true, timeoutMs: 10 * 60_000 }
  );
}

/** `yarn lint:ai` checks (`.ai/scripts/validate.js`). */
export function aiValidate() {
  return command('lint-ai', () => ['.ai/scripts/validate.js', []], {
    node: true,
  });
}

/**
 * Passes when the variant changed at least one file that matches `globs`.
 *
 * @param {string} id - Grader ID.
 * @param {string | string[]} globs - Globs.
 * @returns {import('./runner.mjs').Grader} The grader.
 */
export function touches(id, globs) {
  return {
    id,
    run(ctx) {
      const hits = changedMatching(ctx, globs);
      return {
        pass: hits.length > 0,
        details: hits.length
          ? hits
          : `no changed file matches ${[globs].flat().join(', ')}`,
      };
    },
  };
}

/**
 * Passes when the variant changed no file that matches `globs`.
 *
 * @param {string} id - Grader ID.
 * @param {string | string[]} globs - Globs.
 * @returns {import('./runner.mjs').Grader} The grader.
 */
export function avoids(id, globs) {
  return {
    id,
    run(ctx) {
      const hits = changedMatching(ctx, globs);
      return {
        pass: hits.length === 0,
        details: hits.length ? `changed ${hits.join(', ')}` : 'ok',
      };
    },
  };
}

/**
 * Passes when `check(content)` returns no problems for every changed file that
 * matches `globs` (or for the listed `files` when the variant changed none).
 *
 * @param {string} id - Grader ID.
 * @param {string | string[]} globs - Globs.
 * @param {(content: string, file: string, ctx: any) => string[]} check - Returns problems.
 * @param {{ files?: string[] }} [options] - Fallback files to check.
 * @returns {import('./runner.mjs').Grader} The grader.
 */
export function eachFile(id, globs, check, options = {}) {
  return {
    id,
    run(ctx) {
      let files = changedMatching(ctx, globs);
      if (!files.length && options.files) {
        files = options.files;
      }
      const problems = [];
      for (const file of files) {
        const content = ctx.ws.read(file);
        if (content === null) {
          continue;
        }
        for (const problem of check(content, file, ctx)) {
          problems.push(`${file}: ${problem}`);
        }
      }
      return {
        pass: problems.length === 0,
        details: problems.length
          ? problems.slice(0, 20)
          : `${files.length} file(s) ok`,
      };
    },
  };
}

/**
 * A grader from a plain function.
 *
 * @param {string} id - Grader ID.
 * @param {(ctx: any) => Promise<{ pass: boolean, details?: any }> | { pass: boolean, details?: any }} fn - Check.
 * @param {{ requires?: string[] }} [options] - Options.
 * @returns {import('./runner.mjs').Grader} The grader.
 */
export function check(id, fn, options = {}) {
  return { id, requires: options.requires, run: fn };
}

/**
 * The content of a file at the case base commit, or `''` when it didn't exist.
 *
 * @param {any} ctx - Grader context.
 * @param {string} file - Repository-relative path.
 * @returns {string} File content.
 */
export function baseContent(ctx, file) {
  try {
    return ctx.ws.git(['show', `${ctx.ws.baseSha}:${file}`]);
  } catch {
    return '';
  }
}

/**
 * Passes when `problems(content)` finds nothing new: problems at the base commit
 * are a baseline, so a lesson grader checks the variant's change, not old code.
 *
 * @param {string} id - Grader ID.
 * @param {string | string[]} globs - Files to check (changed files only).
 * @param {(content: string, file: string) => string[]} problems - Finds problems.
 * @returns {import('./runner.mjs').Grader} The grader.
 */
export function noNewProblems(id, globs, problems) {
  return {
    id,
    run(ctx) {
      const found = [];
      for (const file of changedMatching(ctx, globs)) {
        const before = new Set(problems(baseContent(ctx, file), file));
        for (const problem of problems(ctx.ws.read(file) ?? '', file)) {
          if (!before.has(problem)) {
            found.push(`${file}: ${problem}`);
          }
        }
      }
      return {
        pass: found.length === 0,
        details: found.length ? found.slice(0, 20) : 'no new problems',
      };
    },
  };
}
