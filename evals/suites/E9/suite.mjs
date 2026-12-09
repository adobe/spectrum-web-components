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
 * E9: tests that can fail. The component's unit test file is removed, and the
 * agent writes phase 6 tests with the `migration-testing` skill.
 *
 * Graders:
 * - static: every test has an assertion, no `.only` or `.skip`, no tautology
 *   such as `expect(true)` (always runs)
 * - stub run (`--with browser`): the tests run with the component's `render()`
 *   replaced by an empty template; a test that still passes doesn't guard the
 *   rendering. Pass when no more tests pass against the stub than in the merged
 *   reference
 * - mutation score (`--with stryker`, when `@stryker-mutator/core` is
 *   installed): at least the reference score on the component's base and swc
 *   files
 *
 * The run never restores files with `git checkout -- <file>`: each case runs in
 * its own worktree, and stubs are written to a copy that the grader removes.
 */

import { copyFileSync, existsSync, rmSync, writeFileSync } from 'node:fs';

import { check } from '../../lib/graders.mjs';

const COMPONENTS = [
  ['meter', 'Meter'],
  ['badge', 'Badge'],
  ['divider', 'Divider'],
  ['status-light', 'StatusLight'],
];

/**
 * Static problems in a test file.
 *
 * @param {string} source - Test file.
 * @returns {string[]} Problems.
 */
export function testQualityProblems(source) {
  const problems = [];
  if (/\b(it|test|describe|step)\.(only|skip)\(/.test(source)) {
    problems.push('focused or skipped tests');
  }
  if (/expect\(\s*(true|false|1|0|null|undefined)\s*\)/.test(source)) {
    problems.push('tautological assertion');
  }
  // gen2 tests are stories whose `play` functions run `step()` blocks; plain
  // `it()` and `test()` blocks count too.
  const blocks = [...source.matchAll(/\b(?:it|test|step)\(\s*(['"`])(.+?)\1/g)];
  blocks.forEach((match, i) => {
    const start = match.index;
    const end = blocks[i + 1]?.index ?? source.length;
    const body = source.slice(start, end);
    if (
      !/\bexpect\(|\bassert\b|toMatchAriaSnapshot|\.rejects|\.resolves/.test(
        body
      )
    ) {
      problems.push(`no assertion in "${match[2]}"`);
    }
  });
  if (!blocks.length) {
    problems.push('no tests');
  }
  return problems;
}

async function vitestPasses(ws, testFile) {
  const result = await ws.run(
    'yarn',
    [
      'workspace',
      '@adobe/spectrum-wc',
      'vitest',
      'run',
      '--project',
      'unit',
      '--reporter=json',
      testFile.replace('gen2/packages/swc/', ''),
    ],
    { timeoutMs: 10 * 60_000 }
  );
  const json = result.stdout.slice(result.stdout.indexOf('{'));
  try {
    const report = JSON.parse(json);
    return report.numPassedTests;
  } catch {
    throw new Error(`vitest output was not JSON: ${result.stderr.slice(-800)}`);
  }
}

/**
 * Builds the cases.
 *
 * @returns {Record<string, any>[]} Cases.
 */
export function buildCases() {
  return COMPONENTS.map(([component, className]) => {
    const testFile = `gen2/packages/swc/components/${component}/test/${component}.test.ts`;
    const swcFile = `gen2/packages/swc/components/${component}/${className}.ts`;
    const restore = { op: 'git', args: ['checkout', 'HEAD~1', '--', testFile] };
    return {
      id: component,
      title: `Write ${component} unit tests that can fail`,
      base: 'HEAD',
      component,
      testFile,
      swcFile,
      inputs: [{ op: 'delete', path: testFile }],
      prompt: `Write the phase 6 unit tests for \`swc-${component}\` in \`${testFile}\` with the \`migration-testing\` skill. Take expected values from the plan and the accessibility specification, and prove each test can fail. Never restore files with \`git checkout -- <file>\`; copy a file before you break it.`,
      gold: { ops: [restore] },
      bad: {
        ops: [
          restore,
          {
            op: 'append',
            path: testFile,
            text: "\ntest.skip('reflects variant', () => {});\n\ntest('renders', () => {\n  document.createElement('div');\n});\n",
          },
        ],
      },
    };
  });
}

export default {
  id: 'E9',
  title: 'Tests that can fail',
  setup: 'mirror',
  cases: buildCases,
  graders: (kase) => [
    check('test-quality', (ctx) => {
      const problems = testQualityProblems(ctx.ws.read(kase.testFile) ?? '');
      return {
        pass: problems.length === 0,
        details: problems.length ? problems : 'ok',
      };
    }),
    check(
      'stub-run',
      async (ctx) => {
        const file = ctx.ws.path(kase.swcFile);
        const backup = `${file}.eval-backup`;
        copyFileSync(file, backup);
        try {
          const source = ctx.ws.read(kase.swcFile);
          writeFileSync(
            file,
            source.replace(
              /protected override render\(\)[^{]*\{/,
              (m) => `${m}\n    return html\`\`;`
            )
          );
          const stubPasses = await vitestPasses(ctx.ws, kase.testFile);
          return {
            pass: stubPasses <= (kase.referenceStubPasses ?? 0),
            details: { stubPasses },
          };
        } finally {
          copyFileSync(backup, file);
          rmSync(backup);
        }
      },
      { requires: ['browser'] }
    ),
    check(
      'mutation-score',
      async (ctx) => {
        if (!existsSync(ctx.ws.path('node_modules/@stryker-mutator/core'))) {
          return { pass: null, skipped: 'Stryker is not installed' };
        }
        const result = await ctx.ws.run(
          'npx',
          [
            'stryker',
            'run',
            '--mutate',
            `gen2/packages/core/components/${kase.component}/*.ts,${kase.swcFile}`,
            '--reporters',
            'json,clear-text',
          ],
          { timeoutMs: 30 * 60_000 }
        );
        const score = Number(
          /Mutation score[^\d]*([\d.]+)/i.exec(result.stdout)?.[1]
        );
        return {
          pass:
            Number.isFinite(score) &&
            score >= (kase.referenceMutationScore ?? 0),
          score,
          details: result.stdout.slice(-1500),
        };
      },
      { requires: ['stryker'] }
    ),
  ],
};
