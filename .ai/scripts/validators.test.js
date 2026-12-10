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
 * Seeded-violation fixtures for the `.ai/` validators. Every fixture is in memory, so the
 * tests never write to disk. Runs as part of `yarn lint:ai`.
 *
 * Usage:
 *   node --test .ai/scripts/validators.test.js
 */

import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { readFacts } from './ai-files.js';
import {
  anchorsOf,
  buildRepoModel,
  checkPath,
  checkSpecifiers,
  checkTree,
  checkYarnCommands,
  githubSlug,
  splitMarkdown,
} from './references.js';
import { dropEnforcedLessons, renderFactBlocks } from './sync.js';
import { checkBudget } from './validate-budget.js';
import { checkClaims, repoFacts } from './validate-claims.js';
import {
  checkEnforcedByRef,
  enforcedByMarkers,
  globCoverage,
} from './validate-frontmatter.js';
import { checkReferences } from './validate-links.js';
import { allowedTags, checkStoriesSource } from './validate-story-tags.js';

/** An in-memory repository with two workspaces. */
function fixtureRepo(extraFiles = []) {
  const manifests = {
    'package.json': JSON.stringify({
      workspaces: ['gen2/packages/*'],
      scripts: { 'lint:styles': 'stylelint', 'lint:ai': 'node' },
    }),
    'gen2/packages/core/package.json': JSON.stringify({
      name: '@adobe/spectrum-wc-core',
      scripts: { build: 'vite build' },
      exports: {
        './utils': './utils/index.js',
        './components/*.js': './components/*.js',
      },
    }),
    'gen2/packages/swc/package.json': JSON.stringify({
      name: '@adobe/spectrum-wc',
      scripts: { analyze: 'cem analyze' },
      exports: { '.': './index.js' },
    }),
  };
  const files = [
    ...Object.keys(manifests),
    'AGENTS.md',
    'gen2/packages/core/utils/index.ts',
    'gen2/packages/core/components/badge.ts',
    'gen2/packages/swc/components/badge/Badge.ts',
    'gen2/packages/swc/components/badge/stories/badge.stories.ts',
    'CONTRIBUTOR-DOCS/guide.md',
    '.cursor/skills',
    ...extraFiles,
  ];
  return buildRepoModel(
    files,
    (rel) => manifests[rel] ?? null,
    (ref) => ref === '.cursor/skills/stories-format/SKILL.md'
  );
}

describe('story tags (story-tags/*)', () => {
  const allowed = allowedTags(readFacts());
  const meta = (tags, subtitle = '`A badge`') =>
    `const meta: Meta = {\n  parameters: { docs: { subtitle: ${subtitle} } },\n  tags: [${tags}],\n};\n`;
  const check = (source, extra = {}) =>
    checkStoriesSource({
      rel: 'x.stories.ts',
      source,
      metaTag: 'migrated',
      allowed,
      ...extra,
    });

  test('passes a well-formed stories file', () => {
    assert.deepEqual(check(meta("'migrated'")), []);
  });
  test('reports an unknown tag', () => {
    assert.match(
      check(meta("'migrated', 'bogus'")).join(),
      /story-tags\/unknown/
    );
  });
  test('reports a missing meta tag', () => {
    assert.match(check(meta("'dev'")).join(), /story-tags\/meta-tag/);
  });
  test('reports controller scopes without the controller tag', () => {
    const errors = check(meta("'migrated'"), { metaTag: 'controller' });
    assert.match(errors.join(), /'controller'/);
  });
  test('reports autodocs when an MDX page exists', () => {
    const source = `${meta("'migrated'")}export const Playground = { tags: ['autodocs', 'dev'] };`;
    assert.equal(check(source).length, 0);
    assert.match(
      check(source, { mdx: 'badge.mdx' }).join(),
      /story-tags\/autodocs-with-mdx/
    );
  });
  test('reports a missing or linked subtitle', () => {
    const missing = "const meta: Meta = { tags: ['migrated'] };";
    assert.match(check(missing).join(), /story-tags\/subtitle/);
    const linked = meta("'migrated'", "'See [Badge](../badge)'");
    assert.match(check(linked).join(), /can't contain links/);
    const elsewhere =
      "const meta: Meta = { tags: ['migrated'] };\nexport const A = { parameters: { docs: { subtitle: 'Not the meta' } } };";
    assert.match(check(elsewhere).join(), /story-tags\/subtitle/);
  });
});

describe('references (refs/*)', () => {
  const repo = fixtureRepo();
  const bins = new Set(['eslint']);

  test('reports a yarn script that no workspace defines', () => {
    assert.equal(checkYarnCommands(repo, 'yarn lint:styles', bins).length, 0);
    assert.equal(checkYarnCommands(repo, 'yarn eslint .', bins).length, 0);
    assert.equal(checkYarnCommands(repo, 'yarn install', bins).length, 0);
    const [problem] = checkYarnCommands(repo, 'run `yarn lint:css`', bins);
    assert.equal(problem.ref, 'yarn lint:css');
  });
  test('checks yarn workspace commands against that workspace', () => {
    const ok = 'yarn workspace @adobe/spectrum-wc analyze';
    assert.equal(checkYarnCommands(repo, ok, bins).length, 0);
    const wrong = 'yarn workspace @adobe/spectrum-wc build';
    assert.match(checkYarnCommands(repo, wrong, bins)[0].message, /build/);
    const missing = 'yarn workspace @adobe/swc test';
    assert.match(
      checkYarnCommands(repo, missing, bins)[0].message,
      /@adobe\/swc/
    );
  });
  test('skips placeholders in yarn commands', () => {
    assert.equal(checkYarnCommands(repo, 'yarn <script>', bins).length, 0);
    assert.equal(
      checkYarnCommands(repo, 'yarn lint:styles <file>', bins).length,
      0
    );
    const [problem] = checkYarnCommands(repo, 'yarn bogus <file>', bins);
    assert.equal(problem.ref, 'yarn bogus');
  });
  test('resolves subpaths through exports targets and reports own unknown packages', () => {
    const repo = buildRepoModel(
      [
        'package.json',
        'gen2/packages/swc/package.json',
        'gen2/packages/swc/components/badge/index.ts',
      ],
      (rel) =>
        ({
          'package.json': JSON.stringify({ workspaces: ['gen2/packages/*'] }),
          'gen2/packages/swc/package.json': JSON.stringify({
            name: '@adobe/spectrum-wc',
            exports: {
              './*': { import: './dist/components/*/index.js' },
              './internal/*': null,
            },
          }),
        })[rel] ?? null
    );
    const refs = (text) => checkSpecifiers(repo, text).map((p) => p.ref);
    assert.deepEqual(refs("import '@adobe/spectrum-wc/badge';"), []);
    assert.deepEqual(refs("import '@adobe/spectrum-wc/missing';"), [
      '@adobe/spectrum-wc/missing',
    ]);
    assert.deepEqual(refs("import '@adobe/spectrum-wc/internal/x';"), [
      '@adobe/spectrum-wc/internal/x',
    ]);
    assert.deepEqual(refs("import '@adobe/swc/badge';"), ['@adobe/swc/badge']);
    assert.deepEqual(refs("import '@adobe/spectrum-tokens/x';"), []);
    assert.deepEqual(
      refs("import '@adobe/spectrum-wc/components/[component]/x.js';"),
      []
    );
  });
  test('reports a renamed package and an unexported subpath', () => {
    assert.equal(
      checkSpecifiers(repo, "import '@adobe/spectrum-wc-core/utils';").length,
      0
    );
    assert.equal(
      checkSpecifiers(repo, '@adobe/spectrum-wc-core/components/badge.js')
        .length,
      0
    );
    assert.equal(
      checkSpecifiers(repo, 'the `@adobe/spectrum-wc-core` package').length,
      0
    );
    assert.match(
      checkSpecifiers(repo, '@spectrum-web-components/core/utils')[0].message,
      /isn't a workspace package/
    );
    assert.match(
      checkSpecifiers(repo, '@adobe/spectrum-wc-core/element/x.ts')[0].message,
      /exports/
    );
  });
  test('reports a missing backticked repository path', () => {
    const file = 'CONTRIBUTOR-DOCS/guide.md';
    assert.equal(
      checkPath(repo, file, 'gen2/packages/core/utils/index.ts'),
      null
    );
    assert.equal(checkPath(repo, file, 'gen2/packages/core/utils/'), null);
    assert.match(
      checkPath(repo, file, 'gen2/packages/core/nope.ts'),
      /doesn't exist/
    );
  });
  test('skips placeholders, globs, URLs, build output, and context-relative paths', () => {
    const file = 'CONTRIBUTOR-DOCS/guide.md';
    for (const code of [
      'gen2/packages/swc/components/<name>/',
      'gen2/**/*.ts',
      'https://example.com/a/b',
      'gen2/packages/swc/dist/custom-elements.json',
      './src/Button.ts',
      'stories/badge.stories.ts',
    ]) {
      assert.equal(checkPath(repo, file, code), null, code);
    }
  });
  test('resolves paths through a tracked symlink and runtime folders', () => {
    const file = 'AGENTS.md';
    assert.equal(
      checkPath(repo, file, '.cursor/skills/stories-format/SKILL.md'),
      null
    );
    assert.match(
      checkPath(repo, file, '.cursor/skills/nope/SKILL.md'),
      /doesn't exist/
    );
  });
  test('computes GitHub heading slugs', () => {
    assert.equal(
      githubSlug('Recommendations: `<swc-badge>`'),
      'recommendations-swc-badge'
    );
    assert.equal(
      githubSlug('Shared Lit CSS fragments (`_lit-styles/`)'),
      'shared-lit-css-fragments-_lit-styles'
    );
    assert.equal(githubSlug('`fixture<T>(template)`'), 'fixturettemplate');
    const anchors = anchorsOf(
      '# A\n## Setup\n## Setup\n```md\n## Hidden\n```\n'
    );
    assert.deepEqual([...anchors], ['a', 'setup', 'setup-1']);
  });
  test('reports broken links and anchors', () => {
    const findings = checkReferences({
      rel: 'CONTRIBUTOR-DOCS/guide.md',
      source:
        '# Guide\n\n## Usage\n\n[ok](#usage) [bad](#nope) [gone](./missing.md) [web](https://x.y/z)\n',
      repo,
    });
    assert.deepEqual(
      findings.map((f) => f.rule),
      ['refs/anchor', 'refs/link']
    );
  });
  test('decodes encoded anchors and reports links that leave the repository', () => {
    const findings = checkReferences({
      rel: 'CONTRIBUTOR-DOCS/guide.md',
      source:
        '# Guide\n\n## Finding the minimum α\n\n[ok](#finding-the-minimum-%CE%B1) [out](../../sibling/x.md)\n',
      repo,
    });
    assert.deepEqual(
      findings.map((f) => f.rule),
      ['refs/link']
    );
  });
  test('checks yarn and specifiers inside fenced blocks, paths only in prose', () => {
    const findings = checkReferences({
      rel: 'CONTRIBUTOR-DOCS/guide.md',
      source:
        '```sh\nyarn lint:css\n```\n\n```ts\nimport x from "@spectrum-web-components/core/utils";\n```\n',
      repo,
    });
    assert.deepEqual(
      findings.map((f) => f.rule),
      ['refs/script', 'refs/specifier']
    );
  });
  test('reports missing entries in AGENTS.md directory trees', () => {
    const source =
      '```text\nswc/\n├── components/\n│   └── badge/\n│       ├── Badge.ts\n│       └── test-utils.ts  # gone\n└── ...\n```\n';
    const [fence] = splitMarkdown(source).fences;
    const problems = checkTree(repo, 'gen2/packages/swc/AGENTS.md', fence);
    assert.deepEqual(
      problems.map((p) => p.ref),
      ['swc/components/badge/test-utils.ts']
    );
  });
});

describe('stale claims (claims/*)', () => {
  const claims = [
    {
      id: 'core-shared-with-1st-gen',
      pattern: 'shared by both 1st-gen and gen2',
      unless: 'first-gen-depends-on-core',
      message: 'independent',
    },
    {
      id: 'count',
      pattern: '\\b(\\d+) component packages\\b',
      count: 'first-gen-component-packages',
      message: 'out of date',
    },
  ];
  const facts = repoFacts(
    ['1st-gen/packages/a/package.json', '1st-gen/packages/b/package.json'],
    () => '{}'
  );

  test('reports a seeded stale claim while the condition is false', () => {
    const findings = checkClaims({
      rel: 'AGENTS.md',
      source: 'Core is shared by both 1st-gen and gen2.',
      claims,
      facts,
    });
    assert.deepEqual(
      findings.map((f) => f.id),
      ['core-shared-with-1st-gen']
    );
  });
  test('allows the claim once gen1 depends on core', () => {
    const depends = repoFacts(
      ['1st-gen/packages/a/package.json'],
      () => '{"dependencies":{"@adobe/spectrum-wc-core":"1"}}'
    );
    const findings = checkClaims({
      rel: 'AGENTS.md',
      source: 'Core is shared by both 1st-gen and gen2.',
      claims,
      facts: depends,
    });
    assert.equal(findings.length, 0);
  });
  test('compares counted claims with the filesystem', () => {
    const check = (source) =>
      checkClaims({ rel: 'AGENTS.md', source, claims, facts }).length;
    assert.equal(check('2 component packages'), 0);
    assert.equal(check('69 component packages'), 1);
  });
});

describe('instruction budget (budget/*)', () => {
  const budget = {
    instructionMaxBytes: 10,
    alwaysOnMaxBytes: 40,
    overages: { 'big.md': 20 },
  };
  const source = (rel, size, paths = ['*.css']) => ({
    rel,
    source: 'x'.repeat(size),
    body: 'x'.repeat(size),
    paths,
  });

  test('reports a rule above the limit', () => {
    const { errors } = checkBudget({
      budget: { ...budget, overages: {} },
      sources: [source('a.md', 11)],
      skills: [],
      agents: '',
    });
    assert.match(errors.join(), /budget\/instruction/);
  });
  test('lets a recorded overage shrink but not grow, and drops it once it fits', () => {
    const run = (size) =>
      checkBudget({
        budget,
        sources: [source('big.md', size)],
        skills: [],
        agents: '',
      }).errors.join();
    assert.equal(run(15), '');
    assert.match(run(21), /may only shrink/);
    assert.match(run(5), /budget\/overage/);
  });
  test('reports the always-on total', () => {
    const { errors } = checkBudget({
      budget: { ...budget, overages: {} },
      sources: [source('lessons.md', 10, ['**'])],
      skills: [{ name: 'skill', description: 'x'.repeat(30) }],
      agents: 'agents',
    });
    assert.match(errors.join(), /budget\/always-on/);
  });
});

describe('enforcedBy lessons', () => {
  const body = [
    '- **Kept**: a judgment call.',
    '- **Checked**: a mechanical rule. <!-- enforcedBy: yarn lint:styles -->',
    '  More detail for the checked rule.',
    '- **Also kept**: another judgment call.',
  ].join('\n');

  test('sync drops enforced list items and their continuation lines', () => {
    assert.equal(
      dropEnforcedLessons(body),
      '- **Kept**: a judgment call.\n- **Also kept**: another judgment call.'
    );
  });
  test('sync drops a continuation paragraph after a blank line', () => {
    const loose = [
      '- **Checked**: a rule. <!-- enforcedBy: yarn lint:styles -->',
      '',
      '  A second paragraph of the checked rule.',
      '',
      'Kept paragraph.',
    ].join('\n');
    assert.equal(dropEnforcedLessons(loose), '\nKept paragraph.');
  });
  test('lint:ai verifies every enforcedBy reference', () => {
    const repo = {
      files: new Set(['scripts/check.js', 'eslint.config.js']),
      scripts: new Set(['lint:styles']),
      read: (rel) =>
        rel === 'eslint.config.js' ? "'swc/no-story-jsdoc': 'error'" : 'rule-a',
    };
    assert.deepEqual(enforcedByMarkers(body)[0].refs, ['yarn lint:styles']);
    for (const ok of [
      'yarn lint:styles',
      'scripts/check.js',
      'scripts/check.js#rule-a',
      'eslint:swc/no-story-jsdoc',
    ]) {
      assert.equal(checkEnforcedByRef(ok, repo), null, ok);
    }
    for (const bad of [
      'yarn lint:css',
      'scripts/missing.js',
      'scripts/check.js#rule-b',
      'eslint:swc/other',
      'stylelint:x',
    ]) {
      assert.notEqual(checkEnforcedByRef(bad, repo), null, bad);
    }
  });
});

describe('glob coverage', () => {
  const sources = [
    {
      rel: '.ai/rules/docs.md',
      body: 'Applies to docs pages, excluding any `migration-guide.mdx`.',
      data: { paths: ['gen2/packages/swc/components/*/*.mdx'] },
    },
  ];
  test('reports a rule whose globs match a file its body excludes', () => {
    const warnings = globCoverage(sources, [
      'gen2/packages/swc/components/badge/badge.mdx',
      'gen2/packages/swc/components/badge/migration-guide.mdx',
    ]);
    assert.match(warnings.join(), /migration-guide\.mdx/);
  });
  test('reports gen2 docs files that no genre rule covers', () => {
    const warnings = globCoverage(sources, [
      'gen2/packages/core/mixins/labelling-mixin.mdx',
    ]);
    assert.match(warnings.join(), /1 gen2 MDX or stories file/);
  });
});

describe('ai:facts blocks', () => {
  test('renders a fact block between its markers', () => {
    const facts = readFacts();
    const { text, errors } = renderFactBlocks(
      'a\n<!-- ai:facts:story-tags:start -->\nSTALE\n<!-- ai:facts:story-tags:end -->\nb',
      facts
    );
    assert.deepEqual(errors, []);
    assert.match(text, /`anatomy`/);
    assert.doesNotMatch(text, /STALE/);
  });
  test('reports damaged markers', () => {
    const { errors } = renderFactBlocks(
      '<!-- ai:facts:story-tags:end -->\n<!-- ai:facts:story-tags:start -->',
      readFacts()
    );
    assert.equal(errors.length, 1);
  });
});
