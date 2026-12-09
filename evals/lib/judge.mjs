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
 * Optional LLM judge. Off by default: deterministic graders decide first, and the
 * judge only scores what they can't. The judge must come from a different model
 * family than the agent under test.
 *
 * `--judge` takes one of:
 * - `copilot:<model>`: `copilot -p` with that model and read-only tools
 * - `claude:<model>`: `claude -p` with that model
 * - `cmd:<command>`: any shell command that reads the prompt on stdin and prints
 *   JSON `{ "score": 0..1, "pass": boolean, "rationale": string }`
 */

import { modelFamily } from './adapters.mjs';
import { run, which } from './exec.mjs';

const MAX_DIFF = 60_000;

/**
 * Parses a `--judge` value.
 *
 * @param {string | undefined} spec - The flag value.
 * @returns {{ kind: string, model?: string, command?: string } | null} The judge, or `null`.
 */
export function parseJudge(spec) {
  if (!spec) {
    return null;
  }
  const index = spec.indexOf(':');
  if (index === -1) {
    throw new Error(
      `--judge must be copilot:<model>, claude:<model>, or cmd:<command>; got "${spec}"`
    );
  }
  const kind = spec.slice(0, index);
  const value = spec.slice(index + 1);
  if (kind === 'cmd') {
    return { kind, command: value };
  }
  if (kind === 'copilot' || kind === 'claude') {
    return { kind, model: value };
  }
  throw new Error(`Unknown judge kind "${kind}"`);
}

/**
 * Throws when the judge and the agent under test share a model family.
 *
 * @param {{ model?: string } | null} judge - Parsed judge.
 * @param {string[]} builderModels - Models the agent used.
 * @param {boolean} allowSameFamily - Override for local experiments.
 */
export function assertCrossFamily(judge, builderModels, allowSameFamily) {
  if (!judge?.model || allowSameFamily) {
    return;
  }
  const family = modelFamily(judge.model);
  const clash = builderModels.find((m) => modelFamily(m) === family);
  if (clash) {
    throw new Error(
      `The judge (${judge.model}) and the agent (${clash}) are both ${family} models. Pick a judge from another family, or pass --allow-same-family.`
    );
  }
}

/**
 * Builds the judge prompt.
 *
 * @param {{ rubric: string, task: string, diff: string, finalText?: string }} input - Prompt parts.
 * @returns {string} The prompt.
 */
export function judgePrompt({ rubric, task, diff, finalText = '' }) {
  const clipped =
    diff.length > MAX_DIFF
      ? `${diff.slice(0, MAX_DIFF)}\n[diff clipped at ${MAX_DIFF} characters]`
      : diff;
  return [
    'You grade a coding agent. Score only against the rubric, and be strict: give credit only for what the diff shows.',
    '',
    '## Rubric',
    rubric,
    '',
    '## Task the agent got',
    task,
    '',
    '## Agent diff',
    '```diff',
    clipped,
    '```',
    '',
    '## Agent final message',
    finalText.slice(0, 4000),
    '',
    'Reply with JSON only, no prose and no code fence: {"score": <number 0 to 1>, "pass": <true|false>, "rationale": "<two sentences at most>"}',
  ].join('\n');
}

/**
 * Extracts the first JSON object from judge output.
 *
 * @param {string} text - Judge output.
 * @returns {{ score: number, pass: boolean, rationale: string }} The verdict.
 */
export function parseVerdict(text) {
  let body = String(text);
  try {
    const wrapper = JSON.parse(body);
    if (typeof wrapper?.result === 'string') {
      body = wrapper.result;
    }
  } catch {
    // Plain text output.
  }
  const match = body.match(/\{[\s\S]*\}/);
  if (!match) {
    throw new Error(`The judge returned no JSON: ${body.slice(0, 300)}`);
  }
  const verdict = JSON.parse(match[0]);
  if (typeof verdict.score !== 'number' || typeof verdict.pass !== 'boolean') {
    throw new Error(`The judge returned an invalid verdict: ${match[0]}`);
  }
  return verdict;
}

/**
 * Runs the judge.
 *
 * @param {{ kind: string, model?: string, command?: string }} judge - Parsed judge.
 * @param {string} prompt - Judge prompt.
 * @param {string} cwd - Working directory.
 * @returns {Promise<{ score: number, pass: boolean, rationale: string, model?: string }>} The verdict.
 */
export async function runJudge(judge, prompt, cwd) {
  let result;
  if (judge.kind === 'cmd') {
    result = await run('sh', ['-c', judge.command], {
      cwd,
      input: prompt,
      timeoutMs: 5 * 60_000,
    });
  } else if (judge.kind === 'copilot') {
    result = await run(
      which('copilot') ?? 'copilot',
      [
        '-p',
        prompt,
        '--model',
        judge.model,
        '--silent',
        '--no-ask-user',
        '--disable-builtin-mcps',
        '--available-tools',
        'view',
      ],
      { cwd, timeoutMs: 5 * 60_000 }
    );
  } else {
    result = await run(
      which('claude') ?? 'claude',
      ['-p', prompt, '--model', judge.model, '--output-format', 'json'],
      { cwd, timeoutMs: 5 * 60_000 }
    );
  }
  if (result.code !== 0) {
    throw new Error(`The judge failed (${result.code}): ${result.stderr}`);
  }
  return { ...parseVerdict(result.stdout), model: judge.model };
}
