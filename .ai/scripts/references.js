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
 * Pure helpers for the reference checker in `validate-links.js`. Every function takes text
 * and a `repo` model (`buildRepoModel()`), so tests can feed fixtures without touching disk.
 */

import { existsSync, readFileSync } from 'fs';
import path from 'path';

import { matchesGlob, ROOT, trackedFiles } from './ai-files.js';

const posix = path.posix;

/** Yarn commands that aren't package scripts (Yarn 4, plus Yarn 1 names in older docs). */
export const YARN_BUILTINS = new Set([
  'add',
  'audit',
  'bin',
  'cache',
  'config',
  'constraints',
  'create',
  'dedupe',
  'dlx',
  'exec',
  'explain',
  'global',
  'help',
  'info',
  'init',
  'install',
  'link',
  'node',
  'npm',
  'outdated',
  'pack',
  'patch',
  'patch-commit',
  'plugin',
  'rebuild',
  'remove',
  'run',
  'search',
  'set',
  'stage',
  'unlink',
  'unplug',
  'up',
  'upgrade',
  'upgrade-interactive',
  'version',
  'why',
  'workspace',
  'workspaces',
]);

/** Path segments of build output and installs, which a fresh checkout doesn't have. */
const BUILD_SEGMENTS = new Set([
  'dist',
  'node_modules',
  'coverage',
  'storybook-static',
  '.turbo',
]);

/** Characters that mark a placeholder, glob, or example rather than a real reference. */
const PLACEHOLDER = /[<>{}*$[\]()|…\s'"]|\.\.\.|:\/\/|^~|^\//;

const readFromDisk = (root) => (rel) => {
  const abs = path.join(root, rel);
  return existsSync(abs) ? readFileSync(abs, 'utf8') : null;
};

/**
 * Model of the repository that the checks resolve against: tracked files and directories,
 * workspace packages with their scripts and `exports`, and top-level entries. `read(rel)`
 * returns a tracked file's text, so tests can pass an in-memory repository.
 */
export function buildRepoModel(
  files = trackedFiles(),
  read = readFromDisk(ROOT),
  existsOnDisk = (ref) => existsSync(path.join(ROOT, ref))
) {
  const fileSet = new Set(files);
  const dirSet = new Set();
  for (const file of files) {
    let dir = posix.dirname(file);
    while (dir !== '.' && !dirSet.has(dir)) {
      dirSet.add(dir);
      dir = posix.dirname(dir);
    }
  }
  const topLevel = new Set(files.map((f) => f.split('/')[0]));

  const rootManifest = JSON.parse(read('package.json') ?? '{}');
  const workspaceGlobs = rootManifest.workspaces ?? [];
  const packages = new Map();
  const scripts = new Set(Object.keys(rootManifest.scripts ?? {}));
  for (const manifest of files.filter((f) => f.endsWith('package.json'))) {
    const dir = posix.dirname(manifest);
    if (dir !== '.' && !workspaceGlobs.some((glob) => matchesGlob(dir, glob))) {
      continue;
    }
    const text = read(manifest);
    if (text === null) {
      continue;
    }
    const data = JSON.parse(text);
    Object.keys(data.scripts ?? {}).forEach((script) => scripts.add(script));
    if (data.name) {
      packages.set(data.name, {
        dir,
        scripts: new Set(Object.keys(data.scripts ?? {})),
        exports: data.exports,
      });
    }
  }
  return {
    files: fileSet,
    dirs: dirSet,
    topLevel,
    packages,
    scripts,
    existsOnDisk,
  };
}

/** True when `ref` (repository-relative, no trailing slash) is a tracked file or directory. */
export const existsInRepo = (repo, ref) =>
  repo.files.has(ref) || repo.dirs.has(ref);

/**
 * Split Markdown into fenced blocks and prose lines. Returns `{ fences, prose }`, where each
 * fence is `{ lang, line, lines: [{ text, line }] }` and prose is `[{ text, line }]`.
 */
export function splitMarkdown(source) {
  const fences = [];
  const prose = [];
  let fence = null;
  source.split('\n').forEach((text, index) => {
    const line = index + 1;
    const marker = text.match(/^\s*(`{3,}|~{3,})\s*([\w-]*)/);
    if (fence) {
      if (
        marker &&
        marker[1][0] === fence.char &&
        marker[1].length >= fence.size
      ) {
        fences.push(fence);
        fence = null;
      } else {
        fence.lines.push({ text, line });
      }
      return;
    }
    if (marker) {
      fence = {
        char: marker[1][0],
        size: marker[1].length,
        lang: marker[2],
        line,
        lines: [],
      };
      return;
    }
    prose.push({ text, line });
  });
  if (fence) {
    fences.push(fence);
  }
  return { fences, prose };
}

/** Inline code spans in prose lines, as `[{ code, line }]`. */
export function inlineCode(prose) {
  const spans = [];
  for (const { text, line } of prose) {
    for (const m of text.matchAll(/(`+)([^`]+?)\1(?!`)/g)) {
      spans.push({ code: m[2].trim(), line });
    }
  }
  return spans;
}

/** Strip a `:12`, `:12-34`, `#L12`, or trailing punctuation suffix from a path reference. */
const cleanPath = (ref) =>
  ref
    .replace(/#.*$/, '')
    .replace(/:\d+(?:[-:]\d+)*$/, '')
    .replace(/[.,;:]+$/, '');

/** Repository areas that a relative path must name before it's checked. */
const NAMED_AREAS = /(?:^|\/)(?:gen2|1st-gen|CONTRIBUTOR-DOCS)\//;

/**
 * Check one backticked path. Returns an error message, or `null` when it resolves or isn't
 * a repository path at all.
 *
 * Root-anchored paths (starting with a tracked top-level entry) resolve from the repository
 * root or the file. Relative paths (`./`, `../`) usually describe another file's location,
 * so they're checked only when they name `gen2/`, `1st-gen/`, or `CONTRIBUTOR-DOCS/` and stay
 * inside the repository. `runtimePaths` lists gitignored folders that tools create on demand.
 */
export function checkPath(repo, fileRel, code, runtimePaths = []) {
  if (!code.includes('/') || PLACEHOLDER.test(code) || code.startsWith('@')) {
    return null;
  }
  const ref = cleanPath(code);
  const relative = ref.startsWith('./') || ref.startsWith('../');
  if (
    relative ? !NAMED_AREAS.test(ref) : !repo.topLevel.has(ref.split('/')[0])
  ) {
    return null;
  }
  if (ref.split('/').some((segment) => BUILD_SEGMENTS.has(segment))) {
    return null;
  }
  const bare = ref.replace(/\/+$/, '');
  const fromFile = posix.normalize(posix.join(posix.dirname(fileRel), bare));
  const candidates = relative ? [fromFile] : [posix.normalize(bare), fromFile];
  if (candidates.every((c) => c.startsWith('../'))) {
    return null;
  }
  if (
    candidates.some(
      (c) =>
        existsInRepo(repo, c) ||
        runtimePaths.some((p) => c === p || c.startsWith(`${p}/`)) ||
        throughSymlink(repo, c)
    )
  ) {
    return null;
  }
  return `path '${code}' doesn't exist`;
}

/**
 * True when `ref` passes through a tracked symlink (a tracked "file" with children, such as
 * `.cursor/skills`) and exists on disk.
 */
function throughSymlink(repo, ref) {
  const parts = ref.split('/');
  for (let i = 1; i < parts.length; i++) {
    if (repo.files.has(parts.slice(0, i).join('/'))) {
      return repo.existsOnDisk(ref);
    }
  }
  return false;
}

/** Package specifiers under the scopes this repository publishes. */
const SPECIFIER =
  /(?<![\w/.-])(@(?:adobe|spectrum-web-components)\/[a-z0-9][\w.-]*)((?:\/[\w.*<>{}$-]+)*)/g;

function exportKeys(exportsField) {
  if (!exportsField) {
    return null;
  }
  if (typeof exportsField === 'string' || Array.isArray(exportsField)) {
    return ['.'];
  }
  const keys = Object.keys(exportsField);
  return keys.every((k) => k.startsWith('.')) ? keys : ['.'];
}

const keyMatches = (key, subpath) => {
  if (!key.includes('*')) {
    return key === subpath;
  }
  const [before, after] = key.split('*');
  return (
    subpath.startsWith(before) &&
    subpath.endsWith(after) &&
    subpath.length > before.length + after.length - 1
  );
};

/**
 * Check every package specifier in `text`. Returns `[{ ref, message }]`. Packages outside
 * the workspace are skipped unless their scope is `@spectrum-web-components`, which only
 * this repository publishes.
 */
export function checkSpecifiers(repo, text) {
  const problems = [];
  for (const m of text.matchAll(SPECIFIER)) {
    const [ref, name, rawSubpath] = m;
    const cleaned = rawSubpath.replace(/[.,;:]+$/, '');
    if (/[<>{}$*]/.test(name + cleaned)) {
      continue;
    }
    const pkg = repo.packages.get(name);
    if (!pkg) {
      if (name.startsWith('@spectrum-web-components/')) {
        problems.push({
          ref: name + cleaned,
          message: `package '${name}' isn't a workspace package`,
        });
      }
      continue;
    }
    const keys = exportKeys(pkg.exports);
    // A bare package name names the package; only subpaths are checked against `exports`.
    if (!keys || !cleaned) {
      continue;
    }
    const subpath = `.${cleaned}`;
    if (!keys.some((key) => keyMatches(key, subpath))) {
      problems.push({
        ref: ref.replace(/[.,;:]+$/, ''),
        message: `'${name}${cleaned}' doesn't match an \`exports\` entry in ${pkg.dir}/package.json`,
      });
    }
  }
  return problems;
}

/**
 * Check every `yarn ...` command in `text`. Returns `[{ ref, message }]`. A command passes
 * when it's a Yarn builtin, a script in any workspace `package.json`, or an allowed binary.
 */
export function checkYarnCommands(repo, text, bins = new Set()) {
  const problems = [];
  for (const m of text.matchAll(/(?<![\w-])yarn((?:[ \t]+[^\s;&|`)]+)*)/g)) {
    const tokens = m[1]
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .map((t) => t.replace(/["',.]+$/, ''));
    const args = tokens.filter((t) => !t.startsWith('-'));
    if (args.length === 0 || args.some((t) => PLACEHOLDER.test(t))) {
      continue;
    }
    const [command, ...rest] = args;
    const known = (name, scripts = repo.scripts) =>
      YARN_BUILTINS.has(name) || scripts.has(name) || bins.has(name);
    if (command === 'workspace') {
      const [name, script] = rest;
      if (!name) {
        continue;
      }
      const pkg = repo.packages.get(name);
      if (!pkg) {
        problems.push({
          ref: `yarn workspace ${name}`,
          message: `workspace '${name}' doesn't exist`,
        });
      } else if (script && !known(script, pkg.scripts)) {
        problems.push({
          ref: `yarn workspace ${name} ${script}`,
          message: `script '${script}' doesn't exist in ${pkg.dir}/package.json`,
        });
      }
      continue;
    }
    const script = command === 'run' ? rest[0] : command;
    if (!script || command === 'workspaces' || !/^[a-z@]/i.test(script)) {
      continue;
    }
    if (!known(script)) {
      problems.push({
        ref: `yarn ${script}`,
        message: `'yarn ${script}' isn't a script in any workspace package.json`,
      });
    }
  }
  return problems;
}

/** Remove inline Markdown so a heading reads like GitHub's rendered text. */
function headingText(raw) {
  const code = [];
  return raw
    .replace(/(`+)(.+?)\1/g, (_, ticks, content) => {
      code.push(content);
      return `\0${code.length - 1}\0`;
    })
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/<[^>]+>/g, '')
    .replace(/\*\*|__|\*/g, '')
    .replace(/\0(\d+)\0/g, (_, i) => code[Number(i)])
    .trim();
}

/** GitHub's heading slug: lowercase, punctuation removed, spaces to hyphens. */
export const githubSlug = (text) =>
  headingText(text)
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\p{M}\s_-]/gu, '')
    .replace(/ /g, '-');

/** Every anchor a Markdown file defines: heading slugs (with -1, -2 for repeats) and ids. */
export function anchorsOf(source) {
  const anchors = new Set();
  const seen = new Map();
  for (const { text } of splitMarkdown(source).prose) {
    const heading = text.match(/^#{1,6}\s+(.+?)\s*#*\s*$/);
    if (heading) {
      const base = githubSlug(heading[1]);
      const count = seen.get(base) ?? 0;
      seen.set(base, count + 1);
      anchors.add(count ? `${base}-${count}` : base);
    }
    for (const id of text.matchAll(/<a\s+(?:id|name)=["']([^"']+)["']/g)) {
      anchors.add(id[1]);
    }
  }
  return anchors;
}

/** Relative Markdown links in prose, ignoring inline code. Returns `[{ href, anchor, line }]`. */
export function markdownLinks(prose) {
  const links = [];
  for (const { text, line } of prose) {
    const stripped = text.replace(/(`+)[^`]*?\1/g, (s) => ' '.repeat(s.length));
    for (const m of stripped.matchAll(
      /\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g
    )) {
      const target = m[1].trim();
      if (/^(https?:|mailto:|\/\/|data:)/.test(target)) {
        continue;
      }
      const [beforeHash, anchor] = target.split('#');
      links.push({
        href: beforeHash.split('?')[0],
        anchor: anchor ?? null,
        line,
      });
    }
  }
  return links;
}

/**
 * Parse a fenced directory tree (lines with `├──` or `└──`). Returns the root label and
 * each entry as `{ path, line }`, with paths relative to the root label.
 */
export function parseTree(fence) {
  const lines = fence.lines.filter(({ text }) => text.trim());
  if (!lines.some(({ text }) => /[├└]──/.test(text))) {
    return null;
  }
  const roots = [];
  let current = null;
  const stack = [];
  for (const { text, line } of lines) {
    const entry = text.match(/^([\s│]*)[├└]──\s*(.+)$/);
    if (!entry) {
      const label = text.replace(/#.*$/, '').trim();
      if (label) {
        current = { label: label.replace(/\/$/, ''), line, entries: [] };
        roots.push(current);
        stack.length = 0;
      }
      continue;
    }
    if (!current) {
      continue;
    }
    const depth = Math.round(entry[1].length / 4);
    const name = entry[2]
      .replace(/\s+#.*$/, '')
      .trim()
      .replace(/\/$/, '');
    stack.length = depth;
    stack[depth] = name;
    if (!name || PLACEHOLDER.test(name)) {
      continue;
    }
    current.entries.push({ path: stack.slice(0, depth + 1).join('/'), line });
  }
  return roots;
}

/**
 * Check a directory tree fence from `fileRel`. The root label resolves against the file's
 * directory, its parent, or the repository root, whichever exists. Returns `[{ ref, line,
 * message }]`.
 */
export function checkTree(repo, fileRel, fence) {
  const roots = parseTree(fence);
  if (!roots) {
    return [];
  }
  const dir = posix.dirname(fileRel);
  const problems = [];
  for (const root of roots) {
    const candidates = [
      posix.basename(dir) === root.label ? dir : null,
      posix.normalize(posix.join(dir, root.label)),
      posix.normalize(posix.join(dir, '..', root.label)),
      root.label,
    ].filter((c) => c && existsInRepo(repo, c));
    if (candidates.length === 0) {
      problems.push({
        ref: root.label,
        line: root.line,
        message: `tree root '${root.label}/' doesn't exist`,
      });
      continue;
    }
    for (const entry of root.entries) {
      if (
        !candidates.some((base) => existsInRepo(repo, `${base}/${entry.path}`))
      ) {
        problems.push({
          ref: `${root.label}/${entry.path}`,
          line: entry.line,
          message: `tree entry '${root.label}/${entry.path}' doesn't exist`,
        });
      }
    }
  }
  return problems;
}
