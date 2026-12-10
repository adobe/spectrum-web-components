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
 * Agent eval runner. See `evals/README.md`.
 *
 *   node evals/run.mjs --eval E7 --agent none        Dry run: graders vs reference and seeded bad solutions
 *   node evals/run.mjs --eval E6 --agent copilot     Real run with the Copilot CLI
 *   node evals/run.mjs --list                        Suites, case counts, and installed agent CLIs
 */

import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';

import { detectAgents } from './lib/adapters.mjs';
import { parseJudge } from './lib/judge.mjs';
import { runSuite } from './lib/runner.mjs';
import { defaultWorkdir, git, REPO_ROOT } from './lib/workspace.mjs';
import { loadSuites, SUITE_IDS } from './suites/index.mjs';

const HELP = `Usage: node evals/run.mjs [options]

  --eval <ids>        Comma-separated suites (${SUITE_IDS.join(', ')}), or "all"
  --agent <name>      none (dry run, default), copilot, claude, or cursor
  --case <ids>        Only these case IDs (comma-separated; a prefix matches)
  --limit <n>         At most n cases per suite
  --model <id>        Model for the agent CLI
  --custom-agent <n>  Custom agent for the agent CLI (--agent of copilot or claude)
  --judge <spec>      Optional LLM judge: copilot:<model>, claude:<model>, or cmd:<command>
  --allow-same-family Allow a judge from the agent's model family
  --base <ref>        Base commit for cases that use HEAD (default HEAD)
  --install           Run yarn install in each worktree instead of linking node_modules
  --with <caps>       Extra grader capabilities: build, browser (comma-separated)
  --workdir <dir>     Where worktrees go (default ${defaultWorkdir()})
  --out <file>        Results JSON (default evals/results/<run-id>.json)
  --timeout <min>     Agent timeout per case in minutes
  --keep              Keep worktrees after the run
  --diffs             Write each dry-run variant's diff next to the results
  --list              List suites, cases, and installed agent CLIs
  --help              Show this help
`;

const { values } = parseArgs({
  options: {
    eval: { type: 'string' },
    agent: { type: 'string', default: 'none' },
    case: { type: 'string' },
    limit: { type: 'string' },
    model: { type: 'string' },
    'custom-agent': { type: 'string' },
    judge: { type: 'string' },
    'allow-same-family': { type: 'boolean', default: false },
    base: { type: 'string' },
    install: { type: 'boolean', default: false },
    with: { type: 'string' },
    workdir: { type: 'string' },
    out: { type: 'string' },
    timeout: { type: 'string' },
    keep: { type: 'boolean', default: false },
    diffs: { type: 'boolean', default: false },
    list: { type: 'boolean', default: false },
    help: { type: 'boolean', default: false },
  },
});

if (values.help) {
  console.log(HELP);
  process.exit(0);
}

const agents = detectAgents();

if (values.list) {
  const suites = await loadSuites(SUITE_IDS);
  console.log('Suites:');
  for (const suite of suites) {
    const cases = await suite.cases();
    console.log(
      `  ${suite.id.padEnd(4)} ${String(cases.length).padStart(3)} cases  ${suite.title}`
    );
  }
  console.log('\nAgent CLIs:');
  for (const [name, bin] of Object.entries(agents)) {
    console.log(`  ${name.padEnd(8)} ${bin ?? 'not installed'}`);
  }
  process.exit(0);
}

if (!values.eval) {
  console.error('Pass --eval <ids>. See --help.');
  process.exit(2);
}

const ids =
  values.eval === 'all'
    ? SUITE_IDS
    : values.eval.split(',').map((id) => id.trim().toUpperCase());
const dry = values.agent === 'none';
if (!dry && !agents[values.agent]) {
  console.error(
    `The "${values.agent}" agent CLI isn't installed (looked for ${values.agent === 'cursor' ? 'cursor-agent' : values.agent}).`
  );
  process.exit(2);
}

const runId = `${new Date().toISOString().replace(/[:.]/g, '-')}-${ids.join('-')}-${values.agent}`;
const resultsDir = path.join(REPO_ROOT, 'evals/results', runId);
const capabilities = new Set(['deps']);
for (const cap of (values.with ?? '').split(',').filter(Boolean)) {
  capabilities.add(cap.trim());
}
if (values.install) {
  capabilities.add('install');
}
if (agents.copilot) {
  capabilities.add('copilot-cli');
}

let interrupted = false;
const options = {
  agent: values.agent,
  dry,
  caseFilter: values.case?.split(',').map((c) => c.trim()),
  limit: values.limit ? Number(values.limit) : undefined,
  model: values.model,
  customAgent: values['custom-agent'],
  judge: parseJudge(values.judge),
  allowSameFamily: values['allow-same-family'],
  base: values.base,
  install: values.install,
  keep: values.keep,
  writeDiffs: values.diffs,
  workdir: path.resolve(values.workdir ?? defaultWorkdir()),
  runId,
  resultsDir,
  timeoutMs: values.timeout ? Number(values.timeout) * 60_000 : undefined,
  capabilities,
  agents,
  log: (line) => console.log(line),
  shouldStop: () => interrupted,
};

process.on('SIGINT', () => {
  if (interrupted) {
    process.exit(130);
  }
  interrupted = true;
  console.error(
    '\nInterrupted: finishing the current case and removing its worktree. Press Ctrl+C again to quit now.'
  );
});

const startedAt = new Date().toISOString();
const suites = await loadSuites(ids);
const results = [];
for (const suite of suites) {
  if (interrupted) {
    break;
  }
  results.push(await runSuite(suite, options));
}

if (!values.keep) {
  rmSync(path.join(options.workdir, runId), { recursive: true, force: true });
}

const report = {
  runId,
  startedAt,
  finishedAt: new Date().toISOString(),
  commit: git(['rev-parse', 'HEAD']),
  agent: values.agent,
  model: values.model ?? null,
  dry,
  judge: values.judge ?? null,
  capabilities: [...capabilities],
  suites: results,
};
const outFile = path.resolve(
  values.out ?? path.join(REPO_ROOT, 'evals/results', `${runId}.json`)
);
mkdirSync(path.dirname(outFile), { recursive: true });
writeFileSync(outFile, JSON.stringify(report, null, 2) + '\n');

let failed = false;
console.log('');
for (const suite of results) {
  const s = suite.summary;
  if (dry) {
    console.log(
      `${suite.id}: ${s.valid}/${s.cases} cases valid (reference passes ${s.goldPasses}, seeded bad fails ${s.badFails}, errors ${s.errors})${suite.noAgent ? `; no-agent checks ${suite.noAgent.pass === null ? 'skipped' : suite.noAgent.pass ? 'pass' : 'FAIL'}` : ''}`
    );
    failed ||= s.valid !== s.cases || suite.noAgent?.pass === false;
  } else {
    console.log(
      `${suite.id}: ${s.passed}/${s.cases} passed (${Math.round((s.passRate ?? 0) * 100)}%), ${s.errors} errors, ${s.agentMinutes} agent minutes, ${s.aiCredits || s.costUsd || 0} ${s.costUsd ? 'USD' : 'AI credits'}`
    );
    // A failed task is a measurement; a case that couldn't run, or a failed
    // no-agent check, makes the run itself fail.
    failed ||= s.errors > 0 || suite.noAgent?.pass === false;
  }
  for (const c of suite.cases) {
    const ok = dry ? c.valid : c.pass;
    if (!ok) {
      const bits = c.error
        ? [`error: ${c.error}`]
        : Object.values(c.variants).flatMap((v) =>
            v.graders
              .filter((g) => (v.variant === 'bad' ? false : g.pass === false))
              .map((g) => `${v.variant}/${g.id}: ${short(g.details)}`)
              .concat(
                v.variant === 'bad' && v.pass
                  ? ['bad: every grader passed the seeded bad solution']
                  : []
              )
          );
      console.log(`  ✖ ${c.id}  ${bits.join('; ')}`);
    }
  }
}
console.log(`\nResults: ${path.relative(process.cwd(), outFile)}`);
if (existsSync(resultsDir)) {
  console.log(`Transcripts: ${path.relative(process.cwd(), resultsDir)}`);
}
process.exit(failed ? 1 : 0);

function short(details) {
  const text =
    typeof details === 'string' ? details : JSON.stringify(details ?? '');
  return text.length > 240 ? `${text.slice(0, 240)}…` : text;
}
