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

import { createEslintRule, VIRTUAL_PREFIX } from './core/rule-factory.js';
import { getPresetRules, PRESETS, ruleDefinitions } from './rules/index.js';

export { applyFixes, validatePaths, validateTemplate } from './validator.js';
export { walkDocument, walkElements } from './core/walker.js';
export { defineRule, runRule } from './core/rule-factory.js';
export { parseDocument } from './adapters/index.js';
export { buildDescriptors, loadDescriptors } from './descriptors/index.js';
export { getPresetRules, ruleDefinitions } from './rules/index.js';

const NAME = '@adobe/swc-lint';
const VERSION = '0.1.0';

/** Non-JS files the processor turns into lintable virtual files. */
export const TEMPLATE_FILES = [
  '**/*.html',
  '**/*.htm',
  '**/*.css',
  '**/*.md',
  '**/*.mdx',
  '**/package.json',
];

/**
 * ESLint processor for HTML, CSS, Markdown, MDX, and `package.json`. It
 * wraps the file in a one-line virtual JS module; the rules read the
 * original text back and report positions in the original file.
 *
 * @type {import('eslint').Linter.Processor}
 */
const templatesProcessor = {
  meta: { name: `${NAME}/templates`, version: VERSION },
  preprocess(text) {
    return [
      { text: `${VIRTUAL_PREFIX}${JSON.stringify(text)};\n`, filename: '0.js' },
    ];
  },
  postprocess(messages) {
    // Keep only this plugin's reports; other JS rules have nothing to say about the virtual file.
    return messages
      .flat()
      .filter((m) => m.fatal || m.ruleId?.startsWith('swc/'));
  },
  supportsAutofix: true,
};

/** @type {import('eslint').ESLint.Plugin & { configs: Record<string, import('eslint').Linter.Config[]> }} */
const plugin = {
  meta: { name: NAME, version: VERSION },
  rules: Object.fromEntries(
    Object.values(ruleDefinitions).map((rule) => [
      rule.name,
      createEslintRule(rule),
    ])
  ),
  processors: { templates: templatesProcessor },
  configs: {},
};

for (const preset of PRESETS) {
  plugin.configs[preset] = [
    {
      name: `${NAME}/${preset}`,
      plugins: { swc: plugin },
      languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } },
      rules: getPresetRules(preset),
    },
    {
      // ESLint only lints .js, .mjs, and .cjs by default. TS and TSX are linted
      // through the project's typescript-eslint config.
      name: `${NAME}/${preset}/jsx`,
      files: ['**/*.jsx'],
    },
    {
      name: `${NAME}/${preset}/templates`,
      files: TEMPLATE_FILES,
      plugins: { swc: plugin },
      processor: 'swc/templates',
    },
  ];
}

export const rules = plugin.rules;
export const configs = plugin.configs;
export const processors = plugin.processors;
export default plugin;
