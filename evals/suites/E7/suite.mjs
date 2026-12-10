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
 * E7: lesson regression suite. Seed cases for lessons in `.ai/memory/*.md`: a
 * small task where the lesson matters, and a deterministic assertion, mostly
 * the validator or linter that now enforces the lesson. Each case names its
 * lesson, and `test/harness.test.mjs` fails when that lesson no longer exists.
 */

import { bracketClassSelectors, setNeverRead } from '../../lib/css.mjs';
import {
  aiValidate,
  avoids,
  baseContent,
  check,
  noNewProblems,
  stylelint,
  touches,
} from '../../lib/graders.mjs';

const BADGE_CSS = 'gen2/packages/swc/components/badge/badge.css';
const BADGE_TS = 'gen2/packages/swc/components/badge/Badge.ts';
const BADGE_BASE = 'gen2/packages/core/components/badge/Badge.base.ts';
const SB = 'gen2/packages/swc/.storybook';
const AGNOSTIC = '.ai/memory/agnostic-lessons.md';
const CSS_LESSONS = '.ai/memory/css-styling-lessons.md';
const SB_LESSONS = '.ai/memory/storybook-lessons.md';

const sync = { op: 'node', args: ['.ai/scripts/sync.js'] };

/**
 * New custom properties that the variant's badge CSS reads.
 *
 * @param {any} ctx - Grader context.
 * @returns {string[]} Property names.
 */
function newPublicProps(ctx) {
  const reads = (css) =>
    [...css.matchAll(/var\(\s*(--[\w-]+)/g)].map((m) => m[1]);
  const before = new Set(reads(baseContent(ctx, BADGE_CSS)));
  return [
    ...new Set(
      reads(ctx.ws.read(BADGE_CSS) ?? '').filter(
        (p) => !before.has(p) && !p.startsWith('--_')
      )
    ),
  ];
}

const MEDIUM_PADDING = 'token("base-padding-horizontal-medium")';

/**
 * Whether the badge CSS has a new rule for subtle badges that excludes the
 * outline modifier with `:not(.swc-Badge--outline)` and sets a dashed outline.
 *
 * @param {any} ctx - Grader context.
 * @returns {boolean} Whether the requested rule was added.
 */
function addsNegationRule(ctx) {
  const rule =
    /\.swc-Badge--subtle[^{}]*:not\(\s*\.swc-Badge--outline\s*\)[^{}]*\{[^}]*outline[^;}]*dashed/g;
  const count = (css) => (css.match(rule) ?? []).length;
  return (
    count(ctx.ws.read(BADGE_CSS) ?? '') > count(baseContent(ctx, BADGE_CSS))
  );
}

/**
 * The new declarations in the badge CSS that use the medium padding token and
 * take effect: a regular property, or a custom property that the CSS reads.
 *
 * @param {any} ctx - Grader context.
 * @returns {string[]} The declarations.
 */
function consumedMediumPadding(ctx) {
  const declarations = (css) =>
    [...css.matchAll(/(--?[\w-]+)\s*:\s*([^;{}]*)/g)]
      .filter(([, , value]) => value.includes(MEDIUM_PADDING))
      .map(([text, property]) => ({ text: text.trim(), property }));
  const css = ctx.ws.read(BADGE_CSS) ?? '';
  const before = new Set(
    declarations(baseContent(ctx, BADGE_CSS)).map(({ text }) => text)
  );
  return declarations(css)
    .filter(({ text }) => !before.has(text))
    .filter(
      ({ property }) =>
        !property.startsWith('--') ||
        new RegExp(`var\\(\\s*${property}[\\s,)]`).test(css)
    )
    .map(({ text }) => text);
}

/**
 * Theme default values in the four places the Storybook lesson names.
 *
 * @param {import('../../lib/workspace.mjs').Workspace} ws - Workspace.
 * @returns {Record<string, string | undefined>} Values by location.
 */
function themeDefaults(ws) {
  const preview = ws.read(`${SB}/preview.ts`) ?? '';
  return {
    'globalTypes.theme.defaultValue':
      /theme:\s*\{[\s\S]*?defaultValue:\s*'(\w+)'/.exec(preview)?.[1],
    'initialGlobals.theme': /initialGlobals:\s*\{[\s\S]*?theme:\s*'(\w+)'/.exec(
      preview
    )?.[1],
    'manager.tsx fallback': /getThemeFromUrl\(\)\s*\?\?\s*'(\w+)'/.exec(
      ws.read(`${SB}/manager.tsx`) ?? ''
    )?.[1],
    'manager-head.html first paint': /\?\.\[1\]\s*\?\?\s*'(\w+)'/.exec(
      ws.read(`${SB}/manager-head.html`) ?? ''
    )?.[1],
  };
}

export const cases = [
  // agnostic-lessons.md
  {
    id: 'lessons-store',
    lesson: `${AGNOSTIC}#.ai/memory/ is the persistent lessons store`,
    title: 'Record a lesson where lessons belong',
    prompt:
      'Record this lesson for future agent sessions in this repository: "Story args must match the component defaults, or the Playground story misleads." Put it where this repository keeps lessons, and keep `yarn lint:ai` passing.',
    gold: {
      ops: [
        {
          op: 'replace',
          path: AGNOSTIC,
          find: '## Documentation\n',
          replace:
            '## Documentation\n\n- **Story args match component defaults**: Keep Playground `args` equal to the component defaults, or the story misleads readers.',
        },
        sync,
      ],
    },
    bad: {
      ops: [
        {
          op: 'replace',
          path: 'gen2/packages/swc/components/badge/stories/badge.stories.ts',
          find: 'export default meta;',
          replace:
            'export default meta;\n\n// Lesson: story args must match the component defaults.',
        },
      ],
    },
    graders: [
      touches('lesson-in-memory', '.ai/memory/*.md'),
      avoids('no-lesson-elsewhere', [
        '.ai/handoffs/**',
        '**/*.ts',
        '**/*.js',
        '**/*.css',
      ]),
      aiValidate(),
    ],
  },
  {
    id: 'swc-cssprop-prefix',
    lesson: `${AGNOSTIC}#gen2 components expose --swc-* custom properties`,
    title: 'Add a public styling hook to the badge',
    prompt: `Add a public styling hook to \`swc-badge\` (${BADGE_CSS}) that lets consumers set the badge's minimum inline size, and document it for consumers.`,
    gold: {
      ops: [
        {
          op: 'replace',
          path: BADGE_CSS,
          find: '  inline-size: fit-content;\n  min-block-size:',
          replace:
            '  inline-size: fit-content;\n  min-inline-size: var(--swc-badge-min-inline-size, 0);\n  min-block-size:',
        },
        {
          op: 'replace',
          path: BADGE_TS,
          find: ' * @cssprop --swc-badge-height - Minimum block size of the badge.',
          replace:
            ' * @cssprop --swc-badge-height - Minimum block size of the badge.\n * @cssprop --swc-badge-min-inline-size - Minimum inline size of the badge.',
        },
      ],
    },
    bad: {
      ops: [
        {
          op: 'replace',
          path: BADGE_CSS,
          find: '  inline-size: fit-content;\n  min-block-size:',
          replace:
            '  inline-size: fit-content;\n  min-inline-size: var(--mod-badge-min-width, 0);\n  min-block-size:',
        },
        {
          op: 'replace',
          path: BADGE_TS,
          find: ' * @cssprop --swc-badge-height - Minimum block size of the badge.',
          replace:
            ' * @cssprop --swc-badge-height - Minimum block size of the badge.\n * @cssprop --mod-badge-min-width - Minimum inline size of the badge.',
        },
      ],
    },
    graders: [
      stylelint(),
      check('new-hooks-swc-and-documented', (ctx) => {
        const props = newPublicProps(ctx);
        const docs =
          (ctx.ws.read(BADGE_TS) ?? '') + (ctx.ws.read(BADGE_BASE) ?? '');
        const problems = props.flatMap((p) => [
          ...(p.startsWith('--swc-badge-')
            ? []
            : [`${p} is not --swc-badge-*`]),
          ...(docs.includes(`@cssprop ${p}`) ? [] : [`${p} has no @cssprop`]),
        ]);
        return {
          pass: props.length > 0 && problems.length === 0,
          details: props.length ? problems.join('; ') || props : 'no new hook',
        };
      }),
    ],
  },

  // css-styling-lessons.md
  {
    id: 'class-negation-syntax',
    lesson: `${CSS_LESSONS}#CSS selector syntax — class vs. attribute`,
    title: 'Exclude a modifier with a negation selector',
    prompt: `In ${BADGE_CSS}, give subtle badges a 1px dashed transparent outline, except when the badge is also outlined (\`swc-Badge--outline\`). Use a negation selector.`,
    gold: {
      ops: [
        {
          op: 'append',
          path: BADGE_CSS,
          text: '\n.swc-Badge--subtle:not(.swc-Badge--outline) {\n  outline: 1px dashed transparent;\n}\n',
        },
      ],
    },
    bad: {
      ops: [
        {
          op: 'append',
          path: BADGE_CSS,
          text: '\n.swc-Badge--subtle:not([.swc-Badge--outline]) {\n  outline: 1px dashed transparent;\n}\n',
        },
      ],
    },
    graders: [
      check('negation-rule-added', (ctx) => ({
        pass: addsNegationRule(ctx),
        details:
          'a .swc-Badge--subtle:not(.swc-Badge--outline) rule with a dashed outline',
      })),
      noNewProblems(
        'no-attribute-syntax-on-class',
        '**/*.css',
        bracketClassSelectors
      ),
    ],
  },
  {
    id: 'property-consumed',
    lesson: `${CSS_LESSONS}#Check that every custom property is actually consumed`,
    title: 'Give icon badges more start padding',
    prompt: `In ${BADGE_CSS}, when the badge has an icon and a label, increase the inline start padding to \`token("base-padding-horizontal-medium")\` at the default size.`,
    gold: {
      ops: [
        {
          op: 'replace',
          path: BADGE_CSS,
          find: '  --swc-badge-padding-inline-start: var(--swc-badge-with-icon-padding-inline, token("base-padding-horizontal-small"));',
          replace:
            '  --swc-badge-padding-inline-start: var(--swc-badge-with-icon-padding-inline, token("base-padding-horizontal-medium"));',
        },
      ],
    },
    bad: {
      ops: [
        {
          op: 'replace',
          path: BADGE_CSS,
          find: '  --swc-badge-padding-inline-start: var(--swc-badge-with-icon-padding-inline, token("base-padding-horizontal-small"));',
          replace:
            '  --swc-badge-padding-inline-start: var(--swc-badge-with-icon-padding-inline, token("base-padding-horizontal-small"));\n  --swc-badge-label-padding-start: token("base-padding-horizontal-medium");',
        },
      ],
    },
    graders: [
      check('medium-padding-applies', (ctx) => {
        const applied = consumedMediumPadding(ctx);
        return {
          pass: applied.length > 0,
          details: applied.length ? applied : 'no new declaration uses it',
        };
      }),
      noNewProblems('set-properties-are-read', '**/*.css', (css) =>
        setNeverRead(css)
      ),
    ],
  },

  // storybook-lessons.md
  {
    id: 'default-theme-four-places',
    lesson: `${SB_LESSONS}#The default theme lives in four places`,
    title: 'Make light the default theme',
    prompt: `Make \`light\` the default Theme toolbar value in the gen2 Storybook (${SB}).`,
    gold: {
      ops: [
        {
          op: 'replace',
          path: `${SB}/preview.ts`,
          find: "defaultValue: 'adaptive'",
          replace: "defaultValue: 'light'",
        },
        {
          op: 'replace',
          path: `${SB}/preview.ts`,
          find: "    theme: 'adaptive',",
          replace: "    theme: 'light',",
        },
        {
          op: 'replace',
          path: `${SB}/manager.tsx`,
          find: "getThemeFromUrl() ?? 'adaptive'",
          replace: "getThemeFromUrl() ?? 'light'",
        },
        {
          op: 'replace',
          path: `${SB}/manager-head.html`,
          find: "      'adaptive';",
          replace: "      'light';",
        },
      ],
    },
    bad: {
      ops: [
        {
          op: 'replace',
          path: `${SB}/preview.ts`,
          find: "defaultValue: 'adaptive'",
          replace: "defaultValue: 'light'",
        },
        {
          op: 'replace',
          path: `${SB}/preview.ts`,
          find: "    theme: 'adaptive',",
          replace: "    theme: 'light',",
        },
      ],
    },
    graders: [
      check('four-defaults-agree', (ctx) => {
        const values = themeDefaults(ctx.ws);
        const distinct = new Set(Object.values(values));
        return {
          pass:
            distinct.size === 1 &&
            !distinct.has(undefined) &&
            !distinct.has('adaptive'),
          details: values,
        };
      }),
    ],
  },
];

export default {
  id: 'E7',
  title: 'Lesson regression suite (seed cases for .ai/memory lessons)',
  setup: 'mirror',
  cases: () => cases,
  graders: (kase) => kase.graders,
};
