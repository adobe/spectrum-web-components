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

export default {
  '*.css': [
    'stylelint --fix --cache --allow-empty-input',
    'prettier --cache --no-error-on-unmatched-pattern --ignore-unknown --log-level silent --write',
  ],
  '*.{ts,tsx,js,mjs,cjs}': [
    'eslint --fix --cache --no-error-on-unmatched-pattern',
    'prettier --cache --no-error-on-unmatched-pattern --ignore-unknown --log-level silent --write',
  ],
  '1st-gen/{packages,tools}/*/src/**/!(*.css).ts': [
    'yarn workspace @spectrum-web-components/1st-gen lit-analyzer',
  ],
  'package.json': () => [
    'node scripts/generate-versions.js',
    'yarn constraints --fix',
    'yarn install --refresh-lockfile',
    'git add 1st-gen/tools/base/src/version.ts gen2/packages/core/element/version.ts yarn.lock',
  ],
  '{1st-gen,gen2}/.changeset/*.md': [
    'node 1st-gen/scripts/escape-changelog-tags.js',
  ],
  '*.{md,mdx}': ['node scripts/lint-prose.js'],
  '!(*.css|*.ts|*.tsx)': [
    'prettier --cache --no-error-on-unmatched-pattern --ignore-unknown --log-level silent --write',
  ],
};
