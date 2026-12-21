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
import { execFileSync, spawnSync } from 'node:child_process';
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  utimesSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, test } from 'node:test';

import { newestCemSource } from '../gen2/packages/swc/.storybook/scripts/ensure-cem.mjs';
import {
  classifyFiles,
  ignorePattern,
  locallyExcluded,
  parseArgs,
  parseEslint,
  parseLitAnalyzer,
  parsePrettier,
  parseTsc,
  parseVitest,
  planChecks,
  resolveBase,
  vitestOutcome,
  wholeRepoLint,
} from './verify.mjs';
import {
  compare,
  countTests,
  nodeTestGlobs,
  readFileList,
} from './verify-test-collection.mjs';

const planFor = (files, options = {}) =>
  Object.fromEntries(
    planChecks(
      { changed: true, skip: [], ...options },
      classifyFiles(files)
    ).map((check) => [check.name, check.run])
  );

describe('verify: lit-analyzer', () => {
  test('runs over all of gen2 when core or swc TypeScript changes', () => {
    assert.equal(
      planFor(['gen2/packages/swc/components/badge/Badge.ts']).lit,
      true
    );
    assert.equal(planFor(['gen2/tsconfig.json']).lit, true);
    assert.equal(planFor(['tsconfig.base.json']).lit, true);
    assert.equal(
      planFor(['gen2/packages/icons/src/swc-icon-edit.ts']).lit,
      true
    );
    assert.equal(planFor(['gen2/packages/swc/badge.css']).lit, false);
  });
  test('parses findings', () => {
    assert.deepEqual(
      parseLitAnalyzer(
        'gen2/packages/swc/x.ts:3:6: no-unknown-tag-name: Unknown tag <swc-badgee>.\n1 file(s), 1 finding(s)'
      ),
      [
        {
          file: 'gen2/packages/swc/x.ts',
          line: 3,
          column: 6,
          severity: 'error',
          rule: 'no-unknown-tag-name',
          message: 'Unknown tag <swc-badgee>.',
        },
      ]
    );
  });
});

describe('verify: file selection', () => {
  test('lints gen2 and root files strictly and skips gen1', () => {
    const c = classifyFiles([
      'gen2/packages/swc/components/badge/Badge.ts',
      'gen2/packages/swc/components/badge/badge.mdx',
      'gen2/packages/swc/package.json',
      'gen2/packages/core/global.d.ts',
      '1st-gen/packages/button/src/Button.ts',
      'scripts/verify.mjs',
    ]);
    assert.deepEqual(c.eslintStrict, [
      'gen2/packages/swc/components/badge/Badge.ts',
      'gen2/packages/swc/components/badge/badge.mdx',
      'gen2/packages/swc/package.json',
      'scripts/verify.mjs',
    ]);
    assert.deepEqual(
      c.prettier.includes('1st-gen/packages/button/src/Button.ts'),
      false
    );
  });

  test('lints the whole repo when a lint config changes', () => {
    for (const file of [
      'eslint.config.js',
      'stylelint.config.js',
      'eslint-suppressions.json',
      'linters/eslint-plugin/rules/foo.js',
      'gen2/packages/swc/tsconfig.json',
    ]) {
      assert.equal(classifyFiles([file]).wholeLint, true, file);
    }
    assert.equal(classifyFiles(['gen2/README.md']).wholeLint, false);
  });

  test('formats the whole repo when a Prettier config changes', () => {
    for (const file of ['.prettierrc.yaml', '.prettierignore']) {
      const c = classifyFiles([file]);
      assert.equal(c.wholePrettier, true, file);
      assert.equal(c.wholeLint, false, file);
      assert.equal(planFor([file]).prettier, true, file);
    }
    assert.equal(classifyFiles(['gen2/README.md']).wholePrettier, false);
  });

  test('runs related tests for gen2 source and nothing for docs', () => {
    assert.deepEqual(planFor(['CONTRIBUTOR-DOCS/README.md']), {
      eslint: true,
      stylelint: false,
      prettier: true,
      typecheck: false,
      lit: false,
      validate: true,
      ai: true,
      knip: false,
      duplication: false,
      tools: false,
      cem: false,
      tests: false,
    });
    const plan = planFor(['gen2/packages/core/utils/resolve-enum.ts']);
    assert.equal(plan.tests, true);
    assert.equal(plan.cem, true);
    assert.equal(plan.typecheck, true);
  });

  test('runs the whole test suite when shared test infra changes', () => {
    assert.equal(
      classifyFiles(['gen2/packages/swc/.storybook/preview.ts']).wholeTestSuite,
      true
    );
    assert.equal(
      classifyFiles(['gen2/packages/swc/components/badge/Badge.ts'])
        .wholeTestSuite,
      false
    );
  });

  test('keeps deleted files for decisions but not for commands', () => {
    const deleted = new Set([
      'eslint.config.js',
      'gen2/packages/core/utils/capitalize.ts',
    ]);
    const c = classifyFiles(
      [...deleted, 'gen2/packages/core/utils/resolve-enum.ts'],
      (file) => !deleted.has(file)
    );
    assert.equal(c.wholeLint, true);
    assert.equal(c.wholeTestSuite, true);
    assert.equal(c.typecheck, true);
    assert.deepEqual(c.eslintStrict, [
      'gen2/packages/core/utils/resolve-enum.ts',
    ]);
    assert.deepEqual(c.gen2Runtime, [
      'gen2/packages/core/utils/resolve-enum.ts',
    ]);
  });

  test('fails instead of comparing with HEAD when no base exists', () => {
    const missing = () => {
      throw new Error('not a ref');
    };
    assert.throws(
      () => resolveBase(undefined, missing),
      /git fetch origin main/
    );
    assert.throws(
      () => resolveBase('upstream/main', missing),
      /upstream\/main/
    );
    assert.deepEqual(
      resolveBase(undefined, (args) => {
        if (args[1] === 'origin/main') {
          throw new Error('not fetched');
        }
        return 'abc123';
      }),
      { ref: 'main', sha: 'abc123' }
    );
  });

  test('maps tool files to their suites', () => {
    assert.deepEqual(
      classifyFiles(['gen2/packages/tools/swc-tokens/index.js']).toolSuites,
      ['swc-tokens', 'postcss-token', 'swc-vscode-token']
    );
    assert.deepEqual(
      classifyFiles(['gen2/test/helpers/dom/index.ts']).toolSuites,
      ['test-helpers']
    );
    assert.deepEqual(
      classifyFiles(['gen2/packages/swc/scripts/api-report.js']).toolSuites,
      ['cem-plugins']
    );
  });

  test('honors --only and --skip', () => {
    const files = ['gen2/packages/core/utils/resolve-enum.ts'];
    const only = planFor(files, { only: ['typecheck'] });
    assert.deepEqual(
      Object.keys(only).filter((name) => only[name]),
      ['typecheck']
    );
    assert.equal(planFor(files, { skip: ['tests'] }).tests, false);
  });

  test('rejects unknown options and checks', () => {
    assert.throws(() => parseArgs(['--fast']), /Unknown option/);
    assert.throws(() => parseArgs(['--only', 'lint']), /Unknown check/);
    assert.deepEqual(parseArgs(['--changed', '--base=HEAD^1', '--json']), {
      changed: true,
      base: 'HEAD^1',
      json: true,
      only: undefined,
      skip: [],
      help: false,
    });
  });
});

describe('verify: output parsers', () => {
  test('parses tsc diagnostics', () => {
    assert.deepEqual(
      parseTsc(
        "gen2/packages/swc/components/badge/Badge.ts(12,5): error TS2304: Cannot find name 'foo'.\nother line"
      ),
      [
        {
          file: 'gen2/packages/swc/components/badge/Badge.ts',
          line: 12,
          column: 5,
          severity: 'error',
          rule: 'TS2304',
          message: "Cannot find name 'foo'.",
        },
      ]
    );
  });

  test('parses prettier --check output', () => {
    const diagnostics = parsePrettier(
      'Checking formatting...\n[warn] gen2/a.ts\n[warn] Code style issues found in the above file. Run Prettier with --write to fix.'
    );
    assert.deepEqual(
      diagnostics.map((d) => d.file),
      ['gen2/a.ts']
    );
  });

  test('keeps ESLint warnings only in strict mode', () => {
    const json = JSON.stringify([
      {
        filePath: 'gen2/a.ts',
        messages: [
          { ruleId: 'r1', severity: 1, message: 'warn', line: 1, column: 1 },
          { ruleId: 'r2', severity: 2, message: 'err', line: 2, column: 1 },
        ],
      },
    ]);
    assert.equal(parseEslint(json, { strict: true }).length, 2);
    assert.deepEqual(
      parseEslint(json, { strict: false }).map((d) => d.rule),
      ['r2']
    );
  });

  test('fails a whole-repo lint on a bad exit code or a changed-file warning', () => {
    const warning = { file: 'a.css', severity: 'warning', message: 'w' };
    assert.equal(
      wholeRepoLint({ code: 0, all: [warning], strict: [] }).ok,
      true
    );
    assert.equal(
      wholeRepoLint({ code: 0, all: [warning], strict: ['a.css'] }).ok,
      false
    );
    for (const code of [1, 2, 127, 143]) {
      const result = wholeRepoLint({ code, all: [], strict: [], stderr: 'x' });
      assert.equal(result.ok, false, `exit ${code}`);
      assert.match(result.output, /x/);
    }
  });

  test('lists the files that only this clone ignores', () => {
    // Git sets these in hooks; they would point the test at this repository.
    delete process.env.GIT_DIR;
    delete process.env.GIT_WORK_TREE;
    delete process.env.GIT_INDEX_FILE;
    const dir = mkdtempSync(path.join(tmpdir(), 'verify-'));
    try {
      execFileSync('git', ['init', '--quiet'], { cwd: dir });
      mkdirSync(path.join(dir, '.git/info'), { recursive: true });
      writeFileSync(path.join(dir, '.git/info/exclude'), '/local.json\n');
      writeFileSync(path.join(dir, 'local.json'), '{}');
      writeFileSync(path.join(dir, 'new.json'), '{}');
      assert.deepEqual(locallyExcluded(dir), ['local.json']);
      rmSync(path.join(dir, '.git/info/exclude'));
      assert.deepEqual(locallyExcluded(dir), []);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test('ignores a file with glob characters without hiding a similar name', () => {
    const dir = mkdtempSync(path.join(tmpdir(), 'verify-'));
    try {
      for (const file of ['a[1].json', 'a1.json', '{b}.json']) {
        writeFileSync(path.join(dir, file), '{"a":1}');
      }
      const { stdout } = spawnSync(
        path.resolve('node_modules/.bin/prettier'),
        ['-l', '.', ...['a[1].json', '{b}.json'].map(ignorePattern)],
        { cwd: dir, encoding: 'utf8' }
      );
      assert.equal(stdout.trim(), 'a1.json');
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test('passes a Vitest run only on exit code 0', () => {
    const stdout = 'No test files found, exiting with code 1';
    assert.deepEqual(vitestOutcome({ code: 0, stdout, stderr: '' }), {
      ok: true,
      note: 'no related tests',
      output: '',
    });
    const failed = vitestOutcome({ code: 1, stdout, stderr: 'boom' });
    assert.equal(failed.ok, false);
    assert.match(failed.output, /boom/);
  });

  test('reports failed Vitest tests and files that failed to load', () => {
    const diagnostics = parseVitest(
      JSON.stringify({
        testResults: [
          {
            name: 'gen2/a.test.ts',
            status: 'failed',
            assertionResults: [
              {
                fullName: 'A > works',
                status: 'failed',
                failureMessages: ['expected 1 to be 2'],
              },
              { fullName: 'A > other', status: 'passed' },
            ],
          },
          {
            name: 'gen2/b.test.ts',
            status: 'failed',
            message: 'Failed to fetch dynamically imported module',
            assertionResults: [],
          },
        ],
      })
    );
    assert.deepEqual(
      diagnostics.map((d) => d.message),
      [
        'A > works: expected 1 to be 2',
        'Failed to fetch dynamically imported module',
      ]
    );
  });
});

describe('ensure-cem', () => {
  test('sees a deleted source as a change', () => {
    const root = mkdtempSync(path.join(tmpdir(), 'cem-'));
    try {
      const directory = path.join(root, 'badge');
      const config = path.join(root, 'cem.config.js');
      mkdirSync(directory);
      writeFileSync(config, '');
      writeFileSync(path.join(directory, 'a.ts'), '');
      writeFileSync(path.join(directory, 'b.ts'), '');
      const old = new Date(1000);
      for (const file of ['a.ts', 'b.ts', '.']) {
        utimesSync(path.join(directory, file), old, old);
      }
      utimesSync(config, old, old);
      assert.equal(newestCemSource([directory], [config]), 1000);
      rmSync(path.join(directory, 'b.ts'));
      assert.ok(newestCemSource([directory], [config]) > 1000);
    } finally {
      rmSync(root, { recursive: true });
    }
  });
});

describe('verify-test-collection', () => {
  test('uses a complete file list from a process that crashes on exit', async () => {
    const run = (script) => readFileList(process.execPath, ['-e', script]);
    const print = `require('node:fs').writeSync(1, '[{"file":"a.test.ts"}]\\n');`;
    assert.deepEqual(await run(`${print} process.abort();`), [
      { file: 'a.test.ts' },
    ]);
    await assert.rejects(
      run(`require('node:fs').writeSync(1, '[{"file":'); process.exit(1);`),
      /Command failed/
    );
    await assert.rejects(
      run(`console.error('bad config'); process.exit(1);`),
      /bad config/
    );
  });

  test('counts story exports in Storybook files and calls elsewhere', () => {
    const story = `import type { Meta } from '@storybook/web-components';
export default meta;
export const One: Story = {};
export const Two: Story = {};`;
    assert.equal(countTests(story, 'a.test.ts'), 2);
    const unit = `test('a', () => {});
it.each([1, 2])('b %s', () => {});
test.skip('c', () => {});
describe('d', () => { it('e', () => {}); });
foo.test('not a test');`;
    assert.equal(countTests(unit, 'a.test.js'), 4);
    assert.equal(countTests('# Docs', 'a.mdx'), 0);
  });

  test('reads node test files from scripts', () => {
    assert.deepEqual(
      nodeTestGlobs({
        a: 'node --test gen2/test/*.test.js',
        b: 'node --test x.test.mjs && node y.test.mjs',
        c: 'node scripts/build.js',
      }),
      ['gen2/test/*.test.js', 'x.test.mjs', 'y.test.mjs']
    );
  });

  test('fails when a project loses files or tests', () => {
    const baseline = {
      a: { files: 2, tests: 10 },
      b: { files: 1, tests: 1 },
    };
    const { errors, notes } = compare(baseline, {
      a: { files: 2, tests: 9 },
      c: { files: 1, tests: 1 },
    });
    assert.deepEqual(errors, [
      'a: 9 tests collected, baseline is 10.',
      'b: project no longer collects any tests (baseline 1 files, 1 tests).',
    ]);
    assert.deepEqual(notes, ['c: new project, not in the baseline yet.']);
  });
});

describe('repository config', () => {
  test('Renovate bumps the gen2 Playwright image, not the gen1 one', () => {
    const renovate = JSON.parse(readFileSync('.github/renovate.json', 'utf8'));
    const config = readFileSync('.circleci/continue_config.yml', 'utf8');
    const [manager] = renovate.customManagers;
    // Renovate compiles each match string with the `g` flag.
    const matches = manager.matchStrings.flatMap((pattern) => [
      ...config.matchAll(new RegExp(pattern, 'g')),
    ]);
    const gen2 = config.match(
      /^ {2}playwright-image:\n.*\n\s+default: v([\d.]+)/m
    );
    assert.equal(matches.length, 1);
    assert.equal(matches[0].groups.currentValue, gen2[1]);
  });
});
