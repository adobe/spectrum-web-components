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
 * Compares the "gen2 API decisions" table of each migration plan in
 * `CONTRIBUTOR-DOCS/03_project-planning/03_components/<component>/` with the
 * public properties that the gen2 manifest records for `swc-<component>`.
 *
 * - `missing`: the plan lists a property that the element doesn't have.
 * - `extra`: the element has a public property with an attribute that the
 *   plan doesn't list. The migration-implementer adds no member the plan's
 *   API table doesn't list.
 *
 * Rows whose status (the last column's bold lead, or its first clause) says
 * dropped, deferred, removed, internal, or open don't count as planned. The report doesn't fail by default, because plans
 * are written before the code; pass `--strict` to fail on a mismatch, for
 * example in a migration's phase 3 or phase 8 review.
 *
 * Usage:
 *   node scripts/check-plan-api.js [component…] [--strict]
 */

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

import {
  isPublicMember,
  loadGen2Manifest,
  REPO_ROOT,
  resolvedElementsByTag,
} from './manifest.js';

const PLANS = path.join(
  REPO_ROOT,
  'CONTRIBUTOR-DOCS/03_project-planning/03_components'
);
const NOT_PLANNED =
  /\b(drop(ped)?|defer(red)?|remov(ed?|al)|internal|open|not (shipped|planned|included)|phase b|future)\b/i;

/**
 * The part of a status cell that states the decision. The rest is prose that
 * can say "open" or "removed" about something else.
 */
const statusLead = (cell = '') =>
  cell.match(/^\*\*(.+?)\*\*/)?.[1] ??
  cell.replace(/\]\([^)]*\)/g, ']').split(/[.;]\s/)[0];

const cells = (row) =>
  row
    .trim()
    .replace(/^\||\|$/g, '')
    .split(/(?<!\\)\|/)
    .map((cell) => cell.trim());

/**
 * The property names that a plan's "gen2 API decisions" tables list as
 * planned.
 *
 * @param {string} plan The migration plan source.
 * @returns {Set<string> | undefined} The names, or `undefined` when the plan
 *   has no parseable table.
 */
export function plannedProperties(plan) {
  const section = plan.match(
    /^## (?:gen2|Gen2|2nd-gen) API decisions[^\n]*\n([\s\S]*?)(?=^## |(?![\s\S]))/m
  )?.[1];
  if (!section) {
    return undefined;
  }
  const names = new Set();
  let header;
  let parsed = false;
  for (const line of section.split('\n')) {
    if (!line.trim().startsWith('|')) {
      header = undefined;
      continue;
    }
    const row = cells(line);
    if (!header) {
      header = row.map((cell) => cell.toLowerCase());
      continue;
    }
    if (row.every((cell) => /^:?-+:?$/.test(cell))) {
      continue;
    }
    const column = header.indexOf('property');
    if (column === -1) {
      continue;
    }
    parsed = true;
    const status = row.slice(column + 1).join(' ');
    if (NOT_PLANNED.test(statusLead(row.at(-1))) && !/\bkeep\b/i.test(status)) {
      continue;
    }
    for (const [, name] of row[column].matchAll(/`([A-Za-z][\w]*)`/g)) {
      names.add(name);
    }
  }
  return parsed ? names : undefined;
}

/**
 * Compares planned properties with the element's public, attribute-backed
 * fields.
 *
 * @param {Set<string>} planned From `plannedProperties`.
 * @param {object} declaration The element's declaration, with inherited API.
 * @returns {{ missing: string[], extra: string[] }} The differences.
 */
export function comparePlan(planned, declaration) {
  const fields = (declaration.members ?? []).filter(
    (member) => member.kind === 'field' && isPublicMember(member)
  );
  const actual = new Set(fields.map((field) => field.name));
  const withAttribute = new Set(
    fields.filter((field) => field.attribute).map((field) => field.name)
  );
  return {
    missing: [...planned].filter((name) => !actual.has(name)).sort(),
    extra: [...withAttribute].filter((name) => !planned.has(name)).sort(),
  };
}

function main() {
  const args = process.argv.slice(2);
  const strict = args.includes('--strict');
  const only = args.filter((arg) => !arg.startsWith('--'));
  const elements = resolvedElementsByTag(loadGen2Manifest());
  let problems = 0;
  for (const component of readdirSync(PLANS).sort()) {
    const planFile = path.join(PLANS, component, 'migration-plan.md');
    const declaration = elements.get(`swc-${component}`);
    if (
      (only.length && !only.includes(component)) ||
      !existsSync(planFile) ||
      !declaration
    ) {
      continue;
    }
    const planned = plannedProperties(readFileSync(planFile, 'utf8'));
    if (!planned) {
      console.log(`${component}: no parseable "gen2 API decisions" table.`);
      continue;
    }
    const { missing, extra } = comparePlan(planned, declaration);
    if (missing.length === 0 && extra.length === 0) {
      continue;
    }
    problems += missing.length + extra.length;
    console.log(`${component} (${path.relative(REPO_ROOT, planFile)}):`);
    if (missing.length) {
      console.log(`  planned, not in swc-${component}: ${missing.join(', ')}`);
    }
    if (extra.length) {
      console.log(`  in swc-${component}, not planned: ${extra.join(', ')}`);
    }
  }
  if (problems === 0) {
    console.log('Every parseable plan matches its element.');
  } else if (strict) {
    process.exitCode = 1;
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main();
}
