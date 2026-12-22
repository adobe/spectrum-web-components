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
import { execFileSync } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join } from 'node:path';
import { after, before, describe, it } from 'node:test';

import { repoRoot } from '../gen2-packages.js';
import { checkPackage, LIFECYCLE_SCRIPTS } from '../package-exports.js';

const root = join(
  repoRoot,
  'node_modules/.cache/package-exports-test',
  String(process.pid)
);
const coreDir = 'gen2/packages/core';

function write(path, content = 'export {};\n') {
  mkdirSync(dirname(join(root, path)), { recursive: true });
  writeFileSync(join(root, path), content);
}

before(() => {
  write(`${coreDir}/components/badge/Badge.base.ts`);
  write(`${coreDir}/utils.ts`);
});

after(() => rmSync(root, { recursive: true, force: true }));

function coreExports() {
  return {
    './components/*.js': {
      source: './components/*.ts',
      types: './dist/components/*.d.ts',
      development: './dist/components/*.dev.js',
      import: './dist/components/*.js',
    },
    './utils.js': {
      source: './utils.ts',
      types: './dist/utils.d.ts',
      development: './dist/utils.dev.js',
      import: './dist/utils.js',
    },
  };
}

function problemsFor(exportsMap, scripts = { ...LIFECYCLE_SCRIPTS }) {
  return checkPackage({
    name: '@adobe/spectrum-wc-core',
    dir: coreDir,
    pkg: { name: '@adobe/spectrum-wc-core', exports: exportsMap, scripts },
    root,
  });
}

describe('checkPackage', () => {
  it('accepts exports with source first and a development build', () => {
    assert.deepEqual(problemsFor(coreExports()), []);
  });

  it('reports a missing or misplaced source condition, and missing source', () => {
    const exportsMap = coreExports();
    const { source, ...rest } = exportsMap['./components/*.js'];
    exportsMap['./components/*.js'] = { ...rest, source };
    exportsMap['./utils.js'].source = './utils/missing.ts';
    const problems = problemsFor(exportsMap);
    assert.equal(problems.length, 2);
    assert.match(problems[0], /must list the `source` condition first/);
    assert.match(problems[1], /utils\/missing\.ts, which doesn't exist/);
  });

  it('reports a core export without its development build', () => {
    const exportsMap = coreExports();
    delete exportsMap['./utils.js'].development;
    const { development, import: target } = exportsMap['./components/*.js'];
    exportsMap['./components/*.js'] = {
      source: './components/*.ts',
      types: './dist/components/*.d.ts',
      import: target,
      development,
    };
    const problems = problemsFor(exportsMap);
    assert.equal(problems.length, 2);
    assert.match(problems[0], /components\/\*\.js.*before `import`/);
    assert.match(problems[1], /"development": "\.\/dist\/utils\.dev\.js"/);
  });

  it('accepts a development build listed before `default`', () => {
    const { import: target, ...rest } = coreExports()['./components/*.js'];
    assert.deepEqual(
      problemsFor({ './components/*.js': { ...rest, default: target } }),
      []
    );
    assert.match(
      problemsFor({
        './components/*.js': {
          ...rest,
          development: undefined,
          default: target,
        },
      })[0],
      /before `default`/
    );
  });

  it('reports missing lifecycle scripts', () => {
    const problems = problemsFor(coreExports(), {});
    assert.ok(problems.some((problem) => /scripts\.prepack/.test(problem)));
  });
});

describe('prepack and postpack', () => {
  const script = join(repoRoot, 'scripts/package-exports.js');
  const packageDir = join(root, 'pack');
  const original = `${JSON.stringify(
    {
      name: 'fixture',
      exports: { '.': { source: './index.ts', import: './dist/index.js' } },
    },
    null,
    2
  )}\n`;

  const runScript = (command, env = {}, stdio = undefined) =>
    execFileSync(process.execPath, [script, command], {
      cwd: packageDir,
      env: { ...process.env, npm_command: '', ...env },
      stdio,
    });
  const read = () => readFileSync(join(packageDir, 'package.json'), 'utf-8');

  it('strips the source condition for packing, then restores package.json', () => {
    write('pack/package.json', original);
    runScript('prepack');
    assert.deepEqual(JSON.parse(read()).exports, {
      '.': { import: './dist/index.js' },
    });
    runScript('postpack');
    assert.equal(read(), original);
  });

  it('keeps the stripped manifest during npm publish until postpublish', () => {
    write('pack/package.json', original);
    runScript('prepack', { npm_command: 'publish' });
    runScript('postpack', { npm_command: 'publish' });
    assert.doesNotMatch(read(), /"source"/);
    runScript('postpublish', { npm_command: 'publish' });
    assert.equal(read(), original);
  });

  it('keeps edits made after a failed publish when packing again', () => {
    write('pack/package.json', original);
    // The publish fails after prepack, so postpack and postpublish never run.
    runScript('prepack', { npm_command: 'publish' });
    const edited = { ...JSON.parse(read()), version: '2.0.0' };
    write('pack/package.json', `${JSON.stringify(edited, null, 2)}\n`);
    runScript('prepack', { npm_command: 'publish' });
    assert.equal(JSON.parse(read()).version, '2.0.0');
    assert.doesNotMatch(read(), /"source"/);
    runScript('postpublish', { npm_command: 'publish' });
    assert.deepEqual(JSON.parse(read()), {
      ...JSON.parse(original),
      version: '2.0.0',
    });
    assert.ok(!existsSync(join(packageDir, 'package.json.backup')));
  });

  it('rejects a stale backup when exports changed since', () => {
    write('pack/package.json', original);
    runScript('prepack', { npm_command: 'publish' });
    const edited = {
      ...JSON.parse(read()),
      exports: { '.': { import: './dist/other.js' } },
    };
    write('pack/package.json', `${JSON.stringify(edited, null, 2)}\n`);
    assert.throws(() =>
      runScript('prepack', { npm_command: 'publish' }, 'pipe')
    );
    assert.deepEqual(JSON.parse(read()), edited);
    assert.ok(existsSync(join(packageDir, 'package.json.backup')));
  });
});
