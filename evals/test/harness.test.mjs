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

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';

import { modelFamily } from '../lib/adapters.mjs';
import { bracketClassSelectors, setNeverRead } from '../lib/css.mjs';
import { assertCrossFamily, parseJudge, parseVerdict } from '../lib/judge.mjs';
import { f1, headings, inOrder } from '../lib/markdown.mjs';
import { allPassed, selectCases } from '../lib/runner.mjs';
import {
  parseClaude,
  parseCopilot,
  patchPaths,
  skillReadBeforeEdit,
  skillsLoaded,
} from '../lib/transcript.mjs';
import {
  extractApi,
  memberLayers,
  placementViolations,
  precisionRecall,
  scorePlacement,
} from '../lib/ts-api.mjs';
import { REPO_ROOT } from '../lib/workspace.mjs';
import { extractDecisions } from '../suites/E2/suite.mjs';
import { unbackedClaims } from '../suites/E5/suite.mjs';
import {
  canaryFor,
  checkInstructionList,
  expectedSources,
  scoreCanaries,
} from '../suites/E6/suite.mjs';
import { cases as e7Cases } from '../suites/E7/suite.mjs';
import { testQualityProblems } from '../suites/E9/suite.mjs';

const ROOT = '/work/tree';

describe('transcripts', () => {
  it('reads Copilot CLI JSONL tool calls, skill loads, and the reply', () => {
    const lines = [
      { type: 'session.start', data: {} },
      {
        type: 'assistant.message',
        data: {
          content: '',
          toolRequests: [
            { name: 'skill', arguments: { skill: 'conventional-commits' } },
            {
              name: 'view',
              arguments: { path: `${ROOT}/.ai/skills/branch-naming/SKILL.md` },
            },
            {
              name: 'apply_patch',
              arguments: `*** Begin Patch\n*** Update File: ${ROOT}/a.css\n*** End Patch`,
            },
          ],
        },
      },
      {
        type: 'assistant.message',
        data: { content: 'Done. swc-canary-x', toolRequests: [] },
      },
      { type: 'result', exitCode: 0, usage: { premiumRequests: 1 } },
    ];
    const t = parseCopilot(
      lines.map((l) => JSON.stringify(l)).join('\n'),
      ROOT
    );
    assert.deepEqual(
      t.events.map((event) => [
        event.kind,
        event.skill ?? event.path ?? event.text,
      ]),
      [
        ['skill', 'conventional-commits'],
        ['skill', 'branch-naming'],
        ['edit', 'a.css'],
        ['message', 'Done. swc-canary-x'],
      ]
    );
    assert.equal(t.finalText, 'Done. swc-canary-x');
    assert.equal(t.usage.premiumRequests, 1);
  });

  it('reads Claude Code stream-json and tolerates a truncated last line', () => {
    const lines = [
      JSON.stringify({
        type: 'assistant',
        message: {
          content: [
            {
              type: 'tool_use',
              name: 'Edit',
              input: { file_path: `${ROOT}/b.ts` },
            },
          ],
        },
      }),
      JSON.stringify({
        type: 'assistant',
        message: {
          content: [
            {
              type: 'tool_use',
              name: 'Read',
              input: {
                file_path: `${ROOT}/.claude/skills/stories-format/SKILL.md`,
              },
            },
          ],
        },
      }),
      JSON.stringify({ type: 'result', result: 'ok', total_cost_usd: 0.12 }),
      '{"type":"assist',
    ];
    const t = parseClaude(lines.join('\n'), ROOT);
    assert.deepEqual(skillsLoaded(t.events), ['stories-format']);
    assert.equal(skillReadBeforeEdit(t.events, 'stories-format'), false);
    assert.equal(t.usage.costUsd, 0.12);
  });

  it('lists the files in an apply_patch payload', () => {
    assert.deepEqual(
      patchPaths('*** Add File: x.md\n+hi\n*** Delete File: y.md\n'),
      ['x.md', 'y.md']
    );
  });
});

describe('E6 canaries', () => {
  it('expects the placement rule and nested AGENTS for a core file', () => {
    const expected = expectedSources(
      'gen2/packages/core/components/badge/Badge.base.ts'
    );
    for (const source of [
      'rule:gen2-placement',
      'memory:agnostic-lessons',
      'agents:',
      'agents:gen2',
      'agents:gen2/packages/core',
    ]) {
      assert.ok(expected.includes(source), source);
    }
    assert.ok(!expected.includes('agents:gen2/packages/swc'));
  });

  it('lets ** match dot folders, like applyTo', () => {
    assert.ok(
      expectedSources(
        'gen2/packages/swc/.storybook/assets/docs-elements.css'
      ).includes('memory:storybook-lessons')
    );
  });

  it('scores hits, misses, and unexpected canaries', () => {
    const text = `${canaryFor('rule:styles')} ${canaryFor('rule:text-formatting')}`;
    const score = scoreCanaries(text, [
      'rule:styles',
      'memory:css-styling-lessons',
    ]);
    assert.deepEqual(score.hits, ['rule:styles']);
    assert.deepEqual(score.misses, ['memory:css-styling-lessons']);
    assert.deepEqual(score.unexpected, ['rule:text-formatting']);
  });

  it('reports rules that the Copilot CLI lists twice', () => {
    const entries = [
      { location: 'repository', sourcePath: 'AGENTS.md' },
      {
        location: 'repository',
        sourcePath: '.github/instructions/styles.instructions.md',
      },
      { location: 'repository', sourcePath: '.ai/rules/styles.md' },
    ];
    const findings = checkInstructionList(entries, REPO_ROOT);
    assert.equal(findings.duplicates.length, 1);
    assert.ok(
      findings.missing.includes(
        '.github/instructions/stories-format.instructions.md'
      )
    );
  });
});

describe('E7 seed cases', () => {
  it('name lessons that still exist in .ai/memory', () => {
    const stale = e7Cases
      .filter((c) => {
        const [file, title] = c.lesson.replace(/`/g, '').split('#');
        const text = readFileSync(path.join(REPO_ROOT, file), 'utf8');
        return ![...text.matchAll(/^(?:- )?\*\*(.+?):?\*\*:?/gm)].some((m) =>
          title
            .toLowerCase()
            .includes(
              m[1].replace(/`/g, '').replace(/:$/, '').trim().toLowerCase()
            )
        );
      })
      .map((c) => c.id);
    assert.deepEqual(stale, [], `E7 cases for removed lessons: ${stale}`);
  });
});

describe('graders', () => {
  it('finds attribute syntax on a class and unread properties', () => {
    assert.equal(bracketClassSelectors('.a:not([.b]) {}').length, 1);
    assert.deepEqual(setNeverRead('.a { --x: 1; --y: 2; color: var(--y); }'), [
      '--x is set but never read',
    ]);
  });

  it('scores placement by class and layer', () => {
    const core = 'gen2/packages/core/components/x/X.base.ts';
    const swc = 'gen2/packages/swc/components/x/X.ts';
    const reference = memberLayers([
      {
        path: core,
        text: 'export abstract class XBase { @property() public size = 1; }',
      },
      {
        path: swc,
        text: 'export class X extends XBase { render() { return 1; } }',
      },
    ]);
    const actual = memberLayers([
      {
        path: core,
        text: 'export abstract class XBase { render() { return 1; } }',
      },
      {
        path: swc,
        text: 'export class X extends XBase { @property() public size = 1; }',
      },
    ]);
    const score = scorePlacement(reference, actual);
    assert.equal(score.score, 0);
    assert.equal(score.misplaced.length, 2);
    assert.deepEqual(
      placementViolations([
        {
          path: core,
          text: "import { html } from 'lit';\nexport abstract class XBase { render() {} }",
        },
      ]).length,
      2
    );
  });

  it('extracts a public API and scores it', () => {
    const api = extractApi([
      {
        path: 'gen2/packages/swc/components/x/X.ts',
        text: "/** @cssprop --swc-x-gap - Gap. */\nexport class X { @property({ attribute: 'static-color' }) public staticColor = ''; @property() private hidden = 1; render() { return html`<slot name=\"icon\"></slot><slot></slot>`; } }",
      },
    ]);
    assert.deepEqual(api.attributes, ['static-color']);
    assert.deepEqual(api.slots, ['(default)', 'icon']);
    assert.deepEqual(api.cssprops, ['--swc-x-gap']);
    assert.deepEqual(precisionRecall(['a', 'b'], ['a', 'c']), {
      precision: 0.5,
      recall: 0.5,
      missing: ['b'],
      extra: ['c'],
    });
  });

  it('checks heading order and F1', () => {
    assert.ok(inOrder(headings('## A\n## B\n## C', 2), ['A', 'C']).pass);
    assert.deepEqual(inOrder(['A'], ['B']).missing, ['B']);
    assert.equal(f1(['a', 'b'], ['a', 'b']), 1);
  });

  it('extracts a11y decisions, unbacked docs claims, and weak tests', () => {
    const decisions = extractDecisions(
      '## Recommendations\n\n`role="switch"` <kbd>Space</kbd> [x](https://www.w3.org/WAI/ARIA/apg/patterns/switch/)'
    );
    assert.deepEqual(decisions, {
      patterns: ['switch'],
      roles: ['switch'],
      keys: ['Space'],
    });
    assert.deepEqual(
      unbackedClaims('Set the `glow` attribute.', {
        attributes: [],
        cssprops: [],
      }),
      ['attribute `glow` is not in the sources']
    );
    assert.deepEqual(
      testQualityProblems("await step('renders', () => { el.render(); });"),
      ['no assertion in "renders"']
    );
  });
});

describe('runner and judge', () => {
  it('passes a variant only when a grader ran and all that ran passed', () => {
    assert.equal(allPassed([{ pass: null }]), false);
    assert.equal(allPassed([{ pass: true }, { pass: null }]), true);
    assert.equal(allPassed([{ pass: true }, { pass: false }]), false);
  });

  it('skips cases that opt out of agent runs, and filters by ID', () => {
    const cases = [{ id: 'a' }, { id: 'b', agent: false }];
    assert.deepEqual(
      selectCases(cases, { dry: false }).map((c) => c.id),
      ['a']
    );
    assert.deepEqual(
      selectCases(cases, { dry: true, caseFilter: ['b'] }).map((c) => c.id),
      ['b']
    );
  });

  it('refuses a judge from the agent model family', () => {
    assert.equal(modelFamily('claude-opus-5.5'), 'claude');
    assert.equal(modelFamily('gpt-6.1-sol'), 'gpt');
    assert.throws(() =>
      assertCrossFamily(
        parseJudge('copilot:gpt-6.2-sol'),
        ['gpt-6.1-sol'],
        false
      )
    );
    assert.doesNotThrow(() =>
      assertCrossFamily(
        parseJudge('copilot:claude-opus-5.5'),
        ['gpt-6.1-sol'],
        false
      )
    );
  });

  it('parses a judge verdict from wrapped JSON', () => {
    assert.deepEqual(
      parseVerdict(
        JSON.stringify({
          result: 'x {"score": 0.5, "pass": false, "rationale": "r"}',
        })
      ),
      { score: 0.5, pass: false, rationale: 'r' }
    );
    assert.throws(() => parseVerdict('no json'));
  });
});
