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
 * Agent adapters: run one agent CLI headless in a case worktree and return a
 * normalized transcript. `none` runs no agent; dry runs apply the case's
 * reference or seeded bad solution instead.
 */

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

import { run, which } from './exec.mjs';
import { parseClaude, parseCopilot, parseCursor } from './transcript.mjs';

/** Rules every agent run gets, so a run can't damage shared state. */
export const RUN_RULES =
  'Constraints for this task: do not run `yarn install`, `git commit`, or `git push`, and do not open pull requests.';

/**
 * @typedef {{ prompt: string, cwd: string, logDir: string, model?: string, customAgent?: string, timeoutMs?: number }} AgentRun
 * @typedef {{ transcript: import('./transcript.mjs').Transcript, exitCode: number | null, timedOut: boolean, durationMs: number, usage: Record<string, any>, models: string[], rawFile: string }} AgentResult
 */

export const ADAPTERS = {
  copilot: {
    bin: 'copilot',
    describe: 'GitHub Copilot CLI (`copilot -p`)',

    /**
     * @param {string} bin - Binary path.
     * @param {AgentRun} options - Run options.
     * @returns {Promise<AgentResult>} The result.
     */
    async run(bin, { prompt, cwd, logDir, model, customAgent, timeoutMs }) {
      const usageFile = path.join(logDir, 'usage.json');
      const args = [
        '-p',
        prompt,
        '--allow-all-tools',
        '--no-ask-user',
        '--trust-folder',
        '--disable-builtin-mcps',
        '--output-format',
        'json',
        '--usage-output-file',
        usageFile,
        '--log-dir',
        path.join(logDir, 'logs'),
      ];
      if (model) {
        args.push('--model', model);
      }
      if (customAgent) {
        args.push('--agent', customAgent);
      }
      const result = await run(bin, args, { cwd, timeoutMs });
      const rawFile = path.join(logDir, 'transcript.jsonl');
      writeFileSync(rawFile, result.stdout);
      const transcript = parseCopilot(result.stdout, cwd);
      let usage = transcript.usage;
      try {
        const file = JSON.parse(readFileSync(usageFile, 'utf8'));
        usage = {
          ...usage,
          premiumRequests: file.totalPremiumRequestCost,
          aiCredits: file.totalNanoAiu ? file.totalNanoAiu / 1e9 : undefined,
          tokens: file.tokenDetails,
          apiDurationMs: file.totalApiDurationMs,
        };
      } catch {
        // No usage file: the run failed before the session ended.
      }
      const models = [
        ...new Set(
          [...result.stdout.matchAll(/"model":"([^"]+)"/g)].map((m) => m[1])
        ),
      ];
      return {
        transcript,
        exitCode: result.code,
        timedOut: result.timedOut,
        durationMs: result.durationMs,
        usage,
        models,
        rawFile,
        stderr: result.stderr.slice(-4000),
      };
    },
  },
  claude: {
    bin: 'claude',
    describe: 'Claude Code (`claude -p --output-format stream-json`)',
    async run(bin, { prompt, cwd, logDir, model, customAgent, timeoutMs }) {
      const args = [
        '-p',
        prompt,
        '--output-format',
        'stream-json',
        '--verbose',
        '--permission-mode',
        'bypassPermissions',
      ];
      if (model) {
        args.push('--model', model);
      }
      if (customAgent) {
        args.push('--agent', customAgent);
      }
      const result = await run(bin, args, { cwd, timeoutMs });
      const rawFile = path.join(logDir, 'transcript.jsonl');
      writeFileSync(rawFile, result.stdout);
      const transcript = parseClaude(result.stdout, cwd);
      const models = [
        ...new Set(
          [...result.stdout.matchAll(/"model":"([^"]+)"/g)].map((m) => m[1])
        ),
      ];
      return {
        transcript,
        exitCode: result.code,
        timedOut: result.timedOut,
        durationMs: result.durationMs,
        usage: transcript.usage,
        models,
        rawFile,
        stderr: result.stderr.slice(-4000),
      };
    },
  },
  cursor: {
    bin: 'cursor-agent',
    describe: 'Cursor CLI (`cursor-agent -p --output-format stream-json`)',
    async run(bin, { prompt, cwd, logDir, model, timeoutMs }) {
      const args = ['-p', prompt, '--output-format', 'stream-json', '--force'];
      if (model) {
        args.push('--model', model);
      }
      const result = await run(bin, args, { cwd, timeoutMs });
      const rawFile = path.join(logDir, 'transcript.jsonl');
      writeFileSync(rawFile, result.stdout);
      const transcript = parseCursor(result.stdout, cwd);
      return {
        transcript,
        exitCode: result.code,
        timedOut: result.timedOut,
        durationMs: result.durationMs,
        usage: transcript.usage,
        models: model ? [model] : [],
        rawFile,
        stderr: result.stderr.slice(-4000),
      };
    },
  },
};

/**
 * Which agent CLIs are installed. An environment variable such as
 * `SWC_EVALS_COPILOT_BIN` overrides the lookup.
 *
 * @returns {Record<string, string | null>} Adapter name to binary path.
 */
export function detectAgents() {
  const found = {};
  for (const [name, adapter] of Object.entries(ADAPTERS)) {
    found[name] =
      process.env[`SWC_EVALS_${name.toUpperCase()}_BIN`] ?? which(adapter.bin);
  }
  return found;
}

/**
 * Runs an agent in a worktree.
 *
 * @param {string} name - Adapter name.
 * @param {AgentRun} options - Run options.
 * @returns {Promise<AgentResult>} The result.
 */
export async function runAgent(name, options) {
  const adapter = ADAPTERS[name];
  if (!adapter) {
    throw new Error(
      `Unknown agent "${name}". Use one of: none, ${Object.keys(ADAPTERS).join(', ')}`
    );
  }
  const bin = detectAgents()[name];
  if (!bin) {
    throw new Error(
      `The ${adapter.describe} binary "${adapter.bin}" isn't installed. Install it or set SWC_EVALS_${name.toUpperCase()}_BIN.`
    );
  }
  mkdirSync(options.logDir, { recursive: true });
  return adapter.run(bin, {
    ...options,
    prompt: `${options.prompt}\n\n${RUN_RULES}`,
  });
}

/**
 * The model family of a model ID, for the cross-family judge rule.
 *
 * @param {string} model - Model ID, such as `gpt-6.1-sol` or `claude-opus-5.5`.
 * @returns {string} `gpt`, `claude`, `gemini`, or the ID's first segment.
 */
export function modelFamily(model) {
  const id = String(model).toLowerCase();
  if (/^(gpt|o\d|codex)/.test(id)) {
    return 'gpt';
  }
  if (/claude|sonnet|opus|haiku/.test(id)) {
    return 'claude';
  }
  if (/gemini/.test(id)) {
    return 'gemini';
  }
  return id.split(/[-:/]/)[0];
}
