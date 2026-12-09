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
 * Reference checker for agent-facing and contributor Markdown.
 *
 * A stale reference silently misleads an agent: it runs a script that doesn't exist, imports
 * a renamed package, or looks for a moved file, and nothing reports it. Every check here is
 * an error.
 *
 * Scope (git-tracked files only): `.ai/**` Markdown (except skill `assets/` templates),
 * every `AGENTS.md`, `gen2/packages/ai/skills/**`, and `CONTRIBUTOR-DOCS/**`.
 *
 * Checks (rule IDs in brackets):
 * - [refs/link] relative Markdown links resolve to a tracked file or directory
 * - [refs/anchor] `#anchors` in links match a GitHub heading slug or an `<a id>` in the target
 * - [refs/path] backticked repository paths resolve (from the file, or from the repository
 *   root when the path starts with a top-level entry); placeholders, globs, URLs, and build
 *   output are skipped
 * - [refs/script] `yarn <script>` and `yarn workspace <pkg> <script>` in code name a script
 *   in a workspace `package.json`, a Yarn builtin, or a binary listed in the allowlist
 * - [refs/specifier] `@adobe/...` and `@spectrum-web-components/...` specifiers in code match
 *   a workspace package and its `exports`
 * - [refs/tree] entries in directory trees (fenced blocks with `├──`) in `AGENTS.md` exist
 * - [refs/allowlist] every allowlist entry still matches a finding, so the list only shrinks
 *
 * Intentional exceptions live in `.ai/reference-allowlist.json` with a reason.
 *
 * Usage:
 *   node .ai/scripts/validate-links.js
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

import { ROOT, trackedFiles } from './ai-files.js';
import {
  anchorsOf,
  buildRepoModel,
  checkPath,
  checkSpecifiers,
  checkTree,
  checkYarnCommands,
  existsInRepo,
  inlineCode,
  markdownLinks,
  splitMarkdown,
} from './references.js';

const posix = path.posix;
export const ALLOWLIST_FILE = path.join(ROOT, '.ai/reference-allowlist.json');

/** Tracked Markdown files the reference checker reads. */
export function referenceScope(files = trackedFiles()) {
  return files.filter(
    (f) =>
      posix.basename(f) === 'AGENTS.md' ||
      (f.endsWith('.md') &&
        ((f.startsWith('.ai/') && !f.split('/').includes('assets')) ||
          f.startsWith('gen2/packages/ai/skills/') ||
          f.startsWith('CONTRIBUTOR-DOCS/')))
  );
}

/**
 * Check one Markdown file. `readTarget(rel)` returns the source of another tracked file for
 * anchor checks. Returns `[{ rule, line, ref, message }]`.
 */
export function checkReferences({
  rel,
  source,
  repo,
  bins = new Set(),
  runtimePaths = [],
  readTarget = () => null,
}) {
  const findings = [];
  const add = (rule, line, ref, message) =>
    findings.push({ rule, line, ref, message });
  const { fences, prose } = splitMarkdown(source);
  const anchorCache = new Map();
  const anchorsFor = (target) => {
    if (!anchorCache.has(target)) {
      const text = target === rel ? source : readTarget(target);
      anchorCache.set(target, text === null ? null : anchorsOf(text));
    }
    return anchorCache.get(target);
  };

  for (const { href, anchor, line } of markdownLinks(prose)) {
    let target = rel;
    if (href) {
      let decoded = href;
      try {
        decoded = decodeURI(href);
      } catch {
        // Keep the raw href; it reports as missing below.
      }
      target = posix
        .normalize(posix.join(posix.dirname(rel), decoded))
        .replace(/\/+$/, '');
      // Links that leave the repository point at sibling checkouts such as spectrum-css.
      if (target.startsWith('../')) {
        continue;
      }
      // Agent skill references are generated next to SKILL.md when the skills publish.
      if (
        rel.startsWith('gen2/packages/ai/skills/') &&
        decoded.startsWith('references/')
      ) {
        continue;
      }
      if (!existsInRepo(repo, target)) {
        add('refs/link', line, href, `broken link '${href}'`);
        continue;
      }
    }
    if (anchor && target.endsWith('.md') && repo.files.has(target)) {
      const anchors = anchorsFor(target);
      if (
        anchors &&
        !anchors.has(anchor.toLowerCase()) &&
        !anchors.has(anchor)
      ) {
        add(
          'refs/anchor',
          line,
          `${href}#${anchor}`,
          `anchor '#${anchor}' doesn't match a heading in ${target}`
        );
      }
    }
  }

  // Migration plans and specs describe files that the migration will create.
  const plansFutureFiles = rel.startsWith(
    'CONTRIBUTOR-DOCS/03_project-planning/03_components/'
  );
  for (const { code, line } of inlineCode(prose)) {
    const pathProblem = plansFutureFiles
      ? null
      : checkPath(repo, rel, code, runtimePaths);
    if (pathProblem) {
      add('refs/path', line, code, pathProblem);
    }
    for (const p of checkYarnCommands(repo, code, bins)) {
      add('refs/script', line, p.ref, p.message);
    }
    for (const p of checkSpecifiers(repo, code)) {
      add('refs/specifier', line, p.ref, p.message);
    }
  }

  for (const fence of fences) {
    for (const { text, line } of fence.lines) {
      for (const p of checkYarnCommands(repo, text, bins)) {
        add('refs/script', line, p.ref, p.message);
      }
      for (const p of checkSpecifiers(repo, text)) {
        add('refs/specifier', line, p.ref, p.message);
      }
    }
    if (posix.basename(rel) === 'AGENTS.md') {
      for (const p of checkTree(repo, rel, fence)) {
        add('refs/tree', p.line, p.ref, p.message);
      }
    }
  }
  return findings;
}

export const readAllowlist = (file = ALLOWLIST_FILE) =>
  JSON.parse(fs.readFileSync(file, 'utf8'));

/**
 * Run the reference checker. Returns { errors, warnings, fileCount }.
 */
export function validateLinks({ allowlistFile = ALLOWLIST_FILE } = {}) {
  const files = trackedFiles();
  const repo = buildRepoModel(files);
  const allowlist = readAllowlist(allowlistFile);
  const bins = new Set(allowlist.bins ?? []);
  const runtimePaths = allowlist.runtimePaths ?? [];
  const ignored = new Map(
    (allowlist.ignore ?? []).map((entry) => [
      `${entry.file}\0${entry.ref}`,
      { ...entry, used: false },
    ])
  );
  const readTarget = (target) => {
    const abs = path.join(ROOT, target);
    return fs.existsSync(abs) ? fs.readFileSync(abs, 'utf8') : null;
  };

  const scope = referenceScope(files).filter((f) =>
    fs.existsSync(path.join(ROOT, f))
  );
  const errors = [];
  for (const rel of scope) {
    const source = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    for (const f of checkReferences({
      rel,
      source,
      repo,
      bins,
      runtimePaths,
      readTarget,
    })) {
      const entry = ignored.get(`${rel}\0${f.ref}`);
      if (entry) {
        entry.used = true;
        continue;
      }
      errors.push(`${rel}:${f.line}: ${f.rule}: ${f.message}`);
    }
  }
  for (const entry of ignored.values()) {
    if (!entry.used) {
      errors.push(
        `${path.relative(ROOT, allowlistFile)}: refs/allowlist: entry for '${entry.ref}' in ${entry.file} no longer matches a finding; remove it`
      );
    }
  }
  return { errors, warnings: [], fileCount: scope.length };
}

if (
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  const { errors, fileCount } = validateLinks();
  errors.forEach((error) => console.error(error));
  console.log(`${fileCount} file(s), ${errors.length} error(s)`);
  process.exit(errors.length ? 1 : 0);
}
