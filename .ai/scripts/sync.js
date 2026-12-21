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
 * Generates tool-specific files from the canonical `.ai/` sources.
 *
 * Inputs:
 *   .ai/rules/<name>.md   → .github/instructions/<name>.instructions.md  (Copilot, with
 *                                                                          `applyTo` and `paths`)
 *                         → .claude/rules/<name>.md                      (Claude Code; a symlink
 *                                                                          to the Copilot file)
 *                         → .cursor/rules/<name>.mdc                     (Cursor)
 *   .ai/memory/<name>.md  → the same targets, named memory-<name>        (only with frontmatter)
 *   skill and rule frontmatter → the catalog block in .ai/README.md, between
 *                                <!-- ai:catalog:start --> and <!-- ai:catalog:end -->
 *   .ai/facts.json        → any <!-- ai:facts:<key>:start --> ... <!-- ai:facts:<key>:end -->
 *                           block in tracked `.ai/` Markdown (keys: FACT_BLOCKS below)
 *
 * `.claude/rules/` holds one symlink per generated Copilot file, so Claude Code reads the
 * rules and the memory lessons, and the Copilot CLI, which reads both `.github/instructions/`
 * and `.claude/rules/` but resolves symlinks to one file, lists each instruction once.
 *
 * A lesson bullet that ends its first line with `<!-- enforcedBy: <check> -->` is enforced
 * by a linter or validator, so the generated copies drop it; the source keeps it.
 *
 * Usage:
 *   node .ai/scripts/sync.js          Write generated files (`yarn ai:sync`)
 *   node .ai/scripts/sync.js --check  Report drift without writing; exits 1 on drift.
 *                                     Checks only git-tracked sources and generated files.
 *
 * Both modes fail when the catalog markers in .ai/README.md are missing, duplicated, or out
 * of order, so a damaged marker can't silently turn off the catalog check.
 */

import {
  existsSync,
  lstatSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  readlinkSync,
  symlinkSync,
  unlinkSync,
  writeFileSync,
} from 'fs';
import path from 'path';
import * as prettier from 'prettier';
import { fileURLToPath } from 'url';
import { stringify as stringifyYaml } from 'yaml';

import {
  AI_DIR,
  GENERATED_MARKER,
  isTracked,
  isVisible,
  listInstructionSources,
  listSkills,
  readFacts,
  rel,
  ROOT,
  splitFrontmatter,
  trackedFiles,
} from './ai-files.js';

const README = path.join(AI_DIR, 'README.md');
const CATALOG_START = '<!-- ai:catalog:start -->';
const CATALOG_END = '<!-- ai:catalog:end -->';

const header = (source) =>
  `${GENERATED_MARKER} from ${source.rel}. Do not edit. Edit the source and run \`yarn ai:sync\`. -->`;

const yamlBlock = (data) =>
  `---\n${stringifyYaml(data, { lineWidth: 0 }).trimEnd()}\n---\n`;

async function formatMarkdown(text, filepath) {
  const options = (await prettier.resolveConfig(filepath)) ?? {};
  return prettier.format(text, { ...options, filepath, parser: 'markdown' });
}

const ENFORCED_BY = /<!--\s*enforcedBy:\s*(.+?)\s*-->/;

/**
 * Remove list items whose first line carries an `enforcedBy` marker, with their continuation
 * lines. A check enforces them, so agents don't need them in context.
 */
export function dropEnforcedLessons(body) {
  const out = [];
  let skipIndent = null;
  // Blank lines inside a dropped item: dropped if an indented continuation follows.
  let blanks = [];
  for (const line of body.split('\n')) {
    const indent = line.match(/^\s*/)[0].length;
    if (skipIndent !== null && !line.trim()) {
      blanks.push(line);
      continue;
    }
    if (skipIndent !== null && indent > skipIndent) {
      blanks = [];
      continue;
    }
    out.push(...blanks);
    blanks = [];
    skipIndent = null;
    const item = line.match(/^(\s*)[-*+]\s/);
    if (item && ENFORCED_BY.test(line)) {
      skipIndent = item[1].length;
      continue;
    }
    out.push(line);
  }
  out.push(...blanks);
  return out.join('\n');
}

const generatedBody = (source) => dropEnforcedLessons(source.body).trimStart();

/**
 * Copilot: `.github/instructions/<target>.instructions.md` with `applyTo`. The file also
 * carries Claude Code's `paths`, because `.claude/rules/<target>.md` links to it.
 */
const copilotTarget = {
  dir: '.github/instructions',
  file: (source) => `${source.target}.instructions.md`,
  async render(source, filepath) {
    const data = {
      description: source.data.description,
      applyTo: source.data.paths.join(','),
      paths: source.data.paths,
    };
    if (source.data.excludeAgent) {
      data.excludeAgent = source.data.excludeAgent;
    }
    const text = `${yamlBlock(data)}\n${header(source)}\n\n${generatedBody(source)}`;
    return formatMarkdown(text, filepath);
  },
};

/** Claude Code: `.claude/rules/<target>.md`, a symlink to the generated Copilot file. */
export const CLAUDE_RULES_DIR = '.claude/rules';
const claudeLink = (source) => ({
  path: path.join(ROOT, CLAUDE_RULES_DIR, `${source.target}.md`),
  target: `../../${copilotTarget.dir}/${copilotTarget.file(source)}`,
});

/**
 * Cursor: `.cursor/rules/<target>.mdc`. Cursor reads `globs` as one comma-separated string,
 * so this frontmatter is written by hand rather than as strict YAML.
 */
const cursorTarget = {
  dir: '.cursor/rules',
  file: (source) => `${source.target}.mdc`,
  async render(source) {
    const description = String(source.data.description).replace(/\s+/g, ' ');
    const text =
      `---\ndescription: ${description}\nglobs: ${source.data.paths.join(',')}\nalwaysApply: false\n---\n\n` +
      `${header(source)}\n\n${generatedBody(source)}`;
    return `${text.trimEnd()}\n`;
  },
};

const TARGETS = [copilotTarget, cursorTarget];

/** True for a file this script owns: it has the marker, or it's a legacy symlink into `.ai/rules/`. */
function isOwned(file) {
  const stat = lstatSync(file);
  if (stat.isSymbolicLink()) {
    return readlinkSync(file).includes('.ai/rules/');
  }
  if (!stat.isFile()) {
    return false;
  }
  return readFileSync(file, 'utf8').includes(GENERATED_MARKER);
}

const escapeCell = (value) =>
  String(value ?? '')
    .replace(/\s+/g, ' ')
    .replace(/\|/g, '\\|')
    .trim();

function renderCatalog(sources, skills) {
  const lines = [
    CATALOG_START,
    '',
    '_Generated by `yarn ai:sync` from frontmatter. Do not edit this block by hand._',
    '',
    '### Instructions',
    '',
    ...sources.map((s) => {
      const file = s.rel.replace(/^\.ai\//, '');
      const scope = s.data.paths.map((p) => `\`${p}\``).join(', ');
      const excluded = s.data.excludeAgent
        ? `; not used by ${s.data.excludeAgent}`
        : '';
      return `- **[\`${file}\`](./${file})** (${scope}${excluded}): ${escapeCell(s.data.description)}`;
    }),
    '',
    '### Skills',
    '',
    ...skills.map(
      (s) =>
        `- **[\`${s.data?.name ?? s.dir}\`](./skills/${s.dir}/SKILL.md)**: ${escapeCell(s.data?.description)}`
    ),
    '',
    CATALOG_END,
  ];
  return lines.join('\n');
}

/**
 * Generated fact blocks. A tracked `.ai/` Markdown file opts in with
 * `<!-- ai:facts:<key>:start -->` and `<!-- ai:facts:<key>:end -->`.
 */
const code = (values) => values.map((v) => `\`${v}\``).join(', ');
export const FACT_BLOCKS = {
  'story-tags': (facts) =>
    [
      `- Section tags (each needs a \`<Canvas>\` in the MDX page): ${code(facts.storyTags.section)}`,
      `- Story tags: ${code(facts.storyTags.story)}`,
      `- Meta tags: ${code(facts.storyTags.meta)}`,
      `- Exclusion tags: ${code(facts.storyTags.exclusion)}`,
      `- Required meta tag by folder: ${facts.storyScopes.map((s) => `\`${s.dir}\` → \`${s.metaTag}\``).join(', ')}`,
    ].join('\n'),
  'docs-sections': (facts) =>
    [
      `- Components, patterns, and internal components: ${facts.docsSections.component.join(' → ')}`,
      `- Controllers and mixins: ${facts.docsSections.controller.join(' → ')}`,
    ].join('\n'),
};

/** Replace every fact block in `text`. Returns `{ text, errors }`. */
export function renderFactBlocks(text, facts) {
  const errors = [];
  let result = text;
  for (const [key, render] of Object.entries(FACT_BLOCKS)) {
    const start = `<!-- ai:facts:${key}:start -->`;
    const end = `<!-- ai:facts:${key}:end -->`;
    const starts = count(result, start);
    const ends = count(result, end);
    if (starts === 0 && ends === 0) {
      continue;
    }
    if (
      starts !== 1 ||
      ends !== 1 ||
      result.indexOf(end) < result.indexOf(start)
    ) {
      errors.push(`expected one ${start} before one ${end}`);
      continue;
    }
    result =
      result.slice(0, result.indexOf(start) + start.length) +
      `\n\n_Generated by \`yarn ai:sync\` from \`.ai/facts.json\`._\n\n${render(facts)}\n\n` +
      result.slice(result.indexOf(end));
  }
  return { text: result, errors };
}

const count = (text, needle) => text.split(needle).length - 1;

/**
 * Locate the generated catalog block in README text. Returns `{ start, end }`, where `end`
 * is the index just past the end marker, or `{ error }` unless each marker appears exactly
 * once with the start marker first.
 */
export function findCatalogBlock(text) {
  const starts = count(text, CATALOG_START);
  const ends = count(text, CATALOG_END);
  if (starts !== 1 || ends !== 1) {
    return {
      error: `expected one ${CATALOG_START} and one ${CATALOG_END}, found ${starts} and ${ends}`,
    };
  }
  const start = text.indexOf(CATALOG_START);
  const end = text.indexOf(CATALOG_END);
  if (end < start) {
    return { error: `${CATALOG_END} comes before ${CATALOG_START}` };
  }
  return { start, end: end + CATALOG_END.length };
}

/**
 * Compute every generated file and compare it with disk.
 * With `write: true`, update disk to match. Returns `{ errors, changes, fileCount }`.
 * `readme` overrides the catalog file, for tests.
 */
export async function syncAi({ write = false, readme = README } = {}) {
  const errors = [];
  const changes = [];
  // `--check` sees only tracked files, as CI does. Writing also covers untracked sources so
  // a new rule generates before it's staged, but never gitignored ones, which the git hooks
  // can't see.
  const inScope = write ? isVisible : isTracked;
  const sources = listInstructionSources().filter(
    (s) => inScope(s.file) && s.data && !s.error && Array.isArray(s.data.paths)
  );

  // Refresh fact blocks in `.ai/` sources first, so the generated copies render from the
  // refreshed text and one sync leaves no copy stale.
  const expected = new Map();
  const facts = readFacts();
  const factFiles = trackedFiles().filter(
    (f) => f.startsWith('.ai/') && f.endsWith('.md')
  );
  const refreshFacts = async (filepath, current) => {
    if (!current.includes('<!-- ai:facts:')) {
      return;
    }
    const rendered = renderFactBlocks(current, facts);
    errors.push(
      ...rendered.errors.map((error) => `${rel(filepath)}: ${error}`)
    );
    if (!rendered.errors.length && rendered.text !== current) {
      expected.set(filepath, await formatMarkdown(rendered.text, filepath));
    }
  };
  for (const file of factFiles) {
    const filepath = path.join(ROOT, file);
    if (filepath !== readme && existsSync(filepath)) {
      await refreshFacts(filepath, readFileSync(filepath, 'utf8'));
    }
  }
  const renderSources = sources.map((source) =>
    expected.has(source.file)
      ? { ...source, body: splitFrontmatter(expected.get(source.file)).body }
      : source
  );

  for (const target of TARGETS) {
    for (const source of renderSources) {
      const filepath = path.join(ROOT, target.dir, target.file(source));
      expected.set(filepath, await target.render(source, filepath));
    }
  }

  if (!existsSync(readme)) {
    errors.push(`${rel(readme)}: missing, so the catalog can't be checked`);
  } else {
    const current = readFileSync(readme, 'utf8');
    const block = findCatalogBlock(current);
    if (block.error) {
      errors.push(
        `${rel(readme)}: ${block.error}. Restore the catalog markers, then run \`yarn ai:sync\``
      );
    } else {
      const skills = listSkills().filter(
        (s) => inScope(s.file) && s.data && !s.error
      );
      const replaced =
        current.slice(0, block.start) +
        renderCatalog(sources, skills) +
        current.slice(block.end);
      expected.set(readme, await formatMarkdown(replaced, readme));
    }
  }

  const readmeText =
    expected.get(readme) ??
    (existsSync(readme) ? readFileSync(readme, 'utf8') : null);
  if (readmeText !== null && factFiles.includes(rel(readme))) {
    await refreshFacts(readme, readmeText);
  }

  for (const [filepath, content] of expected) {
    const exists = existsSync(filepath) || isDanglingLink(filepath);
    const isLink = exists && lstatSync(filepath).isSymbolicLink();
    const same =
      exists && !isLink && readFileSync(filepath, 'utf8') === content;
    if (same) {
      continue;
    }
    changes.push(
      `${rel(filepath)}: ${!exists ? 'missing' : isLink ? 'is a legacy symlink' : 'out of date'}`
    );
    if (write) {
      mkdirSync(path.dirname(filepath), { recursive: true });
      if (isLink) {
        // Never write through a symlink: that would overwrite the canonical source.
        unlinkSync(filepath);
      }
      writeFileSync(filepath, content);
    }
  }

  syncClaudeLinks({ sources, write, inScope, changes });

  // Remove generated files whose source no longer exists.
  for (const target of TARGETS) {
    const dir = path.join(ROOT, target.dir);
    if (!existsSync(dir)) {
      continue;
    }
    for (const name of readdirSync(dir)) {
      const filepath = path.join(dir, name);
      if (expected.has(filepath) || !inScope(filepath) || !isOwned(filepath)) {
        continue;
      }
      changes.push(`${rel(filepath)}: orphaned (source removed)`);
      if (write) {
        unlinkSync(filepath);
      }
    }
  }

  if (!write) {
    errors.push(
      ...changes.map((c) => `${c}: run \`yarn ai:sync\` and commit the result`)
    );
  }
  return { errors, changes, fileCount: expected.size };
}

/**
 * Keep `.claude/rules/` a real directory with one symlink per generated Copilot file.
 * Replaces the legacy `.claude/rules → ../.ai/rules` directory symlink.
 */
function syncClaudeLinks({ sources, write, inScope, changes }) {
  const dir = path.join(ROOT, CLAUDE_RULES_DIR);
  if (
    isDanglingLink(dir) ||
    (existsSync(dir) && lstatSync(dir).isSymbolicLink())
  ) {
    changes.push(`${CLAUDE_RULES_DIR}: is a legacy directory symlink`);
    if (!write) {
      return;
    }
    unlinkSync(dir);
  }
  if (write) {
    mkdirSync(dir, { recursive: true });
  }
  const expectedLinks = new Map(
    sources.map((source) => {
      const link = claudeLink(source);
      return [link.path, link.target];
    })
  );
  for (const [linkPath, target] of expectedLinks) {
    const present = existsSync(linkPath) || isDanglingLink(linkPath);
    const isLink = present && lstatSync(linkPath).isSymbolicLink();
    if (isLink && readlinkSync(linkPath) === target) {
      continue;
    }
    changes.push(
      `${rel(linkPath)}: ${!present ? 'missing' : isLink ? 'points elsewhere' : 'is not a symlink'}`
    );
    if (write) {
      if (present) {
        unlinkSync(linkPath);
      }
      symlinkSync(target, linkPath);
    }
  }
  if (!existsSync(dir)) {
    return;
  }
  for (const name of readdirSync(dir)) {
    const linkPath = path.join(dir, name);
    if (expectedLinks.has(linkPath) || !inScope(linkPath)) {
      continue;
    }
    const stat = lstatSync(linkPath);
    if (
      stat.isSymbolicLink() &&
      readlinkSync(linkPath).includes('.github/instructions/')
    ) {
      changes.push(`${rel(linkPath)}: orphaned (source removed)`);
      if (write) {
        unlinkSync(linkPath);
      }
    }
  }
}

function isDanglingLink(filepath) {
  try {
    return lstatSync(filepath).isSymbolicLink();
  } catch {
    return false;
  }
}

const isMain =
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isMain) {
  const check = process.argv.includes('--check');
  const { errors, changes, fileCount } = await syncAi({ write: !check });
  if (check) {
    if (errors.length) {
      errors.forEach((error) => console.error(`✖ ${error}`));
      process.exit(1);
    }
    console.warn(`✔ ${fileCount} generated file(s) up to date`);
  } else {
    changes.forEach((c) => console.warn(`updated ${c}`));
    if (errors.length) {
      errors.forEach((error) => console.error(`✖ ${error}`));
      process.exit(1);
    }
    console.warn(
      `✔ ${fileCount} generated file(s) in sync (${changes.length} change(s))`
    );
  }
}
