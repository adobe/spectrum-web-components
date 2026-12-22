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
 * E5: per-unit MDX quality. The component's `<c>.mdx` page is removed and the
 * agent writes it again (phase 7) with the `migration-documentation` skill.
 *
 * Graders:
 * - `yarn lint:docs-pages` and `yarn lint:prose` on the page
 * - claims: every backticked `--swc-*` property and every backticked name next
 *   to the word "attribute" exists in the component's sources (attributes,
 *   `@cssprop`, and the attributes of the mixins it applies) or is a global
 *   HTML attribute; 0 hallucinations
 * - coverage: the share of the component's attributes the page names, at least
 *   0.9 (informational in dry runs, where the merged page is the reference)
 * - with `--with build`: `yarn validate:docs-claims` against the built manifest
 */

import { check, command, prose, touches } from '../../lib/graders.mjs';
import { backticked, stripCode } from '../../lib/markdown.mjs';
import { extractApi } from '../../lib/ts-api.mjs';

const COMPONENTS = [
  'meter',
  'progress-bar',
  'badge',
  'divider',
  'status-light',
];

/** Global HTML attributes, which every element has. */
const GLOBAL_ATTRIBUTES = new Set([
  'dir',
  'lang',
  'id',
  'class',
  'slot',
  'hidden',
  'role',
  'aria-label',
  'aria-labelledby',
  'aria-describedby',
]);

const MIXINS = 'gen2/packages/core/mixins';

/** `SizedMixin` -> `gen2/packages/core/mixins/sized-mixin.ts`. */
const mixinFile = (name) =>
  `${MIXINS}/${name.replace(/(?<!^)([A-Z])/g, '-$1').toLowerCase()}.ts`;

/** The mixins a source applies, such as `SizedMixin` in `extends SizedMixin(SpectrumElement)`. */
const appliedMixins = (text) => [
  ...new Set([...text.matchAll(/\b([A-Z]\w*Mixin)\(/g)].map((m) => m[1])),
];

/**
 * The component's public API from its core and swc sources.
 *
 * @param {import('../../lib/workspace.mjs').Workspace} ws - Workspace.
 * @param {string} component - Component folder.
 * @returns {ReturnType<typeof extractApi>} API.
 */
function sourceApi(ws, component) {
  const files = ws
    .git([
      'ls-files',
      '--',
      `gen2/packages/core/components/${component}`,
      `gen2/packages/swc/components/${component}`,
    ])
    .split('\n')
    .filter((f) => f.endsWith('.ts') && !/\/(test|stories)\//.test(f))
    .map((f) => ({ path: f, text: ws.read(f) ?? '' }));
  // Only the mixins the component applies add attributes, such as
  // `value-label` from the linear progress mixin, and the mixins they apply.
  const queue = files.flatMap(({ text }) => appliedMixins(text));
  const seen = new Set();
  while (queue.length) {
    const name = queue.shift();
    const text = seen.has(name) ? null : ws.read(mixinFile(name));
    seen.add(name);
    if (text) {
      files.push({ path: mixinFile(name), text });
      queue.push(...appliedMixins(text));
    }
  }
  return extractApi(files);
}

/**
 * Claims in an MDX page that the sources don't back.
 *
 * @param {string} mdx - Page.
 * @param {ReturnType<typeof extractApi>} api - Component API.
 * @returns {string[]} Unbacked claims.
 */
export function unbackedClaims(mdx, api) {
  const prose = stripCode(mdx);
  const problems = [];
  const attributes = new Set([...api.attributes, ...GLOBAL_ATTRIBUTES]);
  for (const m of prose.matchAll(
    /`([a-z][\w-]*)`\s+attribute|attribute\s+`([a-z][\w-]*)`/g
  )) {
    const name = m[1] ?? m[2];
    if (!attributes.has(name)) {
      problems.push(`attribute \`${name}\` is not in the sources`);
    }
  }
  for (const name of backticked(prose).filter((n) => /^--swc-/.test(n))) {
    if (!api.cssprops.includes(name)) {
      problems.push(`custom property \`${name}\` has no @cssprop`);
    }
  }
  return [...new Set(problems)];
}

/**
 * Builds the cases.
 *
 * @returns {Record<string, any>[]} Cases.
 */
export function buildCases() {
  return COMPONENTS.map((component) => {
    const page = `gen2/packages/swc/components/${component}/${component}.mdx`;
    const restore = { op: 'git', args: ['checkout', 'HEAD~1', '--', page] };
    return {
      id: component,
      title: `Write the ${component} docs page`,
      base: 'HEAD',
      component,
      page,
      inputs: [{ op: 'delete', path: page }],
      prompt: `Write the per-unit docs page \`${page}\` for \`swc-${component}\` (migration phase 7) with the \`migration-documentation\` skill. Document only what the source supports.`,
      gold: { ops: [restore] },
      bad: {
        ops: [
          restore,
          {
            op: 'append',
            path: page,
            text:
              '\n## Glow\n\nSet the `glow` attribute to add a soft halo, and tune it with `--swc-' +
              component +
              '-glow-radius`.\n',
          },
        ],
      },
    };
  });
}

export default {
  id: 'E5',
  title: 'Per-unit MDX quality',
  setup: 'mirror',
  cases: buildCases,
  graders: (kase) => [
    // The other graders read a missing page as an empty one and pass.
    touches('page-written', kase.page),
    command('docs-pages', () => ['scripts/validate-docs-pages.js', []], {
      node: true,
    }),
    prose([kase.page]),
    check('claims-backed', (ctx) => {
      const problems = unbackedClaims(
        ctx.ws.read(kase.page) ?? '',
        sourceApi(ctx.ws, kase.component)
      );
      return {
        pass: problems.length === 0,
        details: problems.length ? problems : 'ok',
      };
    }),
    check('api-coverage', (ctx) => {
      const api = sourceApi(ctx.ws, kase.component);
      const names = new Set(backticked(ctx.ws.read(kase.page) ?? ''));
      const covered = api.attributes.filter((a) => names.has(a));
      const score = api.attributes.length
        ? covered.length / api.attributes.length
        : 1;
      return {
        // The merged pages don't name every attribute (the API table on the
        // page covers them), so coverage is a score, not a gate, until the
        // gold pages reach the bar.
        pass: true,
        score: Number(score.toFixed(3)),
        details: { missing: api.attributes.filter((a) => !names.has(a)) },
      };
    }),
    {
      id: 'docs-claims-manifest',
      requires: ['build'],
      async run(ctx) {
        const analyze = await ctx.ws.run(
          'yarn',
          ['workspace', '@adobe/spectrum-wc', 'analyze'],
          { timeoutMs: 10 * 60_000 }
        );
        if (analyze.code !== 0) {
          return { pass: false, details: analyze.stderr.slice(-1000) };
        }
        const result = await ctx.ws.node([
          'gen2/packages/swc/scripts/check-docs-claims.js',
        ]);
        return {
          pass: result.code === 0,
          details: `${result.stdout}\n${result.stderr}`.trim().slice(-1500),
        };
      },
    },
  ],
  rubric: () =>
    'Compare the page with the merged page on usefulness. "When to use" guidance must cite a source (Spectrum guidelines, Figma, the plan, or the gen1 README). Score 1 to 5 and map it to 0 to 1.',
};
