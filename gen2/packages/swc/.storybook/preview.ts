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
import type { DocsContainerProps } from '@storybook/addon-docs/blocks';
import isChromatic from 'chromatic/isChromatic';
import { createElement, lazy, type PropsWithChildren, Suspense } from 'react';

import { docsMdxComponents } from './blocks/DocsElements.js';
import { withContext } from './decorators/contexts.js';
import { withFlexLayout, withStaticColorsDemo } from './decorators/index.js';
import { withLanguageWrapper } from './decorators/language.js';
import { withStaticColorPlayground } from './decorators/static-color-playground.js';
import DocumentTemplate from './DocumentTemplate.mdx';
import { a11yReasonsBeforeEach } from './helpers/a11y-exceptions.js';
import { renderFromArgs } from './helpers/render-from-args.js';
import {
  storyChecksAfterEach,
  storyChecksBeforeEach,
} from './helpers/story-checks.js';
import { FontLoader } from './loaders/font-loader.js';
import { transformDocsSource } from './utils/docs-source-transform.js';
import { settleAnimations } from './utils/settle-animations.js';

import '../stylesheets/swc.css';
import '../stylesheets/typography.css';
import '../stylesheets/link.css';
import '../stylesheets/global/global-elements.css';
import './assets/preview.css';

// Loaded on demand because it imports addon-docs, which Vitest doesn't load.
const SpectrumDocsContainer = lazy(() =>
  import('./blocks/SpectrumDocsContainer.js').then((module) => ({
    default: module.SpectrumDocsContainer,
  }))
);

const preview = {
  globalTypes: {
    theme: {
      name: 'Theme',
      description: 'Global theme for components',
      type: 'string',
      toolbar: {
        title: 'Theme',
        icon: 'paintbrush',
        items: [
          { value: 'light', title: 'Light' },
          { value: 'dark', title: 'Dark' },
          { value: 'adaptive', title: 'Adaptive' },
        ],
        dynamicTitle: true,
      },
    },
    lang: {
      name: 'Language',
      description:
        'Locale for typography (loads the corresponding Adobe Fonts kit on demand)',
      type: 'string',
      toolbar: {
        title: 'Language',
        icon: 'globe',
        items: [
          { value: 'en-US', title: 'English', right: 'English (US)' },
          { value: 'he', title: 'Hebrew', right: 'עִברִית' },
          { value: 'ja', title: 'Japanese', right: '日本語' },
          { value: 'ko', title: 'Korean', right: '한국어' },
          { value: 'ar', title: 'Arabic', right: 'عربي' },
          // { value: "fa", title: "Persian", right: "فارسی" },
          {
            value: 'zh-Hans',
            title: 'Chinese (Simplified)',
            right: '简体中文',
          },
          {
            value: 'zh-Hant',
            title: 'Chinese (Traditional)',
            right: '繁體中文',
          },
          {
            value: 'zh-HK',
            title: 'Chinese (Hong Kong)',
            right: '中文（香港）',
          },
          // { value: "th", title: "Thai", right: "ไทย" },
        ],
        dynamicTitle: true,
      },
    },
    textDirection: {
      name: 'Direction',
      description:
        'Text direction for stories. Auto follows language; LTR/RTL overrides it.',
      type: 'string',
      toolbar: {
        title: 'Direction',
        icon: 'transfer',
        items: [
          { value: 'auto', title: 'Auto' },
          { value: 'ltr', title: 'LTR' },
          { value: 'rtl', title: 'RTL' },
        ],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: {
    theme: 'adaptive',
    lang: 'en-US',
    textDirection: 'auto',
  },
  // Stories without their own render use Storybook's built-in render through
  // `renderFromArgs`, which fixes `''` and default-true boolean args.
  render: renderFromArgs,
  decorators: [
    withContext,
    withLanguageWrapper,
    withStaticColorPlayground,
    withStaticColorsDemo,
    withFlexLayout,
  ],
  parameters: {
    layout: 'centered',
    // The Storybook patch (.yarn/patches/storybook-npm-*.patch) gates play
    // functions on initial render behind `parameters.autoplay` so they do not run
    // automatically while browsing the dev UI. Chromatic renders each story via that
    // same initial path, so without this it would snapshot the pre-play state. Enable
    // autoplay only under Chromatic to restore correct visual regression snapshots.
    autoplay: isChromatic(),
    backgrounds: { disable: true }, // Use custom context switches
    controls: {
      expanded: true,
      hideNoControlsWarning: true,
      sort: 'requiredFirst',
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
    a11y: {
      // Fail a story on any WCAG 2.0, 2.1, or 2.2 A or AA violation. axe has
      // no `wcag22a` rules today; the tag is listed so new ones apply.
      // Deliberate negative fixtures opt out per story with
      // `a11y: { test: 'todo' }`. A story that turns off or scopes a rule
      // (`config.rules`) or excludes elements (`context.exclude`) also sets
      // `a11y.reasons`; see `helpers/a11y-exceptions.ts`.
      // Firefox reports violations without failing until a CI run confirms
      // it matches Chromium and WebKit, which were measured with this setup.
      test: navigator.userAgent.includes('Firefox') ? 'todo' : 'error',
      options: {
        runOnly: {
          type: 'tag',
          values: [
            'wcag2a',
            'wcag2aa',
            'wcag21a',
            'wcag21aa',
            'wcag22a',
            'wcag22aa',
          ],
        },
      },
    },
    html: {
      root: '[data-html-preview]:first-of-type > *',
      removeComments: true,
      prettier: {
        tabWidth: 2,
        useTabs: false,
      },
      highlighter: {
        showLineNumbers: false,
        wrapLines: true,
      },
    },
    docs: {
      codePanel: true,
      components: docsMdxComponents,
      container: (props: PropsWithChildren<DocsContainerProps>) =>
        createElement(
          Suspense,
          null,
          createElement(SpectrumDocsContainer, props)
        ),
      page: DocumentTemplate,
      toc: {
        contentsSelector: '.sbdocs-content',
        headingSelector: 'h2, h3, h4',
        ignoreSelector:
          '.sbdocs-subtitle, .sbdocs-preview *, #root-inner, #feedback',
        disable: false,
      },
      canvas: {
        withToolbar: true,
        layout: 'centered',
        // Individual stories can override this with parameters.docs.canvas.sourceState.
        sourceState: 'hidden',
      },
      source: {
        excludeDecorators: true,
        // `transformDocsSource` shows each story's markup for its current
        // args, replacing Storybook 11's server snippet (built from the story
        // source, so it doesn't follow args changes).
        type: 'dynamic',
        language: 'html',
        transform: transformDocsSource,
        // Storybook only calls `transform` when it has some source for the
        // story; this placeholder covers stories the server can't snippet.
        // Story-level source still takes precedence.
        originalSource: '<!-- rendered from the story -->',
      },
    },
  },
  // Hide SpectrumElement infrastructure members from every component's API table.
  // These are internal properties that consumers should not configure directly.
  argTypes: {
    VERSION: { table: { disable: true } },
    CORE_VERSION: { table: { disable: true } },
    tagName: { table: { disable: true } },
    dependencies: { table: { disable: true } },
    define: { table: { disable: true } },
  },
  // We only want the playground stories to be visible in the docs and sidenav. Since a majority of our stories are tagged with '!autodocs' and '!dev', we set those tags globally. We can opt in to visibility by adding the 'autodocs' or 'dev' tags to individual stories.
  // Since Storybook 10.4.3, MDX docs pages without 'dev' are hidden too. The
  // Storybook patch (.yarn/patches/storybook-npm-*.patch) restores the
  // earlier behavior so every docs page stays in the sidebar; reapply it on
  // each Storybook upgrade.
  tags: ['!autodocs', '!dev'],
  loaders: [FontLoader],
  // Fail a story on an undeclared dev warning or a broken dev-mode invariant
  // (`helpers/story-checks.ts` and the dev mode warnings guide), or on an axe
  // exception without a reason (`helpers/a11y-exceptions.ts`).
  beforeEach: [a11yReasonsBeforeEach, storyChecksBeforeEach],
  // Storybook runs afterEach hooks in reverse: animations settle first, so
  // axe (addon-a11y) and the story checks never measure an overlay or
  // transition mid-fade.
  afterEach: [storyChecksAfterEach, settleAnimations],
};

export default preview;
