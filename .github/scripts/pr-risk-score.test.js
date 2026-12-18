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
import { describe, it } from 'node:test';

import {
  buildDiffContext,
  finalScore,
  parseGitChanges,
  parseModelResult,
  planLabelChanges,
  ruleFloor,
} from './pr-risk-score.js';

const file = (filename, patch = '+x', status = 'modified') => ({
  filename,
  status,
  additions: 1,
  deletions: 0,
  patch,
});

describe('ruleFloor', () => {
  it('returns 0 for ordinary files', () => {
    assert.equal(ruleFloor([file('README.md')]).floor, 0);
  });

  it('floors GitHub workflow and automation changes at 5', () => {
    const result = ruleFloor([
      file('README.md'),
      file('.github/workflows/lint.yml'),
    ]);
    assert.equal(result.floor, 5);
    assert.match(result.reasons.join(' '), /\.github\/workflows\/lint\.yml/);
  });

  it('floors dependency manifests and the lockfile at 3', () => {
    assert.equal(ruleFloor([file('gen2/packages/swc/package.json')]).floor, 3);
    assert.equal(ruleFloor([file('yarn.lock')]).floor, 3);
  });

  it('uses the previous path of renamed files', () => {
    const renamed = {
      ...file('docs/moved.yml', ''),
      status: 'renamed',
      previous_filename: '.github/workflows/old.yml',
    };
    assert.equal(ruleFloor([renamed]).floor, 5);
  });
});

describe('buildDiffContext', () => {
  it('includes every file and patch when within budget', () => {
    const { text, partial } = buildDiffContext(
      [file('a.ts', '+one'), file('b.css', '-two')],
      1000
    );
    assert.equal(partial, false);
    assert.match(text, /a\.ts/);
    assert.match(text, /\+one/);
    assert.match(text, /b\.css/);
  });

  it('keeps the full file inventory but marks the result partial when patches exceed the budget', () => {
    const { text, partial } = buildDiffContext(
      [file('a.ts', '+'.repeat(500)), file('b.ts', '+'.repeat(500))],
      300
    );
    assert.equal(partial, true);
    assert.match(text, /a\.ts/);
    assert.match(text, /b\.ts/);
    assert.ok(text.length < 1200);
  });

  it('marks text files without a patch as partial', () => {
    const tooLarge = { ...file('big.ts'), patch: undefined };
    const { text, partial } = buildDiffContext([tooLarge], 1000);
    assert.equal(partial, true);
    assert.match(text, /big\.ts/);
  });

  it('does not mark binary files without a patch as partial', () => {
    const binary = { ...file('icon.png'), patch: undefined };
    const { text, partial } = buildDiffContext([binary], 1000);
    assert.equal(partial, false);
    assert.match(text, /icon\.png.*binary/);
  });

  it('does not mark files git reports as binary as partial', () => {
    const binary = { ...file('font.bin'), patch: undefined, binary: true };
    const { text, partial } = buildDiffContext([binary], 1000);
    assert.equal(partial, false);
    assert.match(text, /font\.bin.*binary/);
  });
});

describe('parseGitChanges', () => {
  const nameStatus = [
    'A',
    'added.js',
    'D',
    'gone.ts',
    'M',
    'img.png',
    'M',
    'keep.md',
    'R100',
    'old.css',
    'new dir/new.css',
    '',
  ].join('\0');
  const numstat = [
    '1\t0\tadded.js',
    '0\t1\tgone.ts',
    '-\t-\timg.png',
    '1\t1\tkeep.md',
    '0\t0\t',
    'old.css',
    'new dir/new.css',
    '',
  ].join('\0');
  const diff = `diff --git a/added.js b/added.js
new file mode 100644
index 0000000..587be6b
--- /dev/null
+++ b/added.js
@@ -0,0 +1 @@
+x
diff --git a/gone.ts b/gone.ts
deleted file mode 100644
index 7898192..0000000
--- a/gone.ts
+++ /dev/null
@@ -1 +0,0 @@
-a
diff --git a/img.png b/img.png
index bdc955b..8835708 100644
Binary files a/img.png and b/img.png differ
diff --git a/keep.md b/keep.md
index b3c5a95..80e4669 100644
--- a/keep.md
+++ b/keep.md
@@ -1,2 +1,2 @@
 line1
-line2
+line2 changed
diff --git a/old.css b/new dir/new.css
similarity index 100%
rename from old.css
rename to new dir/new.css
`;

  it('maps git output to changed files with statuses, counts, and patches', () => {
    const files = parseGitChanges(nameStatus, numstat, diff);
    assert.deepEqual(
      files.map(({ filename, status, additions, deletions }) => ({
        filename,
        status,
        additions,
        deletions,
      })),
      [
        { filename: 'added.js', status: 'added', additions: 1, deletions: 0 },
        { filename: 'gone.ts', status: 'removed', additions: 0, deletions: 1 },
        { filename: 'img.png', status: 'modified', additions: 0, deletions: 0 },
        { filename: 'keep.md', status: 'modified', additions: 1, deletions: 1 },
        {
          filename: 'new dir/new.css',
          status: 'renamed',
          additions: 0,
          deletions: 0,
        },
      ]
    );
    assert.equal(files[0].patch, '@@ -0,0 +1 @@\n+x');
    assert.match(files[3].patch, /^@@ .*\n line1\n-line2\n\+line2 changed$/);
  });

  it('marks binary files and keeps the previous path of renames', () => {
    const files = parseGitChanges(nameStatus, numstat, diff);
    assert.equal(files[2].binary, true);
    assert.equal(files[2].patch, undefined);
    assert.equal(files[4].previous_filename, 'old.css');
    assert.equal(files[4].patch, '');
  });

  it('throws when the diff does not match the file list', () => {
    assert.throws(() =>
      parseGitChanges(nameStatus, numstat, diff.split('diff --git a/old')[0])
    );
  });
});

describe('parseModelResult', () => {
  const valid = {
    score: 2,
    summary: 'Test-only change.',
    reasons: ['Adds a unit test'],
    affected_areas: ['tests'],
  };

  it('accepts a valid structured result', () => {
    assert.deepEqual(parseModelResult(JSON.stringify(valid)), valid);
  });

  it('rejects out-of-range or non-integer scores', () => {
    assert.throws(() =>
      parseModelResult(JSON.stringify({ ...valid, score: 6 }))
    );
    assert.throws(() =>
      parseModelResult(JSON.stringify({ ...valid, score: 2.5 }))
    );
    assert.throws(() =>
      parseModelResult(JSON.stringify({ ...valid, score: '2' }))
    );
  });

  it('rejects malformed JSON and missing reasons', () => {
    assert.throws(() => parseModelResult('not json'));
    assert.throws(() =>
      parseModelResult(JSON.stringify({ ...valid, reasons: [] }))
    );
  });
});

describe('finalScore', () => {
  it('never lowers a rule floor', () => {
    assert.equal(finalScore({ modelScore: 1, floor: 5, partial: false }), 5);
  });

  it('keeps a higher model score', () => {
    assert.equal(finalScore({ modelScore: 4, floor: 3, partial: false }), 4);
  });

  it('raises partial assessments to at least 3', () => {
    assert.equal(finalScore({ modelScore: 0, floor: 0, partial: true }), 3);
  });
});

describe('planLabelChanges', () => {
  it('replaces other risk labels and keeps unrelated labels', () => {
    assert.deepEqual(
      planLabelChanges(['bug', 'risk:2', 'risk:unavailable'], 'risk:4'),
      { add: ['risk:4'], remove: ['risk:2', 'risk:unavailable'] }
    );
  });

  it('does nothing when the target label is already the only risk label', () => {
    assert.deepEqual(planLabelChanges(['bug', 'risk:4'], 'risk:4'), {
      add: [],
      remove: [],
    });
  });
});
