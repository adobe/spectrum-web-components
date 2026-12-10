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
 * Prose linter for the mechanical rules in `.ai/rules/text-formatting.md`, so agents and
 * reviewers don't have to enforce them by hand.
 *
 * Scope (git-tracked files): `gen2/**\/*.mdx`, `CONTRIBUTOR-DOCS/**\/*.md`, `.ai/**\/*.md`,
 * every `AGENTS.md` outside gen1 (`1st-gen/`), changesets in `gen2/.changeset/`, and JSDoc
 * (`/** ... *\/`) comments in gen2 TypeScript.
 *
 * Rules (IDs in brackets). Every rule skips fenced code and inline code, also in JSDoc
 * and changesets.
 * - [prose/em-dash] no em dash (`—`) in running prose; use a semicolon, colon, comma, or
 *   parentheses. Table rows, list items, headings, frontmatter, definition-style lines
 *   (`**Term** — description`, `` `term` — description ``), and JSDoc tag lines
 *   (`@param name — description`) may use one, and so may a one-line JSDoc that
 *   starts with a short name (`/** Plus icon — used for the add button. *\/`).
 * - [prose/kbd-chord] one `<kbd>` per key: `<kbd>Shift</kbd> + <kbd>Tab</kbd>`
 * - [prose/hard-wrap] don't hard-wrap prose; write each paragraph on one line
 * - [prose/callout] callouts use `> ⚠️ **Important:**`
 * - [prose/wcag-link] link bare WCAG success criteria to the W3C Understanding page
 * - [prose/class-dot] write "the `swc-Link` class" or "`.swc-Link`", not "the `.swc-Link` class"
 * - [prose/lorem-ipsum] no lorem ipsum; write realistic content
 * - [prose/picsum] no picsum.photos images; use checked-in local assets
 * - [prose/bold-ratio] accessibility specifications keep at most 30% of body prose in bold
 *
 * Jira IDs (for example `SWC-1234`) are allowed.
 *
 * Existing findings in files that another change rewrites are counted per file and rule in
 * `scripts/lint-prose.baseline.json`. A count may only shrink, and a count above the
 * current findings is an error so the slack can't hide a new finding; `--write-baseline`
 * lowers counts to the current findings and never raises them.
 *
 * Usage:
 *   node scripts/lint-prose.js                  All files (`yarn lint:prose`)
 *   node scripts/lint-prose.js --changesets     Only changesets, no baseline (`yarn validate:changesets`)
 *   node scripts/lint-prose.js <file>...        Only these files (lint-staged)
 *   node scripts/lint-prose.js --write-baseline Shrink the baseline to the current findings
 */

import { execFileSync } from 'child_process';
import { existsSync, readFileSync, writeFileSync } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const BASELINE_FILE = path.join(
  ROOT,
  'scripts/lint-prose.baseline.json'
);

const BOLD_RATIO_MAX = 0.3;

/** Which rule set applies to a repository-relative path, or `null` when out of scope. */
export function kindOf(rel) {
  if (rel.startsWith('1st-gen/')) {
    return null;
  }
  if (/^gen2\/\.changeset\/(?!README\.md$)[^/]+\.md$/.test(rel)) {
    return 'changeset';
  }
  if (
    rel.startsWith('gen2/') &&
    /\.ts$/.test(rel) &&
    !/\.d\.ts$/.test(rel) &&
    !rel.split('/').some((s) => s === 'node_modules' || s === 'dist')
  ) {
    return 'jsdoc';
  }
  if (
    (rel.startsWith('gen2/') && rel.endsWith('.mdx')) ||
    (rel.startsWith('CONTRIBUTOR-DOCS/') && rel.endsWith('.md')) ||
    (rel.startsWith('.ai/') && rel.endsWith('.md')) ||
    path.posix.basename(rel) === 'AGENTS.md'
  ) {
    return 'markdown';
  }
  return null;
}

/**
 * Blank out fenced code, inline code, HTML comments, and MDX `import`/`export` lines while
 * keeping line numbers, so rules see only prose.
 */
const blank = (text) => text.replace(/[^\n]/g, ' ');
const blankFences = (text) =>
  text.replace(/^([ \t]*)(`{3,}|~{3,})[^\n]*\n[\s\S]*?^\1\2[^\n]*$/gm, blank);
const blankInlineCode = (text) => text.replace(/(`+)[^`\n]+?\1/g, blank);

export function proseOnly(source, { keepInlineCode = false } = {}) {
  const fenceless = blankFences(source)
    .replace(/<!--[\s\S]*?-->/g, blank)
    .replace(/^export\s[^\n]*[{([=]\s*\n[\s\S]*?^[}\])][^\n]*$/gm, blank)
    .replace(/^(?:import|export)\s[^\n]*$/gm, blank);
  return keepInlineCode ? fenceless : blankInlineCode(fenceless);
}

/**
 * JSDoc comment bodies from TypeScript, as text with the same line numbers. Fenced code
 * examples inside a comment are blanked.
 */
export function jsdocOnly(source, { keepInlineCode = false } = {}) {
  let out = '';
  let last = 0;
  for (const m of source.matchAll(/\/\*\*[\s\S]*?\*\//g)) {
    out += blank(source.slice(last, m.index));
    out += blankFences(
      m[0].replace(/^\s*\*(?!\/)/gm, (s) => s.replace('*', ' '))
    );
    last = m.index + m[0].length;
  }
  out += blank(source.slice(last));
  return keepInlineCode ? out : blankInlineCode(out);
}

/** A changeset without its frontmatter, as text with the same line numbers. */
function changesetOnly(source, { keepInlineCode = false } = {}) {
  const body = blankFences(
    source.replace(/^---\n[\s\S]*?\n---\n/, blank)
  ).replace(/<!--[\s\S]*?-->/g, blank);
  return keepInlineCode ? body : blankInlineCode(body);
}

// A one-line JSDoc that names a symbol before its em dash, such as
// `/** Plus icon — used for the add button. */`.
const ONE_LINE_NAME = /\/\*\*\s*[\w`'"-]+(?:\s+[\w`'"-]+){0,2}\s*—/;

// A leading term (`**Term**`, `__Term__`, `` `term` ``, or `[Term](url)`), or a list of
// them such as `` `Meter`, `Progress Bar` ``.
const TERM =
  '(?:\\*\\*[^*\\n]+\\*\\*|__[^_\\n]+__|`[^`\\n]+`|\\[[^\\]\\n]+\\]\\([^)\\n]*\\))';
const LEADING_TERM = new RegExp(`^${TERM}(?:\\s*(?:,|and|&|/)\\s*${TERM})*`);

/**
 * Em dashes in running prose. Tables, lists, headings, frontmatter, definition-style lines,
 * and JSDoc tags describe things in fragments, where an em dash reads fine.
 *
 * @param {string} text The scanned text, with code blanked.
 * @param {string} structure The same text with inline code kept, to read line structure.
 * @param {boolean} jsdoc Whether the text holds JSDoc comments.
 */
export function proseEmDashes(text, structure, jsdoc = false) {
  const lines = text.split('\n');
  const shapes = structure.split('\n');
  const found = [];
  let inFrontmatter = !jsdoc && shapes[0] === '---';
  let inList = false;
  let afterList = false;
  let inTags = false;
  shapes.forEach((shape, i) => {
    if (inFrontmatter) {
      inFrontmatter = i === 0 || shape !== '---';
      return;
    }
    if (jsdoc && shape.includes('/**')) {
      inTags = false;
      // A one-line `/** Name — what it is. */` describes a symbol.
      if (shape.includes('*/') && ONE_LINE_NAME.test(shape)) {
        return;
      }
    }
    const content = shape.replace(/^\s*(?:>\s*)*/, '');
    if (!content.trim()) {
      afterList = inList || afterList;
      inList = false;
      return;
    }
    if (/^(?:[-*+]|\d+[.)])\s/.test(content)) {
      inList = true;
    } else if (!jsdoc && afterList && /^\s{2,}/.test(shape)) {
      inList = true;
    } else if (!inList) {
      afterList = false;
    }
    if (jsdoc && content.startsWith('@')) {
      inTags = true;
    }
    if (inList || inTags || /^(?:#|\|)/.test(content)) {
      return;
    }
    const term = content.match(LEADING_TERM);
    const offset = shape.length - content.length;
    const termEnd = term ? offset + term[0].length : -1;
    for (const m of lines[i].matchAll(/—/g)) {
      const definition =
        term && /^[\s:]*$/.test(lines[i].slice(termEnd, m.index));
      if (!(term && m.index < termEnd) && !definition) {
        found.push(i + 1);
      }
    }
  });
  return found;
}

const lineAt = (text, index) => text.slice(0, index).split('\n').length;

function matchRule(text, rule, pattern, message, findings) {
  for (const m of text.matchAll(pattern)) {
    findings.push({ rule, line: lineAt(text, m.index), message });
  }
}

/**
 * Blank multi-line JSX or HTML blocks, whose children Prettier formats at the print width,
 * so the hard-wrap rule reads only Markdown prose.
 */
function blankBlocks(lines) {
  let closing = null;
  return lines.map((line) => {
    if (closing) {
      if (closing.test(line)) {
        closing = null;
      }
      return '';
    }
    const tag = line.match(/^<([A-Za-z][\w.]*)\b/);
    if (tag && !/\/>\s*$/.test(line) && !line.includes(`</${tag[1]}>`)) {
      closing = new RegExp(`^</${tag[1].replace('.', '\\.')}>`);
      return '';
    }
    return line;
  });
}

/**
 * Blank YAML frontmatter: folded scalars such as `description: >` wrap by design.
 */
function blankFrontmatter(lines) {
  if (lines[0] !== '---') {
    return lines;
  }
  const end = lines.indexOf('---', 1);
  return end === -1 ? lines : lines.map((line, i) => (i <= end ? '' : line));
}

/**
 * Hard-wrap heuristic: a prose line of at least 50 characters that ends mid-sentence
 * (a letter or comma) and is followed by a line that continues it with a lowercase word.
 */
function hardWraps(text, findings, isMdx) {
  const lines = blankBlocks(blankFrontmatter(text.split('\n')));
  const structural = /^\s*(?:[#>|<{}]|[-*+]\s|\d+\.\s|$)/;
  let paragraphStart = '';
  for (let i = 0; i < lines.length - 1; i++) {
    const line = lines[i];
    const next = lines[i + 1];
    if (i === 0 || !lines[i - 1].trim() || structural.test(line)) {
      paragraphStart = line.replace(/^\s*(?:[-*+]|\d+\.)?\s*/, '');
    }
    // Prettier prints an MDX paragraph that starts with a JSX element, such as a list item
    // that starts with `<kbd>`, as JSX and wraps it at the print width.
    if (isMdx && paragraphStart.startsWith('<')) {
      continue;
    }
    if (
      line.trimEnd().length >= 50 &&
      /[a-z,]$/.test(line.trimEnd()) &&
      !/^\s*[|<{]/.test(line) &&
      !/^\s*#/.test(line) &&
      !structural.test(next) &&
      /^\s*[a-z]/.test(next) &&
      !/^\s{4,}/.test(next.replace(/^\s*[-*+]\s/, ''))
    ) {
      findings.push({
        rule: 'prose/hard-wrap',
        line: i + 2,
        message:
          'line continues the previous one; write each paragraph on one line',
      });
    }
  }
}

const SC_MENTION =
  /\b(?:WCAG(?:\s+2\.[0-2])?\s+(?:SC\s+)?|SC\s+)([1-4]\.\d{1,2}\.\d{1,2})\b/g;

/**
 * A success criterion needs a link to its Understanding page somewhere in the file; later
 * mentions of a linked criterion and mentions in headings are fine.
 */
function wcagLinks(text, findings) {
  const linked = new Set();
  for (const link of text.matchAll(/\[([^\]]*)\]\([^)]*\)/g)) {
    for (const m of link[1].matchAll(/([1-4]\.\d{1,2}\.\d{1,2})/g)) {
      linked.add(m[1]);
    }
  }
  const unlinked = text
    .replace(/\[[^\]]*\]\([^)]*\)/g, (s) => ' '.repeat(s.length))
    .replace(/^\s*#.*$/gm, (s) => ' '.repeat(s.length));
  for (const m of unlinked.matchAll(SC_MENTION)) {
    if (!linked.has(m[1])) {
      findings.push({
        rule: 'prose/wcag-link',
        line: lineAt(unlinked, m.index),
        message: `link WCAG ${m[1]} to its W3C Understanding page`,
      });
    }
  }
}

/** Share of body prose (outside headings and link labels) inside `**bold**`. */
export function boldRatio(text) {
  const body = text
    .split('\n')
    .filter((line) => !/^\s*(?:#|\||-{3,})/.test(line))
    .join('\n')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, ' ');
  const total = body.replace(/\s+/g, '').length;
  let bold = 0;
  for (const m of body.matchAll(/\*\*([^*\n]+)\*\*/g)) {
    bold += m[1].replace(/\s+/g, '').length;
  }
  return total ? bold / total : 0;
}

/** Lint one file. Returns `[{ rule, line, message }]`. */
export function lintProse(rel, source) {
  const kind = kindOf(rel);
  if (!kind) {
    return [];
  }
  const findings = [];
  const strip =
    kind === 'jsdoc'
      ? jsdocOnly
      : kind === 'changeset'
        ? changesetOnly
        : proseOnly;
  const text = strip(source);
  const structure = strip(source, { keepInlineCode: true });
  for (const line of proseEmDashes(text, structure, kind === 'jsdoc')) {
    findings.push({
      rule: 'prose/em-dash',
      line,
      message:
        'em dash in running prose; use a semicolon, colon, comma, or parentheses',
    });
  }
  matchRule(
    text,
    'prose/kbd-chord',
    /<kbd>[^<]*\w\s*\+\s*\w[^<]*<\/kbd>/g,
    'one <kbd> per key, joined with " + ": <kbd>Shift</kbd> + <kbd>Tab</kbd>',
    findings
  );
  if (kind === 'jsdoc') {
    return findings;
  }

  matchRule(
    text,
    'prose/callout',
    /^>\s*(?!⚠️)\*\*Important(?::\*\*|\*\*:)/gm,
    'callouts use "> ⚠️ **Important:**"',
    findings
  );
  wcagLinks(text, findings);
  matchRule(
    proseOnly(source, { keepInlineCode: true }),
    'prose/class-dot',
    /\bthe `\.[\w-]+` class\b/g,
    'write "the `swc-Link` class" or "`.swc-Link`", not both signals',
    findings
  );
  matchRule(
    text,
    'prose/lorem-ipsum',
    /\blorem ipsum dolor\b/gi,
    'write realistic content instead of lorem ipsum',
    findings
  );
  matchRule(
    source,
    'prose/picsum',
    /picsum\.photos/g,
    'use checked-in local assets instead of picsum.photos',
    findings
  );
  if (kind === 'markdown') {
    hardWraps(text, findings, rel.endsWith('.mdx'));
  }
  if (rel.endsWith('/component-accessibility-specification.md')) {
    const ratio = boldRatio(text);
    if (ratio > BOLD_RATIO_MAX) {
      findings.push({
        rule: 'prose/bold-ratio',
        line: 1,
        message: `${Math.round(ratio * 100)}% of body prose is bold; keep it under ${BOLD_RATIO_MAX * 100}%`,
      });
    }
  }
  return findings;
}

const isChangeset = (rel) => kindOf(rel) === 'changeset';

function trackedInScope() {
  return execFileSync('git', ['ls-files', '-z'], {
    cwd: ROOT,
    encoding: 'utf8',
    maxBuffer: 256 * 1024 * 1024,
  })
    .split('\0')
    .filter((f) => f && kindOf(f) && existsSync(path.join(ROOT, f)));
}

/**
 * Lint files and compare with the baseline. Changesets never use the baseline. Returns
 * `{ errors, counts }`, where `counts` maps `file\0rule` to the number of findings. A
 * baseline count above the findings is an error unless `allowShrink`; with `full`, so is a
 * baseline entry for a file that wasn't linted.
 */
export function runProseLint(
  files,
  baseline = {},
  read = (rel) => readFileSync(path.join(ROOT, rel), 'utf8'),
  { full = false, allowShrink = false } = {}
) {
  const errors = [];
  const counts = new Map();
  for (const rel of files) {
    const findings = lintProse(rel, read(rel));
    const byRule = new Map();
    for (const f of findings) {
      byRule.set(f.rule, [...(byRule.get(f.rule) ?? []), f]);
    }
    for (const [rule, list] of byRule) {
      counts.set(`${rel}\0${rule}`, list.length);
      const allowed = isChangeset(rel) ? 0 : (baseline[rel]?.[rule] ?? 0);
      if (list.length > allowed) {
        errors.push(
          ...list.map((f) => `${rel}:${f.line}: ${f.rule}: ${f.message}`),
          ...(allowed
            ? [
                `${rel}: ${rule}: ${list.length} finding(s), baseline allows ${allowed}`,
              ]
            : [])
        );
      }
    }
  }
  if (!allowShrink) {
    const kept = Object.fromEntries(
      Object.entries(baseline).filter(([rel]) => !isChangeset(rel))
    );
    errors.push(...belowBaseline(files, kept, counts, full));
  }
  return { errors, counts };
}

/**
 * Baseline entries above the current findings, so the baseline can't keep slack that would
 * hide a new finding. With `full`, also entries for files that weren't linted (deleted).
 */
function belowBaseline(linted, baseline, counts, full) {
  const seen = new Set(linted);
  const errors = [];
  for (const [rel, rules] of Object.entries(baseline)) {
    if (!seen.has(rel) && !full) {
      continue;
    }
    for (const [rule, allowed] of Object.entries(rules)) {
      const count = seen.has(rel) ? (counts.get(`${rel}\0${rule}`) ?? 0) : 0;
      if (count < allowed) {
        errors.push(
          `${rel}: ${rule}: ${seen.has(rel) ? `${count} finding(s)` : 'not linted'}, baseline allows ${allowed}; run \`node scripts/lint-prose.js --write-baseline\` to shrink the baseline`
        );
      }
    }
  }
  return errors;
}

const readBaseline = () =>
  existsSync(BASELINE_FILE)
    ? JSON.parse(readFileSync(BASELINE_FILE, 'utf8')).files
    : {};

if (
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  const args = process.argv.slice(2);
  const explicit = args.filter((a) => !a.startsWith('--'));
  let files = explicit.length
    ? explicit
        .map((f) =>
          path.relative(ROOT, path.resolve(f)).split(path.sep).join('/')
        )
        .filter((f) => kindOf(f) && existsSync(path.join(ROOT, f)))
    : trackedInScope();
  if (args.includes('--changesets')) {
    files = files.filter(isChangeset);
  }
  const writeBaseline = args.includes('--write-baseline');
  const full = !explicit.length && !args.includes('--changesets');
  const baseline = readBaseline();
  const { errors, counts } = runProseLint(files, baseline, undefined, {
    full,
    allowShrink: writeBaseline,
  });

  if (writeBaseline) {
    const linted = new Set(files);
    // Keep the entries of files this run didn't lint.
    const next = full
      ? {}
      : Object.fromEntries(
          Object.entries(baseline).filter(([rel]) => !linted.has(rel))
        );
    for (const [key, count] of counts) {
      const [rel, rule] = key.split('\0');
      const previous = baseline[rel]?.[rule] ?? 0;
      const kept = Math.min(count, previous);
      if (kept > 0) {
        next[rel] = { ...next[rel], [rule]: kept };
      }
    }
    writeFileSync(
      BASELINE_FILE,
      `${JSON.stringify(
        {
          $comment:
            'Findings that `yarn lint:prose` tolerates per file and rule, from before the check existed. Counts only shrink: run `node scripts/lint-prose.js --write-baseline` after fixing findings. Changesets have no baseline.',
          // Code point order, like `jsonc/sort-keys`.
          files: Object.fromEntries(
            Object.entries(next)
              .sort(([a], [b]) => (a < b ? -1 : 1))
              .map(([rel, rules]) => [
                rel,
                Object.fromEntries(
                  Object.entries(rules).sort(([a], [b]) => (a < b ? -1 : 1))
                ),
              ])
          ),
        },
        null,
        2
      )}\n`
    );
    console.log(`Baseline written: ${Object.keys(next).length} file(s)`);
  }
  errors.forEach((error) => console.error(error));
  console.log(`${files.length} file(s), ${errors.length} error(s)`);
  process.exit(errors.length ? 1 : 0);
}
