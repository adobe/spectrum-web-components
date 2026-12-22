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
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { after, before, describe, it } from 'node:test';

import {
  extractSpecifiers,
  findProblems,
} from '../check-package-specifiers.js';
import { repoRoot } from '../gen2-packages.js';

const root = join(
  repoRoot,
  'node_modules/.cache/check-package-specifiers-test',
  String(process.pid)
);

function write(path, content) {
  mkdirSync(dirname(join(root, path)), { recursive: true });
  writeFileSync(
    join(root, path),
    typeof content === 'string' ? content : JSON.stringify(content)
  );
}

const typed = (source, dist) => ({
  source,
  types: `${dist}.d.ts`,
  import: `${dist}.js`,
});

before(() => {
  write('gen2/packages/core/package.json', {
    name: '@adobe/spectrum-wc-core',
    exports: {
      './element': typed('./element/index.ts', './dist/element/index'),
      './components/*': typed(
        './components/*/index.ts',
        './dist/components/*/index'
      ),
      './components/*.css.js': null,
    },
  });
  write('gen2/packages/core/element/index.ts', 'export {};\n');
  write('gen2/packages/core/components/badge/index.ts', 'export {};\n');
  write('gen2/packages/swc/package.json', {
    name: '@adobe/spectrum-wc',
    exports: {
      './*': typed('./components/*/index.ts', './dist/components/*/index'),
      './*.css': { default: './dist/*.css' },
      './components/*.js': typed('./components/*.ts', './dist/components/*'),
    },
  });
  write('gen2/packages/swc/components/badge/index.ts', 'export {};\n');
  write('gen2/packages/swc/components/badge/badge.stories.ts', 'export {};\n');
  write('gen2/packages/swc/components/badge/stories/host.ts', 'export {};\n');
  write('gen2/packages/swc/components/badge/test/helpers.ts', 'export {};\n');
  write('gen2/packages/swc/stylesheets/swc.css', ':root {}\n');
  write('gen2/packages/swc/stylesheets/_lit-styles/lit.css', ':host {}\n');
  write('gen2/packages/icons/package.json', {
    name: '@adobe/spectrum-wc-icons',
    exports: { './*.js': typed('./src/*.ts', './dist/*') },
  });
  write('gen2/packages/icons/src/swc-icon-star.ts', 'export {};\n');
});

after(() => rmSync(root, { recursive: true, force: true }));

function check(text, allowlist) {
  write('gen2/docs/example.md', text);
  return findProblems({ files: ['gen2/docs/example.md'], root, allowlist });
}

describe('check-package-specifiers', () => {
  it('accepts specifiers that resolve to existing source', () => {
    const { problems, checked } = check(`
import '@adobe/spectrum-wc-core/element';
import { BadgeBase } from '@adobe/spectrum-wc-core/components/badge';
import '@adobe/spectrum-wc/badge';
import '@adobe/spectrum-wc-icons/swc-icon-star.js';
Load \`@adobe/spectrum-wc/swc.css\`.
`);
    assert.deepEqual(problems, []);
    assert.equal(checked, 5);
  });

  it('reports a subpath missing from exports (a missing core export)', () => {
    const { problems } = check(
      "import { X } from '@adobe/spectrum-wc-core/controllers/x-controller/index.js';\n"
    );
    assert.equal(problems.length, 1);
    assert.match(problems[0], /^gen2\/docs\/example\.md:1: /);
    assert.match(problems[0], /is not in the `exports`/);
  });

  it('reports a pattern match whose source file does not exist', () => {
    const { problems } = check("import '@adobe/spectrum-wc/badge/Badge.js';\n");
    assert.equal(problems.length, 1);
    assert.match(problems[0], /doesn't exist/);
  });

  it('reports a CSS subpath with no stylesheet source', () => {
    for (const css of ['missing.css', 'lit.css']) {
      const { problems } = check(`Load \`@adobe/spectrum-wc/${css}\`.\n`);
      assert.equal(problems.length, 1, css);
      assert.match(problems[0], /no stylesheets\/\*\*\//);
    }
  });

  it('reports a nested CSS subpath, because the build flattens stylesheets', () => {
    for (const css of ['stylesheets/swc.css', 'components/badge/swc.css']) {
      const { problems } = check(`Load \`@adobe/spectrum-wc/${css}\`.\n`);
      assert.equal(problems.length, 1, css);
      assert.match(problems[0], /package top level/);
    }
  });

  it('reports a pattern match that resolves to a story or test module', () => {
    for (const file of ['badge.stories', 'stories/host', 'test/helpers']) {
      const { problems } = check(
        `import '@adobe/spectrum-wc/components/badge/${file}.js';\n`
      );
      assert.equal(problems.length, 1, file);
      assert.match(problems[0], /story or test module/);
    }
  });

  it('reports a subpath that exports blocks with null', () => {
    const { problems } = check(
      'See `@adobe/spectrum-wc-core/components/badge/badge.css.js`.\n'
    );
    assert.equal(problems.length, 1);
    assert.match(problems[0], /is blocked/);
  });

  it('checks a bare package name only in an import', () => {
    assert.deepEqual(check('Install @adobe/spectrum-wc-core.\n').problems, []);
    const { problems } = check(
      "import { x } from '@adobe/spectrum-wc-core';\n"
    );
    assert.equal(problems.length, 1);
  });

  it('skips placeholders, prefixes, and paths', () => {
    const { problems, checked } = check(`
\`@adobe/spectrum-wc/<name>\`, \`@adobe/spectrum-wc-core/*\`,
\`@adobe/spectrum-wc/\${path}\`, \`@adobe/spectrum-wc-core/...\`,
\`@adobe/spectrum-wc-core/\`,
node_modules/@adobe/spectrum-wc-core/dist/whatever.js
https://www.npmjs.com/package/@adobe/spectrum-wc-core/v/1.0.0
`);
    assert.deepEqual(problems, []);
    assert.equal(checked, 0);
  });

  it('drops a sentence-ending period', () => {
    assert.deepEqual(
      extractSpecifiers('Import @adobe/spectrum-wc/badge.').map(
        ({ specifier }) => specifier
      ),
      ['@adobe/spectrum-wc/badge']
    );
  });

  it('skips allowlisted specifiers and reports stale allowlist entries', () => {
    const allowlist = [
      {
        file: 'gen2/docs/example.md',
        specifier: '@adobe/spectrum-wc/badge/Badge.js',
        reason: 'test',
      },
      {
        file: 'gen2/docs/example.md',
        specifier: '@adobe/spectrum-wc/gone',
        reason: 'test',
      },
    ];
    const { problems, staleAllowlist } = check(
      "import '@adobe/spectrum-wc/badge/Badge.js';\n",
      allowlist
    );
    assert.deepEqual(problems, []);
    assert.deepEqual(
      staleAllowlist.map(({ specifier }) => specifier),
      ['@adobe/spectrum-wc/gone']
    );
  });
});
