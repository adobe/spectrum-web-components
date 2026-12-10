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
 * Linter for the gen2 migration plans in
 * `CONTRIBUTOR-DOCS/03_project-planning/03_components/<component>/migration-plan.md`,
 * which every migration phase reads as its contract.
 *
 * Rules (IDs in brackets):
 * - [plans/heading] every `##` heading of the template in
 *   `.ai/skills/migration-prep/assets/migration-prep-template.md` is present
 * - [plans/question-id] `Q#` IDs in the open-question tables and the decision log are
 *   unique, and together they run from Q1 with no gaps
 * - [plans/resolved-open] no row in an open-question table is marked resolved, confirmed,
 *   decided, or answered; move it to the decision log
 * - [plans/placeholder] no template placeholder (`[Component]`, `[component]`,
 *   "Refer to the following example content") is left in
 * - [plans/duplicate-checklist] no checklist item appears twice
 * - [plans/api-table] the "Properties / attributes (gen2)" table exists and parses: the
 *   template header and five cells per row
 *
 * Findings from before the check existed are counted per plan and rule in
 * `scripts/validate-plans.baseline.json`. Counts only shrink, and a count above the current
 * findings is an error; `--write-baseline` lowers them to the current findings and never
 * raises them.
 *
 * Usage:
 *   node scripts/validate-plans.js
 *   node scripts/validate-plans.js --write-baseline
 *   node scripts/validate-plans.js --json   Print each plan's API table as JSON
 */

import { execFileSync } from 'child_process';
import { existsSync, readFileSync, writeFileSync } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const TEMPLATE =
  '.ai/skills/migration-prep/assets/migration-prep-template.md';
export const BASELINE_FILE = path.join(
  ROOT,
  'scripts/validate-plans.baseline.json'
);
const PLAN =
  /^CONTRIBUTOR-DOCS\/03_project-planning\/03_components\/[^/]+\/migration-plan\.md$/;
const API_HEADER = ['Property', 'Type', 'Default', 'Attribute', 'Notes'];

/** Remove fenced code and HTML comments, keeping line numbers. */
const stripNonContent = (source) =>
  source
    .replace(/^(`{3,}|~{3,})[^\n]*\n[\s\S]*?^\1[^\n]*$/gm, (s) =>
      s.replace(/[^\n]/g, ' ')
    )
    .replace(/<!--[\s\S]*?-->/g, (s) => s.replace(/[^\n]/g, ' '));

/** `##` headings of a Markdown text. */
export const h2Headings = (source) =>
  [...stripNonContent(source).matchAll(/^## (.+?)\s*$/gm)].map((m) => m[1]);

/** Split a section by `##` heading: returns the lines of the named section with numbers. */
function section(lines, heading) {
  const start = lines.findIndex((l) => l.text === `## ${heading}`);
  if (start === -1) {
    return [];
  }
  const end = lines.findIndex((l, i) => i > start && /^## /.test(l.text));
  return lines.slice(start + 1, end === -1 ? undefined : end);
}

const cells = (row) =>
  row
    .trim()
    .replace(/^\||\|$/g, '')
    .split(/(?<!\\)\|/)
    .map((c) => c.trim());

/** Parse the gen2 properties table into rows of `{ property, type, default, attribute, notes }`. */
export function parseApiTable(source) {
  const lines = stripNonContent(source).split('\n');
  const start = lines.findIndex((l) =>
    /^#### Properties \/ attributes \(gen2\)/.test(l)
  );
  if (start === -1) {
    return {
      error: 'missing the "Properties / attributes (gen2)" table',
      line: 1,
    };
  }
  const tableStart = lines.findIndex(
    (l, i) => i > start && l.trim().startsWith('|')
  );
  const nextHeading = lines.findIndex((l, i) => i > start && /^#/.test(l));
  if (tableStart === -1 || (nextHeading !== -1 && tableStart > nextHeading)) {
    return {
      error: 'the "Properties / attributes (gen2)" section has no table',
      line: start + 1,
    };
  }
  const header = cells(lines[tableStart]);
  if (header.join('|') !== API_HEADER.join('|')) {
    return {
      error: `table header must be | ${API_HEADER.join(' | ')} |`,
      line: tableStart + 1,
    };
  }
  const rows = [];
  for (
    let i = tableStart + 2;
    i < lines.length && lines[i].trim().startsWith('|');
    i++
  ) {
    const row = cells(lines[i]);
    if (row.length !== API_HEADER.length) {
      return {
        error: `row has ${row.length} cells, expected ${API_HEADER.length}`,
        line: i + 1,
      };
    }
    const [property, type, defaultValue, attribute, notes] = row;
    rows.push({ property, type, default: defaultValue, attribute, notes });
  }
  return { rows };
}

/** Lint one plan. `templateHeadings` are the required `##` headings. */
export function lintPlan(source, templateHeadings) {
  const findings = [];
  const add = (rule, line, message) => findings.push({ rule, line, message });
  const content = stripNonContent(source);
  const lines = content
    .split('\n')
    .map((text, index) => ({ text, line: index + 1 }));

  const present = new Set(h2Headings(source));
  for (const heading of templateHeadings) {
    if (!present.has(heading)) {
      add('plans/heading', 1, `missing the template section "## ${heading}"`);
    }
  }

  const ids = new Map();
  const define = (id, line) => {
    if (ids.has(id)) {
      add(
        'plans/question-id',
        line,
        `Q${id} is defined twice (also line ${ids.get(id)})`
      );
    } else {
      ids.set(id, line);
    }
  };
  const openRows = section(lines, 'Blockers and open questions');
  for (const { text, line } of openRows) {
    const row = text.match(/^\|\s*\**Q(\d+)\**\s*\|/);
    if (!row) {
      continue;
    }
    define(Number(row[1]), line);
    const rowCells = cells(text);
    const status = rowCells.length >= 4 ? rowCells.slice(2).join(' ') : text;
    if (/\b(resolved|confirmed|decided|answered)\b/i.test(status)) {
      add(
        'plans/resolved-open',
        line,
        `Q${row[1]} is marked settled in an open-question table; move it to the decision log`
      );
    }
  }
  for (const { text, line } of section(lines, 'Decision log')) {
    const row = text.match(/^\|\s*\**Q(\d+)\b/);
    if (row) {
      define(Number(row[1]), line);
    }
  }
  if (ids.size) {
    const max = Math.max(...ids.keys());
    const missing = [];
    for (let id = 1; id <= max; id++) {
      if (!ids.has(id)) {
        missing.push(`Q${id}`);
      }
    }
    if (missing.length) {
      add(
        'plans/question-id',
        Math.min(...ids.values()),
        `question IDs skip ${missing.join(', ')}; number questions from Q1 without gaps`
      );
    }
  }

  for (const { text, line } of lines) {
    const placeholder = text.match(
      /\[Component\]|\[component\]|Refer to the following example content/
    );
    if (placeholder) {
      add(
        'plans/placeholder',
        line,
        `template placeholder "${placeholder[0]}" left in`
      );
    }
  }

  const seen = new Map();
  for (const { text, line } of lines) {
    const item = text.match(/^\s*[-*]\s+\[[ xX]\]\s+(.+)$/);
    if (!item) {
      continue;
    }
    const key = item[1].replace(/\s+/g, ' ').trim().toLowerCase();
    if (seen.has(key)) {
      add(
        'plans/duplicate-checklist',
        line,
        `checklist item repeats line ${seen.get(key)}: "${item[1].slice(0, 60)}"`
      );
    } else {
      seen.set(key, line);
    }
  }

  const api = parseApiTable(source);
  if (api.error) {
    add('plans/api-table', api.line, api.error);
  }
  return findings;
}

function trackedPlans() {
  return execFileSync('git', ['ls-files', '-z', 'CONTRIBUTOR-DOCS'], {
    cwd: ROOT,
    encoding: 'utf8',
  })
    .split('\0')
    .filter((f) => PLAN.test(f) && existsSync(path.join(ROOT, f)));
}

/**
 * Lint plans against the baseline. Returns `{ errors, counts }`. A baseline count above the
 * findings is an error unless `allowShrink`; with `full`, so is an entry for a plan that
 * wasn't linted.
 */
export function runPlanLint(
  plans,
  baseline,
  read,
  templateHeadings,
  { full = false, allowShrink = false } = {}
) {
  const errors = [];
  const counts = new Map();
  for (const rel of plans) {
    const byRule = new Map();
    for (const f of lintPlan(read(rel), templateHeadings)) {
      byRule.set(f.rule, [...(byRule.get(f.rule) ?? []), f]);
    }
    for (const [rule, list] of byRule) {
      counts.set(`${rel}\0${rule}`, list.length);
      const allowed = baseline[rel]?.[rule] ?? 0;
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
    errors.push(...belowBaseline(plans, baseline, counts, full));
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
          `${rel}: ${rule}: ${seen.has(rel) ? `${count} finding(s)` : 'not linted'}, baseline allows ${allowed}; run \`node scripts/validate-plans.js --write-baseline\` to shrink the baseline`
        );
      }
    }
  }
  return errors;
}

if (
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  const read = (rel) => readFileSync(path.join(ROOT, rel), 'utf8');
  const plans = trackedPlans();
  if (process.argv.includes('--json')) {
    const tables = Object.fromEntries(
      plans.map((rel) => [rel, parseApiTable(read(rel))])
    );
    console.log(JSON.stringify(tables, null, 2));
    process.exit(0);
  }
  const templateHeadings = h2Headings(read(TEMPLATE));
  const baseline = existsSync(BASELINE_FILE)
    ? JSON.parse(readFileSync(BASELINE_FILE, 'utf8')).plans
    : {};
  const writeBaseline = process.argv.includes('--write-baseline');
  const { errors, counts } = runPlanLint(
    plans,
    baseline,
    read,
    templateHeadings,
    { full: true, allowShrink: writeBaseline }
  );
  if (writeBaseline) {
    const next = {};
    for (const [key, count] of counts) {
      const [rel, rule] = key.split('\0');
      const kept = Math.min(count, baseline[rel]?.[rule] ?? 0);
      if (kept > 0) {
        next[rel] = { ...next[rel], [rule]: kept };
      }
    }
    writeFileSync(
      BASELINE_FILE,
      `${JSON.stringify(
        {
          $comment:
            'Findings that `yarn validate:plans` tolerates per plan and rule, from before the check existed. Counts only shrink: run `node scripts/validate-plans.js --write-baseline` after fixing findings.',
          plans: Object.fromEntries(
            Object.entries(next).sort(([a], [b]) => a.localeCompare(b))
          ),
        },
        null,
        2
      )}\n`
    );
  }
  errors.forEach((error) => console.error(error));
  console.log(`${plans.length} plan(s), ${errors.length} error(s)`);
  process.exit(errors.length ? 1 : 0);
}
