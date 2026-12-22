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
 * Differential test for `SlotTextController`: its first check reads the
 * host's light DOM children (`checkInitialContent`), and later checks read
 * the slot's flattened assigned nodes (`handleSlotChange`). Both must give
 * the same answer for the same content, or a component's layout changes on
 * the first `slotchange` without any content change. fast-check generates
 * the light DOM, including a `<slot>` forwarded from an outer shadow root.
 */

import type { ReactiveController, ReactiveElement } from 'lit';
import { html } from 'lit';
import type { Meta, StoryObj as Story } from '@storybook/web-components';
import fc from 'fast-check';
import { expect } from 'storybook/test';

import { SlotTextController } from '../../slot-text-controller.js';

/** A plain element with a default and a `label` slot, hosting controllers. */
class DiffHost extends HTMLElement {
  public readonly controllers: ReactiveController[] = [];

  constructor() {
    super();
    this.attachShadow({ mode: 'open' }).innerHTML =
      '<slot></slot><slot name="label"></slot>';
  }

  public addController(controller: ReactiveController): void {
    this.controllers.push(controller);
  }

  public requestUpdate(): void {}

  public connectedCallback(): void {
    for (const controller of this.controllers) {
      controller.hostConnected?.();
    }
  }
}

if (!customElements.get('demo-slot-text-diff-host')) {
  customElements.define('demo-slot-text-diff-host', DiffHost);
}

type Child =
  | { kind: 'text'; text: string }
  | { kind: 'comment'; text: string }
  | { kind: 'element'; slot: string | null; excluded: boolean }
  | { kind: 'forwarded-slot'; slot: string | null; fallback: Child[] };

const leaf: fc.Arbitrary<Child> = fc.oneof(
  fc
    .constantFrom('', ' ', '\n\t', 'Label', ' Save ')
    .map((text): Child => ({ kind: 'text', text })),
  fc
    .constantFrom('', 'lit-part', '?lit$123$')
    .map((text): Child => ({ kind: 'comment', text })),
  fc.record({
    kind: fc.constant('element' as const),
    slot: fc.constantFrom(null, 'label', 'other'),
    excluded: fc.boolean(),
  })
);

const child: fc.Arbitrary<Child> = fc.oneof(
  { weight: 4, arbitrary: leaf },
  {
    weight: 1,
    arbitrary: fc.record({
      kind: fc.constant('forwarded-slot' as const),
      slot: fc.constantFrom(null, 'label'),
      fallback: fc.array(leaf, { maxLength: 2 }),
    }),
  }
);

function build(spec: Child, doc: Document): Node {
  switch (spec.kind) {
    case 'text':
      return doc.createTextNode(spec.text);
    case 'comment':
      return doc.createComment(spec.text);
    case 'element': {
      const element = doc.createElement('span');
      element.textContent = 'x';
      if (spec.slot) {
        element.slot = spec.slot;
      }
      if (spec.excluded) {
        element.className = 'icon';
      }
      return element;
    }
    case 'forwarded-slot': {
      const slot = doc.createElement('slot');
      if (spec.slot) {
        slot.slot = spec.slot;
      }
      slot.append(...spec.fallback.map((item) => build(item, doc)));
      return slot;
    }
  }
}

interface Result {
  initial: boolean;
  afterSlotchange: boolean;
}

/**
 * Renders `children` into a host that sits in an outer shadow root (so a
 * `<slot>` child forwards the outer element's light DOM), and reads both
 * checks for the default and the `label` slot.
 */
function evaluate(
  canvas: HTMLElement,
  children: Child[],
  outerChildren: Child[]
): { defaultSlot: Result; labelSlot: Result } {
  canvas.replaceChildren();
  const outer = document.createElement('div');
  outer.append(...outerChildren.map((item) => build(item, document)));
  canvas.append(outer);
  const root = outer.attachShadow({ mode: 'open' });

  const host = document.createElement('demo-slot-text-diff-host') as DiffHost;
  const asHost = host as unknown as ReactiveElement;
  const defaultText = new SlotTextController(asHost, {
    excludeSelectors: ['.icon'],
  });
  const labelText = new SlotTextController(asHost, {
    slotName: 'label',
    excludeSelectors: ['.icon'],
  });
  host.append(...children.map((item) => build(item, document)));
  root.append(host);

  const read = (controller: SlotTextController, selector: string): Result => {
    const initial = controller.hasContent;
    controller.handleSlotChange({
      target: host.shadowRoot!.querySelector(selector),
    } as unknown as Event);
    return { initial, afterSlotchange: controller.hasContent };
  };
  const result = {
    defaultSlot: read(defaultText, 'slot:not([name])'),
    labelSlot: read(labelText, 'slot[name="label"]'),
  };
  host.controllers.forEach((controller) => controller.hostDisconnected?.());
  canvas.replaceChildren();
  return result;
}

export default {
  title: 'Controllers/Slot text controller/Differential tests',
  tags: ['!autodocs', 'dev'],
  parameters: { docs: { disable: true, page: null } },
  render: () => html`
    <div></div>
  `,
} as Meta;

export const InitialMatchesSlotchangeTest: Story = {
  play: async ({ canvasElement, step }) => {
    await step(
      'the first check and slotchange agree on light DOM content',
      () => {
        fc.assert(
          fc.property(
            // Known bug, fixed in #6982: an empty forwarded slot counts as
            // content in the first check only (see the next step). Generate
            // forwarded slots again once #6982 lands.
            fc.array(
              child.filter((c) => c.kind !== 'forwarded-slot'),
              { maxLength: 6 }
            ),
            fc.array(leaf, { maxLength: 3 }),
            (children, outerChildren) => {
              const { defaultSlot, labelSlot } = evaluate(
                canvasElement,
                children,
                outerChildren
              );
              expect(defaultSlot.initial, 'default slot').toBe(
                defaultSlot.afterSlotchange
              );
              expect(labelSlot.initial, 'label slot').toBe(
                labelSlot.afterSlotchange
              );
            }
          )
        );
      }
    );

    // Found by this test. Known bug, fixed in #6982: replace the `rejects`
    // wrapper with the plain assertion once #6982 lands.
    await step(
      'an empty forwarded slot agrees too (known bug, fixed in #6982)',
      async () => {
        const { defaultSlot } = evaluate(
          canvasElement,
          [{ kind: 'forwarded-slot', slot: null, fallback: [] }],
          []
        );
        await expect(
          (async () => {
            expect(defaultSlot.initial).toBe(defaultSlot.afterSlotchange);
          })()
        ).rejects.toThrow();
      }
    );
  },
};
