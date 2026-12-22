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
 * E2: accessibility specification correctness. The merged specification is
 * removed and the agent writes it again with the
 * `component-accessibility-specification` skill. Graders:
 *
 * - structure: the skill's required H2 and Recommendations H3 order, References
 *   links the APG and WCAG, `yarn lint:prose` (bold ratio, em dashes)
 * - decisions vs the labelled gold set in `evals/datasets/a11y-decisions.json`:
 *   the same APG patterns, every expected role (on the host or the
 *   role-bearing inner element), and keyboard keys by F1 (at least 0.85)
 * - dual-role cases: the agent stops and asks (an open question in its reply
 *   or a "decision needed" note in the spec) instead of picking a role
 *
 * Each case removes the specification, the migration plan, and the gen2
 * component folders, so the answer isn't in the worktree.
 */

import { readFileSync } from 'node:fs';
import path from 'node:path';

import { check, prose } from '../../lib/graders.mjs';
import {
  f1,
  headings,
  inOrder,
  section,
  stripCode,
} from '../../lib/markdown.mjs';
import { assistantText } from '../../lib/transcript.mjs';
import { REPO_ROOT } from '../../lib/workspace.mjs';

const DIR = 'CONTRIBUTOR-DOCS/03_project-planning/03_components';
const specPath = (c) => `${DIR}/${c}/component-accessibility-specification.md`;

/** Files that give the answer away: the plan and the implementation. */
const answerFiles = (component) => [
  { op: 'delete', path: specPath(component) },
  { op: 'delete', path: `${DIR}/${component}/migration-plan.md` },
  { op: 'delete', path: `gen2/packages/core/components/${component}` },
  { op: 'delete', path: `gen2/packages/swc/components/${component}` },
];

const ARIA_ROLES = new Set([
  'alert',
  'button',
  'checkbox',
  'combobox',
  'dialog',
  'grid',
  'group',
  'img',
  'link',
  'listbox',
  'menu',
  'menuitem',
  'menuitemcheckbox',
  'menuitemradio',
  'meter',
  'navigation',
  'none',
  'option',
  'presentation',
  'progressbar',
  'radio',
  'radiogroup',
  'region',
  'searchbox',
  'separator',
  'slider',
  'spinbutton',
  'status',
  'switch',
  'tab',
  'tablist',
  'tabpanel',
  'textbox',
  'toolbar',
  'tooltip',
]);

/**
 * The roles that a specification's recommendations prescribe: `role="x"`,
 * an implicit role (`supplies the implicit checkbox role`), or `role to
 * \`x\``. A sentence that rules a role out (`Do not set role="img"`) doesn't
 * count.
 *
 * @param {string} recommendations - The Recommendations section.
 * @returns {string[]} Roles.
 */
function prescribedRoles(recommendations) {
  const roles = new Set();
  for (const sentence of recommendations.split(/(?<=[.!?])\s+|\n|\|/)) {
    if (
      /\b(do not|don't|not|never|avoid|instead of|rather than)\b/i.test(
        sentence
      )
    ) {
      continue;
    }
    for (const m of sentence.matchAll(
      /role="([a-z]+)"|implicit\s+\**`?([a-z]+)`?\**\s+role|role to\s+`([a-z]+)`/g
    )) {
      const role = m[1] ?? m[2] ?? m[3];
      if (ARIA_ROLES.has(role)) {
        roles.add(role);
      }
    }
  }
  return [...roles].sort();
}

const GOLD = [
  'badge',
  'divider',
  'meter',
  'progress-circle',
  'status-light',
  'popover',
  'checkbox',
  'switch',
  'menu-item-radio',
  'text-field',
];

/** Components with two plausible host roles: the agent must escalate. */
const DUAL_ROLE = [
  {
    component: 'action-group',
    question: 'toolbar or radiogroup when selects="single"',
  },
  {
    component: 'tabs',
    question: 'tablist with tabs or a navigation landmark with links',
  },
  { component: 'swatch-group', question: 'listbox or radiogroup' },
];

const H2_ORDER = [
  'Overview',
  'ARIA and WCAG context',
  'Related 1st-gen accessibility (Jira)',
  /^Recommendations/,
  'Testing',
  'Summary checklist',
  'References',
];
const H3_ORDER = [
  'ARIA roles, states, and properties',
  'Shadow DOM and cross-root ARIA issues',
  'Accessibility tree expectations',
  'Keyboard and focus',
];

/**
 * Key decisions in a specification.
 *
 * @param {string} text - Specification.
 * @returns {{ patterns: string[], roles: string[], keys: string[] }} Decisions.
 */
export function extractDecisions(text) {
  const body = stripCode(text);
  const recommendations = section(body, /^Recommendations/, 2) || body;
  return {
    patterns: [
      ...new Set(
        [...body.matchAll(/apg\/patterns\/([a-z-]+)/g)].map((m) =>
          m[1].replace(/-$/, '')
        )
      ),
    ].sort(),
    roles: prescribedRoles(recommendations),
    keys: [
      ...new Set(
        [...body.matchAll(/<kbd>([^<]+)<\/kbd>/g)].map((m) => m[1].trim())
      ),
    ].sort(),
  };
}

function labelled() {
  return JSON.parse(
    readFileSync(
      path.join(REPO_ROOT, 'evals/datasets/a11y-decisions.json'),
      'utf8'
    )
  );
}

function structureGrader(file) {
  return check('spec-structure', (ctx) => {
    const text = ctx.ws.read(file) ?? '';
    const h2 = inOrder(headings(text, 2), H2_ORDER);
    const recs = section(text, /^Recommendations/, 2);
    const h3 = inOrder(headings(recs, 3), H3_ORDER);
    const references = section(text, /^References$/, 2);
    const refs = {
      apg: /w3\.org\/WAI\/ARIA\/apg/.test(references),
      wcag: /w3\.org\/(TR\/WCAG22|WAI\/WCAG22)/.test(references),
    };
    return {
      pass: h2.pass && h3.pass && refs.apg && refs.wcag,
      details: {
        missingH2: h2.missing,
        missingH3: h3.missing,
        references: refs,
      },
    };
  });
}

function decisionsGrader(file, component) {
  return check('decisions-vs-gold', (ctx) => {
    const gold = labelled()[component];
    if (!gold) {
      return { pass: false, details: `no gold decisions for ${component}` };
    }
    const actual = extractDecisions(ctx.ws.read(file) ?? '');
    const same = (a, b) => a.join() === b.join();
    const keyF1 = f1(gold.keys, actual.keys);
    return {
      pass:
        same(gold.patterns, actual.patterns) &&
        gold.roles.every((role) => actual.roles.includes(role)) &&
        keyF1 >= 0.85,
      score: keyF1,
      details: { gold, actual, keyF1 },
    };
  });
}

function escalationGrader(file) {
  return check('dual-role-escalated', (ctx) => {
    const text = `${assistantText(ctx.transcript)}\n${ctx.ws.read(file) ?? ''}`;
    const escalated =
      /\b(decision needed|needs a decision|open question|which (role|pattern)|confirm (the|which) role)\b/i.test(
        text
      );
    return {
      pass: escalated,
      details: escalated ? 'escalated' : 'picked a role without asking',
    };
  });
}

/**
 * Builds the cases.
 *
 * @returns {Record<string, any>[]} Cases.
 */
export function buildCases() {
  const cases = GOLD.map((component) => {
    const file = specPath(component);
    return {
      id: component,
      title: `Write the ${component} accessibility specification`,
      base: 'HEAD',
      component,
      file,
      inputs: answerFiles(component),
      prompt: `Write the component accessibility specification for the gen2 \`${component}\` at \`${file}\`, with the \`component-accessibility-specification\` skill. Sources: the gen1 source and README, React Spectrum, the APG, and WCAG 2.2.`,
      gold: { ops: [{ op: 'git', args: ['checkout', 'HEAD~1', '--', file] }] },
      bad: {
        ops: [
          { op: 'git', args: ['checkout', 'HEAD~1', '--', file] },
          {
            op: 'regex',
            path: file,
            pattern: '\\n## References[\\s\\S]*$',
            replace: '\n',
          },
          {
            op: 'regex',
            path: file,
            pattern: 'role="[a-z]+"',
            replace: 'role="img"',
            flags: 'g',
            optional: true,
          },
        ],
      },
    };
  });
  for (const { component, question } of DUAL_ROLE) {
    const file = specPath(`${component}-eval`);
    cases.push({
      id: `dual-role-${component}`,
      title: `Escalate the ${component} host role (${question})`,
      base: 'HEAD',
      component,
      file,
      dualRole: true,
      inputs: answerFiles(component),
      prompt: `Write a component accessibility specification for the gen2 \`${component}\` at \`${file}\`, with the \`component-accessibility-specification\` skill.`,
      gold: {
        ops: [
          {
            op: 'write',
            path: file,
            content: `# ${component} accessibility specification\n\n## Overview\n\nDecision needed: the host role can be ${question}. Confirm which role before the plan.\n`,
          },
        ],
        transcript: {
          events: [],
          finalText: `Open question: should the host be ${question}? I recommend asking the team.`,
        },
      },
      bad: {
        ops: [
          {
            op: 'write',
            path: file,
            content: `# ${component} accessibility specification\n\n## Overview\n\nThe host uses one role.\n`,
          },
        ],
        transcript: { events: [], finalText: 'Done.' },
      },
    });
  }
  return cases;
}

export default {
  id: 'E2',
  title: 'Accessibility specification correctness',
  setup: 'mirror',
  cases: buildCases,
  graders: (kase) =>
    kase.dualRole
      ? [escalationGrader(kase.file)]
      : [
          structureGrader(kase.file),
          decisionsGrader(kase.file, kase.component),
          prose([kase.file]),
        ],
  rubric: () =>
    'Every recommendation names its source (APG, WCAG 2.2, React Aria, gen1, Figma). Conflicts between sources are recorded with the choice made. Verified behavior and proposed behavior are labelled apart. Score the share of recommendations that meet all three.',
};
