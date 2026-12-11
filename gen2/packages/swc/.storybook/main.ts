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
import { readCsf } from '@storybook/core/csf-tools';
import type { Indexer } from '@storybook/types';
import type { StorybookConfig } from '@storybook/web-components-vite';
import { mkdirSync } from 'fs';
import { dirname, resolve } from 'path';
import remarkGfm from 'remark-gfm';
import { fileURLToPath } from 'url';
import { mergeConfig, type PluginOption } from 'vite';

const __dirname = dirname(fileURLToPath(import.meta.url));

// Ensure the coverage directory exists so Storybook always serves /coverage.
// The directory will be empty until `vitest --coverage` populates it.
mkdirSync(resolve(__dirname, '../coverage'), { recursive: true });

// Modes:
// - dev: full local Storybook, including docs and test stories
// - build: production Storybook build, excluding internal and test stories
// - ci-a11y: minimal Storybook used by CI accessibility checks
// - vrt: Chromatic-only build containing *just* .vrt.ts stories, so the
//   Chromatic catalog never lists the non-VRT stories it skips snapshotting.
type StorybookMode = 'dev' | 'build' | 'ci-a11y' | 'vrt';

const storybookMode: StorybookMode =
  process.env.SWC_STORYBOOK_MODE === 'ci-a11y'
    ? 'ci-a11y'
    : process.env.SWC_STORYBOOK_MODE === 'vrt'
      ? 'vrt'
      : process.env.NODE_ENV === 'production'
        ? 'build'
        : 'dev';

// Custom indexer to allow .test.ts files to be treated as story files.
const testStoryIndexer: Indexer = {
  test: /\.test\.ts$/,
  createIndex: async (fileName, options) => {
    const csfFile = await readCsf(fileName, options);
    return csfFile.parse().indexInputs;
  },
};

// Storybook derives each story's display name from its export name using
// Title Case (e.g. ForcedColors -> "Forced Colors"), which doesn't match
// this project's sentence-case convention. Rather than hand-adding a
// `storyName` override to every multi-word export across every .vrt.ts
// file, lowercase every word but the first (and any all-caps acronym) once
// here, at index time.
const sentenceCase = (name: string) => {
  const [first, ...rest] = name.split(' ');
  return [
    first,
    ...rest.map((word) => (/^[A-Z]+$/.test(word) ? word : word.toLowerCase())),
  ].join(' ');
};

// Custom indexer to allow .vrt.ts files to be treated as story files.
const vrtStoryIndexer: Indexer = {
  test: /\.vrt\.ts$/,
  createIndex: async (fileName, options) => {
    const csfFile = await readCsf(fileName, options);
    const { indexInputs } = csfFile.parse();
    return indexInputs.map((input) =>
      input.type === 'story' && input.name
        ? { ...input, name: sentenceCase(input.name) }
        : input
    );
  },
};

const COMPONENT_STORIES = {
  directory: '../components',
  titlePrefix: 'Components',
};

const PATTERN_STORIES = {
  directory: '../patterns',
  titlePrefix: 'Patterns',
};

const CORE_STORIES = {
  directory: '../../core',
  titlePrefix: 'Core',
};

const ICONS_STORIES = {
  directory: '../../icons',
  titlePrefix: 'Icons',
};

const STYLESHEET_STORIES = {
  directory: '../stylesheets',
  titlePrefix: 'Stylesheets',
};

const GUIDES = [
  {
    directory: 'learn-about-swc',
    // Keep learn-about docs minimal in production.
    files: '*.mdx',
    titlePrefix: 'Learn about SWC',
  },
  {
    directory: 'guides',
    files: '**/!(*documentation).mdx',
    titlePrefix: 'Guides',
  },
  { directory: 'resources', files: '**/*.mdx', titlePrefix: 'Resources' },
];

const CORE_AND_CONTRIBUTOR_DOCS = [
  { ...CORE_STORIES, files: '**/*.mdx' },
  { ...CORE_STORIES, files: '**/stories/*.stories.ts' },
  {
    directory: 'contributor-docs',
    files: '**/*.mdx',
    titlePrefix: 'Contributor docs',
  },
];

const TEST_FIXTURES = [
  { ...COMPONENT_STORIES, files: '**/*.test.ts' },
  { ...PATTERN_STORIES, files: '**/*.test.ts' },
  { ...CORE_STORIES, files: '**/*.test.ts' },
  { ...ICONS_STORIES, files: '**/*.test.ts' },
  { ...STYLESHEET_STORIES, files: '**/*.test.ts' },
];

const VRT_STORIES = [
  { ...COMPONENT_STORIES, files: '**/*.vrt.ts' },
  { ...PATTERN_STORIES, files: '**/*.vrt.ts' },
  { ...ICONS_STORIES, files: '**/*.vrt.ts' },
];

// What each mode builds, spelled out per-mode rather than composed from
// flags, so "what does build actually include?" is answered by reading one
// array instead of tracing conditionals scattered through the file.
const STORIES_BY_MODE: Record<StorybookMode, StorybookConfig['stories']> = {
  // Full local Storybook: every story and doc, plus dev-only test fixtures.
  dev: [
    { ...COMPONENT_STORIES, files: '**/*.stories.ts' },
    { ...PATTERN_STORIES, files: '**/*.stories.ts' },
    { ...PATTERN_STORIES, files: '**/*.mdx' },
    { ...COMPONENT_STORIES, files: '**/*.mdx' },
    { ...ICONS_STORIES, files: '**/*.stories.ts' },
    { ...ICONS_STORIES, files: '**/*.mdx' },
    ...CORE_AND_CONTRIBUTOR_DOCS,
    ...GUIDES,
    ...TEST_FIXTURES,
    ...VRT_STORIES,
  ],
  // Production build: same as dev, minus internal-only stories/docs, core
  // controllers, contributor docs (both can pull in 1st-gen-linked
  // dependencies production doesn't need), and .test.ts fixtures.
  build: [
    { ...COMPONENT_STORIES, files: '**/!(*.internal).stories.ts' },
    { ...PATTERN_STORIES, files: '**/!(*.internal).stories.ts' },
    { ...PATTERN_STORIES, files: '**/!(*.internal).mdx' },
    { ...COMPONENT_STORIES, files: '**/!(*.internal).mdx' },
    { ...ICONS_STORIES, files: '**/!(*.internal).stories.ts' },
    { ...ICONS_STORIES, files: '**/!(*.internal).mdx' },
    ...GUIDES,
  ],
  // CI accessibility checks: component, pattern, and icon stories.
  // addon-docs stays enabled (see `addons` below) so pattern .mdx still
  // parses, but component docs, core, contributor docs, and guide docs
  // are all skipped — they're not needed for axe checks.
  'ci-a11y': [
    { ...COMPONENT_STORIES, files: '**/*.stories.ts' },
    { ...PATTERN_STORIES, files: '**/*.stories.ts' },
    { ...PATTERN_STORIES, files: '**/*.mdx' },
    { ...ICONS_STORIES, files: '**/*.stories.ts' },
  ],
  // Chromatic-only: just the hand-picked VRT stories.
  vrt: VRT_STORIES,
};

const stories = STORIES_BY_MODE[storybookMode];

/**
 * ci-a11y mode needs docs (for MDX parsing); addon-a11y is excluded because
 * the test-runner handles axe analysis directly. Everything else (designs,
 * vitest, chromatic, screen-reader) is unnecessary overhead.
 */
const addons: StorybookConfig['addons'] = [
  {
    name: '@storybook/addon-docs',
    options: {
      transcludeMarkdown: true,
      mdxPluginOptions: {
        mdxCompileOptions: {
          remarkPlugins: [remarkGfm],
        },
      },
    },
  },
  '@github-ui/storybook-addon-performance-panel/universal',
];

if (storybookMode !== 'ci-a11y') {
  addons.push(
    '@storybook/addon-a11y',
    '@storybook/addon-designs',
    '@storybook/addon-vitest',
    '@chromatic-com/storybook'
  );
}

const config: StorybookConfig = {
  stories,
  docs: {
    defaultName: 'Docs',
  },
  framework: '@storybook/web-components-vite',
  core: {
    disableTelemetry: true,
  },
  build: {
    test: {
      // Chromatic's addon sets SB_TESTBUILD=true which disables addon-docs,
      // breaking our custom DocumentTemplate.mdx. Keep docs enabled but
      // disable addons that are not needed for visual regression testing.
      // See: https://github.com/storybookjs/storybook/issues/31699
      disabledAddons: [],
    },
  },
  staticDirs: [
    '../public',
    { from: '../coverage', to: '/coverage' },
    {
      from: '../../../../CONTRIBUTOR-DOCS/03_project-planning/05_strategies',
      to: '/card-view-strategy',
    },
    {
      from: '../components/card-view/docs/assets',
      to: '/gen2/packages/swc/components/card-view/docs/assets',
    },
  ],
  addons,
  experimental_indexers: [testStoryIndexer, vrtStoryIndexer],
  // Cross-link to the 1st-gen Storybook. Omitted from the minimal ci-a11y test
  // build. Defaults to production; CI overrides this to the matching PR-preview
  // URL when building a per-PR preview.
  refs:
    storybookMode === 'ci-a11y'
      ? {}
      : {
          '1st-gen': {
            title: 'SWC Gen1',
            url:
              process.env.SWC_GEN1_STORYBOOK_URL ||
              'https://opensource.adobe.com/spectrum-web-components/storybook/',
            expanded: false,
          },
        },
  viteFinal: async (config, { configType }) => {
    // Strip library-only plugins inherited from vite.config.ts. Storybook never
    // needs emitted `.d.ts` declarations or flattened `dist/*.css` assets, and
    // in production builds (`storybook build`) removing `vite-global-elements-css`
    // avoids rewriting `stylesheets/global/` (which would also race if multiple
    // Storybook builds run in parallel).
    const excludedPlugins = new Set(['vite:dts', 'process-stylesheets']);
    if (configType === 'PRODUCTION') {
      excludedPlugins.add('vite-global-elements-css');
    }

    const filterPlugins = (plugins?: PluginOption[]): PluginOption[] =>
      (plugins ?? [])
        .map((plugin) =>
          Array.isArray(plugin) ? filterPlugins(plugin) : plugin
        )
        .filter(
          (plugin) =>
            !plugin ||
            Array.isArray(plugin) ||
            typeof plugin !== 'object' ||
            !('name' in plugin) ||
            !excludedPlugins.has(plugin.name)
        );

    const cleanedConfig = {
      ...config,
      plugins: filterPlugins(config.plugins),
    };

    return mergeConfig(cleanedConfig, {
      css: {
        transformer: 'postcss',
      },
      build: {
        cssMinify: 'esbuild',
      },
      plugins: [
        {
          name: 'css-hmr',
          handleHotUpdate({ file, modules, server }) {
            if (!file.endsWith('.css') || file.includes('tokens')) {
              return;
            }

            const affected = new Set(modules);

            for (const mod of modules) {
              for (const importer of mod.importers) {
                affected.add(importer);
              }
            }

            for (const mod of affected) {
              server.moduleGraph.invalidateModule(mod);
            }

            return [...affected];
          },
        },
      ],
      resolve: {
        alias: [
          {
            find: /^@swc-test-helpers\/dom$/,
            replacement: resolve(
              __dirname,
              '../../../test/helpers/dom/index.ts'
            ),
          },
          {
            find: /^@swc-test-helpers\/playwright$/,
            replacement: resolve(
              __dirname,
              '../../../test/helpers/playwright/index.ts'
            ),
          },
          {
            find: '@adobe/spectrum-wc-core',
            replacement: resolve(__dirname, '../../core'),
          },
          // Workflow icons resolve to source so the gallery renders without a prior
          // build of the icons package. Must precede the `@adobe/spectrum-wc` alias.
          {
            find: '@adobe/spectrum-wc-icons',
            replacement: resolve(__dirname, '../../icons/src'),
          },
          // Long-form imports (e.g. `@adobe/spectrum-wc/components/badge/swc-badge.js`)
          // resolve directly to the source under `./components`. This must come
          // before the short-form alias below so the more specific prefix wins.
          {
            find: '@adobe/spectrum-wc/components',
            replacement: resolve(__dirname, '../components'),
          },
          {
            find: '@adobe/spectrum-wc/patterns',
            replacement: resolve(__dirname, '../patterns'),
          },
          {
            find: '@adobe/spectrum-wc/registry',
            replacement: resolve(__dirname, '../registry'),
          },
          {
            find: '@adobe/spectrum-wc',
            replacement: resolve(__dirname, '../components'),
          },
          {
            find: '@adobe/postcss-token',
            replacement: resolve(__dirname, '../../tools/postcss-token'),
          },
        ],
      },
    });
  },
  typescript: {
    check: true,
    reactDocgen: false,
  },
};

export default config;
