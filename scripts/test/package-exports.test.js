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

import { generateExports } from '../../gen2/packages/core/tools/entries.js';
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
  write(`${coreDir}/components/badge/index.ts`);
  write(`${coreDir}/components/badge/Badge.base.ts`);
  write(`${coreDir}/controllers/index.ts`);
  write(`${coreDir}/controllers/hover-controller/index.ts`);
  write(`${coreDir}/utils/capitalize.ts`);
  write(`${coreDir}/utils/capitalize.test.ts`);
});

after(() => rmSync(root, { recursive: true, force: true }));

function generate(legacy = {}) {
  return generateExports(join(root, coreDir), legacy);
}

function validPackage(exportsMap = generate()) {
  return {
    name: '@adobe/spectrum-wc-core',
    exports: exportsMap,
    scripts: { ...LIFECYCLE_SCRIPTS },
  };
}

function problemsFor(pkg, expectedExports = generate()) {
  return checkPackage({
    name: '@adobe/spectrum-wc-core',
    dir: coreDir,
    pkg,
    expectedExports,
    root,
  });
}

describe('generateExports', () => {
  it('generates one canonical form per entry, with the source condition first', () => {
    const exportsMap = generate({
      './controllers/hover-controller.js': 'controllers/hover-controller/index',
    });
    assert.deepEqual(Object.keys(exportsMap), [
      './components/badge',
      './components/badge/index.js',
      './controllers',
      './controllers/hover-controller',
      './controllers/hover-controller.js',
      './controllers/hover-controller/index.js',
      './controllers/index.js',
      './utils/capitalize.js',
    ]);
    assert.deepEqual(exportsMap['./components/badge'], {
      source: './components/badge/index.ts',
      types: './dist/components/badge/index.d.ts',
      development: './dist/components/badge/index.dev.js',
      import: './dist/components/badge/index.js',
    });
  });

  it('rejects a legacy alias whose entry no longer exists', () => {
    assert.throws(
      () => generate({ './controllers/gone.js': 'controllers/gone/index' }),
      /not a build entry/
    );
  });
});

describe('checkPackage', () => {
  it('accepts a package that matches the generated exports', () => {
    assert.deepEqual(problemsFor(validPackage()), []);
  });

  it('reports a new core module that is not exported', () => {
    const exportsMap = generate();
    delete exportsMap['./utils/capitalize.js'];
    const [problem] = problemsFor(validPackage(exportsMap));
    assert.match(problem, /out of date/);
    assert.match(problem, /Missing: \.\/utils\/capitalize\.js/);
  });

  it('reports an export that is not built', () => {
    const exportsMap = {
      ...generate(),
      './controllers/focus-group-navigation-controller.js': {
        source: './controllers/hover-controller/index.ts',
        types: './dist/x.d.ts',
        import: './dist/x.js',
      },
    };
    const [problem] = problemsFor(validPackage(exportsMap));
    assert.match(problem, /Not built: \.\/controllers\/focus-group/);
  });

  it('reports a missing or misplaced source condition, and missing source', () => {
    const exportsMap = generate();
    const { source: _source, ...rest } = exportsMap['./components/badge'];
    exportsMap['./components/badge'] = { ...rest, source: _source };
    exportsMap['./utils/capitalize.js'] = {
      ...exportsMap['./utils/capitalize.js'],
      source: './utils/missing.ts',
    };
    const problems = problemsFor(validPackage(exportsMap), exportsMap);
    assert.equal(problems.length, 2);
    assert.match(problems[0], /must list the `source` condition first/);
    assert.match(problems[1], /utils\/missing\.ts, which doesn't exist/);
  });

  it('reports typesVersions, a main without a root export, and missing scripts', () => {
    const pkg = {
      ...validPackage(),
      main: './dist/index.js',
      typesVersions: { '*': {} },
      scripts: {},
    };
    const problems = problemsFor(pkg);
    assert.ok(problems.some((problem) => /typesVersions/.test(problem)));
    assert.ok(problems.some((problem) => /no `"\."` export/.test(problem)));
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
