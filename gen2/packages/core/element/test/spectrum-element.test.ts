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
import { expect, spyOn } from '@storybook/test';
import type { Meta, StoryObj as Story } from '@storybook/web-components';

import {
  buildGroupedWarningArgs,
  installDevMode,
  recordAffectedElement,
  warningId,
} from '../spectrum-element.js';

export default {
  title: 'Utils/Dev validation/Dedup tests',
  tags: ['!autodocs', 'dev'],
  render: () => html`
    <div></div>
  `,
} as Meta;

// `warningId` builds the dedup key `window.__swc.warn` uses to suppress repeat
// warnings. Testing it directly guards the dedup-key fix (adding `message` to
// the key) without going through the batched console output.
export const WarningIdTest: Story = {
  play: async ({ step }) => {
    await step('distinct messages produce distinct dedup keys', () => {
      const first = warningId('swc-badge', 'api', 'default', 'first problem');
      const second = warningId('swc-badge', 'api', 'default', 'second problem');
      // Same localName/type/level, different message: the keys must differ so
      // the second warning is not suppressed. This is the behavior the
      // dedup-key fix restored.
      expect(first).not.toBe(second);
    });

    await step('an identical warning produces the same dedup key', () => {
      const first = warningId('swc-badge', 'api', 'default', 'same problem');
      const second = warningId('swc-badge', 'api', 'default', 'same problem');
      // A verbatim repeat collapses to one key, so it is deduplicated.
      expect(first).toBe(second);
    });

    await step('the key is localName:type:level:message, in that order', () => {
      expect(String(warningId('swc-badge', 'api', 'high', 'bad variant'))).toBe(
        'swc-badge:api:high:bad variant'
      );
    });
  },
};

// Builds a grouped-warning batch (the shape `window.__swc.warn` accumulates
// within a microtask).
const makeBatch = (
  count: number,
  numElements: number
): Parameters<typeof buildGroupedWarningArgs>[0] => ({
  message:
    '<swc-badge> expects "variant" to be one of: neutral. Received "banana".',
  url: 'https://spectrum-web-components.adobe.com/?path=/docs/components-badge--docs',
  localName: 'swc-badge',
  type: 'api',
  level: 'default',
  listedIssues: '',
  elements: Array.from({ length: numElements }, () =>
    document.createElement('div')
  ),
  count,
});

const elementArgs = (args: unknown[]): HTMLElement[] =>
  args.filter((arg): arg is HTMLElement => arg instanceof HTMLElement);

const countFromArgs = (args: unknown[]): number =>
  (args[args.length - 1] as { data: { count: number } }).data.count;

// `buildGroupedWarningArgs` produces the exact arguments `window.__swc.warn`
// passes to `console.warn` for a grouped warning. Testing it directly captures
// the grouped output (count line + element refs)
export const GroupedWarningTest: Story = {
  play: async ({ step }) => {
    await step('single element: "affected element", exactly one ref', () => {
      const args = buildGroupedWarningArgs(makeBatch(1, 1), false);
      expect(String(args[0])).toContain('Affected element:');
      expect(elementArgs(args).length).toBe(1);
      expect(countFromArgs(args)).toBe(1);
    });

    await step(
      'multiple, default: count line names the total, one representative ref',
      () => {
        const args = buildGroupedWarningArgs(makeBatch(12, 10), false);
        expect(String(args[0])).toContain('12 <swc-badge> elements affected:');
        // The default path surfaces exactly one live element ref, whatever the
        // count, so a table of N broken rows can't pin N DOM nodes.
        expect(elementArgs(args).length).toBe(1);
        expect(countFromArgs(args)).toBe(12);
      }
    );

    await step(
      'multiple, verbose: same count line, every collected ref',
      () => {
        const args = buildGroupedWarningArgs(makeBatch(12, 10), true);
        expect(String(args[0])).toContain('12 <swc-badge> elements affected:');
        // Verbose surfaces all collected refs; collection caps them at 10.
        expect(elementArgs(args).length).toBe(10);
        expect(countFromArgs(args)).toBe(12);
      }
    );
  },
};

// `recordAffectedElement` accumulates one `warn()` occurrence into its batch.
// It deduplicates by element identity so `count` reflects distinct affected
// elements, not the number of `warn()` calls.
export const WarningCountDedupTest: Story = {
  play: async ({ step }) => {
    const WARNING_ELEMENT_CAP = 10;

    await step(
      'one host warned repeatedly (e.g. several same-tag bad children) counts once',
      () => {
        const batch = makeBatch(0, 0);
        const host = document.createElement('div');
        // Simulate validateAllowedChildren emitting for three same-tag children
        // on the same host: identical message, same element, same microtask.
        recordAffectedElement(batch, host, WARNING_ELEMENT_CAP);
        recordAffectedElement(batch, host, WARNING_ELEMENT_CAP);
        recordAffectedElement(batch, host, WARNING_ELEMENT_CAP);
        expect(batch.count).toBe(1);
        expect(batch.elements.length).toBe(1);
      }
    );

    await step('distinct elements each count once', () => {
      const batch = makeBatch(0, 0);
      recordAffectedElement(
        batch,
        document.createElement('div'),
        WARNING_ELEMENT_CAP
      );
      recordAffectedElement(
        batch,
        document.createElement('div'),
        WARNING_ELEMENT_CAP
      );
      expect(batch.count).toBe(2);
      expect(batch.elements.length).toBe(2);
    });

    await step(
      'distinct elements past the cap still count, display list stays capped',
      () => {
        const batch = makeBatch(0, 0);
        for (let i = 0; i < 15; i += 1) {
          recordAffectedElement(
            batch,
            document.createElement('div'),
            WARNING_ELEMENT_CAP
          );
        }
        expect(batch.count).toBe(15);
        expect(batch.elements.length).toBe(WARNING_ELEMENT_CAP);
      }
    );

    await step('the dev-mode warning counts once even if repeated', () => {
      const batch = makeBatch(0, 0);
      recordAffectedElement(batch, undefined, WARNING_ELEMENT_CAP);
      recordAffectedElement(batch, undefined, WARNING_ELEMENT_CAP);
      expect(batch.count).toBe(1);
      expect(batch.elements.length).toBe(0);
    });
  },
};

const DEV_MODE_NOTICE = 'Spectrum Web Components is in dev mode';

// The dev-mode guide tells consumers to set `window.__swc` before the first
// component loads, including `DEBUG: false` to turn dev mode off. Running
// `installDevMode` again simulates that first load.
export const InstallDevModeTest: Story = {
  play: async ({ step }) => {
    const original = window.__swc;
    const consoleWarn = spyOn(console, 'warn').mockImplementation(() => {});
    // The dev-mode notice is batched and logged on the next microtask.
    const flushWarnings = (): Promise<void> => Promise.resolve();
    const loggedNotice = (): boolean =>
      consoleWarn.mock.calls.some((args) =>
        String(args[0]).includes(DEV_MODE_NOTICE)
      );

    try {
      await step(
        'keeps DEBUG: false set before load and skips the dev-mode notice',
        async () => {
          window.__swc = { DEBUG: false } as Window['__swc'];
          installDevMode();
          await flushWarnings();

          expect(window.__swc.DEBUG).toBe(false);
          expect(typeof window.__swc.warn).toBe('function');
          expect(loggedNotice()).toBe(false);
        }
      );

      await step(
        'turns DEBUG on and logs the dev-mode notice when nothing was set',
        async () => {
          consoleWarn.mockClear();
          // @ts-expect-error - simulate a page that set nothing before load
          window.__swc = undefined;
          installDevMode();
          await flushWarnings();

          expect(window.__swc.DEBUG).toBe(true);
          expect(loggedNotice()).toBe(true);
        }
      );

      await step('keeps other settings set before load', async () => {
        window.__swc = {
          verbose: true,
          ignoreWarningLocalNames: { 'swc-badge': true },
        } as unknown as Window['__swc'];
        installDevMode();
        await flushWarnings();

        expect(window.__swc.verbose).toBe(true);
        expect(window.__swc.ignoreWarningLocalNames['swc-badge']).toBe(true);
      });

      // A page that loads both generations keeps whichever `window.__swc`
      // installed last, so gen2 can take over one that gen1 installed first.
      await step('takes over a dev-mode API that gen1 installed', async () => {
        const firstGenWarn = (): void => {};
        window.__swc = {
          DEBUG: true,
          warn: firstGenWarn,
          issuedWarnings: new Set<BrandedSWCWarningID>([
            'sp-badge:api:default',
          ]),
          ignoreWarningLocalNames: {},
          ignoreWarningTypes: {
            default: false,
            accessibility: true,
            api: false,
          },
          ignoreWarningLevels: {
            default: false,
            low: false,
            medium: false,
            high: false,
            deprecation: false,
          },
        };
        installDevMode();
        await flushWarnings();
        consoleWarn.mockClear();

        expect(window.__swc.warn).not.toBe(firstGenWarn);
        expect(window.__swc.ignoreWarningTypes.accessibility).toBe(true);
        // eslint-disable-next-line swc/no-legacy-spectrum-names -- a gen1 element that shares window.__swc
        const element = document.createElement('sp-badge');
        window.__swc.warn(
          element,
          'Ignored by type.',
          'https://opensource.adobe.com/spectrum-web-components/components/badge/',
          {
            type: 'accessibility',
          }
        );
        window.__swc.warn(
          element,
          'Logged.',
          'https://opensource.adobe.com/spectrum-web-components/components/badge/'
        );
        await flushWarnings();
        expect(consoleWarn).toHaveBeenCalledTimes(1);
        expect(String(consoleWarn.mock.calls[0][0])).toContain('Logged.');
      });
    } finally {
      consoleWarn.mockRestore();
      window.__swc = original;
    }
  },
};
