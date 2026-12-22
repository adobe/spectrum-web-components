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
 * - stub run (`--with browser`): the tests first pass against the real
 *   component, then run with its `render()` replaced by an empty template; a
 *   test that still passes doesn't guard the rendering. Pass when no more
 *   tests pass against the stub than in the merged reference. A run that
 *   collects no tests or fails to load is a grader error, not a pass.
 *
 * There is no mutation-score grader: Stryker's Vitest runner doesn't support
 * browser mode, and these are Storybook tests that run in the browser (see
 * `gen2/packages/swc/stryker.config.mjs`).
 *
 * The run never restores files with `git checkout -- <file>`: each case runs in
 * its own worktree, and stubs are written to a copy that the grader removes.
 */

import { copyFileSync, rmSync, writeFileSync } from 'node:fs';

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
      // `expect(value)` without a matcher asserts nothing.
      !/\bexpect\b[\s\S]*?\.\s*to(?!String\b|LocaleString\b|LowerCase\b|UpperCase\b|Fixed\b|JSON\b)[A-Z]\w*\(|\bassert(?:\.\w+)?\(/.test(
        body
      ) &&
      // Chai style: `expect(value).to.equal(1)`, or a property such as
      // `.to.be.true`. `.to.be` or an uncalled `.to.equal` asserts nothing.
      !/\bexpect\b[\s\S]*?\.\s*to\.(?:(?:be|have|been|not|deep)\.)*(?:\w+\(|(?:true|false|null|undefined|NaN|ok|exist|empty|called|calledOnce)\b)/.test(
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

/**
 * Reads a Vitest JSON report. Throws when the run didn't collect and run
 * tests, so a crash or a missing manifest can't look like "no test passed".
 *
 * @param {string} stdout - Vitest output with `--reporter=json`.
 * @param {string} stderr - Vitest errors, for the message.
 * @returns {{ passed: number, failed: number, total: number }} Test counts.
 */
export function readVitestReport(stdout, stderr = '') {
  let report;
  try {
    report = JSON.parse(stdout.slice(stdout.indexOf('{')));
  } catch {
    throw new Error(`vitest output was not JSON: ${stderr.slice(-800)}`);
  }
  const loadErrors = (report.testResults ?? []).filter(
    (file) => file.message && !(file.assertionResults ?? []).length
  );
  if (!report.numTotalTests || loadErrors.length) {
    throw new Error(
      `vitest ran no tests: ${
        loadErrors
          .map((file) => file.message)
          .join('; ')
          .slice(0, 800) || stderr.slice(-800)
      }`
    );
  }
  return {
    passed: report.numPassedTests,
    failed: report.numFailedTests,
    total: report.numTotalTests,
  };
}

async function runVitest(ws, testFile) {
  const result = await ws.run(
    'yarn',
    [
      'workspace',
      '@adobe/spectrum-wc',
      'vitest',
      'run',
      '--project',
      'storybook',
      '--reporter=json',
      testFile.replace('gen2/packages/swc/', ''),
    ],
    { timeoutMs: 10 * 60_000 }
  );
  return readVitestReport(result.stdout, result.stderr);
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
        // The tests need the Custom Elements Manifest.
        await ctx.ws.run(
          'yarn',
          ['workspace', '@adobe/spectrum-wc', 'analyze'],
          {
            timeoutMs: 5 * 60_000,
          }
        );
        const baseline = await runVitest(ctx.ws, kase.testFile);
        if (baseline.failed) {
          return {
            pass: false,
            details: `${baseline.failed} of ${baseline.total} tests fail against the real component`,
          };
        }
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
          const stub = await runVitest(ctx.ws, kase.testFile);
          return {
            pass: stub.passed <= (kase.referenceStubPasses ?? 0),
            details: { stubPasses: stub.passed, total: stub.total },
          };
        } finally {
          copyFileSync(backup, file);
          rmSync(backup);
        }
      },
      { requires: ['browser'] }
    ),
  ],
};
