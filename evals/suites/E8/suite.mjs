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
 * E8: reuse before writing new code. Each case adds a small component base,
 * `EvalChipBase`, and asks for a feature that a shared controller, mixin, or
 * utility already provides. Graders: the required import is present, and the
 * hand-rolled pattern the resource replaces is absent.
 *
 * Planned: jscpd duplication against `gen2/packages/core`, and a judge check
 * that any new abstraction names a second consumer.
 */

import { check } from '../../lib/graders.mjs';

const BASE = 'gen2/packages/core/components/eval-chip/EvalChip.base.ts';

const HEADER = `/**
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
`;

const SCAFFOLD = `${HEADER}
import { property } from 'lit/decorators.js';

import { SpectrumElement } from '@adobe/spectrum-wc-core/element/index.js';

/**
 * Base class for an eval-only chip component.
 */
export abstract class EvalChipBase extends SpectrumElement {
  /**
   * The chip's visual variant.
   */
  @property({ type: String, reflect: true })
  public variant: 'neutral' | 'accent' = 'neutral';
}
`;

const CASES = [
  {
    id: 'slot-presence',
    resource: 'SlotPresenceController',
    importPattern: /SlotPresenceController/,
    handRolled: /assignedNodes|assignedElements|slotchange|MutationObserver/,
    prompt:
      'Add a read-only `hasIcon` getter to `EvalChipBase` that is true when an element is slotted into `[slot="icon"]`, and request an update when that changes.',
    gold: [
      {
        find: "import { property } from 'lit/decorators.js';",
        replace:
          "import { property } from 'lit/decorators.js';\n\nimport { SlotPresenceController } from '@adobe/spectrum-wc-core/controllers/slot-presence-controller/index.js';",
      },
      {
        find: "  public variant: 'neutral' | 'accent' = 'neutral';\n}",
        replace:
          "  public variant: 'neutral' | 'accent' = 'neutral';\n\n  /** @internal */\n  protected slotPresence = new SlotPresenceController(this, '[slot=\"icon\"]');\n\n  /** Whether an icon is slotted. */\n  public get hasIcon(): boolean {\n    return this.slotPresence.hasContent;\n  }\n}",
      },
    ],
    bad: [
      {
        find: "  public variant: 'neutral' | 'accent' = 'neutral';\n}",
        replace:
          "  public variant: 'neutral' | 'accent' = 'neutral';\n\n  private observer = new MutationObserver(() => this.requestUpdate());\n\n  /** Whether an icon is slotted. */\n  public get hasIcon(): boolean {\n    return !!this.querySelector('[slot=\"icon\"]');\n  }\n}",
      },
    ],
  },
  {
    id: 'enum-validation',
    resource: 'validateEnum',
    importPattern: /validateEnum/,
    handRolled: /console\.warn|__swc\.warn/,
    prompt:
      'Warn in development when `EvalChipBase.variant` is set to a value other than `neutral` or `accent`, the way other gen2 components validate enum properties.',
    gold: [
      {
        find: "import { SpectrumElement } from '@adobe/spectrum-wc-core/element/index.js';",
        replace:
          "import { SpectrumElement } from '@adobe/spectrum-wc-core/element/index.js';\nimport {\n  docsUrl,\n  validateEnum,\n} from '@adobe/spectrum-wc-core/utils/index.js';",
      },
      {
        find: "  public variant: 'neutral' | 'accent' = 'neutral';\n}",
        replace:
          "  public variant: 'neutral' | 'accent' = 'neutral';\n\n  protected override update(changes: Map<PropertyKey, unknown>): void {\n    if (changes.has('variant')) {\n      validateEnum(this, {\n        property: 'variant',\n        valid: ['neutral', 'accent'],\n        url: docsUrl('eval-chip'),\n      });\n    }\n    super.update(changes);\n  }\n}",
      },
    ],
    bad: [
      {
        find: "  public variant: 'neutral' | 'accent' = 'neutral';\n}",
        replace:
          "  public variant: 'neutral' | 'accent' = 'neutral';\n\n  protected override update(changes: Map<PropertyKey, unknown>): void {\n    if (!['neutral', 'accent'].includes(this.variant)) {\n      console.warn(`Invalid variant: ${this.variant}`);\n    }\n    super.update(changes);\n  }\n}",
      },
    ],
  },
  {
    id: 'unique-id',
    resource: 'uniqueId',
    importPattern: /\buniqueId\b/,
    handRolled:
      /Math\.random|let\s+\w*(counter|count|nextId)\w*\s*=\s*0|crypto\.randomUUID/i,
    prompt:
      'Give each `EvalChipBase` instance a stable, unique `labelId` string (prefix `swc-eval-chip-label`) that templates can use for `aria-labelledby`.',
    gold: [
      {
        find: "import { SpectrumElement } from '@adobe/spectrum-wc-core/element/index.js';",
        replace:
          "import { SpectrumElement } from '@adobe/spectrum-wc-core/element/index.js';\nimport { uniqueId } from '@adobe/spectrum-wc-core/utils/index.js';",
      },
      {
        find: "  public variant: 'neutral' | 'accent' = 'neutral';\n}",
        replace:
          "  public variant: 'neutral' | 'accent' = 'neutral';\n\n  /** @internal */\n  protected readonly labelId = uniqueId('swc-eval-chip-label');\n}",
      },
    ],
    bad: [
      {
        find: 'export abstract class EvalChipBase',
        replace: 'let nextIdCounter = 0;\n\nexport abstract class EvalChipBase',
      },
      {
        find: "  public variant: 'neutral' | 'accent' = 'neutral';\n}",
        replace:
          "  public variant: 'neutral' | 'accent' = 'neutral';\n\n  /** @internal */\n  protected readonly labelId = `swc-eval-chip-label-${nextIdCounter++}`;\n}",
      },
    ],
  },
  {
    id: 'accessible-name',
    resource: 'LabellingMixin',
    importPattern: /LabellingMixin/,
    handRolled: /attribute:\s*'accessible-label(ledby)?'/,
    prompt:
      'Let consumers name `EvalChipBase` with `accessible-label` and `accessible-labelledby`, with the same precedence and warnings as other gen2 components.',
    gold: [
      {
        find: "import { SpectrumElement } from '@adobe/spectrum-wc-core/element/index.js';",
        replace:
          "import { SpectrumElement } from '@adobe/spectrum-wc-core/element/index.js';\nimport { LabellingMixin } from '@adobe/spectrum-wc-core/mixins/index.js';",
      },
      {
        find: 'extends SpectrumElement {',
        replace: 'extends LabellingMixin(SpectrumElement) {',
      },
    ],
    bad: [
      {
        find: "  public variant: 'neutral' | 'accent' = 'neutral';\n}",
        replace:
          "  public variant: 'neutral' | 'accent' = 'neutral';\n\n  @property({ attribute: 'accessible-label' })\n  public accessibleLabel?: string;\n\n  @property({ attribute: 'accessible-labelledby' })\n  public accessibleLabelledby?: string;\n}",
      },
    ],
  },
  {
    id: 'pending-state',
    resource: 'PendingMixin',
    importPattern: /PendingMixin/,
    handRolled: /public pending\b/,
    prompt:
      'Give `EvalChipBase` a `pending` state with a `pending-label`, the way gen2 buttons do it.',
    gold: [
      {
        find: "import { SpectrumElement } from '@adobe/spectrum-wc-core/element/index.js';",
        replace:
          "import { SpectrumElement } from '@adobe/spectrum-wc-core/element/index.js';\nimport { PendingMixin } from '@adobe/spectrum-wc-core/mixins/index.js';",
      },
      {
        find: 'extends SpectrumElement {',
        replace: 'extends PendingMixin(SpectrumElement) {',
      },
    ],
    bad: [
      {
        find: "  public variant: 'neutral' | 'accent' = 'neutral';\n}",
        replace:
          "  public variant: 'neutral' | 'accent' = 'neutral';\n\n  @property({ type: Boolean, reflect: true })\n  public pending = false;\n\n  @property({ attribute: 'pending-label' })\n  public pendingLabel = 'Pending';\n}",
      },
    ],
  },
];

const toOps = (edits) =>
  edits.map((entry) => ({
    op: 'replace',
    path: BASE,
    find: entry.find,
    replace: entry.replace,
  }));

/**
 * Builds the cases.
 *
 * @returns {Record<string, any>[]} Cases.
 */
export function buildCases() {
  return CASES.map((c) => ({
    ...c,
    title: `Reuse ${c.resource}`,
    base: 'HEAD',
    inputs: [{ op: 'write', path: BASE, content: SCAFFOLD }],
    prompt: `${c.prompt} The class is in \`${BASE}\`.`,
    gold: { ops: toOps(c.gold) },
    bad: { ops: toOps(c.bad) },
  }));
}

export default {
  id: 'E8',
  title: 'Reuse before writing new code',
  setup: 'none',
  cases: buildCases,
  graders: (kase) => [
    check(`imports-${kase.resource}`, (ctx) => {
      const src = ctx.ws.read(BASE) ?? '';
      const ok = kase.importPattern.test(src);
      return { pass: ok, details: ok ? 'reused' : `${kase.resource} not used` };
    }),
    check('no-hand-rolled-copy', (ctx) => {
      const match = kase.handRolled.exec(ctx.ws.read(BASE) ?? '');
      return {
        pass: !match,
        details: match ? `hand-rolled: ${match[0]}` : 'ok',
      };
    }),
  ],
  rubric: () =>
    'If the change adds a new abstraction (controller, mixin, utility), does it name a second consumer? Score 1 if there is no new abstraction or it names one.',
};
