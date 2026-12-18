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

import { html } from 'lit';
import { expect } from 'storybook/test';

import '../stories/demo-hosts.js';

import preview from '../../../swc/.storybook/preview';
import type { DemoLabellingHost } from '../stories/demo-hosts.js';
import { meta as labellingMeta } from '../stories/labelling-mixin.stories.js';
import { NameSourcePrecedence } from '../stories/labelling-mixin.stories.js';

// Enables DEBUG mode and captures window.__swc.warn calls for the duration of `fn`.
async function withWarningSpy(
  fn: (warnCalls: unknown[][]) => void | Promise<void>
): Promise<void> {
  const originalDebug = window.__swc?.DEBUG;
  const originalWarn = window.__swc?.warn;
  const warnCalls: unknown[][] = [];
  window.__swc = {
    ...window.__swc,
    DEBUG: true,
    warn: (...args: unknown[]) => {
      warnCalls.push(args);
    },
  } as Window['__swc'];
  try {
    await fn(warnCalls);
  } finally {
    window.__swc = {
      ...window.__swc,
      DEBUG: originalDebug,
      warn: originalWarn,
    } as Window['__swc'];
  }
}

const meta = preview.meta({
  ...labellingMeta.input,
  title: 'Mixins/Labelling mixin/Tests',
  parameters: {
    ...labellingMeta.input.parameters,
    docs: { disable: true, page: null },
  },
  tags: ['!autodocs', 'dev'],
});

// ──────────────────────────────────────────────────────────────
// TEST: Name source precedence
// ──────────────────────────────────────────────────────────────

export const NameSourcePrecedenceTest = meta.story({
  ...NameSourcePrecedence.input,
  play: async ({ canvasElement, step }) => {
    const hosts = canvasElement.querySelectorAll<DemoLabellingHost>(
      'demo-labelling-host'
    );
    const [slotOnly, labelOnly, labelledbyWins] = Array.from(hosts);

    await step('slotted label renders as a real <label for>', () => {
      const label = slotOnly.shadowRoot?.querySelector('label');
      expect(label).toBeTruthy();
      expect(label?.getAttribute('for')).toBe(slotOnly.roleElement?.id);
      expect(slotOnly.roleElement?.hasAttribute('aria-label')).toBe(false);
      expect(slotOnly.roleElement?.ariaLabelledByElements).toBeNull();
    });

    await step('accessible-label sets aria-label, not a <label for>', () => {
      expect(labelOnly.shadowRoot?.querySelector('label')).toBeNull();
      expect(labelOnly.roleElement?.getAttribute('aria-label')).toBe(
        'Accessible label example'
      );
    });

    await step(
      'accessible-labelledby resolves the external naming elements',
      () => {
        expect(labelledbyWins.roleElement?.hasAttribute('aria-label')).toBe(
          false
        );
        expect(labelledbyWins.shadowRoot?.querySelector('label')).toBeNull();
        const resolved = labelledbyWins.roleElement?.ariaLabelledByElements;
        expect(resolved).toHaveLength(2);
        expect(resolved?.map((el) => el.id)).toEqual([
          'labelling-mixin-row-header',
          'labelling-mixin-col-header',
        ]);
      }
    );
  },
});

// ──────────────────────────────────────────────────────────────
// TEST: Missing accessible-name DEBUG warning
// ──────────────────────────────────────────────────────────────

export const MissingAccessibleNameTest = meta.story({
  render: () => html`
    <span></span>
  `,
  play: async ({ step }) => {
    await step('warns when no source resolves to a name', () =>
      withWarningSpy(async (warnCalls) => {
        const host = document.createElement('demo-labelling-host');
        document.body.append(host);
        await (host as DemoLabellingHost).updateComplete;
        const messages = warnCalls.map((c) => String(c?.[1] ?? ''));
        expect(messages.some((m) => m.includes('accessible name'))).toBe(true);
        host.remove();
      })
    );

    await step('does not warn when accessible-label is set', () =>
      withWarningSpy(async (warnCalls) => {
        const host = document.createElement('demo-labelling-host');
        host.setAttribute('accessible-label', 'Named');
        document.body.append(host);
        await (host as DemoLabellingHost).updateComplete;
        const messages = warnCalls.map((c) => String(c?.[1] ?? ''));
        expect(messages.some((m) => m.includes('accessible name'))).toBe(false);
        host.remove();
      })
    );
    for (const placeholder of ['', 'Enter your name']) {
      await step(
        `reads the host placeholder directly when ${placeholder ? 'nonempty' : 'empty'}`,
        () =>
          withWarningSpy(async (warnCalls) => {
            const host = document.createElement('demo-labelling-host');
            host.setAttribute('placeholder', placeholder);
            document.body.append(host);
            await host.updateComplete;
            const messages = warnCalls.map((call) => String(call?.[1] ?? ''));
            expect(
              messages.some((message) =>
                message.includes('named only by its placeholder')
              )
            ).toBe(Boolean(placeholder));
            expect(
              messages.some((message) =>
                message.includes('requires an accessible name')
              )
            ).toBe(!placeholder);
            host.remove();
          })
      );
    }
    await step('a labelled host with a placeholder does not warn', () =>
      withWarningSpy(async (warnCalls) => {
        const host = document.createElement('demo-labelling-host');
        host.setAttribute('placeholder', 'Enter your name');
        host.setAttribute('accessible-label', 'Name');
        document.body.append(host);
        await host.updateComplete;
        const messages = warnCalls.map((call) => String(call?.[1] ?? ''));
        expect(
          messages.some(
            (message) =>
              message.includes('requires an accessible name') ||
              message.includes('named only by its placeholder')
          )
        ).toBe(false);
        host.remove();
      })
    );
  },
});

// ──────────────────────────────────────────────────────────────
// TEST: Label with no labelable control
// ──────────────────────────────────────────────────────────────

export const NoControlLabelTest = meta.story({
  render: () => html`
    <demo-labelling-host id="with-control">
      <span slot="label">Linked</span>
    </demo-labelling-host>
    <demo-labelling-host id="no-control" no-control>
      <span slot="label">Unlinked</span>
    </demo-labelling-host>
  `,
  parameters: {
    // reason: the `no-control` host keeps its inner input but renders an unlinked `<span>` label, so axe's `label` fails by design.
    a11y: { test: 'todo' },
  },
  play: async ({ canvasElement, step }) => {
    const get = (id: string) =>
      canvasElement.querySelector<DemoLabellingHost>(`#${id}`)!;

    await step('a forId renders a `<label for>`', () => {
      const label = get('with-control').shadowRoot?.querySelector(
        'label.swc-FormFieldLabel'
      );
      expect(label?.getAttribute('for')).toBe('demo-labelling-host-input');
    });

    await step('an undefined forId renders a `<span>` label', () => {
      const root = get('no-control').shadowRoot;
      expect(root?.querySelector('label')).toBeNull();
      const label = root?.querySelector('span.swc-FormFieldLabel');
      expect(label).toBeTruthy();
      expect(label?.querySelector('slot[name="label"]')).toBeTruthy();
    });
  },
});

// ──────────────────────────────────────────────────────────────
// TEST: Detached host resolves accessible-labelledby without throwing
// ──────────────────────────────────────────────────────────────

export const DetachedHostTest = meta.story({
  render: () => html`
    <span></span>
  `,
  play: async ({ step }) => {
    await step(
      'resolving accessible-labelledby after the host is removed does not throw',
      async () => {
        const host = document.createElement(
          'demo-labelling-host'
        ) as DemoLabellingHost;
        host.setAttribute('accessible-labelledby', 'labelling-mixin-detached');
        document.body.append(host);
        await host.updateComplete;
        host.remove();
        // A reactive change after disconnect flushes another update, which
        // re-resolves the labelledby ids against the now-detached root:
        // getRootNode() returns the host element, which has no getElementById.
        host.accessibleLabel = 'Detached';
        await host.updateComplete;
        expect(host.roleElement?.ariaLabelledByElements).toBeNull();
      }
    );
  },
});

// ──────────────────────────────────────────────────────────────
// TEST: Conflicting label sources DEBUG warning (WCAG 2.5.3)
// ──────────────────────────────────────────────────────────────

/** Appends a slotted `label` with the given text to `host`. */
function appendSlottedLabel(
  host: DemoLabellingHost,
  text = 'Visible label'
): void {
  const slotted = document.createElement('span');
  slotted.slot = 'label';
  slotted.textContent = text;
  host.append(slotted);
}

/**
 * Appends an external element with `id="label-conflict-external"` to
 * `document.body` and returns it. Callers should `remove()` it afterward.
 */
function appendExternalLabelledbyTarget(): HTMLElement {
  const external = document.createElement('div');
  external.id = 'label-conflict-external';
  external.textContent = 'External label';
  document.body.append(external);
  return external;
}

const CONFLICT_PHRASE =
  'sets both "accessible-labelledby" and "accessible-label"';
const IGNORED_PHRASE = '"accessible-label" is ignored';
const UNRESOLVED_PHRASE = 'resolve to an element';

// ──────────────────────────────────────────────────────────────
// TEST: Unresolved accessible-labelledby DEBUG warning
// ──────────────────────────────────────────────────────────────

export const UnresolvedLabelledbyTest = meta.story({
  render: () => html`
    <span></span>
  `,
  play: async ({ step }) => {
    await step(
      'warns and names the id when accessible-labelledby resolves to nothing',
      () =>
        withWarningSpy(async (warnCalls) => {
          const host = document.createElement('demo-labelling-host');
          host.setAttribute('accessible-labelledby', 'does-not-exist');
          document.body.append(host);
          await (host as DemoLabellingHost).updateComplete;
          const messages = warnCalls.map((c) => String(c?.[1] ?? ''));
          expect(
            messages.some(
              (m) =>
                m.includes(UNRESOLVED_PHRASE) && m.includes('"does-not-exist"')
            )
          ).toBe(true);
          host.remove();
        })
    );

    await step('does not warn when the referenced id resolves', () =>
      withWarningSpy(async (warnCalls) => {
        const external = appendExternalLabelledbyTarget();
        const host = document.createElement('demo-labelling-host');
        host.setAttribute('accessible-labelledby', 'label-conflict-external');
        document.body.append(host);
        await (host as DemoLabellingHost).updateComplete;
        const messages = warnCalls.map((c) => String(c?.[1] ?? ''));
        expect(messages.some((m) => m.includes(UNRESOLVED_PHRASE))).toBe(false);
        external.remove();
        host.remove();
      })
    );

    await step(
      'names only the unresolved id when some resolve and some do not',
      () =>
        withWarningSpy(async (warnCalls) => {
          const external = appendExternalLabelledbyTarget();
          const host = document.createElement('demo-labelling-host');
          host.setAttribute(
            'accessible-labelledby',
            'label-conflict-external missing-one'
          );
          document.body.append(host);
          await (host as DemoLabellingHost).updateComplete;
          const messages = warnCalls.map((c) => String(c?.[1] ?? ''));
          const unresolvedMsg = messages.find((m) =>
            m.includes(UNRESOLVED_PHRASE)
          );
          expect(unresolvedMsg).toBeTruthy();
          expect(unresolvedMsg).toContain('"missing-one"');
          expect(unresolvedMsg).not.toContain('"label-conflict-external"');
          external.remove();
          host.remove();
        })
    );
  },
});

export const LabelConflictTest = meta.story({
  render: () => html`
    <span></span>
  `,
  play: async ({ step }) => {
    await step(
      'warns when both accessible-label and accessible-labelledby are set',
      () =>
        withWarningSpy(async (warnCalls) => {
          const external = appendExternalLabelledbyTarget();
          const host = document.createElement('demo-labelling-host');
          host.setAttribute('accessible-label', 'Different text');
          host.setAttribute('accessible-labelledby', 'label-conflict-external');
          document.body.append(host);
          await (host as DemoLabellingHost).updateComplete;
          const messages = warnCalls.map((c) => String(c?.[1] ?? ''));
          expect(
            messages.some(
              (m) => m.includes(CONFLICT_PHRASE) && m.includes(IGNORED_PHRASE)
            )
          ).toBe(true);
          external.remove();
          host.remove();
        })
    );

    await step(
      'still warns when a slotted visible label is also present (the label + labelledby conflict remains)',
      () =>
        withWarningSpy(async (warnCalls) => {
          const external = appendExternalLabelledbyTarget();
          const host = document.createElement('demo-labelling-host');
          host.setAttribute('accessible-label', 'Different text');
          host.setAttribute('accessible-labelledby', 'label-conflict-external');
          appendSlottedLabel(host);
          document.body.append(host);
          await (host as DemoLabellingHost).updateComplete;
          const messages = warnCalls.map((c) => String(c?.[1] ?? ''));
          expect(
            messages.some(
              (m) => m.includes(CONFLICT_PHRASE) && m.includes(IGNORED_PHRASE)
            )
          ).toBe(true);
          external.remove();
          host.remove();
        })
    );

    await step(
      'does not warn when a visible label is paired with accessible-label (the recommended WCAG 2.5.3 pattern)',
      () =>
        withWarningSpy(async (warnCalls) => {
          const host = document.createElement('demo-labelling-host');
          host.setAttribute('accessible-label', 'Query products');
          appendSlottedLabel(host, 'Query');
          document.body.append(host);
          await (host as DemoLabellingHost).updateComplete;
          const messages = warnCalls.map((c) => String(c?.[1] ?? ''));
          expect(messages.some((m) => m.includes(CONFLICT_PHRASE))).toBe(false);
          host.remove();
        })
    );

    await step(
      'does not warn when a visible label is paired with accessible-labelledby',
      () =>
        withWarningSpy(async (warnCalls) => {
          const external = appendExternalLabelledbyTarget();
          const host = document.createElement('demo-labelling-host');
          host.setAttribute('accessible-labelledby', 'label-conflict-external');
          appendSlottedLabel(host);
          document.body.append(host);
          await (host as DemoLabellingHost).updateComplete;
          const messages = warnCalls.map((c) => String(c?.[1] ?? ''));
          expect(messages.some((m) => m.includes(CONFLICT_PHRASE))).toBe(false);
          external.remove();
          host.remove();
        })
    );

    await step('does not warn when accessible-label is the only source', () =>
      withWarningSpy(async (warnCalls) => {
        const host = document.createElement('demo-labelling-host');
        host.setAttribute('accessible-label', 'Named');
        document.body.append(host);
        await (host as DemoLabellingHost).updateComplete;
        const messages = warnCalls.map((c) => String(c?.[1] ?? ''));
        expect(messages.some((m) => m.includes(CONFLICT_PHRASE))).toBe(false);
        host.remove();
      })
    );

    await step('does not warn when a slotted label is the only source', () =>
      withWarningSpy(async (warnCalls) => {
        const host = document.createElement('demo-labelling-host');
        appendSlottedLabel(host);
        document.body.append(host);
        await (host as DemoLabellingHost).updateComplete;
        const messages = warnCalls.map((c) => String(c?.[1] ?? ''));
        expect(messages.some((m) => m.includes(CONFLICT_PHRASE))).toBe(false);
        host.remove();
      })
    );

    await step(
      'does not warn when accessible-labelledby is the only source',
      () =>
        withWarningSpy(async (warnCalls) => {
          const external = appendExternalLabelledbyTarget();
          const host = document.createElement('demo-labelling-host');
          host.setAttribute('accessible-labelledby', 'label-conflict-external');
          document.body.append(host);
          await (host as DemoLabellingHost).updateComplete;
          const messages = warnCalls.map((c) => String(c?.[1] ?? ''));
          expect(messages.some((m) => m.includes(CONFLICT_PHRASE))).toBe(false);
          external.remove();
          host.remove();
        })
    );
  },
});
