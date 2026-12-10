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
 * Checks a gen2 coverage run against `coverage-thresholds.json`, for what
 * Vitest's own thresholds don't check. Run it after
 * `vitest --coverage` (the `test:coverage` script does).
 *
 * - Every threshold glob must match at least one covered file. Vitest
 *   passes a glob that matches nothing.
 * - Every source file on disk that a threshold glob matches must be in the
 *   coverage summary, so a file that no test loads can't skip the per-file
 *   minimum, unless `perFile.below` lists it.
 * - Every source file with statements must meet the per-file minimum,
 *   unless `perFile.below` lists it with a reason. That list can only
 *   shrink: an entry whose file now meets the minimum, or no longer
 *   exists, fails too.
 * - Thresholds ratchet: when the threshold the measurement supports
 *   (`thresholdFor`) is 2 or more points above the committed one, the check
 *   fails so the higher threshold gets committed.
 *
 * `--update` writes `thresholdFor` for every glob and metric and drops
 * `perFile.below` entries that now pass.
 *
 * Usage: node scripts/check-coverage.mjs [--update] [--summary <file>]
 */

import { globSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const METRICS = ['lines', 'functions', 'statements', 'branches'];

// The coverage `exclude` list of vitest.config.js, for files on disk.
const SOURCE_EXCLUDE = [
  '**/test/**',
  '**/stories/**',
  '**/*.test.ts',
  '**/*.stories.ts',
  '**/*.vrt.ts',
  '**/*.d.ts',
];

/**
 * The threshold to commit for a measured percentage: the floor of the
 * measurement minus two units of the area, at least half a point and at
 * most three points.
 * Code that only runs on some timings (a fallback timer that fires only
 * when `transitionend` doesn't) moves coverage between runs by a unit or
 * two, and in a small area one unit is more than a point.
 *
 * @param {number} pct - Measured percentage.
 * @param {number} total - Number of statements, branches, ... in the area.
 * @returns {number} The threshold.
 */
export function thresholdFor(pct, total) {
  const slack = Math.min(3, Math.max(0.5, total ? 200 / total : 0));
  return Math.max(0, Math.floor(pct - slack));
}

// The ratchet asks for a new threshold once it would be this much higher.
const RATCHET_STEP = 2;

/**
 * Checks coverage summaries against the thresholds file contents.
 *
 * @param {Record<string, Record<string, { total: number, covered: number, pct: number }>>} files -
 *   Per-file summaries keyed by path relative to the Vitest root.
 * @param {{ globs: Record<string, Record<string, number>>, perFile: { minimum: Record<string, number>, below: Record<string, string> } }} thresholds -
 *   Contents of `coverage-thresholds.json`.
 * @param {string[]} [sources] - Source files on disk, relative to the Vitest
 *   root, that the coverage run should include.
 * @returns {{ errors: string[], measured: Record<string, Record<string, number>>, stillBelow: Record<string, string> }} Errors, the threshold each glob's coverage supports, and the `below` entries that still apply.
 */
export function checkCoverage(files, thresholds, sources = []) {
  const errors = [];
  const measured = {};
  const names = Object.keys(files);

  for (const [glob, limits] of Object.entries(thresholds.globs)) {
    const matching = names.filter((file) => path.matchesGlob(file, glob));
    if (matching.length === 0) {
      errors.push(
        `"${glob}" matches no covered file. Fix the glob or the coverage include list; Vitest passes an empty glob silently.`
      );
      continue;
    }
    measured[glob] = {};
    for (const metric of METRICS) {
      let covered = 0;
      let total = 0;
      for (const file of matching) {
        covered += files[file][metric].covered;
        total += files[file][metric].total;
      }
      const pct = total ? (covered / total) * 100 : 100;
      const supported = thresholdFor(pct, total);
      measured[glob][metric] = supported;
      if (
        limits[metric] !== undefined &&
        supported >= limits[metric] + RATCHET_STEP
      ) {
        errors.push(
          `"${glob}" ${metric} is ${pct.toFixed(2)}%, which supports a threshold of ${supported}, ${RATCHET_STEP} or more above ${limits[metric]}. Raise it (run with --update).`
        );
      }
    }
  }

  const inScope = (file) =>
    Object.keys(thresholds.globs).some((glob) => path.matchesGlob(file, glob));
  const meetsMinimum = (summary) =>
    Object.entries(thresholds.perFile.minimum).every(
      ([metric, minimum]) =>
        summary[metric].total === 0 || summary[metric].pct >= minimum
    );
  const stillBelow = {};
  for (const file of sources.filter(inScope)) {
    if (files[file]) {
      continue;
    }
    if (thresholds.perFile.below[file]) {
      stillBelow[file] = thresholds.perFile.below[file];
      continue;
    }
    errors.push(
      `${file} is missing from the coverage summary: no test loads it, or Vitest couldn't parse it. Add tests for it, or check the coverage include list in vitest.config.js.`
    );
  }
  for (const file of names.filter(inScope).sort()) {
    const summary = files[file];
    if (summary.statements.total === 0 || meetsMinimum(summary)) {
      continue;
    }
    if (thresholds.perFile.below[file]) {
      stillBelow[file] = thresholds.perFile.below[file];
      continue;
    }
    const detail = Object.keys(thresholds.perFile.minimum)
      .map(
        (metric) =>
          `${metric} ${summary[metric].pct}% (minimum ${thresholds.perFile.minimum[metric]}%)`
      )
      .join(', ');
    errors.push(`${file}: ${detail}. Add tests for it.`);
  }
  for (const file of Object.keys(thresholds.perFile.below)) {
    if (!stillBelow[file]) {
      errors.push(
        `${file} is listed in perFile.below but ${files[file] ? 'now meets the minimum' : 'has no coverage data'}. Remove the entry (run with --update).`
      );
    }
  }
  return { errors, measured, stillBelow };
}

function main(argv) {
  const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
  const thresholdsFile = path.join(root, 'coverage-thresholds.json');
  const summaryIndex = argv.indexOf('--summary');
  const summaryFile =
    summaryIndex === -1
      ? path.join(root, 'coverage/coverage-summary.json')
      : path.resolve(argv[summaryIndex + 1]);

  const summary = JSON.parse(readFileSync(summaryFile, 'utf8'));
  const files = Object.fromEntries(
    Object.entries(summary)
      .filter(([file]) => file !== 'total')
      .map(([file, data]) => [path.relative(root, file), data])
  );
  const thresholds = JSON.parse(readFileSync(thresholdsFile, 'utf8'));
  const sources = globSync(Object.keys(thresholds.globs), { cwd: root })
    .map((file) => file.split(path.sep).join('/'))
    .filter(
      (file) =>
        // `**` doesn't match the `..` of a core path.
        !SOURCE_EXCLUDE.some((pattern) =>
          path.matchesGlob(file.replace(/^(\.\.\/)+/, ''), pattern)
        )
    );
  const { errors, measured, stillBelow } = checkCoverage(
    files,
    thresholds,
    sources
  );

  if (argv.includes('--update')) {
    for (const [glob, metrics] of Object.entries(measured)) {
      for (const [metric, supported] of Object.entries(metrics)) {
        thresholds.globs[glob][metric] = supported;
      }
    }
    thresholds.perFile.below = Object.fromEntries(
      Object.entries(stillBelow).sort(([a], [b]) => a.localeCompare(b))
    );
    writeFileSync(thresholdsFile, `${JSON.stringify(thresholds, null, 2)}\n`);
    console.log(`Updated ${path.relative(process.cwd(), thresholdsFile)}.`);
    return 0;
  }

  for (const error of errors) {
    console.error(`coverage: ${error}`);
  }
  if (!errors.length) {
    console.log(
      `coverage: ${Object.keys(measured).length} threshold globs and the per-file minimum pass.`
    );
  }
  return errors.length ? 1 : 0;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  process.exitCode = main(process.argv.slice(2));
}
