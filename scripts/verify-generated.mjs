#!/usr/bin/env node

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
 * Runs every generator whose output is committed, then fails if a generated
 * file changed. Run it with `yarn verify:generated`; CI runs it on every pull
 * request.
 *
 * When it fails, the regenerated files are already in your working tree:
 * review and commit them. Don't edit generated files by hand; change the
 * source and rerun the generator.
 *
 * Not covered: `yarn generate:ui-icons` and `yarn generate:workflow-icons`
 * need icon sets that are downloaded by hand and aren't in the repository.
 * `.ai/` generated files are checked by `yarn lint:ai`.
 */

import { execFileSync, spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// Each step: what it regenerates, and the command. Commands run in order:
// sources the build reads (tokens, typography, icon base styles, versions)
// come before the build, and the contributor docs navigation comes before the
// Storybook pages generated from it, as in `.husky/pre-commit`.
const GENERATORS = [
  {
    name: 'token stylesheet',
    command: ['yarn', 'workspace', '@adobe/spectrum-wc', 'stylesheet:tokens'],
  },
  {
    name: 'typography stylesheet',
    command: [
      'yarn',
      'workspace',
      '@adobe/spectrum-wc',
      'stylesheet:typography',
    ],
  },
  {
    // The pre-commit hook formats generated CSS the same way.
    name: 'format generated stylesheets',
    command: [
      'yarn',
      'stylelint',
      '--fix',
      'gen2/packages/swc/stylesheets/typography.css',
    ],
  },
  {
    name: 'format generated stylesheets (Prettier)',
    command: [
      'yarn',
      'prettier',
      '--write',
      '--log-level',
      'warn',
      'gen2/packages/swc/stylesheets/typography.css',
    ],
  },
  // The icons build fails with `check:icon-styles` while these are stale.
  { name: 'icon base styles', command: ['yarn', 'generate:icon-styles'] },
  {
    name: 'version files',
    command: ['node', 'scripts/generate-versions.js'],
  },
  {
    name: 'gen2 build (global element stylesheets)',
    command: ['yarn', 'build:gen2'],
  },
  {
    name: 'contributor docs navigation',
    command: [
      'node',
      'CONTRIBUTOR-DOCS/01_contributor-guides/07_authoring-contributor-docs/update-nav.js',
      path.join(ROOT, 'CONTRIBUTOR-DOCS'),
    ],
  },
  {
    name: 'Storybook contributor docs and sort order',
    command: ['node', '.storybook/scripts/generate-contributor-docs.mjs'],
    cwd: 'gen2/packages/swc',
  },
];

// Committed generated output. Keep in sync with `.gitattributes`.
const GENERATED_PATHS = [
  'gen2/packages/swc/stylesheets/global',
  'gen2/packages/swc/stylesheets/tokens.css',
  'gen2/packages/swc/stylesheets/typography.css',
  'gen2/packages/icons/src/stylesheets/icon-base.css',
  'gen2/packages/core/element/version.ts',
  '1st-gen/tools/base/src/version.ts',
  'gen2/packages/swc/.storybook/preview.ts',
  'CONTRIBUTOR-DOCS',
];

function main() {
  for (const { name, command, cwd = '.' } of GENERATORS) {
    console.log(`\n▶ ${name}: ${command.join(' ')}`);
    const [bin, ...args] = command;
    const result = spawnSync(bin, args, {
      cwd: path.join(ROOT, cwd),
      stdio: 'inherit',
    });
    if (result.status !== 0) {
      console.error(`\n✖ Generator failed: ${name}`);
      process.exit(result.status ?? 1);
    }
  }

  const lines = execFileSync(
    'git',
    ['status', '--porcelain', '--', ...GENERATED_PATHS],
    { cwd: ROOT, encoding: 'utf8' }
  )
    .split('\n')
    .filter(Boolean);
  const status = lines.join('\n');
  if (!lines.length) {
    console.log('\n✔ Generated files are up to date.');
    return;
  }
  console.error(
    `\n✖ Generated files are out of date. The regenerated files are now in your working tree:\n\n${status}\n`
  );
  spawnSync('git', ['--no-pager', 'diff', '--stat', '--', ...GENERATED_PATHS], {
    cwd: ROOT,
    stdio: 'inherit',
  });
  console.error(
    '\nCommit them with your change. Generated files must not be edited by hand: change the source and rerun the generator (`yarn verify:generated` runs them all).'
  );
  if (process.env.GITHUB_ACTIONS === 'true') {
    for (const line of lines) {
      // Porcelain lines are `XY <path>`.
      const file = line.slice(3);
      console.error(
        `::error file=${file},title=Generated file out of date::Run \`yarn verify:generated\` and commit the result.`
      );
    }
  }
  process.exit(1);
}

main();
