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
 * The eval loop. For each case: create a worktree at the base commit, copy the
 * inputs, run the agent (or, in a dry run, apply the reference and the seeded bad
 * solution), collect the diff and transcript, run the deterministic graders, then
 * the optional judge, and record the result.
 */

import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';

import { runAgent } from './adapters.mjs';
import { assertCrossFamily, judgePrompt, runJudge } from './judge.mjs';
import { applyOps } from './ops.mjs';
import { createWorkspace, removeWorkspace, resolveSha } from './workspace.mjs';

/**
 * @typedef {{ pass: boolean | null, score?: number, details?: any, skipped?: string }} GraderOutcome
 * @typedef {{ id: string, requires?: string[], run: (ctx: GraderContext) => Promise<GraderOutcome> | GraderOutcome }} Grader
 * @typedef {{ ws: import('./workspace.mjs').Workspace, kase: Record<string, any>, suite: Suite, variant: string, transcript: import('./transcript.mjs').Transcript, options: RunOptions, diff: () => string, changed: () => { status: string, path: string }[] }} GraderContext
 * @typedef {{ id: string, title: string, description?: string, setup?: string, cases: () => Promise<Record<string, any>[]> | Record<string, any>[], report?: (results: Record<string, any>[]) => any, graders: (kase: Record<string, any>) => Grader[], prepare?: (ws: import('./workspace.mjs').Workspace, kase: Record<string, any>, options: RunOptions) => Promise<void> | void, prompt?: (kase: Record<string, any>) => string, rubric?: (kase: Record<string, any>) => string | null, noAgent?: (options: RunOptions) => Promise<Record<string, any>> }} Suite
 * @typedef {{ agent: string, dry: boolean, caseFilter?: string[], limit?: number, model?: string, customAgent?: string, judge?: any, allowSameFamily?: boolean, install?: boolean, keep?: boolean, workdir: string, runId: string, resultsDir: string, base?: string, timeoutMs?: number, capabilities: Set<string>, log: (line: string) => void }} RunOptions
 */

const EMPTY_TRANSCRIPT = { events: [], finalText: '', usage: {} };

/**
 * How an agent run failed, if it did. A run that timed out fails the case. A
 * run that exited with an error (for example an authentication failure)
 * never got to the task, so the case is an error, not a result.
 *
 * @param {{ exitCode: number | null, timedOut?: boolean }} result - The agent run.
 * @returns {{ agentFailure?: string, infraError?: boolean }} The failure.
 */
export function agentFailureOf(result) {
  if (result.timedOut) {
    return { agentFailure: 'timed out' };
  }
  if (result.exitCode !== 0) {
    return {
      agentFailure: `exited with code ${result.exitCode}`,
      infraError: true,
    };
  }
  return {};
}

/**
 * Why an agent run has no usable result, if it doesn't: the agent or the
 * judge couldn't run.
 *
 * @param {Record<string, any> | undefined} agent - The agent variant record.
 * @returns {string | undefined} The case error.
 */
export function caseErrorOf(agent) {
  if (agent?.infraError) {
    return `the agent ${agent.agentFailure}`;
  }
  if (agent?.judge?.error) {
    return `the judge failed: ${agent.judge.error}`;
  }
  return undefined;
}

/**
 * Runs the graders for one variant.
 *
 * @param {Grader[]} graders - Graders.
 * @param {GraderContext} ctx - Context.
 * @returns {Promise<(GraderOutcome & { id: string })[]>} Outcomes.
 */
export async function runGraders(graders, ctx) {
  const outcomes = [];
  for (const grader of graders) {
    const missing = (grader.requires ?? []).filter(
      (need) => !ctx.options.capabilities.has(need)
    );
    if (missing.length) {
      outcomes.push({
        id: grader.id,
        pass: null,
        skipped: `needs ${missing.join(', ')} (see evals/README.md)`,
      });
      continue;
    }
    try {
      const outcome = await grader.run(ctx);
      outcomes.push({ id: grader.id, ...outcome });
    } catch (error) {
      outcomes.push({
        id: grader.id,
        pass: false,
        details: `grader error: ${error.message}`,
      });
    }
  }
  return outcomes;
}

/**
 * A variant passes when every grader that ran passed.
 *
 * @param {GraderOutcome[]} outcomes - Grader outcomes.
 * @returns {boolean} The verdict.
 */
export function allPassed(outcomes) {
  const ran = outcomes.filter((o) => o.pass !== null);
  return ran.length > 0 && ran.every((o) => o.pass);
}

/**
 * Selects cases by `--case` IDs and `--limit`.
 *
 * @param {Record<string, any>[]} cases - All cases.
 * @param {RunOptions} options - Options.
 * @returns {Record<string, any>[]} Selected cases.
 */
export function selectCases(cases, options) {
  let selected = cases;
  if (options.caseFilter?.length) {
    selected = cases.filter((c) =>
      options.caseFilter.some((f) => c.id === f || c.id.startsWith(`${f}`))
    );
  }
  if (!options.dry) {
    selected = selected.filter((c) => c.agent !== false);
  }
  return options.limit ? selected.slice(0, options.limit) : selected;
}

/**
 * Runs one suite.
 *
 * @param {Suite} suite - Suite.
 * @param {RunOptions} options - Options.
 * @returns {Promise<Record<string, any>>} The suite result.
 */
export async function runSuite(suite, options) {
  const started = Date.now();
  const cases = selectCases(await suite.cases(), options);
  const results = [];
  let noAgent = null;
  if (suite.noAgent) {
    options.log(`${suite.id}: no-agent checks`);
    noAgent = await suite.noAgent(options);
  }
  for (const kase of cases) {
    if (options.shouldStop?.()) {
      break;
    }
    options.log(`${suite.id}/${kase.id}: ${kase.title ?? ''}`);
    results.push(await runCase(suite, kase, options));
  }
  const summary = summarize(results, options, noAgent);
  if (suite.report && !options.dry) {
    summary.report = suite.report(results);
  }
  return {
    id: suite.id,
    title: suite.title,
    noAgent,
    cases: results,
    summary,
    durationMs: Date.now() - started,
  };
}

/**
 * Runs one case, all variants, in one worktree.
 *
 * @param {Suite} suite - Suite.
 * @param {Record<string, any>} kase - Case.
 * @param {RunOptions} options - Options.
 * @returns {Promise<Record<string, any>>} The case result.
 */
export async function runCase(suite, kase, options) {
  const started = Date.now();
  const baseRef =
    kase.base && kase.base !== 'HEAD' ? kase.base : (options.base ?? 'HEAD');
  const variants = options.dry ? ['gold', 'bad'] : ['agent'];
  const caseDir = path.join(options.resultsDir, suite.id, kase.id);
  const out = { id: kase.id, title: kase.title, base: baseRef, variants: {} };
  let ws;
  try {
    const baseSha = resolveSha(baseRef);
    out.baseSha = baseSha;
    const suiteSetup =
      typeof suite.setup === 'function' ? suite.setup(options) : suite.setup;
    const setup = options.install
      ? 'install'
      : (kase.setup ?? suiteSetup ?? 'mirror');
    ws = await createWorkspace({
      workdir: options.workdir,
      runId: options.runId,
      name: `${suite.id}-${kase.id}`,
      baseSha,
      setup,
    });
    for (const [index, variant] of variants.entries()) {
      if (index > 0) {
        ws.reset();
      }
      out.variants[variant] = await runVariant(suite, kase, variant, ws, {
        ...options,
        caseDir: path.join(caseDir, variant),
      });
    }
  } catch (error) {
    out.error = error.message;
  } finally {
    if (ws && !options.keep) {
      await removeWorkspace(ws.dir);
    } else if (ws) {
      out.worktree = ws.dir;
    }
  }
  out.durationMs = Date.now() - started;
  if (options.dry) {
    const gold = out.variants.gold;
    const bad = out.variants.bad;
    out.goldPasses = gold ? gold.pass : false;
    out.badFails = bad ? !bad.pass : false;
    out.valid = !out.error && out.goldPasses && out.badFails;
  } else {
    const agent = out.variants.agent;
    out.error ??= caseErrorOf(agent);
    out.pass = !out.error && Boolean(agent?.pass);
  }
  return out;
}

async function runVariant(suite, kase, variant, ws, options) {
  const started = Date.now();
  const record = { variant };
  await applyOps(ws, kase.inputs);
  await suite.prepare?.(ws, kase, options);
  ws.commitInputs();
  let transcript = EMPTY_TRANSCRIPT;
  let builderModels = [];
  if (variant === 'agent') {
    mkdirSync(options.caseDir, { recursive: true });
    const prompt = suite.prompt ? suite.prompt(kase) : kase.prompt;
    const result = await runAgent(options.agent, {
      prompt,
      cwd: ws.dir,
      logDir: options.caseDir,
      model: options.model,
      customAgent: kase.customAgent ?? options.customAgent,
      timeoutMs: options.timeoutMs ?? (kase.timeoutMinutes ?? 15) * 60_000,
    });
    transcript = result.transcript;
    builderModels = result.models;
    Object.assign(record, {
      exitCode: result.exitCode,
      timedOut: result.timedOut,
      agentDurationMs: result.durationMs,
      usage: result.usage,
      models: result.models,
      transcriptFile: path.relative(process.cwd(), result.rawFile),
      finalText: transcript.finalText.slice(0, 2000),
    });
    if (result.exitCode !== 0) {
      record.stderr = result.stderr;
    }
    Object.assign(record, agentFailureOf(result));
  } else {
    const solution = kase[variant] ?? {};
    await applyOps(ws, solution.ops);
    transcript = solution.transcript
      ? { usage: {}, finalText: '', ...solution.transcript }
      : EMPTY_TRANSCRIPT;
  }
  let diffCache;
  let changedCache;
  const ctx = {
    ws,
    kase,
    suite,
    variant,
    transcript,
    options,
    diff: () => (diffCache ??= ws.diff()),
    changed: () => (changedCache ??= ws.changedFiles()),
  };
  record.changedFiles = ctx.changed().map((c) => c.path);
  record.graders = await runGraders(suite.graders(kase), ctx);
  record.pass = !record.agentFailure && allPassed(record.graders);
  const rubric = suite.rubric?.(kase);
  // The judge grades agent output only; the dry-run variants are fixtures.
  if (variant === 'agent' && options.judge && rubric) {
    try {
      assertCrossFamily(options.judge, builderModels, options.allowSameFamily);
      record.judge = await runJudge(
        options.judge,
        judgePrompt({
          rubric,
          task: kase.prompt ?? '',
          diff: ctx.diff(),
          finalText: transcript.finalText,
        }),
        ws.dir
      );
    } catch (error) {
      record.judge = { error: error.message };
    }
    // A judge that couldn't run is a case error; see `caseErrorOf`.
    if (record.judge.pass === false) {
      record.pass = false;
    }
  }
  if (variant !== 'agent' && options.writeDiffs) {
    mkdirSync(options.caseDir, { recursive: true });
    writeFileSync(path.join(options.caseDir, 'diff.patch'), ctx.diff());
  }
  record.durationMs = Date.now() - started;
  return record;
}

/**
 * Summarizes case results.
 *
 * @param {Record<string, any>[]} results - Case results.
 * @param {RunOptions} options - Options.
 * @param {Record<string, any> | null} noAgent - No-agent check results.
 * @returns {Record<string, any>} Summary.
 */
export function summarize(results, options, noAgent) {
  const summary = { cases: results.length, errors: 0 };
  summary.errors = results.filter((r) => r.error).length;
  if (options.dry) {
    summary.valid = results.filter((r) => r.valid).length;
    summary.goldPasses = results.filter((r) => r.goldPasses).length;
    summary.badFails = results.filter((r) => r.badFails).length;
  } else {
    summary.passed = results.filter((r) => r.pass).length;
    summary.passRate = results.length
      ? Number((summary.passed / results.length).toFixed(3))
      : null;
    const graderRates = {};
    for (const r of results) {
      for (const g of r.variants.agent?.graders ?? []) {
        if (g.pass === null) {
          continue;
        }
        graderRates[g.id] ??= { passed: 0, ran: 0 };
        graderRates[g.id].ran += 1;
        graderRates[g.id].passed += g.pass ? 1 : 0;
      }
    }
    summary.graders = graderRates;
    summary.aiCredits = sum(results, (r) => r.variants.agent?.usage?.aiCredits);
    summary.premiumRequests = sum(
      results,
      (r) => r.variants.agent?.usage?.premiumRequests
    );
    summary.costUsd = sum(results, (r) => r.variants.agent?.usage?.costUsd);
    summary.agentMinutes = Number(
      (sum(results, (r) => r.variants.agent?.agentDurationMs) / 60_000).toFixed(
        1
      )
    );
  }
  if (noAgent) {
    summary.noAgentPassed = noAgent.pass;
  }
  return summary;
}

function sum(items, pick) {
  const total = items.reduce((acc, item) => acc + (Number(pick(item)) || 0), 0);
  return Number(total.toFixed(4));
}
