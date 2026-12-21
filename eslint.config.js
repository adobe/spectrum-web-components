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

import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, resolve } from 'path';

import { defineConfig } from 'eslint/config';
import js from '@eslint/js';
import tseslint from '@typescript-eslint/eslint-plugin';
import tsparser from '@typescript-eslint/parser';
import lit from 'eslint-plugin-lit';
import litA11y from 'eslint-plugin-lit-a11y';
import wc from 'eslint-plugin-wc';
import jsdoc from 'eslint-plugin-jsdoc';
import importPlugin from 'eslint-plugin-import';
import simpleImportSort from 'eslint-plugin-simple-import-sort';
import jsonc from 'eslint-plugin-jsonc';
import * as mdx from 'eslint-plugin-mdx';
import notice from 'eslint-plugin-notice';
import storybook from 'eslint-plugin-storybook';
import eslintConfigPrettier from 'eslint-config-prettier';
import jsoncParser from 'jsonc-eslint-parser';
import globals from 'globals';

const __dirname = dirname(fileURLToPath(import.meta.url));
import { swcPlugin } from '@spectrum-web-components/eslint-plugin';

// Published `@adobe/spectrum-wc-core` subpaths (for example `mixins.js` or the
// `components/*.js` wildcard), read from its export map so
// `swc/gen2-package-imports` allows exactly these. Keys that map to `null` are
// blocked, so they are skipped.
const coreExportSubpaths = Object.entries(
  JSON.parse(
    readFileSync(resolve(__dirname, 'gen2/packages/core/package.json'), 'utf8')
  ).exports
)
  .filter(([, target]) => target !== null)
  .map(([key]) => key.replace(/^\.\//, ''));

// ────────────────────────────────────────────────────────────────────────────────
// Package.json key ordering for jsonc/sort-keys
// ────────────────────────────────────────────────────────────────────────────────

const packageJsonKeyOrder = [
  '$schema',
  'name',
  'version',
  'private',
  'description',
  'license',
  'author',
  'maintainers',
  'contributors',
  'homepage',
  'repository',
  'bugs',
  'type',
  'exports',
  'main',
  'module',
  'browser',
  'man',
  'preferGlobal',
  'bin',
  'files',
  'directories',
  'scripts',
  'config',
  'sideEffects',
  'types',
  'typings',
  'workspaces',
  'resolutions',
  'dependencies',
  'bundleDependencies',
  'bundledDependencies',
  'peerDependencies',
  'peerDependenciesMeta',
  'optionalDependencies',
  'devDependencies',
  'keywords',
  'engines',
  'engineStrict',
  'os',
  'cpu',
  'publishConfig',
];

// ────────────────────────────────────────────────────────────────────────────────
// Shared allow-list for lit-a11y/click-events-have-key-events
// These components handle keyboard events internally, so click handlers on them
// don't need separate keyboard event handlers.
// ────────────────────────────────────────────────────────────────────────────────

const clickEventsAllowList = [
  // gen1
  'sp-button',
  'sp-action-button',
  'sp-checkbox',
  'sp-radio',
  'sp-switch',
  'sp-menu-item',
  'sp-clear-button',
  'sp-underlay',
  // gen2
  'swc-button',
  'swc-action-button',
  'swc-close-button',
  'swc-infield-button',
  'swc-ai-button',
  'swc-radio',
  'swc-menu-item',
  'swc-tab',
];

/**
 * Test-library globals not included in the globals package.
 * Sinon is a test spy/stub library; Mocha is referenced as a namespace in some tests.
 */
const testLibGlobals = {
  sinon: 'readonly',
  Mocha: 'readonly',
};

/**
 * Relative imports end in `.js`, the extension of the built output, even
 * when the source file is `.ts` or `.tsx`. Package imports are skipped
 * because their specifiers depend on each package's `exports` map.
 */
const importExtensionsRule = [
  'error',
  'ignorePackages',
  {
    js: 'always',
    ts: 'never',
    tsx: 'never',
  },
];

/** `jsonc/sort-keys` options for package.json files. */
const packageJsonSortKeys = [
  {
    hasProperties: ['type'],
    order: packageJsonKeyOrder,
    pathPattern: '^$',
  },
  {
    hasProperties: ['development', 'default'],
    order: ['development', 'default'],
    pathPattern: '^exports\\[[^\\]]+\\]$',
  },
  {
    order: { type: 'asc' },
    pathPattern: '^(?!exports\\[).*',
  },
];

// ────────────────────────────────────────────────────────────────────────────────
// Dependency boundaries (core, swc, icons)
//
// Flat config replaces a rule's options instead of merging them, so a later
// block that sets `no-restricted-imports` drops the patterns of an earlier
// one. Each block below spreads every pattern that applies to its files.
// ────────────────────────────────────────────────────────────────────────────────

/** gen2 never imports gen1 packages. */
const noGen1Packages = {
  regex: '^@spectrum-web-components/',
  message:
    'gen2 must not import gen1 packages. Shared logic belongs in @adobe/spectrum-wc-core.',
};

/** core is the lowest layer: no swc, no icons. */
const coreUpwardImports = [
  {
    regex: '^@adobe/spectrum-wc(/|$)',
    message:
      'core must not depend on swc. Move the shared code into core, or keep it in swc.',
  },
  {
    regex: '^@adobe/spectrum-wc-icons(/|$)',
    message: 'core must not depend on icons.',
  },
];

/** Global `swc-*.js` registration files from component modules. */
const swcRegistrationImports = [
  {
    regex: '^(?!@adobe/spectrum-wc-icons/).*(^|/)swc-[a-z0-9-]+(\\.js)?$',
    message:
      'Import the class and list it in `static dependencies` instead of importing its registration file.',
  },
  {
    regex: '^@adobe/spectrum-wc-icons/swc-icon-[a-z0-9-]+(\\.js)?$',
    message:
      'Workflow icon element modules register globally. Render the `Icon_*` SVG function inside `<swc-icon>` instead.',
  },
];

/** core has no templates and no styles (`core/directives/` is the exception). */
const coreRenderingImports = [
  {
    name: 'lit',
    importNames: ['html', 'svg', 'css', 'unsafeCSS', 'render'],
    message:
      'core has no rendering or styles. Templates and CSS go in the swc concrete class; shared render helpers go in core/directives/.',
  },
];

/** Production files: stories, tests, and demo hosts are excluded. */
const nonProductionFiles = [
  '**/stories/**',
  '**/test/**',
  '**/*.stories.ts',
  '**/*.test.ts',
  '**/*.spec.ts',
  '**/*.vrt.ts',
  '**/*.usage.ts',
];

const coreRenderingSyntax = [
  {
    selector: "MethodDefinition[static=false][key.name='render']",
    message:
      'core base classes have no render(). Put the template in the swc concrete class.',
  },
  {
    selector: "MethodDefinition[static=true][key.name='styles']",
    message: 'core has no styles. Put `static get styles()` in the swc class.',
  },
  {
    selector: "PropertyDefinition[static=true][key.name='styles']",
    message: 'core has no styles. Put `static get styles()` in the swc class.',
  },
];

const coreRegistrationSyntax = [
  {
    selector:
      "PropertyDefinition[static=true][key.name='tagName']:not([declare=true])",
    message:
      '`static tagName` belongs in the swc concrete class, which owns registration.',
  },
  {
    selector: "MethodDefinition[static=true][key.name='tagName']",
    message:
      '`static tagName` belongs in the swc concrete class, which owns registration.',
  },
  {
    selector: "CallExpression[callee.property.name='define']",
    message:
      'core never registers elements. Call `define()` from the swc `swc-<tag>.ts` file.',
  },
  {
    selector: "CallExpression[callee.name='defineElement']",
    message:
      'core never registers elements. Call `define()` from the swc `swc-<tag>.ts` file.',
  },
];

// ────────────────────────────────────────────────────────────────────────────────
// ESLint Flat Config
// ────────────────────────────────────────────────────────────────────────────────

export default defineConfig([
  // Unused disable directives and inline configs are errors, so stale
  // suppressions can't pile up.
  {
    linterOptions: {
      reportUnusedDisableDirectives: 'error',
      reportUnusedInlineConfigs: 'error',
    },
  },

  // Global ignores
  {
    ignores: [
      '**/node_modules/**',
      '**/dist/**',
      '**/storybook-static/**',
      '**/coverage/**',
      '**/.wireit/**',
      '**/out/**',
      '**/out-tsc/**',
      '**/_site/**',
      '**/.tmp/**',
      '**/playwright-report/**',
      '**/test-results/**',
      // StrykerJS mutation reports and its in-place backup folder.
      'gen2/packages/swc/reports/**',
      '**/.stryker-tmp/**',
      'evals/results/**',
      '**/playwright.config.js',
      '**/*.d.ts',
      '1st-gen/packages/icons/src/icons-*.svg.ts',
      // Build outputs
      '1st-gen/packages/**/!(src)/**/*.js',
      '1st-gen/tools/**/!(src)/**/*.js',
      '1st-gen/projects/**/!(src)/**/*.js',
      '1st-gen/test/*.js',
      '1st-gen/test/plugins/*.js',
      '1st-gen/test/visual/*.js',
      'gen2/packages/**/dist/**',
      // Icons
      '1st-gen/packages/icons/**',
      '1st-gen/packages/iconset/**',
      '1st-gen/packages/icons-ui/**',
      '1st-gen/packages/icons-workflow/**',
      // Generated files
      '**/*.css.ts',
      '**/custom-elements.json',
      '**/tokens.css',
      '**/tokens.json',
      'gen2/packages/swc/stylesheets/global/**',
      // Config and tooling files (Node env; skip lint to avoid needing node globals for many files)
      '**/*.config.js',
      '**/*.config.cjs',
      '**/*.config.mjs',
      '**/*.config.ts',
      '**/plopfile.js',
      '**/.eleventy.js',
      '**/web-dev-server.config.*',
      '**/web-test-runner*.js',
      '**/content/_data/*.js',
      '**/*.hbs',
    ],
  },

  // Base recommended configs
  js.configs.recommended,

  // Prettier config (disables rules that conflict with Prettier)
  eslintConfigPrettier,

  // ────────────────────────────────────────────────────────────────────────────
  // TypeScript and JavaScript files (shared rules only; TS rules in next block)
  // ────────────────────────────────────────────────────────────────────────────
  {
    files: ['**/*.ts', '**/*.tsx', '**/*.js', '**/*.mjs', '**/*.cjs'],
    plugins: {
      '@typescript-eslint': tseslint,
      lit: lit,
      'lit-a11y': litA11y,
      wc: wc,
      jsdoc: jsdoc,
      import: importPlugin,
      'simple-import-sort': simpleImportSort,
      notice: notice,
      swc: swcPlugin,
    },
    languageOptions: {
      parser: tsparser,
      parserOptions: {
        ecmaVersion: 'latest',
        sourceType: 'module',
      },
      globals: globals.browser,
    },
    settings: {
      jsdoc: {
        // CEM event tags name a custom event (e.g. `swc-open`), not a JS
        // namepath. Treat the name as free text and forbid a bracketed type so
        // `jsdoc/valid-types` stops flagging the hyphen as an invalid namepath.
        structuredTags: {
          fires: { name: 'text', type: false },
          event: { name: 'text', type: false },
        },
      },
    },
    rules: {
      // Copyright header (global for all .ts/.js files)
      'notice/notice': [
        'error',
        {
          mustMatch: `Copyright ${new Date().getFullYear()} Adobe. All rights reserved.`,
          templateFile: resolve(__dirname, 'linters/HEADER.js'),
          onNonMatchingHeader: 'replace',
        },
      ],

      // Console and debugger
      'no-console': ['error', { allow: ['warn', 'error'] }],
      'no-debugger': 'error',

      // Curly braces required
      curly: ['error', 'all'],

      // Unused vars (JS only; TS uses @typescript-eslint/no-unused-vars in next block)
      'no-unused-vars': ['error', { argsIgnorePattern: '^_' }],

      // Custom SWC rules
      'swc/prevent-argument-names': [
        'error',
        { disallowed: ['e', 'ev', 'evt', 'err'] },
      ],
      'swc/document-active-element': 'error',
      'swc/no-duplicate-cssprop': 'error',
      'swc/require-disable-description': 'error',

      // Import rules
      'import/prefer-default-export': 'off',
      'import/no-extraneous-dependencies': [
        'error',
        {
          devDependencies: false,
          optionalDependencies: false,
          peerDependencies: false,
        },
      ],

      // Accessibility
      'lit-a11y/click-events-have-key-events': [
        'error',
        { allowList: clickEventsAllowList },
      ],

      // Lit plugin rules (recommended)
      'lit/attribute-value-entities': 'error',
      'lit/binding-positions': 'error',
      'lit/no-duplicate-template-bindings': 'error',
      'lit/no-invalid-escape-sequences': 'error',
      'lit/no-invalid-html': 'error',
      'lit/no-legacy-imports': 'error',
      'lit/no-legacy-template-syntax': 'error',
      'lit/no-private-properties': 'error',
      'lit/no-property-change-update': 'error',
      'lit/lifecycle-super': 'error',
      'lit/no-template-arrow': 'error',
      'lit/no-template-bind': 'error',
      'lit/no-useless-template-literals': 'error',
      'lit/no-value-attribute': 'error',
      'lit/prefer-nothing': 'error',
      'lit/quoted-expressions': ['error', 'never'],

      // Web Components plugin rules (recommended)
      'wc/attach-shadow-constructor': 'error',
      'wc/guard-super-call': 'error',
      'wc/no-closed-shadow-root': 'error',
      'wc/no-constructor-attributes': 'error',
      'wc/no-constructor-params': 'error',
      'wc/no-invalid-element-name': 'error',
      'wc/no-self-class': 'error',
      'wc/no-typos': 'error',
      'wc/require-listener-teardown': 'error',

      // JSDoc plugin rules (minimal set for consistency)
      // Focus on formatting and accuracy, not requiring docs everywhere.
      'jsdoc/check-alignment': 'error', // Consistent asterisk alignment
      'jsdoc/check-param-names': 'error', // Param names match function signature
      'jsdoc/check-tag-names': [
        'error',
        {
          // Custom tags used by Custom Elements Manifest (CEM)
          definedTags: [
            'element', // Custom element tag name
            'slot', // Slot documentation
            'csspart', // CSS part documentation
            'cssprop', // CSS custom property documentation (shorthand)
            'cssproperty', // CSS custom property documentation
            'fires', // Event documentation
            'attr', // Attribute shorthand
            'attribute', // Attribute documentation
            'internal', // Internal member marker
            'status', // Component maturity status (preview, early-access, deprecated)
            'since', // Version when the component was introduced
          ],
        },
      ],
      'jsdoc/check-types': 'error', // Valid type syntax in JSDoc (prefer lowercase primitives)
      'jsdoc/no-undefined-types': 'off', // Disabled: TS handles type checking, JSDoc types are often custom
      'jsdoc/require-param-description': 'error', // Params should have descriptions
      'jsdoc/require-returns-description': 'error', // Returns should have descriptions
      'jsdoc/valid-types': 'off', // Disabled: @fires event names use hyphens which aren't valid namepaths; TS handles type checking
      'jsdoc/lines-before-block': 'error',
      'jsdoc/tag-lines': ['error', 'any', { startLines: 1, endLines: 0 }],

      // Import sorting (declaration and member order)
      'simple-import-sort/imports': [
        'error',
        {
          groups: [
            // Lit and external packages
            [
              '^lit',
              '^@lit',
              '^(?!@adobe/spectrum-wc|@spectrum-web-components)@?\\w',
            ],
            // Internal packages
            ['^@adobe/spectrum-wc', '^@spectrum-web-components'],
            // Side effect imports
            ['^\\u0000'],
            // Relative imports
            ['^\\.'],
            // Style imports
            ['^.+\\.(css|scss|sass|less|styl)$'],
          ],
        },
      ],

      // Import extensions
      'import/extensions': importExtensionsRule,
    },
  },

  // ────────────────────────────────────────────────────────────────────────────
  // Gen2 package import paths. `import/extensions` ignores packages, and the
  // tsconfig `paths` resolve core files that are not exported, so this rule
  // keeps every `@adobe/spectrum-wc*` import on a published `.js` entry point.
  // It covers static, re-export, dynamic, and `import()` type imports, and stays
  // on for stories and tests, which are copied as examples.
  // ────────────────────────────────────────────────────────────────────────────
  {
    files: ['**/*.ts', '**/*.tsx', '**/*.js', '**/*.mjs', '**/*.cjs'],
    rules: {
      'swc/gen2-package-imports': [
        'error',
        { coreExports: coreExportSubpaths },
      ],
    },
  },

  // ────────────────────────────────────────────────────────────────────────────
  // Files that may start with shebang (#!/usr/bin/env node): use swc/notice-
  // after-shebang (not notice/notice) so the header is required directly under
  // the shebang and fix inserts or replaces it there.
  // ────────────────────────────────────────────────────────────────────────────
  {
    files: [
      '.github/scripts/**/*.js',
      'scripts/**/*.js',
      'scripts/*.js',
      '1st-gen/scripts/**/*.js',
      '1st-gen/projects/**/scripts/**/*.js',
      'CONTRIBUTOR-DOCS/**/*.js',
      'gen2/packages/tools/**/*.js',
    ],
    plugins: { swc: swcPlugin },
    rules: {
      'notice/notice': 'off',
      'swc/notice-after-shebang': [
        'error',
        {
          templateFile: 'linters/HEADER.js',
          onNonMatchingHeader: 'replace',
        },
      ],
    },
  },

  // ────────────────────────────────────────────────────────────────────────────
  // Header file: disable notice rule
  // ────────────────────────────────────────────────────────────────────────────
  {
    files: ['linters/HEADER.js'],
    rules: {
      'notice/notice': 'off',
    },
  },

  // ────────────────────────────────────────────────────────────────────────────
  // TypeScript only: enable type-aware rules (not applied to .js/.mjs/.cjs)
  // no-undef off: TypeScript compiler handles undefined checks and DOM/built-in types.
  // ────────────────────────────────────────────────────────────────────────────
  {
    files: ['**/*.ts', '**/*.tsx'],
    rules: {
      'no-undef': 'off',
      'no-redeclare': 'off',
      'no-unused-vars': 'off',
      '@typescript-eslint/no-array-constructor': 'error',
      '@typescript-eslint/no-duplicate-enum-values': 'error',
      '@typescript-eslint/no-empty-object-type': 'error',
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-extra-non-null-assertion': 'error',
      '@typescript-eslint/no-misused-new': 'error',
      '@typescript-eslint/no-namespace': 'error',
      '@typescript-eslint/no-non-null-asserted-optional-chain': 'error',
      '@typescript-eslint/no-require-imports': 'error',
      '@typescript-eslint/no-this-alias': 'error',
      '@typescript-eslint/no-unnecessary-type-constraint': 'error',
      '@typescript-eslint/no-unsafe-declaration-merging': 'error',
      '@typescript-eslint/no-unsafe-function-type': 'error',
      '@typescript-eslint/no-unused-expressions': 'error',
      '@typescript-eslint/no-wrapper-object-types': 'error',
      '@typescript-eslint/prefer-as-const': 'error',
      '@typescript-eslint/prefer-namespace-keyword': 'error',
      '@typescript-eslint/triple-slash-reference': 'error',
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_' },
      ],
    },
  },

  // gen2 core and swc: type-aware rules. Each file is linted with the program
  // that type-checks it in `yarn type-check:gen2` (the first listed project
  // that includes it), so the index-access flags of the source projects apply.
  {
    files: ['gen2/packages/{core,swc}/**/*.{ts,tsx}'],
    ignores: ['gen2/packages/swc/.storybook/**'],
    languageOptions: {
      parserOptions: {
        project: [
          './gen2/packages/core/tsconfig.json',
          './gen2/packages/swc/tsconfig.src.json',
          './gen2/packages/core/tsconfig.test.json',
          './gen2/packages/core/tsconfig.unit.json',
          './gen2/packages/swc/tsconfig.json',
        ],
        tsconfigRootDir: import.meta.dirname,
      },
    },
    // `no-unnecessary-condition` stays off: most of its findings are guards
    // against DOM and global types that are wrong before the element connects
    // (`renderRoot`, `window.__swc`, `document.fonts`).
    rules: {
      '@typescript-eslint/await-thenable': 'error',
      '@typescript-eslint/ban-ts-comment': [
        'error',
        {
          minimumDescriptionLength: 10,
          'ts-check': false,
          'ts-expect-error': 'allow-with-description',
          'ts-ignore': true,
          'ts-nocheck': true,
        },
      ],
      '@typescript-eslint/no-misused-promises': 'error',
      '@typescript-eslint/no-unnecessary-type-assertion': 'error',
      '@typescript-eslint/switch-exhaustiveness-check': [
        'error',
        { considerDefaultExhaustiveForUnions: true },
      ],
    },
  },
  // Source only: Storybook's `expect` matchers are typed as promises, so the
  // rule would flag every assertion in tests and stories.
  {
    files: ['gen2/packages/{core,swc}/**/*.{ts,tsx}'],
    ignores: ['gen2/packages/swc/.storybook/**', ...nonProductionFiles],
    rules: {
      '@typescript-eslint/no-floating-promises': 'error',
    },
  },

  // ────────────────────────────────────────────────────────────────────────────
  // Dependency boundaries. Later blocks narrow the file set and repeat the
  // patterns of earlier ones (see the constants above).
  //
  // gen2 (all files): no gen1 packages and no relative paths into gen1.
  // ────────────────────────────────────────────────────────────────────────────
  {
    files: ['gen2/**/*.{ts,tsx,js,mjs,cjs}'],
    rules: {
      'no-restricted-imports': ['error', { patterns: [noGen1Packages] }],
      'swc/no-restricted-relative-imports': [
        'error',
        {
          zones: [{ from: '1st-gen', message: 'gen2 must not import gen1.' }],
        },
      ],
    },
  },

  // swc (all files): reach core through its package exports.
  {
    files: ['gen2/packages/swc/**/*.{ts,tsx,js,mjs,cjs}'],
    rules: {
      'swc/no-restricted-relative-imports': [
        'error',
        {
          zones: [
            { from: '1st-gen', message: 'gen2 must not import gen1.' },
            {
              from: 'gen2/packages/core',
              // Build-time helpers that aren't published, so the swc ui-icons
              // generator scripts import them by path.
              except: ['gen2/packages/core/tools'],
              message:
                'Import core through `@adobe/spectrum-wc-core/...`. A relative path bypasses the package exports and breaks in consumers.',
            },
          ],
        },
      ],
    },
  },

  // swc component and pattern modules: declare rendered and required child
  // elements in `static dependencies` instead of importing global `swc-*.js`
  // registration files, so `Component.define(registry)` registers the same
  // elements as the component's `swc-*.js` file, and class imports stay free
  // of global registration.
  {
    files: [
      'gen2/packages/swc/components/**/*.ts',
      'gen2/packages/swc/patterns/**/*.ts',
    ],
    ignores: nonProductionFiles,
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [noGen1Packages, ...swcRegistrationImports],
        },
      ],
    },
  },

  // icons source: no swc.
  {
    files: ['gen2/packages/icons/**/*.{ts,js,mjs}'],
    ignores: nonProductionFiles,
    rules: {
      'no-restricted-imports': [
        'error',
        { patterns: [noGen1Packages, coreUpwardImports[0]] },
      ],
      'swc/no-restricted-relative-imports': [
        'error',
        {
          zones: [
            { from: '1st-gen', message: 'gen2 must not import gen1.' },
            {
              from: 'gen2/packages/swc',
              message: 'icons must not depend on swc.',
            },
          ],
        },
      ],
    },
  },

  // core source: no swc, no icons, no rendering, no styles, no registration.
  // `core/directives/` is the one place for shared render helpers.
  {
    files: ['gen2/packages/core/**/*.{ts,js,mjs}'],
    ignores: nonProductionFiles,
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: coreRenderingImports,
          patterns: [noGen1Packages, ...coreUpwardImports],
        },
      ],
      'swc/no-restricted-relative-imports': [
        'error',
        {
          zones: [
            { from: '1st-gen', message: 'gen2 must not import gen1.' },
            {
              from: 'gen2/packages/swc',
              message: 'core must not depend on swc.',
            },
            {
              from: 'gen2/packages/icons',
              message: 'core must not depend on icons.',
            },
          ],
        },
      ],
    },
  },
  // `core/directives/` may import lit's template tags, but keeps every core
  // dependency boundary.
  {
    files: ['gen2/packages/core/directives/**/*.{ts,js,mjs}'],
    ignores: nonProductionFiles,
    rules: {
      'no-restricted-imports': [
        'error',
        { patterns: [noGen1Packages, ...coreUpwardImports] },
      ],
    },
  },
  {
    files: [
      'gen2/packages/core/components/**/*.ts',
      'gen2/packages/core/controllers/**/*.ts',
      'gen2/packages/core/mixins/**/*.ts',
      'gen2/packages/core/element/**/*.ts',
      'gen2/packages/core/utils/**/*.ts',
    ],
    ignores: nonProductionFiles,
    rules: {
      'no-restricted-syntax': [
        'error',
        ...coreRenderingSyntax,
        ...coreRegistrationSyntax,
      ],
    },
  },
  // The registration machinery itself: `SpectrumElement.define()` and
  // `defineElement()` are what the swc `swc-<tag>.ts` files call.
  {
    files: [
      'gen2/packages/core/element/define-element.ts',
      'gen2/packages/core/element/spectrum-element.ts',
    ],
    rules: {
      'no-restricted-syntax': ['error', ...coreRenderingSyntax],
    },
  },
  // Lit only reads a scoped registry from `importNode()` in some versions,
  // so the scoped-registry helper renders a probe template to detect it.
  {
    files: ['gen2/packages/core/element/scoped-registry.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        { patterns: [noGen1Packages, ...coreUpwardImports] },
      ],
    },
  },

  // ────────────────────────────────────────────────────────────────────────────
  // gen2 conventions
  // ────────────────────────────────────────────────────────────────────────────
  {
    files: ['gen2/packages/{core,swc,icons}/**/*.{ts,tsx,js,mjs}'],
    rules: {
      'swc/no-legacy-spectrum-names': 'error',
      // An empty `catch` hides failures. Explain why the error is ignored.
      'no-empty': ['error', { allowEmptyCatch: false }],
      // The lit-a11y rules with no violations in gen2. The block for tests
      // and stories below turns `no-autofocus` and `tabindex-no-positive`
      // back off.
      'lit-a11y/accessible-name': 'error',
      'lit-a11y/anchor-is-valid': 'error',
      'lit-a11y/aria-activedescendant-has-tabindex': 'error',
      'lit-a11y/aria-attr-valid-value': 'error',
      'lit-a11y/aria-attrs': 'error',
      'lit-a11y/aria-role': 'error',
      'lit-a11y/aria-unsupported-elements': 'error',
      'lit-a11y/autocomplete-valid': 'error',
      'lit-a11y/definition-list': 'error',
      'lit-a11y/heading-hidden': 'error',
      'lit-a11y/iframe-title': 'error',
      'lit-a11y/img-redundant-alt': 'error',
      'lit-a11y/mouse-events-have-key-events': 'error',
      'lit-a11y/no-access-key': 'error',
      'lit-a11y/no-autofocus': 'error',
      'lit-a11y/no-distracting-elements': 'error',
      'lit-a11y/obj-alt': 'error',
      'lit-a11y/role-supports-aria-attr': 'error',
      'lit-a11y/scope': 'error',
      'lit-a11y/tabindex-no-positive': 'error',
      'lit-a11y/valid-lang': 'error',
    },
  },
  // These have no violations in gen2 source; stories and tests still have a
  // few deliberate ones (for example images without `alt` in fixtures).
  // `list`, `no-aria-slot`, and `no-redundant-role` stay off: ActionGroup and
  // ResponseStatus use `role` on a slot and on an `<ol>` on purpose.
  {
    files: ['gen2/packages/{core,swc,icons}/**/*.{ts,tsx,js,mjs}'],
    ignores: [...nonProductionFiles, 'gen2/packages/swc/.storybook/**'],
    rules: {
      'lit-a11y/accessible-emoji': 'error',
      'lit-a11y/alt-text': 'error',
      'lit-a11y/no-invalid-change-handler': 'error',
      'lit-a11y/role-has-required-aria-attrs': 'error',
    },
  },
  {
    files: [
      'gen2/packages/core/**/*.ts',
      'gen2/packages/swc/components/**/*.ts',
      'gen2/packages/swc/patterns/**/*.ts',
    ],
    ignores: [
      ...nonProductionFiles,
      // The dev-mode API and the helpers that wrap it.
      'gen2/packages/core/element/**',
      'gen2/packages/core/utils/dev-validation.ts',
    ],
    rules: {
      'swc/no-direct-dev-warning': 'error',
    },
  },
  // Dev-mode warning calls must be dead code in production builds, so the
  // production entries ship no warning messages or codes (`yarn test:packages`
  // checks the built files).
  {
    files: [
      'gen2/packages/core/**/*.ts',
      'gen2/packages/swc/components/**/*.ts',
      'gen2/packages/swc/patterns/**/*.ts',
    ],
    ignores: [
      ...nonProductionFiles,
      'gen2/packages/core/utils/dev-validation.ts',
    ],
    rules: {
      'swc/require-dev-guard': 'error',
    },
  },
  {
    files: [
      'gen2/packages/swc/components/**/*.ts',
      'gen2/packages/swc/patterns/**/*.ts',
    ],
    ignores: nonProductionFiles,
    rules: {
      'swc/require-element-example': 'error',
    },
  },
  // The package tool scripts and the gen1 parity specs compare gen2 with gen1
  // (docs claims, default parity, custom property prefixes, rendered
  // behavior), so they name `sp-*` elements and `--mod-*`/`--spectrum-*`
  // properties on purpose. They don't ship.
  {
    files: [
      'gen2/packages/*/scripts/**/*.{js,mjs}',
      'gen2/packages/swc/test/parity/**/*.ts',
    ],
    rules: {
      'swc/no-legacy-spectrum-names': 'off',
    },
  },

  // ────────────────────────────────────────────────────────────────────────────
  // Node/scripts: globals for .js/.ts that runs in Node (config files are ignored above)
  // ────────────────────────────────────────────────────────────────────────────
  {
    files: [
      'scripts/**/*',
      '**/scripts/**/*.js',
      '**/scripts/**/*.ts',
      '**/scripts/**/*.mjs',
      'linters/**/*.js',
      '.github/**/*.js',
      '1st-gen/test/visual/**/*.js',
      '1st-gen/test/plugins/**/*.js',
      '1st-gen/test/testing-helpers.js',
      '1st-gen/test/benchmark/cli.ts',
      '1st-gen/web-test-runner*.js',
      '1st-gen/storybook/**/*.js',
      'CONTRIBUTOR-DOCS/**/*.js',
      'gen2/packages/tools/**/*.ts',
      'gen2/packages/tools/**/*.js',
      '1st-gen/packages/icons-workflow/bin/**/*.js',
      '1st-gen/packages/icons-ui/bin/**/*.js',
      'evals/**/*.mjs',
    ],
    languageOptions: {
      globals: globals.node,
    },
  },

  // ────────────────────────────────────────────────────────────────────────────
  // Changesets scripts (e.g. changelog generators): Node globals and release-tooling imports
  // ────────────────────────────────────────────────────────────────────────────
  {
    files: ['**/.changeset/*.cjs', '**/.changeset/*.js', '**/.changeset/*.mjs'],
    languageOptions: {
      globals: globals.node,
    },
    rules: {
      'import/no-extraneous-dependencies': [
        'error',
        {
          devDependencies: true,
          optionalDependencies: false,
          peerDependencies: false,
        },
      ],
    },
  },

  // ────────────────────────────────────────────────────────────────────────────
  // Storybook config files: Node globals and tooling imports
  // ────────────────────────────────────────────────────────────────────────────
  {
    files: [
      'gen2/packages/swc/.storybook/**/*.ts',
      'gen2/packages/swc/.storybook/**/*.tsx',
    ],
    languageOptions: {
      globals: globals.node,
    },
    rules: {
      'import/no-extraneous-dependencies': 'off',
      '@typescript-eslint/explicit-function-return-type': 'off',
    },
  },

  // ────────────────────────────────────────────────────────────────────────────
  // Vitest setup files: test tooling that loads dev dependencies and prints
  // the fast-check seed. Not built or published.
  // ────────────────────────────────────────────────────────────────────────────
  {
    files: [
      'gen2/packages/swc/utils/fast-check-*.ts',
      'gen2/packages/swc/utils/vitest-*.ts',
    ],
    rules: {
      'import/no-extraneous-dependencies': 'off',
      'no-console': 'off',
    },
  },

  // ────────────────────────────────────────────────────────────────────────────
  // Test and story files: relaxed rules and Mocha globals for .js
  // ────────────────────────────────────────────────────────────────────────────
  {
    files: [
      '**/*.test.ts',
      '**/*.test.js',
      '**/*.test-vrt.ts',
      '**/*.test-vrt.js',
      '**/*.stories.ts',
      '**/*.spec.ts',
      '**/test/**/*.ts',
      '**/test/**/*.js',
      '**/benchmark/**/*.ts',
      '**/stories/**/*.ts',
      '**/e2e/**/*.ts',
      '**/.storybook/**',
      '**/storybook/**',
    ],
    languageOptions: {
      globals: { ...globals.browser, ...globals.mocha, ...testLibGlobals },
    },
    rules: {
      'swc/document-active-element': 'off',
      'import/no-extraneous-dependencies': 'off',
      'import/extensions': 'off',
      'lit-a11y/no-autofocus': 'off',
      'lit-a11y/tabindex-no-positive': 'off',
      // Chai assertions use expressions like expect(x).to.be.true
      '@typescript-eslint/no-unused-expressions': 'off',
    },
  },

  // ────────────────────────────────────────────────────────────────────────────
  // gen2 Storybook config: require `.js` on relative imports, like component
  // source. The block above turns `import/extensions` off for `.storybook`.
  // ────────────────────────────────────────────────────────────────────────────
  {
    files: [
      'gen2/packages/swc/.storybook/**/*.ts',
      'gen2/packages/swc/.storybook/**/*.tsx',
    ],
    rules: {
      'import/extensions': importExtensionsRule,
    },
  },

  // ────────────────────────────────────────────────────────────────────────────
  // Story files: allow console.log
  // ────────────────────────────────────────────────────────────────────────────
  {
    files: ['**/*.stories.ts'],
    rules: {
      'no-console': 'off',
    },
  },

  // ────────────────────────────────────────────────────────────────────────────
  // Storybook plugin: recommended rules for story files (CSF format, naming, etc.)
  // ────────────────────────────────────────────────────────────────────────────
  ...storybook.configs['flat/recommended'],
  {
    files: ['**/*.stories.ts', '**/*.stories.js'],
    rules: {
      // Errors, not warnings: existing hits are frozen in
      // eslint-suppressions.json and new ones fail.
      'storybook/hierarchy-separator': 'error',
      'storybook/no-redundant-story-name': 'error',
      'storybook/prefer-pascal-case': 'error',
    },
  },
  // gen2 test files are CSF story files using play functions (e.g.,
  // asset.test.ts, or core controller tests in `stories/`). The tools
  // packages and the core `test/unit/` folders (the `core-unit` Vitest
  // project) hold plain Node tests.
  {
    files: ['gen2/packages/**/*.test.ts'],
    ignores: ['gen2/packages/tools/**', 'gen2/packages/**/test/unit/**'],
    plugins: { storybook: storybook },
    rules: {
      'storybook/await-interactions': 'error',
      'storybook/context-in-play-function': 'error',
      'storybook/default-exports': 'error',
      'storybook/hierarchy-separator': 'error',
      'storybook/no-redundant-story-name': 'error',
      'storybook/prefer-pascal-case': 'error',
      'storybook/story-exports': 'error',
      'storybook/use-storybook-expect': 'error',
      'storybook/use-storybook-testing-library': 'error',
      // Tests that pass without testing anything.
      'swc/play-requires-assertion': 'error',
      'swc/no-early-return-in-play': 'error',
      'swc/no-conditional-expect-in-play': 'error',
    },
  },
  {
    files: ['**/*.stories.ts', '**/*.stories.js', 'gen2/packages/**/*.test.ts'],
    ignores: ['gen2/packages/tools/**', 'gen2/packages/**/test/unit/**'],
    rules: {
      // Project imports from @storybook/web-components intentionally
      'storybook/no-renderer-packages': 'off',
    },
  },

  // ────────────────────────────────────────────────────────────────────────────
  // gen2 stories and tests
  // ────────────────────────────────────────────────────────────────────────────
  {
    files: ['gen2/packages/**/*.stories.ts'],
    rules: {
      'swc/no-story-jsdoc': 'error',
    },
  },
  {
    files: [
      'gen2/packages/**/*.stories.ts',
      'gen2/packages/**/*.test.ts',
      'gen2/packages/**/*.vrt.ts',
    ],
    ignores: ['gen2/packages/tools/**'],
    rules: {
      'swc/test-tag-requires-reason': 'error',
    },
  },
  {
    files: [
      'gen2/packages/**/*.stories.ts',
      'gen2/packages/**/*.test.ts',
      'gen2/packages/**/stories/**/*.ts',
    ],
    ignores: ['gen2/packages/tools/**', '**/test/vrt/**'],
    rules: {
      'swc/chromatic-only-in-vrt': 'error',
    },
  },
  {
    files: [
      'gen2/**/*.stories.ts',
      'gen2/**/*.test.ts',
      'gen2/**/*.spec.ts',
      'gen2/**/*.vrt.ts',
      'gen2/**/stories/**/*.ts',
      'gen2/**/test/**/*.ts',
    ],
    ignores: ['gen2/packages/tools/**'],
    rules: {
      'swc/no-external-resources': 'error',
      'swc/no-test-sleep': 'error',
    },
  },
  // Playwright specs use the shared `test`, which runs the story checks
  // (undeclared dev warnings, dev-mode invariants) after each test.
  {
    files: ['gen2/**/*.spec.ts'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector:
            "ImportDeclaration[source.value='@playwright/test'] > ImportSpecifier[imported.name=/^(test|expect)$/]",
          message:
            "Import `test` and `expect` from '@swc-test-helpers/playwright', which fails a test on undeclared dev warnings and broken dev-mode invariants.",
        },
      ],
    },
  },

  // ────────────────────────────────────────────────────────────────────────────
  // React wrappers: generated files — relax rules that don't apply
  // ────────────────────────────────────────────────────────────────────────────
  {
    files: ['**/react/**/*.ts'],
    rules: {
      '@typescript-eslint/no-explicit-any': 'off',
      // Generated wrappers import react/next as peer deps of the consumer project
      'import/no-extraneous-dependencies': 'off',
    },
  },

  // ────────────────────────────────────────────────────────────────────────────
  // Scripts: allow console.log and devDependencies imports
  // ────────────────────────────────────────────────────────────────────────────
  {
    files: [
      '**/scripts/**/*.js',
      '**/scripts/**/*.ts',
      '**/scripts/**/*.mjs',
      'scripts/**/*',
      'evals/**/*.mjs',
    ],
    rules: {
      'no-console': 'off',
      'import/no-extraneous-dependencies': 'off',
    },
  },

  // ────────────────────────────────────────────────────────────────────────────
  // 1st-gen project and tool files: allow devDependencies imports
  // ────────────────────────────────────────────────────────────────────────────
  {
    files: [
      '1st-gen/projects/**/*.js',
      '1st-gen/projects/**/*.ts',
      '1st-gen/tools/**/*.js',
      '1st-gen/tools/**/*.ts',
      '1st-gen/rollup.checksize.js',
    ],
    rules: {
      'import/no-extraneous-dependencies': 'off',
      'jsdoc/valid-types': 'off',
    },
  },

  // ────────────────────────────────────────────────────────────────────────────
  // JSON files
  // ────────────────────────────────────────────────────────────────────────────
  {
    files: ['**/*.json'],
    ignores: ['**/package.json'],
    plugins: {
      jsonc: jsonc,
    },
    languageOptions: {
      parser: jsoncParser,
    },
    rules: {
      ...jsonc.configs['recommended-with-jsonc'].rules,
      'jsonc/sort-keys': 'error',
      'notice/notice': 'off',
    },
  },

  // ────────────────────────────────────────────────────────────────────────────
  // package.json files: custom key ordering
  // ────────────────────────────────────────────────────────────────────────────
  {
    files: ['**/package.json'],
    plugins: {
      jsonc: jsonc,
    },
    languageOptions: {
      parser: jsoncParser,
    },
    rules: {
      ...jsonc.configs['recommended-with-jsonc'].rules,
      'jsonc/sort-keys': ['error', ...packageJsonSortKeys],
      'notice/notice': 'off',
    },
  },

  // ────────────────────────────────────────────────────────────────────────────
  // gen1 keeps the severities it had before the gen2 rules became errors.
  // ────────────────────────────────────────────────────────────────────────────
  {
    files: ['1st-gen/**'],
    linterOptions: {
      reportUnusedDisableDirectives: 'warn',
      reportUnusedInlineConfigs: 'off',
    },
  },
  {
    files: ['1st-gen/**/*.{ts,tsx,js,mjs,cjs}'],
    rules: {
      '@typescript-eslint/no-explicit-any': 'warn',
      'jsdoc/check-types': 'warn',
      'jsdoc/require-param-description': 'warn',
      'jsdoc/require-returns-description': 'warn',
      'lit/lifecycle-super': 'off',
      'lit/no-template-arrow': 'warn',
      'lit/no-template-bind': 'warn',
      'lit/prefer-nothing': 'warn',
      'swc/no-duplicate-cssprop': 'warn',
      'swc/require-disable-description': 'off',
    },
  },
  {
    files: ['1st-gen/**/*.stories.ts', '1st-gen/**/*.stories.js'],
    rules: {
      'storybook/hierarchy-separator': 'warn',
      'storybook/no-redundant-story-name': 'warn',
      'storybook/prefer-pascal-case': 'warn',
    },
  },
  {
    files: ['1st-gen/**/*.json'],
    rules: {
      'jsonc/sort-keys': 'warn',
    },
  },
  {
    files: ['1st-gen/**/package.json'],
    rules: {
      'jsonc/sort-keys': ['warn', ...packageJsonSortKeys],
    },
  },

  // ────────────────────────────────────────────────────────────────────────────
  // Markdown and MDX files
  // ────────────────────────────────────────────────────────────────────────────
  // Note: Code block linting is disabled because documentation often contains
  // partial code snippets that won't parse as complete files (e.g., method
  // implementations without class wrappers). MDX file structure is still linted.
  {
    ...mdx.flat,
    // Disable code block linting - docs contain partial code snippets
    processor: mdx.createRemarkProcessor({
      lintCodeBlocks: false,
    }),
    rules: {
      // MDX imports are used in the template, not JS - disable unused vars
      'no-unused-vars': 'off',
      // Markdown content may have special whitespace characters
      'no-irregular-whitespace': 'off',
    },
  },
]);
