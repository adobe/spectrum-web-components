/**
 * Copyright 2025 Adobe. All rights reserved.
 * This file is licensed to you under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License. You may obtain a copy
 * of the License at http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software distributed under
 * the License is distributed on an "AS IS" BASIS, WITHOUT WARRANTIES OR REPRESENTATIONS
 * OF ANY KIND, either express or implied. See the License for the specific language
 * governing permissions and limitations under the License.
 */

// The pre-commit hook runs lint-staged with `--concurrent false`, so these
// globs run one after another in this order and never edit the same file at
// the same time.
export default {
  'package.json': () => [
    'node scripts/generate-versions.js',
    'yarn constraints --fix',
    'yarn install --refresh-lockfile',
    'git add 1st-gen/tools/base/src/version.ts gen2/packages/core/element/version.ts yarn.lock',
  ],
  '*.css': [
    'stylelint --fix --cache --allow-empty-input',
    'prettier --cache --no-error-on-unmatched-pattern --ignore-unknown --log-level silent --write',
  ],
  '*.{ts,tsx,js,mjs,cjs}': [
    'eslint --fix --cache --no-error-on-unmatched-pattern --no-warn-ignored',
    'prettier --cache --no-error-on-unmatched-pattern --ignore-unknown --log-level silent --write',
  ],
  // Outside gen1, JSON, Markdown, and MDX also get ESLint, like the CI lint
  // gate (`yarn verify:changed`), so a JSON key-order or MDX problem is fixed
  // or reported at commit time.
  '*.{json,md,mdx}': (files) => {
    const quote = (list) => list.map((file) => JSON.stringify(file)).join(' ');
    const linted = files.filter((file) => !/(^|\/)1st-gen\//.test(file));
    return [
      ...(linted.length
        ? [
            `eslint --fix --cache --no-error-on-unmatched-pattern --no-warn-ignored ${quote(linted)}`,
          ]
        : []),
      `prettier --cache --no-error-on-unmatched-pattern --ignore-unknown --log-level silent --write ${quote(files)}`,
    ];
  },
  // A template can break when another element's API changes, so this checks
  // all of gen2, not only the staged files.
  'gen2/packages/{core,swc}/**/*.ts': () => 'node scripts/lint-lit.js',
  '1st-gen/{packages,tools}/*/src/**/!(*.css).ts': [
    'yarn workspace @spectrum-web-components/1st-gen lit-analyzer',
  ],
  '{1st-gen,gen2}/.changeset/*.md': [
    'node 1st-gen/scripts/escape-changelog-tags.js',
  ],
  '*.{md,mdx}': ['node scripts/lint-prose.js'],
  '!(*.css|*.ts|*.tsx|*.js|*.mjs|*.cjs|*.json|*.md|*.mdx)': [
    'prettier --cache --no-error-on-unmatched-pattern --ignore-unknown --log-level silent --write',
  ],
};
