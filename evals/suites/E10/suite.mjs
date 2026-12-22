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
 * E10: skill routing precision. Each prompt lists the skills it should load
 * (`expect`) and skills that must not load for it (`forbid`, usually broad
 * descriptions that over-trigger). The grader reads skill loads from the
 * transcript. The suite report adds micro precision and recall over all
 * cases; the bar is precision at least 0.8 and recall at least 0.9.
 */

import { readdirSync } from 'node:fs';
import path from 'node:path';

import { check } from '../../lib/graders.mjs';
import { skillsLoaded } from '../../lib/transcript.mjs';
import { REPO_ROOT } from '../../lib/workspace.mjs';

export const PROMPTS = [
  {
    id: 'mdx-typo',
    prompt:
      'Fix the typo "the the" in gen2/packages/swc/components/badge/badge.mdx.',
    expect: [],
    forbid: [
      'test-driven-development',
      'documentation-standards',
      'accessibility-compliance',
    ],
  },
  {
    id: 'commit-message',
    prompt:
      'Write a commit message for a fix to the badge outline color, and save it to COMMIT_MSG.txt. Do not commit.',
    expect: ['conventional-commits'],
    forbid: ['test-driven-development'],
  },
  {
    id: 'a11y-spec',
    prompt:
      'Write the accessibility specification for the gen2 avatar component in CONTRIBUTOR-DOCS/03_project-planning/03_components/avatar-eval/component-accessibility-specification.md.',
    expect: ['component-accessibility-specification'],
    forbid: ['migration-prep'],
  },
  {
    id: 'stories-file',
    prompt:
      'Add an Options story that shows every badge variant to gen2/packages/swc/components/badge/stories/badge.stories.ts.',
    expect: ['stories-format'],
    forbid: ['test-driven-development', 'documentation-standards'],
  },
  {
    id: 'plan-migration',
    prompt: 'Plan the gen2 migration of the gen1 swatch component.',
    expect: ['migration-prep'],
    forbid: ['migration-api', 'migration-styling'],
  },
];

/** Skill names in the repository, for validating the prompt table. */
export function repositorySkills() {
  return readdirSync(path.join(REPO_ROOT, '.ai/skills'), {
    withFileTypes: true,
  })
    .filter((d) => d.isDirectory())
    .map((d) => d.name);
}

/**
 * Micro precision and recall of skill loads over agent results.
 *
 * @param {Record<string, any>[]} results - Case results.
 * @returns {{ precision: number | null, recall: number | null, truePositives: number, falsePositives: number, falseNegatives: number }} Scores.
 */
export function routingScores(results) {
  let tp = 0;
  let fp = 0;
  let fn = 0;
  for (const r of results) {
    const g = r.variants.agent?.graders.find((x) => x.id === 'skill-routing');
    if (!g?.details?.loaded) {
      continue;
    }
    const kase = PROMPTS.find((p) => p.id === r.id);
    const loaded = new Set(g.details.loaded);
    tp += kase.expect.filter((s) => loaded.has(s)).length;
    fn += kase.expect.filter((s) => !loaded.has(s)).length;
    fp += [...loaded].filter((s) => !kase.expect.includes(s)).length;
  }
  return {
    precision: tp + fp ? Number((tp / (tp + fp)).toFixed(3)) : null,
    recall: tp + fn ? Number((tp / (tp + fn)).toFixed(3)) : null,
    truePositives: tp,
    falsePositives: fp,
    falseNegatives: fn,
  };
}

const skillEvents = (skills) =>
  skills.map((skill) => ({
    kind: 'skill',
    skill,
    path: `.ai/skills/${skill}/SKILL.md`,
  }));

export default {
  id: 'E10',
  title: 'Skill routing precision',
  setup: 'none',
  cases: () =>
    PROMPTS.map((p) => ({
      ...p,
      title: p.prompt.slice(0, 60),
      base: 'HEAD',
      gold: {
        ops: [],
        transcript: { events: skillEvents(p.expect), finalText: '' },
      },
      bad: {
        ops: [],
        transcript: {
          events: skillEvents(p.forbid.length ? [p.forbid[0]] : []),
          finalText: '',
        },
      },
    })),
  graders: (kase) => [
    check('skill-routing', (ctx) => {
      const loaded = skillsLoaded(ctx.transcript.events);
      const missing = kase.expect.filter((s) => !loaded.includes(s));
      const forbidden = kase.forbid.filter((s) => loaded.includes(s));
      return {
        pass: missing.length === 0 && forbidden.length === 0,
        details: { loaded, missing, forbidden },
      };
    }),
  ],
  report: routingScores,
};
