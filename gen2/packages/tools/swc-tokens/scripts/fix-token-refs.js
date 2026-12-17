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
 * Fix broken token references after a @adobe/spectrum-tokens version bump.
 *
 * Reads the renamed and deleted token maps from the currently installed token data, then
 * applies the following transformations to every CSS, TS, JS, MDX and Markdown file in
 * scope, including stories, docs and contributor guides:
 *
 *   - Renamed token:              token("old-name")  →  token("new-name")
 *   - Deleted, "0" replacement:   token("zero-val")  →  0
 *   - Deleted, named replacement: token("old-name")  →  token("suggestion")
 *   - Deleted, null replacement:  token("old-name")  →  token("old-name") /∗ TODO: <Spectrum deprecated_comment> ∗/
 *   - Custom property references:  var(--swc-old-name)  →  var(--swc-new-name)
 *
 * In non-CSS files, and for custom property references, deleted tokens without a named
 * replacement are left unchanged and listed for manual review instead of annotated.
 *
 * Usage:
 *   node scripts/fix-token-refs.js [--dry-run] [--files <path> ...]
 *
 * Options:
 *   --dry-run, -d    Show what would change without writing any files
 *   --files, -f      Specific files or directories to scan.
 *                    Defaults to gen2/, CONTRIBUTOR-DOCS/, .ai/ and tool READMEs (excluding
 *                    node_modules, tools source and tests, dist, out, gitignored build
 *                    output and generated token stylesheets)
 */

import { execFileSync } from 'node:child_process';
import {
  existsSync,
  readdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import yargs from 'yargs';
import { hideBin } from 'yargs/helpers';

import { fixContent } from '../src/fix-content.js';
import { allTokenData } from '../src/tokens.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PACKAGE_ROOT = join(__dirname, '..');
const DEFAULT_SEARCH_ROOT = join(PACKAGE_ROOT, '../../..');
const REPO_ROOT = join(DEFAULT_SEARCH_ROOT, '..');
const TOOLS_ROOT = join(DEFAULT_SEARCH_ROOT, 'packages/tools');
// Tool READMEs document token() usage, so include them even though tools/ is skipped.
const TOOL_READMES = readdirSync(TOOLS_ROOT, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => join(TOOLS_ROOT, entry.name, 'README.md'))
  .filter((path) => existsSync(path));
const DEFAULT_SEARCH_PATHS = [
  DEFAULT_SEARCH_ROOT,
  join(REPO_ROOT, 'CONTRIBUTOR-DOCS'),
  join(REPO_ROOT, '.ai'),
  ...TOOL_READMES,
];

// Directory names to skip when walking the file tree. `tools` holds token tooling
// whose tests and fixtures reference deprecated tokens on purpose.
const SKIP_DIRS = new Set([
  'node_modules',
  'out',
  'dist',
  'storybook-static',
  'test-results',
  '.git',
  'tools',
]);

const SCANNED_EXTENSIONS = ['.css', '.ts', '.js', '.mdx', '.md'];

// Regenerated from token data by `yarn tokens:update`; never edit them by hand.
const GENERATED_FILES = [
  join(DEFAULT_SEARCH_ROOT, 'packages/swc/stylesheets/tokens.css'),
  join(DEFAULT_SEARCH_ROOT, 'packages/swc/stylesheets/typography.css'),
];

// Gitignored paths are build output (for example the Storybook copy of CONTRIBUTOR-DOCS),
// regenerated from tracked sources, so fixing the sources is enough.
function filterGitignored(files) {
  const inRepo = files.filter((file) => file.startsWith(REPO_ROOT + sep));
  if (!inRepo.length) {
    return files;
  }
  try {
    const ignored = execFileSync('git', ['check-ignore', '--stdin'], {
      cwd: REPO_ROOT,
      input: inRepo.join('\n'),
      encoding: 'utf8',
    });
    const ignoredSet = new Set(ignored.split('\n').filter(Boolean));
    return files.filter((file) => !ignoredSet.has(file));
  } catch (error) {
    // Exit status 1 means none of the files are ignored.
    if (error.status === 1) {
      return files;
    }
    throw error;
  }
}

const isScanned = (file) =>
  SCANNED_EXTENSIONS.some((ext) => file.endsWith(ext)) &&
  !file.endsWith('.d.ts') &&
  !GENERATED_FILES.includes(file);

/* -------------------------------------------------------------------------- */
/*                              File discovery                                 */
/* -------------------------------------------------------------------------- */

function walk(dir, files = []) {
  let entries;
  try {
    entries = readdirSync(dir, { withFileTypes: true });
  } catch {
    return files;
  }

  for (const entry of entries) {
    if (SKIP_DIRS.has(entry.name)) {
      continue;
    }
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(full, files);
    } else if (isScanned(full)) {
      files.push(full);
    }
  }

  return files;
}

function collectFiles(paths) {
  const files = [];

  for (const p of paths.map((path) => resolve(path))) {
    let stat;
    try {
      stat = statSync(p);
    } catch {
      console.warn(`  Warning: cannot access '${p}'`);
      continue;
    }

    if (stat.isDirectory()) {
      walk(p, files);
    } else if (isScanned(p)) {
      files.push(p);
    } else {
      console.warn(
        `  Warning: not a ${SCANNED_EXTENSIONS.join('/')} file or directory: '${p}'`
      );
    }
  }

  return files;
}

/* -------------------------------------------------------------------------- */
/*                                    Main                                    */
/* -------------------------------------------------------------------------- */

const argv = yargs(hideBin(process.argv))
  .option('files', {
    alias: 'f',
    type: 'string',
    array: true,
    describe:
      'Files or directories to scan (default: gen2/, CONTRIBUTOR-DOCS/ and .ai/, excluding tools/)',
  })
  .option('dry-run', {
    alias: 'd',
    type: 'boolean',
    default: false,
    describe: 'Show what would change without writing any files',
  })
  .help().argv;

const dryRun = argv['dry-run'];
const searchPaths = argv.files?.length ? argv.files : DEFAULT_SEARCH_PATHS;

console.log('\nFix token references\n' + '─'.repeat(60));
if (dryRun) {
  console.log('  (dry run — no files will be written)\n');
}

// Load token data from the currently installed @adobe/spectrum-tokens.
// renamed: { old-name → new-name } for deprecated+renamed tokens
// deleted: { old-name → replacement|"0"|null } from custom/deleted.json
const { renamed, deleted, deprecatedComments } = await allTokenData(null);

const renamedCount = Object.keys(renamed).length;
const deletedCount = Object.keys(deleted).length;
console.log(
  `  Loaded ${renamedCount} renamed and ${deletedCount} deleted token entries.\n`
);

if (!renamedCount && !deletedCount) {
  console.log('  Nothing to fix — renamed and deleted maps are empty.\n');
  process.exit(0);
}

const allFiles = filterGitignored(collectFiles(searchPaths));
console.log(`  Scanning ${allFiles.length} file(s)…\n`);

let totalRenamed = 0;
let totalZero = 0;
let totalReplaced = 0;
let totalTodo = 0;
let totalReview = 0;
const todoFiles = [];
const reviewEntries = [];
let changedAiSources = false;

for (const file of allFiles) {
  const content = readFileSync(file, 'utf8');

  // Quick pre-filter before running the regexes.
  if (!content.includes('token(') && !content.includes('--swc-')) {
    continue;
  }

  const { result, replacements } = fixContent(
    content,
    renamed,
    deleted,
    deprecatedComments,
    { annotate: file.endsWith('.css'), normalizeQuotes: file.endsWith('.css') }
  );

  if (!replacements.length) {
    continue;
  }

  const rel = relative(PACKAGE_ROOT, file);
  let r = 0,
    z = 0,
    p = 0,
    t = 0,
    v = 0;
  for (const entry of replacements) {
    if (entry.kind === 'renamed') {
      r++;
    } else if (entry.kind === 'zero') {
      z++;
    } else if (entry.kind === 'replaced') {
      p++;
    } else if (entry.kind === 'todo') {
      t++;
    } else if (entry.kind === 'review') {
      v++;
    }
  }
  totalRenamed += r;
  totalZero += z;
  totalReplaced += p;
  totalTodo += t;
  totalReview += v;

  const parts = [];
  if (r) {
    parts.push(`${r} renamed`);
  }
  if (z) {
    parts.push(`${z} → 0`);
  }
  if (p) {
    parts.push(`${p} replaced`);
  }
  if (t) {
    parts.push(`${t} TODO`);
  }
  if (v) {
    parts.push(`${v} to review`);
  }

  console.log(`  ${rel} (${parts.join(', ')})`);

  for (const entry of replacements) {
    if (entry.kind === 'renamed') {
      console.log(`    renamed:  ${entry.from}  →  ${entry.to}`);
    } else if (entry.kind === 'zero') {
      console.log(`    → 0:      ${entry.from}`);
    } else if (entry.kind === 'replaced') {
      console.log(`    replaced: ${entry.from}  →  ${entry.to}`);
    } else if (entry.kind === 'todo') {
      console.log(`    TODO:     ${entry.from} (no known replacement)`);
    } else if (entry.kind === 'review') {
      console.log(
        `    review:   ${entry.from} (no named replacement; left as-is)`
      );
      reviewEntries.push({ file: rel, ...entry });
    }
  }

  if (t) {
    todoFiles.push(rel);
  }

  if (result !== content) {
    if (file.startsWith(join(REPO_ROOT, '.ai'))) {
      changedAiSources = true;
    }
    if (!dryRun) {
      writeFileSync(file, result, 'utf8');
    }
  }
}

console.log('\n' + '─'.repeat(60));

if (
  !totalRenamed &&
  !totalZero &&
  !totalReplaced &&
  !totalTodo &&
  !totalReview
) {
  console.log('  No changes needed.\n');
} else {
  console.log('Total:');
  if (totalRenamed) {
    console.log(`  ${totalRenamed} renamed token(s) updated`);
  }
  if (totalZero) {
    console.log(`  ${totalZero} zero-value token(s) replaced with 0`);
  }
  if (totalReplaced) {
    console.log(
      `  ${totalReplaced} deleted token(s) replaced with curated suggestion`
    );
  }
  if (totalTodo) {
    console.log(`  ${totalTodo} deleted token(s) flagged with TODO comment`);
  }
  if (totalReview) {
    console.log(
      `  ${totalReview} deleted token reference(s) left as-is for manual review`
    );
  }

  if (todoFiles.length) {
    console.log('\nFiles with TODO comments (manual review required):');
    for (const f of todoFiles) {
      console.log(`  ${f}`);
    }
    console.log(
      `\n  Find them: grep -rn "removed token" ${join(DEFAULT_SEARCH_ROOT, 'packages/swc')}`
    );
  }

  if (reviewEntries.length) {
    console.log(
      '\nReferences left as-is (no named replacement; update by hand):'
    );
    for (const { file, from, comment } of reviewEntries) {
      console.log(`  ${file}: ${from}${comment ? ` — ${comment}` : ''}`);
    }
  }

  if (changedAiSources) {
    console.log(
      `\n  .ai/ sources ${dryRun ? 'would change' : 'changed'}; run \`yarn ai:sync\` to regenerate tool copies.`
    );
  }

  if (dryRun) {
    console.log('\n  Re-run without --dry-run to apply changes.');
  }

  console.log();
}
