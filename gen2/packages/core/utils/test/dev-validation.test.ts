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

import { html, ReactiveElement } from 'lit';
import type { Meta, StoryObj as Story } from '@storybook/web-components';
import { expect } from 'storybook/test';

import {
  isDebug,
  validateAllowedChildren,
  validateEnum,
  validateFinite,
  validateRequiredSlot,
  warnIf,
} from '../../utils.js';

const URL = 'https://spectrum-web-components.adobe.com/components/test/';

// Enables DEBUG mode and captures window.__swc.warn calls for the duration of `fn`.
async function withWarningSpy(
  fn: (warnCalls: unknown[][]) => void | Promise<void>,
  { debug = true }: { debug?: boolean } = {}
): Promise<void> {
  const originalDebug = window.__swc?.DEBUG;
  const originalWarn = window.__swc?.warn;
  const warnCalls: unknown[][] = [];
  window.__swc = {
    ...window.__swc,
    DEBUG: debug,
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

// A reactive element whose properties `validateEnum` can check, including one
// with an explicit `attribute` option and one without.
class EnumHost extends ReactiveElement {
  static override properties = {
    variant: {},
    size: { type: Number },
    fillStyle: { attribute: 'fill-style' },
    labelPosition: {},
  };
  declare variant: string;
  declare size: number;
  declare fillStyle: string;
  declare labelPosition: string;
}
const ENUM_HOST_TAG = 'dev-validation-enum-host';
if (!customElements.get(ENUM_HOST_TAG)) {
  customElements.define(ENUM_HOST_TAG, EnumHost);
}
const enumHost = (values: Partial<EnumHost>): EnumHost =>
  Object.assign(document.createElement(ENUM_HOST_TAG) as EnumHost, values);

export default {
  title: 'Utils/Dev validation/Tests',
  tags: ['!autodocs', 'dev'],
  render: () => html`
    <div></div>
  `,
} as Meta;

export const DevValidationTest: Story = {
  play: async ({ step }) => {
    await step('validateEnum warns for an invalid value', () =>
      withWarningSpy((warnCalls) => {
        const el = enumHost({ variant: 'bogus' });
        validateEnum(el, {
          property: 'variant',
          valid: ['positive', 'negative'],
          url: URL,
        });
        expect(warnCalls.length).toBeGreaterThan(0);
        expect(String(warnCalls[0]?.[1] || '')).toContain('variant');
      })
    );

    await step('validateEnum does not warn for a valid value', () =>
      withWarningSpy((warnCalls) => {
        const el = enumHost({ variant: 'positive' });
        validateEnum(el, {
          property: 'variant',
          valid: ['positive', 'negative'],
          url: URL,
        });
        expect(warnCalls.length).toBe(0);
      })
    );

    await step('validateEnum validates numeric enums', () =>
      withWarningSpy((warnCalls) => {
        const el = enumHost({ size: 100 });
        validateEnum(el, {
          property: 'size',
          valid: [100, 200],
          url: URL,
        });
        expect(warnCalls.length).toBe(0);
        el.size = 999;
        validateEnum(el, {
          property: 'size',
          valid: [100, 200],
          url: URL,
        });
        expect(String(warnCalls[0]?.[1] || '')).toContain('Received "999"');
      })
    );

    await step('validateEnum checks an explicit value over the property', () =>
      withWarningSpy((warnCalls) => {
        const el = enumHost({ size: 100 });
        validateEnum(el, {
          property: 'size',
          value: '999',
          valid: [100, 200],
          url: URL,
        });
        expect(String(warnCalls[0]?.[1] || '')).toContain('Received "999"');
      })
    );

    await step('validateEnum names the attribute Lit derives', () =>
      withWarningSpy((warnCalls) => {
        const el = enumHost({ fillStyle: 'bogus', labelPosition: 'bogus' });
        validateEnum(el, {
          property: 'fillStyle',
          valid: ['fill', 'outline'],
          url: URL,
        });
        validateEnum(el, {
          property: 'labelPosition',
          valid: ['top', 'side'],
          url: URL,
        });
        expect(String(warnCalls[0]?.[1])).toContain('expects "fill-style"');
        expect(warnCalls[0]?.[3]).toMatchObject({
          issues: ['fill-style="bogus"'],
        });
        // Without an `attribute` option, Lit lowercases the property name.
        expect(String(warnCalls[1]?.[1])).toContain('expects "labelposition"');
      })
    );

    await step('warnIf warns only when the condition is true', () =>
      withWarningSpy((warnCalls) => {
        const el = document.createElement('div');
        warnIf(el, false, 'should not fire', URL, {
          code: 'SWC-VALUE-INVALID',
        });
        expect(warnCalls.length).toBe(0);
        warnIf(el, true, 'required property missing', URL, {
          code: 'SWC-VALUE-INVALID',
        });
        expect(warnCalls.length).toBe(1);
        expect(String(warnCalls[0]?.[1] || '')).toContain('required property');
      })
    );

    await step('validateFinite warns only for NaN and infinities', () =>
      withWarningSpy((warnCalls) => {
        const el = document.createElement('div');
        validateFinite(el, 'value', 1, URL);
        expect(warnCalls.length).toBe(0);
        validateFinite(el, 'value', Number.NaN, URL);
        validateFinite(el, 'value', Number.POSITIVE_INFINITY, URL);
        expect(warnCalls.length).toBe(2);
        expect(warnCalls[0]?.[3]).toMatchObject({
          code: 'SWC-VALUE-NOT-FINITE',
          subject: 'value',
        });
      })
    );

    await step('validateRequiredSlot warns when the slot is empty', () =>
      withWarningSpy((warnCalls) => {
        const host = document.createElement('div');
        const shadow = host.attachShadow({ mode: 'open' });
        const slot = document.createElement('slot');
        shadow.append(slot);
        validateRequiredSlot(host, slot, 'label', URL);
        expect(warnCalls.length).toBeGreaterThan(0);
        expect(String(warnCalls[0]?.[1] || '')).toContain('label');
      })
    );

    await step(
      'validateRequiredSlot does not warn when content is assigned',
      () =>
        withWarningSpy((warnCalls) => {
          const host = document.createElement('div');
          const shadow = host.attachShadow({ mode: 'open' });
          const slot = document.createElement('slot');
          slot.name = 'label';
          shadow.append(slot);
          const content = document.createElement('span');
          content.slot = 'label';
          host.append(content);
          validateRequiredSlot(host, slot, 'label', URL);
          expect(warnCalls.length).toBe(0);
        })
    );

    await step(
      'validateAllowedChildren warns for a disallowed child element',
      () =>
        withWarningSpy((warnCalls) => {
          const host = document.createElement('div');
          const shadow = host.attachShadow({ mode: 'open' });
          const slot = document.createElement('slot');
          slot.name = 'heading';
          shadow.append(slot);
          const p = document.createElement('p');
          p.slot = 'heading';
          host.append(p);
          validateAllowedChildren(
            host,
            slot,
            ['h2', 'h3', 'h4', 'h5', 'h6'],
            'heading',
            URL
          );
          expect(warnCalls.length).toBeGreaterThan(0);
          expect(String(warnCalls[0]?.[1] || '')).toContain('<p>');
        })
    );

    await step(
      'validateAllowedChildren does not warn for an allowed child',
      () =>
        withWarningSpy((warnCalls) => {
          const host = document.createElement('div');
          const shadow = host.attachShadow({ mode: 'open' });
          const slot = document.createElement('slot');
          slot.name = 'heading';
          shadow.append(slot);
          const h2 = document.createElement('h2');
          h2.slot = 'heading';
          host.append(h2);
          validateAllowedChildren(
            host,
            slot,
            ['h2', 'h3', 'h4', 'h5', 'h6'],
            'heading',
            URL
          );
          expect(warnCalls.length).toBe(0);
        })
    );

    // Guards the DEBUG gate that `emitWarning` centralizes: with DEBUG off,
    // no helper may warn even for clearly invalid input. Without this, an
    // inverted/dropped gate would still pass every test above (they force
    // DEBUG on).
    await step('no helper warns when DEBUG is off', () =>
      withWarningSpy(
        (warnCalls) => {
          const el = enumHost({ variant: 'bogus' });
          validateEnum(el, {
            property: 'variant',
            valid: ['positive'],
            url: URL,
          });
          warnIf(el, true, 'should be gated by DEBUG', URL, {
            code: 'SWC-VALUE-INVALID',
          });

          const host = document.createElement('div');
          const shadow = host.attachShadow({ mode: 'open' });
          const slot = document.createElement('slot');
          shadow.append(slot);
          validateRequiredSlot(host, slot, 'label', URL);

          const headingHost = document.createElement('div');
          const headingShadow = headingHost.attachShadow({ mode: 'open' });
          const headingSlot = document.createElement('slot');
          headingSlot.name = 'heading';
          headingShadow.append(headingSlot);
          const p = document.createElement('p');
          p.slot = 'heading';
          headingHost.append(p);
          validateAllowedChildren(
            headingHost,
            headingSlot,
            ['h2'],
            'heading',
            URL
          );

          expect(warnCalls.length).toBe(0);
        },
        { debug: false }
      )
    );

    // The helpers rely on `window.__swc?.DEBUG` optional chaining, so a
    // production/no-debug environment where `__swc` was never created must not
    // throw a ReferenceError.
    await step('helpers do not throw when window.__swc is undefined', () => {
      const original = window.__swc;
      // @ts-expect-error - simulate an environment where __swc was never created
      window.__swc = undefined;
      try {
        const el = enumHost({ variant: 'bogus' });
        const host = document.createElement('div');
        const shadow = host.attachShadow({ mode: 'open' });
        const slot = document.createElement('slot');
        slot.name = 'heading';
        shadow.append(slot);
        const p = document.createElement('p');
        p.slot = 'heading';
        host.append(p);
        expect(() => {
          validateEnum(el, {
            property: 'variant',
            valid: ['positive'],
            url: URL,
          });
          warnIf(el, true, 'no throw', URL, {
            code: 'SWC-VALUE-INVALID',
          });
          validateRequiredSlot(host, null, 'label', URL);
          validateAllowedChildren(host, slot, ['h2'], 'heading', URL);
        }).not.toThrow();
      } finally {
        window.__swc = original;
      }
    });

    // `isDebug()` is the call-site guard for expensive checks. It mirrors the
    // same gate `emitWarning` uses, so it must track `window.__swc.DEBUG` and
    // stay safe when `__swc` was never created.
    await step('isDebug is true when DEBUG is on', () =>
      withWarningSpy(() => {
        expect(isDebug()).toBe(true);
      })
    );

    await step('isDebug is false when DEBUG is off', () =>
      withWarningSpy(
        () => {
          expect(isDebug()).toBe(false);
        },
        { debug: false }
      )
    );

    await step(
      'isDebug is false (no throw) when window.__swc is undefined',
      () => {
        const original = window.__swc;
        // @ts-expect-error - simulate an environment where __swc was never created
        window.__swc = undefined;
        try {
          expect(() => isDebug()).not.toThrow();
          expect(isDebug()).toBe(false);
        } finally {
          window.__swc = original;
        }
      }
    );

    await step('validateAllowedChildren warns once per disallowed child', () =>
      withWarningSpy((warnCalls) => {
        const host = document.createElement('div');
        const shadow = host.attachShadow({ mode: 'open' });
        const slot = document.createElement('slot');
        slot.name = 'heading';
        shadow.append(slot);
        const p = document.createElement('p');
        p.slot = 'heading';
        host.append(p);
        const span = document.createElement('span');
        span.slot = 'heading';
        host.append(span);
        validateAllowedChildren(
          host,
          slot,
          ['h2', 'h3', 'h4', 'h5', 'h6'],
          'heading',
          URL
        );
        expect(warnCalls.length).toBe(2);
      })
    );

    await step('validateRequiredSlot warns when the slot is null', () =>
      withWarningSpy((warnCalls) => {
        const host = document.createElement('div');
        validateRequiredSlot(host, null, 'label', URL);
        expect(warnCalls.length).toBeGreaterThan(0);
        expect(String(warnCalls[0]?.[1] || '')).toContain('label');
      })
    );

    await step('validateEnum forwards issues and merges caller options', () =>
      withWarningSpy((warnCalls) => {
        const el = enumHost({ variant: 'bogus' });
        validateEnum(el, {
          property: 'variant',
          valid: ['positive', 'negative'],
          url: URL,
          options: { type: 'accessibility', level: 'high' },
        });
        expect(warnCalls.length).toBe(1);
        const options = warnCalls[0]?.[3] as {
          issues?: string[];
          type?: string;
          level?: string;
        };
        expect(options?.issues).toContain('variant="bogus"');
        expect(options?.type).toBe('accessibility');
        expect(options?.level).toBe('high');
      })
    );
  },
};
