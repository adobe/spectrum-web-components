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
import { expect, waitFor } from 'storybook/test';

import '../stories/demo-hosts.js';

import preview from '../../../swc/.storybook/preview';
import type { DemoFieldDescriptionHost } from '../stories/demo-hosts.js';
import { meta as fieldDescriptionMeta } from '../stories/field-description-mixin.stories.js';
import {
  CombinedDescription,
  ErrorTextGating,
} from '../stories/field-description-mixin.stories.js';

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
  ...fieldDescriptionMeta.input,
  title: 'Mixins/Field description mixin/Tests',
  parameters: {
    ...fieldDescriptionMeta.input.parameters,
    docs: { disable: true, page: null },
  },
  tags: ['!autodocs', 'dev'],
});

// ──────────────────────────────────────────────────────────────
// TEST: Combined description sources
// ──────────────────────────────────────────────────────────────

export const CombinedDescriptionTest = meta.story({
  ...CombinedDescription.input,
  play: async ({ canvasElement, step }) => {
    const hosts = Array.from(
      canvasElement.querySelectorAll<DemoFieldDescriptionHost>(
        'demo-field-description-host'
      )
    );
    const [slottedOnly, combined] = hosts;

    await step('slotted description alone resolves to one element', () => {
      expect(slottedOnly.roleElement?.ariaDescribedByElements).toHaveLength(1);
    });

    await step(
      'shadow description is listed before the resolved external element',
      () => {
        const resolved = combined.roleElement?.ariaDescribedByElements ?? [];
        expect(resolved).toHaveLength(2);
        // The shadow description is an in-shadow element reference, so it is
        // identified by class rather than `closest()` (which cannot cross the
        // shadow boundary).
        expect(resolved[0]?.className).toContain('swc-FormFieldDescription');
        expect(resolved[1]?.id).toBe(
          'field-description-mixin-external-description'
        );
      }
    );
  },
});

// ──────────────────────────────────────────────────────────────
// TEST: Error text gated by invalid
// ──────────────────────────────────────────────────────────────

export const ErrorTextGatingTest = meta.story({
  ...ErrorTextGating.input,
  play: async ({ canvasElement, step }) => {
    const hosts = Array.from(
      canvasElement.querySelectorAll<DemoFieldDescriptionHost>(
        'demo-field-description-host'
      )
    );
    const [valid, invalid] = hosts;

    await step('valid host describedby excludes the error text', () => {
      expect(valid.roleElement?.ariaDescribedByElements).toHaveLength(1);
      expect(
        valid.shadowRoot?.querySelector('.swc-FormFieldErrorText')
      ).toBeNull();
    });

    await step(
      'invalid host replaces the description with the error text in describedby',
      () => {
        const resolved = invalid.roleElement?.ariaDescribedByElements ?? [];
        expect(resolved).toHaveLength(1);
        expect(resolved[0]?.className).toContain('swc-FormFieldErrorText');
        // The description is hidden while invalid: it leaves both the shadow
        // DOM and the describedby set, so no hidden text is announced.
        expect(
          invalid.shadowRoot?.querySelector('.swc-FormFieldErrorText')
        ).toBeTruthy();
        expect(
          invalid.shadowRoot?.querySelector('.swc-FormFieldDescription')
        ).toBeNull();
      }
    );

    await step(
      'clearing invalid restores the description in describedby',
      async () => {
        invalid.invalid = false;
        await invalid.updateComplete;
        const resolved = invalid.roleElement?.ariaDescribedByElements ?? [];
        expect(resolved).toHaveLength(1);
        expect(resolved[0]?.className).toContain('swc-FormFieldDescription');
        expect(
          invalid.shadowRoot?.querySelector('.swc-FormFieldErrorText')
        ).toBeNull();
      }
    );
  },
});

// ──────────────────────────────────────────────────────────────
// TEST: Invalid state presentation
// ──────────────────────────────────────────────────────────────

export const InvalidWithoutErrorTextTest = meta.story({
  name: 'Invalid without error text',
  render: () => html`
    <p id="field-description-no-error-external">External rules</p>
    <demo-field-description-host
      accessible-describedby="field-description-no-error-external"
    >
      <span slot="description">Choose a value from the list.</span>
    </demo-field-description-host>
  `,
  play: async ({ canvasElement, step }) => {
    const host = canvasElement.querySelector<DemoFieldDescriptionHost>(
      'demo-field-description-host'
    );
    const external = canvasElement.querySelector(
      '#field-description-no-error-external'
    );
    if (!host || !external) {
      throw new Error('Description host or external description not found');
    }
    await host.updateComplete;

    await step(
      'invalid without error text keeps the description visible and associated in the error color',
      async () => {
        host.invalid = true;
        await host.updateComplete;
        const description = host.shadowRoot?.querySelector(
          '.swc-FormFieldDescription'
        );
        expect(description).toBeVisible();
        expect(description && getComputedStyle(description).color).toBe(
          'rgb(215, 55, 63)'
        );
        expect(
          host.shadowRoot?.querySelector('.swc-FormFieldErrorText')
        ).toBeNull();
        expect(host.roleElement?.ariaDescribedByElements).toEqual([
          description,
          external,
        ]);
      }
    );

    await step(
      'adding error text replaces the description and removing it restores the description',
      async () => {
        const errorText = document.createElement('span');
        errorText.slot = 'error-text';
        errorText.textContent = 'Enter a valid value.';
        host.append(errorText);
        await waitFor(() =>
          expect(
            host.shadowRoot?.querySelector('.swc-FormFieldErrorText')
          ).toBeVisible()
        );
        expect(
          host.shadowRoot?.querySelector('.swc-FormFieldDescription')
        ).toBeNull();
        expect(host.roleElement?.ariaDescribedByElements).toEqual([
          host.shadowRoot?.querySelector('.swc-FormFieldErrorText'),
          external,
        ]);
        errorText.remove();
        await waitFor(() => {
          expect(
            host.shadowRoot?.querySelector('.swc-FormFieldErrorText')
          ).toBeNull();
          const description = host.shadowRoot?.querySelector(
            '.swc-FormFieldDescription'
          );
          expect(description).toBeVisible();
          expect(description && getComputedStyle(description).color).toBe(
            'rgb(215, 55, 63)'
          );
          expect(host.roleElement?.ariaDescribedByElements).toEqual([
            description,
            external,
          ]);
        });
      }
    );

    await step(
      'clearing invalid restores the normal description color and keeps its association',
      async () => {
        host.invalid = false;
        await host.updateComplete;
        const description = host.shadowRoot?.querySelector(
          '.swc-FormFieldDescription'
        );
        expect(description).toBeVisible();
        expect(description && getComputedStyle(description).color).toBe(
          getComputedStyle(host).color
        );
        expect(host.roleElement?.ariaDescribedByElements).toEqual([
          description,
          external,
        ]);
      }
    );
  },
});

export const InvalidPresentationTest = meta.story({
  render: () => html`
    <demo-field-description-host invalid>
      <span slot="description">Example description</span>
      <span slot="error-text">Enter a valid value</span>
    </demo-field-description-host>
  `,
  play: async ({ canvasElement, step }) => {
    const host = canvasElement.querySelector<DemoFieldDescriptionHost>(
      'demo-field-description-host'
    );

    await step('input has an accessible label', () => {
      const label = host?.shadowRoot?.querySelector('label');
      const input = host?.roleElement;
      expect(label?.getAttribute('for')).toBe(input?.id);
      expect(label?.textContent).toBe('Description');
    });

    await step('invalid input has visible invalid-state styling', () => {
      const input = host?.roleElement;
      expect(input).toBeTruthy();
      expect(input && getComputedStyle(input).borderColor).toBe(
        'rgb(215, 55, 63)'
      );
      const errorText = host?.shadowRoot?.querySelector(
        '.swc-FormFieldErrorText'
      );
      expect(errorText).toBeTruthy();
      expect(errorText && getComputedStyle(errorText).color).toBe(
        'rgb(215, 55, 63)'
      );
      expect(
        host?.shadowRoot?.querySelector('.swc-FormFieldDescription')
      ).toBeNull();
    });
  },
});

// ──────────────────────────────────────────────────────────────
// TEST: External accessible-describedby survives the invalid swap
// ──────────────────────────────────────────────────────────────

export const ErrorWithExternalDescribedbyTest = meta.story({
  render: () => html`
    <p id="field-description-mixin-invalid-external">External rules</p>
    <demo-field-description-host
      invalid
      accessible-describedby="field-description-mixin-invalid-external"
    >
      <span slot="description">Hidden while invalid</span>
      <span slot="error-text">Enter a valid value</span>
    </demo-field-description-host>
  `,
  play: async ({ canvasElement, step }) => {
    const host = canvasElement.querySelector<DemoFieldDescriptionHost>(
      'demo-field-description-host'
    );

    await step(
      'invalid host references the error and the external element, not the description',
      () => {
        const resolved = host?.roleElement?.ariaDescribedByElements ?? [];
        expect(resolved).toHaveLength(2);
        expect(resolved[0]?.className).toContain('swc-FormFieldErrorText');
        expect(resolved[1]?.id).toBe(
          'field-description-mixin-invalid-external'
        );
        expect(
          host?.shadowRoot?.querySelector('.swc-FormFieldDescription')
        ).toBeNull();
      }
    );
  },
});

// ──────────────────────────────────────────────────────────────
// TEST: errorIcon option
// ──────────────────────────────────────────────────────────────

export const ErrorIconTest = meta.story({
  render: () => html`
    <demo-field-description-host id="with-error-text" invalid show-error-icon>
      <span slot="description">Description</span>
      <span slot="error-text">Enter a valid value</span>
    </demo-field-description-host>
    <demo-field-description-host id="with-description" invalid show-error-icon>
      <span slot="description">Description</span>
    </demo-field-description-host>
    <demo-field-description-host
      id="bare"
      invalid
      show-error-icon
    ></demo-field-description-host>
    <demo-field-description-host id="no-icon" invalid>
      <span slot="description">Description</span>
    </demo-field-description-host>
  `,
  play: async ({ canvasElement, step }) => {
    const get = (id: string) =>
      canvasElement.querySelector<DemoFieldDescriptionHost>(`#${id}`)!;
    const icon = (host: DemoFieldDescriptionHost) =>
      host.shadowRoot?.querySelector('.swc-FormFieldErrorText-icon');
    const describedBy = (host: DemoFieldDescriptionHost) =>
      host.roleElement?.ariaDescribedByElements ?? [];

    await step('the icon precedes the error text', () => {
      const host = get('with-error-text');
      expect(
        host.shadowRoot?.querySelector(
          '.swc-FormFieldErrorText .demo-error-icon'
        )
      ).toBeTruthy();
      expect(describedBy(host)).toHaveLength(1);
    });

    await step('the icon accompanies a description with no error text', () => {
      const host = get('with-description');
      expect(
        host.shadowRoot?.querySelector(
          '.swc-FormFieldDescription--invalid .swc-FormFieldErrorText-icon'
        )
      ).toBeTruthy();
      expect(
        host.shadowRoot?.querySelector('slot[name="description"]')
      ).toBeTruthy();
      expect(describedBy(host)).toHaveLength(1);
    });

    await step('the icon shows alone and describes nothing', () => {
      const host = get('bare');
      expect(icon(host)).toBeTruthy();
      expect(describedBy(host)).toHaveLength(0);
    });

    await step('the icon wrapper is hidden from assistive technology', () => {
      for (const id of ['with-error-text', 'with-description', 'bare']) {
        expect(icon(get(id))).toHaveAttribute('aria-hidden', 'true');
      }
    });

    await step('without an errorIcon, no icon wrapper renders', () => {
      expect(icon(get('no-icon'))).toBeNull();
    });
  },
});

// ──────────────────────────────────────────────────────────────
// TEST: Unresolved accessible-describedby DEBUG warning
// ──────────────────────────────────────────────────────────────

const UNRESOLVED_PHRASE = '"accessible-describedby" references';

function appendExternalDescribedbyTarget(): HTMLElement {
  const el = document.createElement('p');
  el.id = 'field-description-unresolved-external';
  el.textContent = 'External description';
  document.body.append(el);
  return el;
}

export const UnresolvedDescribedbyTest = meta.story({
  render: () => html`
    <span></span>
  `,
  play: async ({ step }) => {
    await step(
      'warns and names the id when accessible-describedby resolves to nothing',
      () =>
        withWarningSpy(async (warnCalls) => {
          const host = document.createElement('demo-field-description-host');
          host.setAttribute('accessible-describedby', 'does-not-exist');
          document.body.append(host);
          await (host as DemoFieldDescriptionHost).updateComplete;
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
        const external = appendExternalDescribedbyTarget();
        const host = document.createElement('demo-field-description-host');
        host.setAttribute(
          'accessible-describedby',
          'field-description-unresolved-external'
        );
        document.body.append(host);
        await (host as DemoFieldDescriptionHost).updateComplete;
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
          const external = appendExternalDescribedbyTarget();
          const host = document.createElement('demo-field-description-host');
          host.setAttribute(
            'accessible-describedby',
            'field-description-unresolved-external missing-one'
          );
          document.body.append(host);
          await (host as DemoFieldDescriptionHost).updateComplete;
          const messages = warnCalls.map((c) => String(c?.[1] ?? ''));
          const unresolvedMsg = messages.find((m) =>
            m.includes(UNRESOLVED_PHRASE)
          );
          expect(unresolvedMsg).toBeTruthy();
          expect(unresolvedMsg).toContain('"missing-one"');
          expect(unresolvedMsg).not.toContain(
            '"field-description-unresolved-external"'
          );
          external.remove();
          host.remove();
        })
    );
  },
});
