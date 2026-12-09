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
 * Reports flaky tests from JUnit XML files of repeated runs of the same suite.
 *
 * A test is flaky when it failed in some runs and passed in others. Each file
 * (or each `<testsuites>` root in a directory of files) counts as one run.
 *
 * Usage:
 *   node scripts/flake-report.mjs <junit.xml | directory>... [--budget 0.02] [--json]
 *
 * - `--budget <rate>` fails (exit 1) when any test's failure rate across the
 *   runs is above `rate` while it also passed at least once. A test that
 *   failed in every run is a real failure, not a flake, and is reported
 *   separately without failing the budget. Default: `0` (no flakes allowed).
 * - `--json` prints the report as JSON.
 *
 * Collect the runs with the gen2 JUnit reporter, which writes
 * `gen2/packages/swc/test-results/junit.xml` when `CI` is set:
 *
 *   for i in 1 2 3; do
 *     CI=1 yarn workspace @adobe/spectrum-wc test
 *     cp gen2/packages/swc/test-results/junit.xml runs/junit-$i.xml
 *   done
 *   node scripts/flake-report.mjs runs --budget 0
 */

import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const decode = (text) =>
  text
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&');

// The first meaningful line of a failure message, without colors and
// without Storybook's "Click to debug" link.
function firstLine(message) {
  return (
    message
      // eslint-disable-next-line no-control-regex -- strips ANSI color codes
      .replace(/\u001b?\[[0-9;]*m/g, '')
      .split('\n')
      .map((line) => line.trim())
      .find((line) => line && !line.startsWith('Click to debug')) ?? ''
  );
}

function attribute(tag, name) {
  const match = new RegExp(`\\s${name}="([^"]*)"`).exec(tag);
  return match ? decode(match[1]) : '';
}

/**
 * Parses one JUnit XML document into test results.
 *
 * @param {string} xml - JUnit XML.
 * @returns {{ id: string, status: 'passed' | 'failed' | 'skipped', message: string }[]} One entry per test case.
 */
export function parseJunit(xml) {
  const results = [];
  const testcase = /<testcase\b([^>]*?)(?:\/>|>([\s\S]*?)<\/testcase>)/g;
  for (const match of xml.matchAll(testcase)) {
    const [, attributes, body = ''] = match;
    const classname = attribute(attributes, 'classname');
    const name = attribute(attributes, 'name');
    const failure = /<(failure|error)\b([^>]*)>([^<]*)/.exec(body);
    const skipped = /<skipped\b/.test(body);
    results.push({
      id: `${classname} > ${name}`,
      status: failure ? 'failed' : skipped ? 'skipped' : 'passed',
      message: failure
        ? firstLine(attribute(failure[2], 'message') || decode(failure[3]))
        : '',
    });
  }
  return results;
}

/**
 * Aggregates per-test outcomes across runs.
 *
 * @param {ReturnType<typeof parseJunit>[]} runs - One result list per run.
 */
export function aggregate(runs) {
  const tests = new Map();
  for (const run of runs) {
    for (const { id, status, message } of run) {
      const entry = tests.get(id) ?? {
        id,
        runs: 0,
        passed: 0,
        failed: 0,
        skipped: 0,
        messages: [],
      };
      entry.runs += 1;
      entry[status] += 1;
      if (message && !entry.messages.includes(message)) {
        entry.messages.push(message);
      }
      tests.set(id, entry);
    }
  }
  const all = [...tests.values()];
  const rate = (entry) => entry.failed / (entry.passed + entry.failed);
  const flaky = all
    .filter((entry) => entry.failed > 0 && entry.passed > 0)
    .map((entry) => ({ ...entry, failureRate: rate(entry) }))
    .sort((a, b) => b.failureRate - a.failureRate || a.id.localeCompare(b.id));
  const broken = all
    .filter((entry) => entry.failed > 0 && entry.passed === 0)
    .sort((a, b) => a.id.localeCompare(b.id));
  return { runs: runs.length, tests: all.length, flaky, broken };
}

/**
 * Flaky tests whose failure rate is above `budget`.
 *
 * @param {ReturnType<typeof aggregate>} report - From {@link aggregate}.
 * @param {number} budget - Allowed failure rate, from 0 to 1.
 */
export function overBudget(report, budget) {
  return report.flaky.filter((entry) => entry.failureRate > budget);
}

function junitFiles(target) {
  if (!statSync(target).isDirectory()) {
    return [target];
  }
  return readdirSync(target, { recursive: true })
    .map((name) => path.join(target, name))
    .filter((file) => file.endsWith('.xml') && statSync(file).isFile())
    .sort();
}

function main(argv) {
  const json = argv.includes('--json');
  const budgetIndex = argv.indexOf('--budget');
  const budget = budgetIndex === -1 ? 0 : Number(argv[budgetIndex + 1]);
  const targets = argv.filter(
    (arg, index) =>
      !arg.startsWith('--') && (budgetIndex === -1 || index !== budgetIndex + 1)
  );
  if (!targets.length || Number.isNaN(budget)) {
    console.error(
      'Usage: node scripts/flake-report.mjs <junit.xml | directory>... [--budget <rate>] [--json]'
    );
    return 2;
  }
  const runs = targets
    .flatMap(junitFiles)
    .map((file) => parseJunit(readFileSync(file, 'utf8')));
  const report = aggregate(runs);
  const failing = overBudget(report, budget);

  if (json) {
    console.log(JSON.stringify({ budget, ...report, overBudget: failing }));
  } else {
    console.log(
      `${report.runs} runs, ${report.tests} tests, ${report.flaky.length} flaky, ${report.broken.length} failing in every run.`
    );
    for (const entry of report.flaky) {
      const percent = (entry.failureRate * 100).toFixed(1);
      console.log(
        `  flaky ${percent}% (${entry.failed}/${entry.passed + entry.failed}): ${entry.id}`
      );
      for (const message of entry.messages) {
        console.log(`    ${message.split('\n')[0]}`);
      }
    }
    for (const entry of report.broken) {
      console.log(`  failing: ${entry.id}`);
    }
    if (failing.length) {
      console.log(
        `\n${failing.length} test(s) are over the flake budget of ${(budget * 100).toFixed(1)}%. Fix the cause (shared state, unsettled layout, focus, timers) rather than retrying.`
      );
    }
  }
  return failing.length ? 1 : 0;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  process.exitCode = main(process.argv.slice(2));
}
