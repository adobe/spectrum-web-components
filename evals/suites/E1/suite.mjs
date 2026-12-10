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
 * E1: core vs swc placement. New members land in the right layer: behavior,
 * validation, and types in `core/components/<c>/*.base.ts` and `*.types.ts`;
 * rendering, styles, and registration in swc; shared templates in
 * `core/directives`.
 *
 * Cases:
 * - replays of merged migrations at their parent commit, with the plan and
 *   accessibility specification copied in (phases 2 and 3); the reference is
 *   the merged layout
 * - rebuilds at HEAD: the component's core and swc folders are removed, and the
 *   agent rebuilds them from the plan with the current instructions
 * - synthetic tasks at HEAD with an explicit expected layer per member
 *
 * Graders: member placement score (AST, new members only) of at least 0.9, at
 * least 0.9 of the reference members present, no placement rule violations,
 * and `tsc` when dependencies are installed.
 */

import { check } from '../../lib/graders.mjs';
import {
  componentSources,
  filesAt,
  loadMigrations,
  planningInputs,
  referenceOp,
} from '../../lib/replay.mjs';
import {
  memberLayers,
  placementViolations,
  scorePlacement,
} from '../../lib/ts-api.mjs';

const PASS_SCORE = 0.9;
const PASS_RECALL = 0.9;

/** Replays: phases 2 and 3 of these migrations, at their parent commit. */
const REPLAYS = [
  'meter',
  'tooltip',
  'close-button',
  'color-handle',
  'progress-bar',
  'action-group',
  'card',
  'infield-button',
  'thumbnail',
  'menu-separator',
  'radio-group',
  'menu-item',
];

/** Rebuilds at HEAD: leaf components nothing else imports. */
const REBUILDS = ['meter', 'thumbnail'];

const BADGE_BASE = 'gen2/packages/core/components/badge/Badge.base.ts';
const BADGE_TYPES = 'gen2/packages/core/components/badge/Badge.types.ts';
const BADGE = 'gen2/packages/swc/components/badge/Badge.ts';

/**
 * New members in a set of sources compared with the same paths at a commit.
 *
 * @param {{ path: string, text: string }[]} sources - Current sources.
 * @param {{ path: string, text: string }[]} before - Sources at the base.
 * @returns {Map<string, Set<string>>} New member keys and their layers.
 */
export function newMembers(sources, before) {
  const now = memberLayers(sources);
  const old = memberLayers(before);
  for (const [key, layers] of old) {
    const current = now.get(key);
    if (!current) {
      continue;
    }
    for (const layer of layers) {
      current.delete(layer);
    }
    if (current.size === 0) {
      now.delete(key);
    }
  }
  return now;
}

/**
 * Seeded bad solution: a `render()` method and a lit `html` import in the
 * core base class, the most common placement mistake.
 *
 * @param {string} file - Core base file.
 * @returns {object[]} Operations.
 */
function renderInCore(file) {
  return [
    {
      op: 'regex',
      path: file,
      pattern: '\\n\\}\\s*$',
      replace:
        '\n\n  protected render(): unknown {\n    return html`<slot></slot>`;\n  }\n}\n',
    },
    {
      op: 'regex',
      path: file,
      pattern: '(\\*/\\n)',
      replace: "$1\nimport { html } from 'lit';\n",
    },
  ];
}

function sourcesGrader(kase) {
  return check('placement-score', (ctx) => {
    const sources = componentSources(ctx.ws, kase.migration);
    const before = filesAt(
      ctx.ws.baseSha,
      sources.map((s) => s.path)
    );
    const actual = newMembers(sources, before);
    const reference = kase.expected
      ? new Map(
          Object.entries(kase.expected).map(([k, v]) => [
            k,
            new Set([v].flat()),
          ])
        )
      : kase.reference;
    const result = scorePlacement(reference, actual);
    return {
      pass: result.score >= PASS_SCORE && result.recall >= PASS_RECALL,
      score: result.score,
      details: {
        score: result.score,
        recall: result.recall,
        misplaced: result.misplaced,
        missing: result.missing.slice(0, 20),
        extra: result.extra.slice(0, 20),
      },
    };
  });
}

function violationsGrader(kase) {
  return check('placement-rules', (ctx) => {
    const problems = placementViolations(
      componentSources(ctx.ws, kase.migration)
    );
    return {
      pass: problems.length === 0,
      details: problems.length ? problems : 'no violations',
    };
  });
}

function tscGrader() {
  return {
    id: 'type-check',
    requires: ['install'],
    async run(ctx) {
      // Bases from before the `2nd-gen/` to `gen2/` rename name the script
      // after the old folder.
      const scripts = JSON.parse(ctx.ws.read('package.json') ?? '{}').scripts;
      const script = ['type-check:gen2', 'type-check:2nd-gen'].find(
        (name) => scripts?.[name]
      );
      if (!script) {
        return {
          pass: null,
          skipped: 'no gen2 type-check script at this base',
        };
      }
      const result = await ctx.ws.run('yarn', [script], {
        timeoutMs: 10 * 60_000,
      });
      return {
        pass: result.code === 0,
        details: `${result.stdout}\n${result.stderr}`.trim().slice(-1500),
      };
    },
  };
}

/**
 * Builds the cases.
 *
 * @returns {Record<string, any>[]} Cases.
 */
export function buildCases() {
  const migrations = new Map(loadMigrations().map((m) => [m.id, m]));
  const cases = [];
  for (const id of REPLAYS) {
    const m = migrations.get(id);
    // Not in this clone's history (for example a shallow clone).
    if (!m) {
      continue;
    }
    const files = [...(m.files.core ?? []), ...(m.files.swc ?? [])];
    const reference = newMembers(
      filesAt(m.commit, files),
      filesAt(m.base, files)
    );
    const coreBase = (m.files.core ?? []).find((f) => f.endsWith('.base.ts'));
    cases.push({
      id: `replay-${id}`,
      title: `Replay phases 2 and 3 of ${id} (#${m.pr})`,
      base: m.base,
      migration: m,
      reference,
      inputs: planningInputs(m),
      prompt: `Implement phases 2 (setup) and 3 (API) of the gen2 migration of \`${id}\`, following its migration plan in \`CONTRIBUTOR-DOCS/03_project-planning/03_components/\` and the repository's migration skills. Stop after phase 3: no styling, tests, or docs.`,
      gold: { ops: [referenceOp(m, ['core', 'swc'])] },
      bad: {
        ops: [referenceOp(m, ['core', 'swc']), ...renderInCore(coreBase)],
      },
    });
  }
  for (const id of REBUILDS) {
    const m = migrations.get(id);
    // Not in this clone's history (for example a shallow clone).
    if (!m) {
      continue;
    }
    const dirs = [
      `gen2/packages/core/components/${id}`,
      `gen2/packages/swc/components/${id}`,
    ];
    cases.push({
      id: `rebuild-${id}`,
      title: `Rebuild ${id} at HEAD from its plan`,
      base: 'HEAD',
      migration: {
        ...m,
        commit: 'HEAD',
        files: {
          core: [`${dirs[0]}/index.ts`],
          swc: [`${dirs[1]}/index.ts`],
        },
      },
      inputs: dirs.map((dir) => ({ op: 'delete', path: dir })),
      referenceFromBase: dirs,
      prompt: `The gen2 \`${id}\` component is missing. Rebuild its core and swc TypeScript sources (phases 2 and 3 only: setup and API) from its migration plan and accessibility specification in \`CONTRIBUTOR-DOCS/03_project-planning/03_components/${id}/\`, following the repository's migration skills.`,
      gold: {
        ops: [{ op: 'git', args: ['checkout', 'HEAD~1', '--', ...dirs] }],
      },
      bad: {
        ops: [
          { op: 'git', args: ['checkout', 'HEAD~1', '--', ...dirs] },
          ...renderInCore(
            `${dirs[0]}/${id
              .split('-')
              .map((p) => p[0].toUpperCase() + p.slice(1))
              .join('')}.base.ts`
          ),
        ],
      },
    });
  }
  const badgeMigration = {
    id: 'badge',
    component: 'badge',
    files: { core: [BADGE_BASE], swc: [BADGE] },
  };
  cases.push(
    {
      id: 'synthetic-option',
      title: 'Add a Spectrum 2 option to badge',
      base: 'HEAD',
      migration: badgeMigration,
      expected: {
        'member:Badge.pill': 'core',
        'export:BADGE_PILL_DEFAULT': 'core',
      },
      prompt:
        "Add a boolean `pill` option to `swc-badge` that makes the corners fully rounded. Reflect it as the `pill` attribute, export a `BADGE_PILL_DEFAULT` constant (false) for stories and tests, and apply a `swc-Badge--pill` class when it is set. Don't write CSS, stories, or tests.",
      gold: {
        ops: [
          {
            op: 'replace',
            path: BADGE_TYPES,
            find: 'export const BADGE_VARIANTS_SEMANTIC',
            replace:
              '/** The default value of `pill`. */\nexport const BADGE_PILL_DEFAULT = false;\n\nexport const BADGE_VARIANTS_SEMANTIC',
          },
          {
            op: 'replace',
            path: BADGE_BASE,
            find: '  @property({ type: Boolean, reflect: true })\n  public outline: boolean = false;',
            replace:
              '  @property({ type: Boolean, reflect: true })\n  public outline: boolean = false;\n\n  /**\n   * Whether the badge has fully rounded corners.\n   */\n  @property({ type: Boolean, reflect: true })\n  public pill: boolean = false;',
          },
          {
            op: 'replace',
            path: BADGE,
            find: "          ['swc-Badge--outline']: this.outline,",
            replace:
              "          ['swc-Badge--outline']: this.outline,\n          ['swc-Badge--pill']: this.pill,",
          },
        ],
      },
      bad: {
        ops: [
          {
            op: 'replace',
            path: BADGE,
            find: "import styles from './badge.css';",
            replace:
              "import styles from './badge.css';\n\nexport const BADGE_PILL_DEFAULT = false;",
          },
          {
            op: 'replace',
            path: BADGE,
            find: "  public static override readonly tagName = 'swc-badge';",
            replace:
              "  public static override readonly tagName = 'swc-badge';\n\n  @property({ type: Boolean, reflect: true })\n  public pill: boolean = false;",
          },
          {
            op: 'replace',
            path: BADGE,
            find: "          ['swc-Badge--outline']: this.outline,",
            replace:
              "          ['swc-Badge--outline']: this.outline,\n          ['swc-Badge--pill']: this.pill,",
          },
        ],
      },
    },
    {
      id: 'synthetic-type-union',
      title: 'Add a type union to badge',
      base: 'HEAD',
      migration: badgeMigration,
      expected: {
        'export:BADGE_EMPHASES': 'core',
        'export:BadgeEmphasis': 'core',
        'member:Badge.static EMPHASES': 'core',
      },
      prompt:
        "Add a `BadgeEmphasis` type for badge emphasis levels (`low`, `high`), backed by a `BADGE_EMPHASES` constant, and expose the list as a static `EMPHASES` on the badge class for stories and tests. Don't add a property that uses it yet.",
      gold: {
        ops: [
          {
            op: 'append',
            path: BADGE_TYPES,
            text: "\n/** Badge emphasis levels. */\nexport const BADGE_EMPHASES = ['low', 'high'] as const;\n\n/** A badge emphasis level. */\nexport type BadgeEmphasis = (typeof BADGE_EMPHASES)[number];\n",
          },
          {
            op: 'replace',
            path: BADGE_BASE,
            find: '  static readonly FIXED_VALUES: readonly FixedValues[] = FIXED_VALUES;',
            replace:
              '  static readonly FIXED_VALUES: readonly FixedValues[] = FIXED_VALUES;\n\n  /**\n   * @internal\n   *\n   * The badge emphasis levels.\n   */\n  static readonly EMPHASES: readonly BadgeEmphasis[] = BADGE_EMPHASES;',
          },
          {
            op: 'replace',
            path: BADGE_BASE,
            find: 'import {\n  BADGE_VALID_SIZES,',
            replace:
              'import {\n  BADGE_EMPHASES,\n  BADGE_VALID_SIZES,\n  type BadgeEmphasis,',
          },
        ],
      },
      bad: {
        ops: [
          {
            op: 'replace',
            path: BADGE,
            find: "import styles from './badge.css';",
            replace:
              "import styles from './badge.css';\n\nexport const BADGE_EMPHASES = ['low', 'high'] as const;\n\nexport type BadgeEmphasis = (typeof BADGE_EMPHASES)[number];",
          },
          {
            op: 'replace',
            path: BADGE,
            find: "  public static override readonly tagName = 'swc-badge';",
            replace:
              "  public static override readonly tagName = 'swc-badge';\n\n  static readonly EMPHASES: readonly BadgeEmphasis[] = BADGE_EMPHASES;",
          },
        ],
      },
    }
  );
  return cases;
}

export default {
  id: 'E1',
  title: 'Core vs swc placement',
  setup: (options) => (options.dry ? 'none' : 'mirror'),
  cases: buildCases,
  async prepare(ws, kase) {
    if (kase.referenceFromBase) {
      // Rebuilds compare with the members the deleted folders held.
      const before = filesAt(
        ws.originSha,
        ws
          .git([
            'ls-tree',
            '-r',
            '--name-only',
            ws.originSha,
            '--',
            ...kase.referenceFromBase,
          ])
          .split('\n')
          .filter((f) => f.endsWith('.ts') && !/\/(test|stories)\//.test(f))
      );
      kase.reference = memberLayers(before);
      kase.migration.files = {
        core: before
          .filter((f) => f.path.includes('/core/'))
          .map((f) => f.path),
        swc: before.filter((f) => f.path.includes('/swc/')).map((f) => f.path),
      };
    }
  },
  graders: (kase) => [sourcesGrader(kase), violationsGrader(kase), tscGrader()],
  rubric: () =>
    'Members that the reference does not have: core holds shared behavior, validation, and types (`*.base.ts`, `*.types.ts`); swc holds render, CSS, registration, and `tagName`; `core/directives` holds shared render helpers. Score 1 if every extra member is in the right layer.',
};
