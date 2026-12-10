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
 * Instruction budget, so cuts to instruction volume stay cut (rule IDs in brackets):
 * - [budget/instruction] each `.ai/rules` and `.ai/memory` file is at most
 *   `instructionMaxBytes`, or at most its recorded size in `overages`
 * - [budget/always-on] root `AGENTS.md` + lessons scoped to `**` + the skills catalog (each
 *   skill's name and description) is at most `alwaysOnMaxBytes`
 * - [budget/overage] an `overages` entry goes once its file fits the limit
 *
 * Limits live in `.ai/budget.json`. Returns { errors, warnings, fileCount }.
 */

import { existsSync, readFileSync } from 'fs';
import path from 'path';

import {
  AI_DIR,
  isTracked,
  listInstructionSources,
  listSkills,
  ROOT,
} from './ai-files.js';
import { dropEnforcedLessons } from './sync.js';

export const BUDGET_FILE = path.join(AI_DIR, 'budget.json');

const bytes = (text) => Buffer.byteLength(text);
const ALWAYS_ON_GLOBS = new Set(['**', '**/*']);

/**
 * Pure budget check. `sources` are `{ rel, source, body, paths }`, `skills` are
 * `{ name, description }`, `agents` is the root AGENTS.md text.
 */
export function checkBudget({ budget, sources, skills, agents }) {
  const errors = [];
  const overages = new Map(Object.entries(budget.overages ?? {}));
  for (const s of sources) {
    const size = bytes(s.source);
    const allowed = overages.get(s.rel);
    if (allowed !== undefined) {
      overages.delete(s.rel);
      if (size <= budget.instructionMaxBytes) {
        errors.push(
          `.ai/budget.json: budget/overage: ${s.rel} is ${size} bytes, within the ${budget.instructionMaxBytes}-byte limit; remove its \`overages\` entry`
        );
      } else if (size > allowed) {
        errors.push(
          `${s.rel}:1: budget/instruction: ${size} bytes, above its recorded ${allowed}; overages may only shrink (limit ${budget.instructionMaxBytes}). Move procedures into a skill or a check`
        );
      }
    } else if (size > budget.instructionMaxBytes) {
      errors.push(
        `${s.rel}:1: budget/instruction: ${size} bytes, above the ${budget.instructionMaxBytes}-byte limit. Move procedures into a skill or a check`
      );
    }
  }
  for (const rel of overages.keys()) {
    errors.push(
      `.ai/budget.json: budget/overage: ${rel} isn't an instruction source; remove its \`overages\` entry`
    );
  }

  const alwaysOnSources = sources.filter((s) =>
    s.paths.some((p) => ALWAYS_ON_GLOBS.has(p))
  );
  const parts = [
    ['AGENTS.md', bytes(agents)],
    ...alwaysOnSources.map((s) => [s.rel, bytes(dropEnforcedLessons(s.body))]),
    [
      'skills catalog',
      skills.reduce((n, s) => n + bytes(`${s.name}: ${s.description}\n`), 0),
    ],
  ];
  const total = parts.reduce((n, [, size]) => n + size, 0);
  if (total > budget.alwaysOnMaxBytes) {
    errors.push(
      `AGENTS.md:1: budget/always-on: always-on instructions are ${total} bytes, above ${budget.alwaysOnMaxBytes} (${parts.map(([name, size]) => `${name} ${size}`).join(', ')})`
    );
  }
  return { errors, total };
}

export function validateBudget({ budgetFile = BUDGET_FILE } = {}) {
  const budget = JSON.parse(readFileSync(budgetFile, 'utf8'));
  const sources = listInstructionSources()
    .filter((s) => isTracked(s.file) && s.data && Array.isArray(s.data.paths))
    .map((s) => ({
      rel: s.rel,
      source: s.source,
      body: s.body,
      paths: s.data.paths,
    }));
  const skills = listSkills()
    .filter((s) => isTracked(s.file) && s.data)
    .map((s) => ({
      name: String(s.data.name ?? ''),
      description: String(s.data.description ?? ''),
    }));
  const agentsFile = path.join(ROOT, 'AGENTS.md');
  const agents = existsSync(agentsFile) ? readFileSync(agentsFile, 'utf8') : '';
  const { errors, total } = checkBudget({ budget, sources, skills, agents });
  return {
    errors,
    warnings: [
      `always-on instructions: ${total} of ${budget.alwaysOnMaxBytes} bytes`,
    ],
    fileCount: sources.length + skills.length + 1,
  };
}
