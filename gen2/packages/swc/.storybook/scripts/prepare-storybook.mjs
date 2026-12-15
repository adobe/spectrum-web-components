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
 * Incremental preflight for Storybook dev startup.
 *
 * Skips `generate-contributor-docs` and `cem analyze` when their inputs and
 * outputs are already up to date. When both are stale (for example, on a fresh
 * checkout), runs them in parallel.
 *
 * Pass `--force` or set `SWC_FORCE_PREPARE=1` to bypass the cache.
 */

import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const require = createRequire(import.meta.url);

const SWC_DIR = resolve(__dirname, '../..');
const REPO_ROOT = resolve(SWC_DIR, '../../..');
const CORE_DIR = resolve(SWC_DIR, '../core');
const STORYBOOK_DIR = resolve(__dirname, '..');
const MAIN_FILE = resolve(STORYBOOK_DIR, 'main.ts');
const CONTRIBUTOR_DOCS_DIR = resolve(REPO_ROOT, 'CONTRIBUTOR-DOCS');
const CONTRIBUTOR_DOCS_OUT = resolve(STORYBOOK_DIR, 'contributor-docs');
const CONTRIBUTOR_DOCS_SCRIPT = resolve(
  __dirname,
  'generate-contributor-docs.mjs'
);
const CEM_OUTPUT = resolve(SWC_DIR, 'dist/custom-elements.json');
const CACHE_FILE = resolve(
  SWC_DIR,
  'node_modules/.cache/swc-storybook-prepare.json'
);
const SORT_ORDER_START_MARKER =
  '// GENERATED:CONTRIBUTOR-DOCS-SORT - Do not edit manually.';
const SORT_ORDER_END_MARKER = '// GENERATED:CONTRIBUTOR-DOCS-SORT-END';

const force =
  process.argv.includes('--force') || process.env.SWC_FORCE_PREPARE === '1';

/**
 * Recursively collect files matching `predicate`, returning sorted
 * `relativePath:mtimeMs:size` entries.
 *
 * @param {string} rootDir - Directory to walk.
 * @param {(relPath: string, name: string) => boolean} includeFile - File filter.
 * @param {(relPath: string, name: string) => boolean} [skipDir] - Directory skip filter.
 * @returns {string[]} Sorted file stamp entries.
 */
function collectFileStamps(rootDir, includeFile, skipDir) {
  const stamps = [];
  if (!existsSync(rootDir)) {
    return stamps;
  }

  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const fullPath = join(dir, entry.name);
      const relPath = relative(rootDir, fullPath);
      if (entry.isDirectory()) {
        if (skipDir?.(relPath, entry.name)) {
          continue;
        }
        walk(fullPath);
      } else if (entry.isFile() && includeFile(relPath, entry.name)) {
        const stat = statSync(fullPath);
        stamps.push(`${relPath}:${stat.mtimeMs}:${stat.size}`);
      }
    }
  };

  walk(rootDir);
  stamps.sort();
  return stamps;
}

/**
 * @param {string} filePath - Absolute file path to stamp.
 * @returns {string} Path, mtime, and size stamp.
 */
function fileStamp(filePath) {
  if (!existsSync(filePath)) {
    return `${filePath}:missing`;
  }
  const stat = statSync(filePath);
  return `${filePath}:${stat.mtimeMs}:${stat.size}`;
}

/**
 * @param {string[]} parts - Stamp strings to hash.
 * @returns {string} Hex SHA-256 digest.
 */
function hashParts(parts) {
  const hash = createHash('sha256');
  for (const part of parts) {
    hash.update(part);
    hash.update('\n');
  }
  return hash.digest('hex');
}

function readMainSortOrderBlock() {
  if (!existsSync(MAIN_FILE)) {
    return 'missing';
  }
  const content = readFileSync(MAIN_FILE, 'utf8');
  const startIdx = content.indexOf(SORT_ORDER_START_MARKER);
  const endIdx = content.indexOf(SORT_ORDER_END_MARKER);
  if (startIdx === -1 || endIdx === -1 || endIdx < startIdx) {
    return 'no-markers';
  }
  return content.slice(startIdx, endIdx + SORT_ORDER_END_MARKER.length);
}

function computeContributorDocsSignature() {
  const mdStamps = collectFileStamps(CONTRIBUTOR_DOCS_DIR, (_, name) =>
    name.endsWith('.md')
  );
  return hashParts([
    fileStamp(CONTRIBUTOR_DOCS_SCRIPT),
    readMainSortOrderBlock(),
    ...mdStamps,
  ]);
}

/**
 * Strips `//` and `/* ... *\/` comments from JSONC while preserving strings.
 *
 * @param {string} text - Raw JSONC content.
 * @returns {string} JSON text without comments.
 */
function stripJsonComments(text) {
  let out = '';
  let inString = false;
  let escaped = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];

    if (inString) {
      out += ch;
      if (escaped) {
        escaped = false;
      } else if (ch === '\\') {
        escaped = true;
      } else if (ch === '"') {
        inString = false;
      }
      continue;
    }

    if (ch === '"') {
      inString = true;
      out += ch;
    } else if (ch === '/' && next === '/') {
      i += 2;
      while (i < text.length && text[i] !== '\n') {
        i++;
      }
      if (i < text.length) {
        out += '\n';
      }
    } else if (ch === '/' && next === '*') {
      i += 2;
      while (i < text.length && !(text[i] === '*' && text[i + 1] === '/')) {
        i++;
      }
      i++;
    } else {
      out += ch;
    }
  }

  return out;
}

/**
 * Collects a tsconfig file and every local tsconfig it inherits via `extends`.
 *
 * @param {string} entryPath - Starting tsconfig path.
 * @returns {string[]} Ordered list of resolved tsconfig file paths.
 */
function collectTsconfigChain(entryPath) {
  const seen = new Set();
  const stack = [resolve(entryPath)];

  while (stack.length > 0) {
    const current = stack.pop();
    if (seen.has(current) || !existsSync(current)) {
      continue;
    }
    seen.add(current);

    const parsed = JSON.parse(stripJsonComments(readFileSync(current, 'utf8')));

    const parentRefs = Array.isArray(parsed.extends)
      ? parsed.extends
      : typeof parsed.extends === 'string'
        ? [parsed.extends]
        : [];

    for (const ref of parentRefs) {
      if (!ref.startsWith('.')) {
        continue;
      }
      const candidate = resolve(dirname(current), ref);
      const nextPath = existsSync(candidate) ? candidate : `${candidate}.json`;
      if (!existsSync(nextPath)) {
        throw new Error(
          `tsconfig "${current}" extends missing file: ${nextPath}`
        );
      }
      stack.push(nextPath);
    }
  }

  return [...seen].sort();
}

function computeCemSignature() {
  const tsconfigCemPath = resolve(SWC_DIR, 'tsconfig.cem.json');
  const { include = [] } = JSON.parse(readFileSync(tsconfigCemPath, 'utf8'));
  const tsconfigFiles = collectTsconfigChain(tsconfigCemPath);

  // Always cover all of core/ so transitive imports outside tsconfig.cem.json's
  // explicit include list (e.g. core/types/field-status.ts, core/directives/)
  // still invalidate the manifest.
  const roots = new Set([CORE_DIR]);
  const extraFiles = [];

  for (const pattern of include) {
    const globIndex = pattern.search(/[*?[{]/);
    const base =
      globIndex === -1
        ? pattern
        : pattern.slice(0, globIndex).replace(/\/+$/, '');
    const resolved = resolve(SWC_DIR, base || '.');

    if (!existsSync(resolved)) {
      throw new Error(
        `CEM include pattern "${pattern}" resolved to missing path: ${resolved}`
      );
    }

    if (statSync(resolved).isFile()) {
      extraFiles.push(resolved);
    } else if (
      resolved !== CORE_DIR &&
      !resolved.startsWith(`${CORE_DIR}/`) &&
      !resolved.startsWith(`${CORE_DIR}\\`)
    ) {
      roots.add(resolved);
    }
  }

  const isExcludedFile = (name) =>
    name.endsWith('.stories.ts') ||
    name.endsWith('.test.ts') ||
    name.endsWith('.spec.ts') ||
    name.endsWith('.vrt.ts');

  const isExcludedDir = (_, name) =>
    name === 'node_modules' ||
    name === 'dist' ||
    name === 'stories' ||
    name === 'test';

  const stamps = [
    fileStamp(resolve(SWC_DIR, 'cem.config.js')),
    ...tsconfigFiles.map((filePath) => fileStamp(filePath)),
    fileStamp(resolve(REPO_ROOT, 'yarn.lock')),
    ...extraFiles.sort().map((filePath) => fileStamp(filePath)),
  ];

  for (const root of [...roots].sort()) {
    const relRoot = relative(SWC_DIR, root);
    for (const stamp of collectFileStamps(
      root,
      (_, name) => name.endsWith('.ts') && !isExcludedFile(name),
      isExcludedDir
    )) {
      stamps.push(`${relRoot}/${stamp}`);
    }
  }

  return hashParts(stamps);
}

function readCache() {
  try {
    return JSON.parse(readFileSync(CACHE_FILE, 'utf8'));
  } catch {
    return {};
  }
}

function writeCache(cache) {
  mkdirSync(dirname(CACHE_FILE), { recursive: true });
  writeFileSync(CACHE_FILE, JSON.stringify(cache, null, 2), 'utf8');
}

function hasNonEmptyDir(dir) {
  if (!existsSync(dir)) {
    return false;
  }
  try {
    return readdirSync(dir).length > 0;
  } catch {
    return false;
  }
}

const activeChildren = new Set();

/**
 * @param {string} scriptPath - Node script to execute.
 * @param {string[]} [args] - CLI arguments passed to the script.
 * @returns {Promise<void>} Resolves when the child process exits cleanly.
 */
function runNode(scriptPath, args = []) {
  return new Promise((resolvePromise, rejectPromise) => {
    const child = spawn(process.execPath, [scriptPath, ...args], {
      cwd: SWC_DIR,
      stdio: 'inherit',
    });
    activeChildren.add(child);
    child.on('error', (error) => {
      activeChildren.delete(child);
      rejectPromise(error);
    });
    child.on('close', (code) => {
      activeChildren.delete(child);
      if (code === 0) {
        resolvePromise();
      } else {
        rejectPromise(
          new Error(`${scriptPath} ${args.join(' ')} exited with code ${code}`)
        );
      }
    });
  });
}

async function main() {
  const cache = readCache();
  const docsSig = computeContributorDocsSignature();
  const cemSig = computeCemSignature();

  const needsDocs =
    force ||
    cache.contributorDocsSignature !== docsSig ||
    !hasNonEmptyDir(CONTRIBUTOR_DOCS_OUT);

  const needsCem =
    force ||
    cache.cemSignature !== cemSig ||
    !existsSync(CEM_OUTPUT) ||
    statSync(CEM_OUTPUT).size === 0;

  if (!needsDocs && !needsCem) {
    return;
  }

  const tasks = [];
  const nextCache = { ...cache };

  if (needsDocs) {
    tasks.push(
      runNode(CONTRIBUTOR_DOCS_SCRIPT).then(() => {
        nextCache.contributorDocsSignature = computeContributorDocsSignature();
      })
    );
  }

  if (needsCem) {
    const cemPkgPath = require.resolve(
      '@custom-elements-manifest/analyzer/package.json',
      { paths: [SWC_DIR] }
    );
    const cemPkg = JSON.parse(readFileSync(cemPkgPath, 'utf8'));
    const cemBin =
      typeof cemPkg.bin === 'string'
        ? cemPkg.bin
        : (cemPkg.bin?.cem ?? cemPkg.bin?.['custom-elements-manifest']);
    const cemCliPath = resolve(dirname(cemPkgPath), cemBin);

    tasks.push(
      runNode(cemCliPath, ['analyze', '--config', 'cem.config.js']).then(() => {
        nextCache.cemSignature = cemSig;
      })
    );
  }

  try {
    await Promise.all(tasks);
  } catch (error) {
    for (const child of activeChildren) {
      child.kill('SIGTERM');
    }
    throw error;
  }
  writeCache(nextCache);
}

export {
  collectTsconfigChain,
  computeCemSignature,
  computeContributorDocsSignature,
};

if (process.argv[1] && resolve(process.argv[1]) === __filename) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  });
}
