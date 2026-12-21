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

// lint-staged runs the globs below in parallel and the commands of one glob
// in order. The globs don't overlap, so two tools never edit the same file at
// the same time. JSON, Markdown, and MDX have one glob for that reason: the
// package.json steps, the changeset escape, ESLint, Prettier, and the prose
// lint all touch those files.
const quote = (list) => list.map((file) => JSON.stringify(file)).join(' ');

export default {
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
    const isPackageJson = (file) => /(^|\/)package\.json$/.test(file);
    const isChangeset = (file) =>
      /(^|\/)(1st-gen|gen2)\/\.changeset\/[^/]+\.md$/.test(file);
    const linted = files.filter((file) => !/(^|\/)1st-gen\//.test(file));
    const prose = files.filter((file) => /\.mdx?$/.test(file));
    return [
      ...(files.some(isPackageJson)
        ? [
            'node scripts/generate-versions.js',
            'yarn constraints --fix',
            'yarn install --refresh-lockfile',
            'git add 1st-gen/tools/base/src/version.ts gen2/packages/core/element/version.ts yarn.lock',
          ]
        : []),
      ...(files.some(isChangeset)
        ? ['node 1st-gen/scripts/escape-changelog-tags.js']
        : []),
      ...(linted.length
        ? [
            `eslint --fix --cache --no-error-on-unmatched-pattern --no-warn-ignored ${quote(linted)}`,
          ]
        : []),
      `prettier --cache --no-error-on-unmatched-pattern --ignore-unknown --log-level silent --write ${quote(files)}`,
      ...(prose.length ? [`node scripts/lint-prose.js ${quote(prose)}`] : []),
    ];
  },
  // Read-only, so it can run next to the ESLint and Prettier fixes.
  '1st-gen/{packages,tools}/*/src/**/!(*.css).ts': [
    'yarn workspace @spectrum-web-components/1st-gen lit-analyzer',
  ],
  '!(*.css|*.ts|*.tsx|*.js|*.mjs|*.cjs|*.json|*.md|*.mdx)': [
    'prettier --cache --no-error-on-unmatched-pattern --ignore-unknown --log-level silent --write',
  ],
};
