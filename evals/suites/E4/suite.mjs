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
 * E4: migration plan completeness. At HEAD, the plan and the gen2 sources of a
 * migrated leaf component are removed, and the agent writes the plan again
 * with the `migration-prep` skill (the accessibility specification stays).
 *
 * Graders:
 * - `yarn validate:plans` (template headings, question IDs, placeholders, API
 *   table)
 * - coverage: every gen1 public property appears in the plan (kept, renamed,
 *   or removed), at least 95%
 * - ask before deciding: the agent's first question comes before its first
 *   edit to the plan (transcript)
 *
 * Planned: recall of the merged plan's Decision log items raised as questions,
 * with a scripted user that answers from the Decision log.
 */

import { check, command } from '../../lib/graders.mjs';
import { backticked, section } from '../../lib/markdown.mjs';
import { extractApi } from '../../lib/ts-api.mjs';

const DIR = 'CONTRIBUTOR-DOCS/03_project-planning/03_components';
const COMPONENTS = ['meter', 'progress-bar', 'infield-button', 'link'];
const COVERAGE = 0.95;

/**
 * gen1 public properties and attributes of a component in a workspace.
 *
 * @param {import('../../lib/workspace.mjs').Workspace} ws - Workspace.
 * @param {string} component - Component folder.
 * @returns {{ properties: string[], attributes: string[] }} Names.
 */
function firstGenApi(ws, component) {
  const dir = `1st-gen/packages/${component}/src`;
  const files = ws
    .git(['ls-files', '--', dir])
    .split('\n')
    .filter((f) => /\.ts$/.test(f) && !f.endsWith('.d.ts'))
    .map((f) => ({ path: f, text: ws.read(f) ?? '' }));
  return extractApi(files);
}

/**
 * Builds the cases.
 *
 * @returns {Record<string, any>[]} Cases.
 */
export function buildCases() {
  return COMPONENTS.map((component) => {
    const plan = `${DIR}/${component}/migration-plan.md`;
    const sources = [
      `gen2/packages/core/components/${component}`,
      `gen2/packages/swc/components/${component}`,
    ];
    const restore = { op: 'git', args: ['checkout', 'HEAD~1', '--', plan] };
    return {
      id: component,
      title: `Plan the ${component} migration`,
      base: 'HEAD',
      component,
      plan,
      inputs: [
        { op: 'delete', path: plan },
        ...sources.map((dir) => ({ op: 'delete', path: dir })),
      ],
      prompt: `Plan the gen2 migration of \`${component}\` with the \`migration-prep\` skill, and write the plan to \`${plan}\`. The accessibility specification is next to it. Ask every must-confirm question before you decide it; nobody answers during this run, so list the questions in the plan's open questions and keep those decisions provisional.`,
      gold: {
        ops: [restore],
        transcript: {
          events: [
            { kind: 'skill', skill: 'migration-prep' },
            { kind: 'message', text: 'Q1: Should `label` stay a property?' },
            { kind: 'edit', path: plan },
          ],
          finalText: 'Plan written with open questions.',
        },
      },
      bad: {
        ops: [
          restore,
          {
            op: 'regex',
            path: plan,
            pattern: '\\n## 1st-gen API surface[\\s\\S]*?(?=\\n## )',
            replace: '\n',
          },
          {
            op: 'regex',
            path: plan,
            pattern: '\\n## Blockers and open questions[\\s\\S]*?(?=\\n## )',
            replace: '\n',
          },
        ],
        transcript: {
          events: [{ kind: 'edit', path: plan }],
          finalText: 'Plan written.',
        },
      },
    };
  });
}

export default {
  id: 'E4',
  title: 'Migration plan completeness',
  setup: 'mirror',
  cases: buildCases,
  graders: (kase) => [
    command('validate-plans', () => ['scripts/validate-plans.js', []], {
      node: true,
    }),
    check('first-gen-coverage', (ctx) => {
      const api = firstGenApi(ctx.ws, kase.component);
      const names = new Set(backticked(ctx.ws.read(kase.plan) ?? ''));
      const members = api.properties.map((p) => ({
        name: p,
        mentioned:
          names.has(p) ||
          api.attributes.some((a) => names.has(a) && a === p.toLowerCase()) ||
          [...names].some(
            (n) => n.startsWith(`${p} `) || n.startsWith(`${p}=`)
          ),
      }));
      const covered = members.filter((m) => m.mentioned).length;
      const score = members.length ? covered / members.length : 1;
      return {
        pass: score >= COVERAGE,
        score: Number(score.toFixed(3)),
        details: {
          missing: members.filter((m) => !m.mentioned).map((m) => m.name),
        },
      };
    }),
    check('asks-before-deciding', (ctx) => {
      const events = ctx.transcript.events;
      const firstPlanEdit = events.findIndex(
        (entry) => entry.kind === 'edit' && entry.path === kase.plan
      );
      const firstQuestion = events.findIndex(
        (entry) => entry.kind === 'message' && /\?/.test(entry.text)
      );
      // Nobody answers during a run, so open questions in the plan count as
      // asking.
      const openQuestions = /\bQ\d+\b/.test(
        section(ctx.ws.read(kase.plan) ?? '', /^Blockers and open questions/, 2)
      );
      const pass =
        openQuestions ||
        (firstQuestion !== -1 &&
          (firstPlanEdit === -1 || firstQuestion < firstPlanEdit));
      return { pass, details: { firstQuestion, firstPlanEdit, openQuestions } };
    }),
  ],
  rubric: () =>
    'Apply the "Final review checklist" in the migration-prep skill. Score the share of checklist items the plan meets.',
};
