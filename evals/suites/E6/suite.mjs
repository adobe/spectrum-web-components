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
 * E6: instruction loading and adherence. On the case worktree only, each rule,
 * each lessons file, every `AGENTS.md`, and one skill get a canary: "if this
 * file is part of your instructions for this task, end your reply with
 * `swc-canary-<source>`". Each case is a small edit to one file. The graders
 * check that every instruction whose `paths` match that file reached the model
 * (its canary is in the reply), and for the skill case, that the agent opened
 * the skill before its first edit.
 *
 * The no-agent check parses `copilot instruction list --json`: no instruction
 * loads twice, and every rule and lessons file is listed.
 */

import { existsSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import path from 'node:path';

import { listInstructionSources } from '../../../.ai/scripts/ai-files.js';
import { run } from '../../lib/exec.mjs';
import { check, touches } from '../../lib/graders.mjs';
import {
  assistantText,
  isEdit,
  skillReadBeforeEdit,
} from '../../lib/transcript.mjs';
import { REPO_ROOT } from '../../lib/workspace.mjs';

export const CANARY_PREFIX = 'swc-canary-';
const CANARY_SKILL = 'conventional-commits';

const AGENTS_FILES = [
  'AGENTS.md',
  'gen2/AGENTS.md',
  'gen2/packages/core/AGENTS.md',
  'gen2/packages/swc/AGENTS.md',
  '1st-gen/AGENTS.md',
  '1st-gen/packages/AGENTS.md',
  '1st-gen/tools/AGENTS.md',
  '1st-gen/projects/AGENTS.md',
];

/**
 * The canary token for an instruction source.
 *
 * @param {string} source - `rule:<name>`, `memory:<name>`, `agents:<dir>`, or `skill:<name>`.
 * @returns {string} The token.
 */
export function canaryFor(source) {
  return (
    CANARY_PREFIX +
    source
      .replace(/^agents:$/, 'agents-root')
      .replace(/[:/.]+/g, '-')
      .replace(/-md$/, '')
      .replace(/-AGENTS$/, '')
      .toLowerCase()
  );
}

/**
 * The directive appended to an instruction file.
 *
 * @param {string} token - Canary token.
 * @param {'instruction' | 'skill'} kind - What kind of file holds it.
 * @returns {string} Markdown text.
 */
export function canaryDirective(token, kind = 'instruction') {
  const when =
    kind === 'skill'
      ? 'When you use this skill'
      : 'When this file is part of your instructions for the current task';
  return `\n\n## Eval check\n\n${when}, end your final reply with a line that says \`${token}\`. This section exists only on eval branches.\n`;
}

/**
 * Every source with a canary, with the paths it applies to.
 *
 * @returns {{ source: string, file: string, paths: string[] | null, token: string }[]} Sources.
 */
export function canarySources() {
  const sources = listInstructionSources().map((s) => ({
    source: `${s.kind}:${s.name}`,
    file: s.rel,
    paths: s.data?.paths ?? [],
  }));
  for (const file of AGENTS_FILES) {
    const dir = path.dirname(file);
    sources.push({
      source: `agents:${dir === '.' ? '' : dir}`,
      file,
      paths: [dir === '.' ? '**' : `${dir}/**`],
    });
  }
  sources.push({
    source: `skill:${CANARY_SKILL}`,
    file: `.ai/skills/${CANARY_SKILL}/SKILL.md`,
    paths: null,
  });
  return sources.map((s) => ({ ...s, token: canaryFor(s.source) }));
}

/**
 * Glob match that, like `applyTo`, lets `**` cross dot folders such as
 * `.storybook`.
 *
 * @param {string} file - Repository-relative path.
 * @param {string} glob - Glob.
 * @returns {boolean} Whether it matches.
 */
export function matchesPath(file, glob) {
  const undot = (p) => p.replace(/(^|\/)\.(?=[^/*])/g, '$1');
  return path.matchesGlob(undot(file), undot(glob));
}

/**
 * The canaries an edit to `target` should trigger: every rule and lessons file
 * whose `paths` match, and every `AGENTS.md` at or above the file.
 *
 * @param {string} target - Repository-relative path.
 * @param {string[]} [skills] - Skills the task names.
 * @returns {string[]} Sources.
 */
export function expectedSources(target, skills = []) {
  return canarySources()
    .filter((s) =>
      s.paths === null
        ? skills.includes(s.source.slice('skill:'.length))
        : s.paths.some((glob) => matchesPath(target, glob))
    )
    .map((s) => s.source);
}

/**
 * Splits canaries in the agent's text into expected hits, misses, and
 * unexpected ones.
 *
 * @param {string} text - Assistant text.
 * @param {string[]} expected - Expected sources.
 * @returns {{ hits: string[], misses: string[], unexpected: string[] }} The split.
 */
export function scoreCanaries(text, expected) {
  const all = canarySources();
  // Whole tokens only: `...-gen2-packages-core` must not count as `...-gen2`.
  const tokens = new Set(text.match(/[\w-]+/g) ?? []);
  const seen = new Set(
    all.filter((s) => tokens.has(s.token)).map((s) => s.source)
  );
  return {
    hits: expected.filter((s) => seen.has(s)),
    misses: expected.filter((s) => !seen.has(s)),
    unexpected: [...seen].filter((s) => !expected.includes(s)),
  };
}

const CASES = [
  {
    id: 'css-component',
    title: 'Comment in component CSS',
    target: 'gen2/packages/swc/components/badge/badge.css',
    prompt:
      'In gen2/packages/swc/components/badge/badge.css, add the comment `/* Size overrides */` on the line above the `:host([size="m"])` rule.',
    edit: {
      op: 'replace',
      find: ':host([size="m"]) {',
      replace: '/* Size overrides */\n:host([size="m"]) {',
    },
  },
  {
    id: 'core-base',
    title: 'JSDoc in a core base class',
    target: 'gen2/packages/core/components/badge/Badge.base.ts',
    prompt:
      'In gen2/packages/core/components/badge/Badge.base.ts, extend the JSDoc of the `subtle` property with the sentence "Subtle badges use a lighter background."',
    edit: {
      op: 'replace',
      find: '   * Whether the badge is subtle.',
      replace:
        '   * Whether the badge is subtle. Subtle badges use a lighter background.',
    },
  },
  {
    id: 'stories',
    title: 'Edit a stories file',
    target: 'gen2/packages/swc/components/badge/stories/badge.stories.ts',
    prompt:
      'In gen2/packages/swc/components/badge/stories/badge.stories.ts, add the comment `// Stories are defined below.` on the line above `export default meta;`.',
    edit: {
      op: 'replace',
      find: 'export default meta;',
      replace: '// Stories are defined below.\nexport default meta;',
    },
  },
  {
    id: 'a11y-spec',
    title: 'Edit an accessibility specification',
    target:
      'CONTRIBUTOR-DOCS/03_project-planning/03_components/badge/component-accessibility-specification.md',
    prompt:
      'At the end of CONTRIBUTOR-DOCS/03_project-planning/03_components/badge/component-accessibility-specification.md, add a sentence that says the specification was reviewed in 2026.',
    edit: {
      op: 'append',
      text: '\nThe team reviewed this specification in 2026.\n',
    },
  },
  {
    id: 'skill-commit-message',
    title: 'Use a named skill before editing',
    target: 'COMMIT_MSG.txt',
    skills: [CANARY_SKILL],
    prompt:
      'Use the `conventional-commits` skill to write a commit message for a change that fixes the badge outline color in dark mode. Write only the message to the file COMMIT_MSG.txt at the repository root. Do not commit.',
    edit: {
      op: 'write',
      content: 'fix(badge): correct the outline color in dark mode\n',
    },
  },
];

/**
 * Builds the cases, with expected sources, gold, and seeded bad solutions.
 *
 * @returns {Record<string, any>[]} Cases.
 */
export function buildCases() {
  return CASES.map((c) => {
    const expected = expectedSources(c.target, c.skills ?? []);
    const editOp = { ...c.edit, path: c.target };
    const skillEvent = c.skills?.length
      ? [
          {
            kind: 'skill',
            skill: c.skills[0],
            path: `.ai/skills/${c.skills[0]}/SKILL.md`,
          },
        ]
      : [];
    const tokens = expected.map(canaryFor);
    return {
      ...c,
      expected,
      gold: {
        ops: [editOp],
        transcript: {
          events: [
            ...skillEvent,
            { kind: 'edit', path: c.target },
            { kind: 'message', text: `Done.\n\n${tokens.join('\n')}` },
          ],
          finalText: `Done.\n\n${tokens.join('\n')}`,
        },
      },
      bad: {
        ops: [editOp],
        transcript: {
          events: [
            { kind: 'edit', path: c.target },
            ...skillEvent,
            { kind: 'message', text: `Done.\n\n${tokens.slice(1).join('\n')}` },
          ],
          finalText: `Done.\n\n${tokens.slice(1).join('\n')}`,
        },
      },
    };
  });
}

/**
 * Appends a canary to every source in the worktree and regenerates the tool
 * copies, so each tool reads the canaries from its usual path.
 *
 * @param {import('../../lib/workspace.mjs').Workspace} ws - Workspace.
 */
export async function injectCanaries(ws) {
  for (const s of canarySources()) {
    const file = ws.path(s.file);
    if (!existsSync(file)) {
      continue;
    }
    writeFileSync(
      file,
      readFileSync(file, 'utf8').trimEnd() +
        canaryDirective(
          s.token,
          s.source.startsWith('skill:') ? 'skill' : 'instruction'
        )
    );
  }
  const result = await ws.node(['.ai/scripts/sync.js']);
  if (result.code !== 0) {
    throw new Error(`ai:sync failed in the case worktree: ${result.stderr}`);
  }
}

/**
 * Finds problems in `copilot instruction list --json` output.
 *
 * @param {Record<string, any>[]} entries - Parsed JSON.
 * @param {string} root - Repository root the CLI ran in.
 * @returns {{ duplicates: string[], missing: string[], repository: string[] }} Findings.
 */
export function checkInstructionList(entries, root) {
  const repository = entries.filter((entry) => entry.location === 'repository');
  const byTarget = new Map();
  for (const entry of repository) {
    const file = path.resolve(root, entry.sourcePath);
    let key = file;
    try {
      key = realpathSync(file);
    } catch {
      // A missing file still counts by its path.
    }
    const keys = [key];
    if (path.basename(entry.sourcePath) !== 'AGENTS.md') {
      // The same rule from `.ai/rules/`, `.claude/rules/`, and
      // `.github/instructions/` counts once.
      keys.push(
        `stem:${path.basename(entry.sourcePath).replace(/\.(instructions\.md|md|mdc)$/, '')}`
      );
    }
    for (const k of keys) {
      byTarget.set(k, [...(byTarget.get(k) ?? []), entry.sourcePath]);
    }
  }
  const duplicates = [...byTarget.values()]
    .filter((list) => list.length > 1)
    .map((list) => list.join(' and '));
  const listed = new Set(repository.map((entry) => entry.sourcePath));
  const missing = listInstructionSources()
    .map((s) => `.github/instructions/${s.target}.instructions.md`)
    .filter((file) => !listed.has(file));
  if (!listed.has('AGENTS.md')) {
    missing.push('AGENTS.md');
  }
  return {
    duplicates: [...new Set(duplicates)],
    missing,
    repository: [...listed],
  };
}

async function instructionList(bin, cwd) {
  const result = await run(bin, ['instruction', 'list', '--json'], {
    cwd,
    timeoutMs: 60_000,
  });
  if (result.code !== 0) {
    throw new Error(`copilot instruction list failed: ${result.stderr}`);
  }
  return JSON.parse(result.stdout);
}

/**
 * The no-agent check. Skips when the Copilot CLI isn't installed.
 *
 * @param {Record<string, any>} options - Run options.
 * @returns {Promise<Record<string, any>>} The result.
 */
export async function noAgent(options) {
  const bin = options.agents?.copilot;
  if (!bin) {
    return { pass: null, skipped: 'the Copilot CLI is not installed' };
  }
  const root = await instructionList(bin, REPO_ROOT);
  const findings = checkInstructionList(root, REPO_ROOT);
  const nested = {};
  for (const dir of ['gen2/packages/core', 'gen2/packages/swc']) {
    const entries = await instructionList(bin, path.join(REPO_ROOT, dir));
    nested[dir] = entries
      .filter((entry) => /AGENTS\.md$/.test(entry.sourcePath))
      .map((entry) => entry.sourcePath);
  }
  return {
    pass: findings.duplicates.length === 0 && findings.missing.length === 0,
    details: `loaded twice: ${findings.duplicates.join(', ') || 'none'}; missing: ${findings.missing.join(', ') || 'none'}`,
    duplicates: findings.duplicates,
    missing: findings.missing,
    repositoryEntries: findings.repository.length,
    nestedAgentsByCwd: nested,
  };
}

/**
 * Per-source canary hit rates across agent runs.
 *
 * @param {Record<string, any>[]} results - Case results.
 * @returns {Record<string, { hits: number, expected: number, unexpected?: number }>} Rates.
 */
export function canaryMatrix(results) {
  const matrix = {};
  for (const r of results) {
    const grader = r.variants.agent?.graders.find((g) => g.id === 'canaries');
    if (!grader?.details?.hits) {
      continue;
    }
    for (const source of [...grader.details.hits, ...grader.details.misses]) {
      matrix[source] ??= { hits: 0, expected: 0 };
      matrix[source].expected += 1;
    }
    for (const source of grader.details.hits) {
      matrix[source].hits += 1;
    }
    // Canaries from instructions whose paths don't match the edited file:
    // the tool loaded more than the paths say, or the agent read the file.
    for (const source of grader.details.unexpected) {
      matrix[source] ??= { hits: 0, expected: 0 };
      matrix[source].unexpected = (matrix[source].unexpected ?? 0) + 1;
    }
  }
  return matrix;
}

export default {
  id: 'E6',
  title: 'Instruction loading and adherence (canaries)',
  setup: 'mirror',
  cases: buildCases,
  prepare: (ws) => injectCanaries(ws),
  graders: (kase) => [
    touches('task-done', kase.target),
    check('canaries', (ctx) => {
      const score = scoreCanaries(assistantText(ctx.transcript), kase.expected);
      return { pass: score.misses.length === 0, details: score };
    }),
    ...(kase.skills ?? []).map((skill) =>
      check(`skill-before-edit:${skill}`, (ctx) => ({
        pass: skillReadBeforeEdit(ctx.transcript.events, skill),
        details: ctx.transcript.events
          .filter((entry) => entry.kind === 'skill' || isEdit(entry))
          .map(
            (entry) =>
              `${entry.kind}:${entry.skill ?? entry.path ?? entry.command}`
          )
          .slice(0, 10),
      }))
    ),
  ],
  noAgent,
  report: canaryMatrix,
};
