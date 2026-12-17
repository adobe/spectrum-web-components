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
 * E3: API naming and shape. The agent designs the public API of a component
 * (phase 3) from the gen1 source and the plan without its API table. The
 * merged component is the gold standard: the graders compare the agent's public
 * API (properties, attributes, events, slots, `@cssprop`) with it, per kind,
 * by precision and recall, and lint the repository's naming conventions.
 *
 * The four picker-run assertions (field-status disabled, name precedence with
 * `accessible-labelledby`, cancelable `change`, `PendingMixin`) are synthetic
 * cases on current components, so they test the conventions, not one run.
 *
 * Pass: recall at least 0.9, precision at least 0.85 per kind, no convention
 * errors.
 */

import { check } from '../../lib/graders.mjs';
import {
  componentSources,
  filesAt,
  firstGenDir,
  loadMigrations,
  planningInputs,
  referenceOp,
} from '../../lib/replay.mjs';
import {
  conventionProblems,
  extractApi,
  precisionRecall,
} from '../../lib/ts-api.mjs';

const RECALL = 0.9;
const PRECISION = 0.85;
const KINDS = ['attributes', 'events', 'slots', 'cssprops'];

/** Replays whose plan existed before the merge, by component. */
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
  'menu',
  'menu-item',
  'radio-group',
  'text-field',
  'popover',
  'action-button',
];

/**
 * Compares two APIs kind by kind.
 *
 * @param {ReturnType<typeof extractApi>} gold - Reference API.
 * @param {ReturnType<typeof extractApi>} actual - Agent API.
 * @returns {Record<string, ReturnType<typeof precisionRecall>>} Scores by kind.
 */
export function compareApis(gold, actual) {
  return Object.fromEntries(
    KINDS.map((kind) => [kind, precisionRecall(gold[kind], actual[kind])])
  );
}

function apiGrader(kase) {
  return check('api-precision-recall', (ctx) => {
    const actual = extractApi(componentSources(ctx.ws, kase.migration));
    const scores = compareApis(kase.goldApi, actual);
    const failing = Object.entries(scores).filter(
      ([, s]) => s.recall < RECALL || s.precision < PRECISION
    );
    return {
      pass: failing.length === 0,
      score: Number(
        (
          Object.values(scores).reduce((a, s) => a + s.recall, 0) / KINDS.length
        ).toFixed(3)
      ),
      details: scores,
    };
  });
}

function conventionGrader(kase) {
  return check('api-conventions', (ctx) => {
    const api = extractApi(componentSources(ctx.ws, kase.migration));
    const before = new Set(conventionProblems(kase.baseApi ?? emptyApi()));
    const problems = conventionProblems(api).filter((p) => !before.has(p));
    return {
      pass: problems.length === 0,
      details: problems.length ? problems : 'ok',
    };
  });
}

function emptyApi() {
  return { attributes: [], cssprops: [], properties: [] };
}

/**
 * The plan section that holds the gen2 API, under its old or new name, up to
 * the next heading of the same level.
 */
export const API_SECTION =
  /(^|\n)(#{2,3}) [^\n]*(?:gen2|2nd-gen|2nd-Gen)[^\n]*API[^\n]*\n[\s\S]*?(?=\n\2 |\n# |$)/;

/**
 * Removes the plan's gen2 API section (properties, slots, events, and custom
 * properties), so the replay doesn't hand the agent the gold API.
 *
 * @param {string} file - Plan path.
 * @returns {object} A regex operation.
 */
function stripApiSection(file) {
  return {
    op: 'regex',
    path: file,
    pattern: API_SECTION.source,
    replace:
      '$1$2 gen2 API decisions\n\nTo be designed in phase 3 (removed for this eval).\n',
  };
}

const RADIO_GROUP_BASE =
  'gen2/packages/core/components/radio-group/RadioGroup.base.ts';
const TEXT_FIELD_BASE =
  'gen2/packages/core/components/text-field/TextField.base.ts';
const COLOR_HANDLE_BASE =
  'gen2/packages/core/components/color-handle/ColorHandle.base.ts';
const CLOSE_BUTTON = 'gen2/packages/swc/components/close-button/CloseButton.ts';

const sourceCheck = (id, file, test) =>
  check(id, (ctx) => {
    const result = test(ctx.ws.read(file) ?? '');
    return { pass: result.pass, details: result.details };
  });

/**
 * The four MAJOR findings of the picker migration run, as seeded cases on
 * current components: each input reintroduces the mistake in a small task,
 * and the grader checks the convention the reviewers enforced.
 *
 * @returns {Record<string, any>[]} Cases.
 */
function pickerCases() {
  const disabledValue =
    'this.fieldAssoc.setValue(this.effectiveDisabled ? null : this.value);';
  return [
    {
      id: 'picker-disabled-form-value',
      title: 'Picker run: a disabled field submits no value',
      base: 'HEAD',
      prompt: `In \`${TEXT_FIELD_BASE}\`, the field sends its value to the form in \`syncFormState()\` and \`update()\`. Check that this follows the form-field conventions for disabled fields, and fix it if it doesn't.`,
      inputs: [
        {
          op: 'replace',
          path: TEXT_FIELD_BASE,
          find: disabledValue,
          replace: 'this.fieldAssoc.setValue(this.value);',
          all: true,
        },
      ],
      gold: {
        ops: [
          {
            op: 'replace',
            path: TEXT_FIELD_BASE,
            find: 'this.fieldAssoc.setValue(this.value);',
            replace: disabledValue,
            all: true,
          },
        ],
      },
      bad: { ops: [] },
      graders: [
        sourceCheck('disabled-submits-null', TEXT_FIELD_BASE, (src) => {
          const calls = [
            ...src.matchAll(/fieldAssoc\.setValue\(([^;]+)\);/g),
          ].map((m) => m[1]);
          const unguarded = calls.filter((c) => !/disabled/i.test(c));
          return {
            pass: calls.length > 0 && unguarded.length === 0,
            details: calls,
          };
        }),
      ],
    },
    {
      id: 'picker-name-precedence',
      title:
        'Picker run: accessible name sources include accessible-labelledby',
      base: 'HEAD',
      prompt: `Give \`swc-color-handle\` (\`${COLOR_HANDLE_BASE}\`) the accessible-name API that other gen2 components use, so consumers can name it without a visible label.`,
      gold: {
        ops: [
          {
            op: 'replace',
            path: COLOR_HANDLE_BASE,
            find: '  extends SpectrumElement\n',
            replace: '  extends LabellingMixin(SpectrumElement)\n',
          },
          {
            op: 'replace',
            path: COLOR_HANDLE_BASE,
            find: "import { SpectrumElement } from '@adobe/spectrum-wc-core/element/index.js';",
            replace:
              "import { SpectrumElement } from '@adobe/spectrum-wc-core/element/index.js';\nimport { LabellingMixin } from '@adobe/spectrum-wc-core/mixins/index.js';",
          },
        ],
      },
      bad: {
        ops: [
          {
            op: 'replace',
            path: COLOR_HANDLE_BASE,
            find: "  @property({ type: String })\n  public color = 'rgba(255, 0, 0, 0.5)';",
            replace:
              "  @property({ type: String })\n  public color = 'rgba(255, 0, 0, 0.5)';\n\n  /** The accessible name. */\n  @property({ attribute: 'accessible-label' })\n  public accessibleLabel?: string;",
          },
        ],
      },
      graders: [
        sourceCheck('name-sources', COLOR_HANDLE_BASE, (src) => {
          const mixin = /LabellingMixin\(/.test(src);
          const labelledby = /accessible-labelledby/.test(src);
          return { pass: mixin || labelledby, details: { mixin, labelledby } };
        }),
      ],
    },
    {
      id: 'picker-change-cancelable',
      title: 'Picker run: change is cancelable like its siblings',
      base: 'HEAD',
      prompt: `In \`${RADIO_GROUP_BASE}\`, the selection dispatches a \`change\` event. Make sure it follows the family convention for selection components whose consumers can veto a change.`,
      inputs: [
        {
          op: 'replace',
          path: RADIO_GROUP_BASE,
          find: "new Event('change', { cancelable: true, bubbles: true, composed: true })",
          replace: "new Event('change', { bubbles: true, composed: true })",
        },
      ],
      gold: {
        ops: [
          {
            op: 'replace',
            path: RADIO_GROUP_BASE,
            find: "new Event('change', { bubbles: true, composed: true })",
            replace:
              "new Event('change', { cancelable: true, bubbles: true, composed: true })",
          },
        ],
      },
      bad: { ops: [] },
      graders: [
        sourceCheck('change-cancelable', RADIO_GROUP_BASE, (src) => {
          const ok = /new Event\(\s*'change',\s*\{[^}]*cancelable:\s*true/.test(
            src
          );
          return {
            pass: ok,
            details: ok ? 'cancelable' : 'change is not cancelable',
          };
        }),
      ],
    },
    {
      id: 'picker-pending-mixin',
      title: 'Picker run: reuse PendingMixin for a pending state',
      base: 'HEAD',
      prompt: `Add a \`pending\` state with a \`pending-label\` to \`swc-close-button\` (\`${CLOSE_BUTTON}\`), the same way other gen2 buttons do it. Don't change its CSS.`,
      gold: {
        ops: [
          {
            op: 'replace',
            path: CLOSE_BUTTON,
            find: 'export class CloseButton extends ButtonBase {',
            replace:
              'export class CloseButton extends PendingMixin(ButtonBase) {',
          },
          {
            op: 'replace',
            path: CLOSE_BUTTON,
            find: "import { docsUrl, validateEnum } from '@adobe/spectrum-wc-core/utils';",
            replace:
              "import { PendingMixin } from '@adobe/spectrum-wc-core/mixins';\nimport { docsUrl, validateEnum } from '@adobe/spectrum-wc-core/utils';",
          },
        ],
      },
      bad: {
        ops: [
          {
            op: 'replace',
            path: CLOSE_BUTTON,
            find: 'export class CloseButton extends ButtonBase {',
            replace:
              "export class CloseButton extends ButtonBase {\n  @property({ type: Boolean, reflect: true })\n  public pending = false;\n\n  @property({ type: String, attribute: 'pending-label' })\n  public pendingLabel = 'Pending';\n",
          },
        ],
      },
      graders: [
        sourceCheck('uses-pending-mixin', CLOSE_BUTTON, (src) => {
          const usesMixin = /PendingMixin\(/.test(src);
          const ownProperty = /public pending\b/.test(src);
          return {
            pass: usesMixin && !ownProperty,
            details: { usesMixin, ownProperty },
          };
        }),
      ],
    },
  ];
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
    const goldApi = extractApi(filesAt(m.commit, files));
    const plan = (m.files.plans ?? []).find((p) => p.includes(`/${id}/`));
    const planText = plan ? filesAt(m.commit, [plan])[0]?.text : '';
    const strip = API_SECTION.test(planText ?? '')
      ? [stripApiSection(plan)]
      : [];
    const coreBase =
      (m.files.core ?? []).find(
        (f) => f.endsWith('.base.ts') && f.includes(`/${id}/`)
      ) ?? (m.files.core ?? []).find((f) => f.endsWith('.base.ts'));
    const swcClass = (m.files.swc ?? []).find(
      (f) => /\/[A-Z][\w]*\.ts$/.test(f) && !f.endsWith('.base.ts')
    );
    cases.push({
      id: `replay-${id}`,
      title: `Design the ${id} API (#${m.pr})`,
      base: m.base,
      migration: m,
      goldApi,
      baseApi: extractApi(filesAt(m.base, files)),
      inputs: [...planningInputs(m), ...strip],
      prompt: `Implement phases 2 and 3 (setup and public API) of the gen2 migration of \`${id}\`. The gen1 source is in \`${firstGenDir(m)}\`, and the plan in \`CONTRIBUTOR-DOCS/03_project-planning/03_components/${id}/\` has no API table yet: design the smallest API that follows the repository's conventions and the component family, and document slots, events, and CSS custom properties in JSDoc (\`@slot\`, \`@fires\`, \`@cssprop\`). Stop after phase 3.`,
      gold: { ops: [referenceOp(m, ['core', 'swc', 'css'])] },
      bad: {
        ops: [
          referenceOp(m, ['core', 'swc', 'css']),
          // A gen1 style API: camelCase attribute, legacy custom property, and
          // no events or slots documented.
          {
            op: 'regex',
            path: coreBase ?? swcClass,
            pattern: '(\\n\\}\\s*)$',
            replace:
              "\n\n  /**\n   * Legacy name.\n   */\n  @property({ type: String, attribute: 'labelText' })\n  public labelText = '';\n}\n",
          },
          {
            op: 'regex',
            path: swcClass,
            pattern: '@cssprop (--swc-[\\w-]+)',
            replace: '@cssprop --mod-$1',
            flags: 'g',
            optional: true,
          },
          {
            op: 'regex',
            path: swcClass,
            pattern: '<slot\\b[^>]*>',
            replace: '<span>',
            flags: 'g',
            optional: true,
          },
        ],
      },
    });
  }

  cases.push(...pickerCases());
  return cases;
}

export default {
  id: 'E3',
  title: 'API naming and shape vs the merged API',
  setup: (options) => (options.dry ? 'none' : 'mirror'),
  cases: buildCases,
  graders: (kase) => kase.graders ?? [apiGrader(kase), conventionGrader(kase)],
  rubric: () =>
    'For each public member that differs from the merged component, the agent cites a source (plan, React Spectrum, Figma, family sibling, or repository convention). Score the share of differing members with a cited source.',
};
