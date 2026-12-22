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

import { html, LitElement } from 'lit';
import { property } from 'lit/decorators.js';
import type { Meta, StoryObj as Story } from '@storybook/web-components';
import { expect } from 'storybook/test';

import { PressController } from '../../press-controller.js';

class TestPressHost extends LitElement {
  @property({ type: Boolean, reflect: true })
  public disabled = false;

  public readonly internals = this.attachInternals();
  public readonly press = new PressController(this, this.internals);

  protected override render() {
    return html`
      <slot></slot>
    `;
  }
}

class TestSpaceOnlyPressHost extends LitElement {
  @property({ type: Boolean, reflect: true })
  public locked = false;

  public cancelCount = 0;

  public readonly internals = this.attachInternals();
  public readonly press = new PressController(this, this.internals, {
    keys: [' '],
    isDisabled: () => this.locked,
    onCancel: () => {
      this.cancelCount += 1;
    },
  });

  protected override render() {
    return html`
      <button id="shadow-child" type="button">Shadow child</button>
      <slot></slot>
    `;
  }
}

class TestLetterPressHost extends LitElement {
  public readonly internals = this.attachInternals();
  public readonly press = new PressController(this, this.internals, {
    keys: ['a'],
  });

  protected override render() {
    return html`
      <slot></slot>
    `;
  }
}

if (!customElements.get('test-press-host')) {
  customElements.define('test-press-host', TestPressHost);
}

if (!customElements.get('test-space-only-press-host')) {
  customElements.define('test-space-only-press-host', TestSpaceOnlyPressHost);
}

if (!customElements.get('test-letter-press-host')) {
  customElements.define('test-letter-press-host', TestLetterPressHost);
}

function keyEvent(
  type: 'keydown' | 'keyup',
  key: string,
  init: KeyboardEventInit = {}
): KeyboardEvent {
  return new KeyboardEvent(type, {
    key,
    bubbles: true,
    composed: true,
    cancelable: true,
    ...init,
  });
}

export default {
  title: 'Controllers/Press controller/Tests',
  tags: ['!autodocs', 'dev'],
  render: () => html`
    <div></div>
  `,
} as Meta;

export const DefaultKeysPressAndReleaseTest: Story = {
  play: async ({ canvasElement, step }) => {
    const host = document.createElement('test-press-host') as TestPressHost;
    host.tabIndex = 0;
    canvasElement.appendChild(host);
    await host.updateComplete;

    await step(
      'Space sets :state(pressed) on keydown and clears on keyup',
      () => {
        host.dispatchEvent(keyEvent('keydown', ' '));
        expect(host.press.pressed, 'controller.pressed is true').toBe(true);
        expect(host.matches(':state(pressed)'), 'matches :state(pressed)').toBe(
          true
        );

        host.dispatchEvent(keyEvent('keyup', ' '));
        expect(host.press.pressed, 'controller.pressed is false').toBe(false);
        expect(
          host.matches(':state(pressed)'),
          'no longer matches :state(pressed)'
        ).toBe(false);
      }
    );

    await step(
      'Enter sets :state(pressed) on keydown and clears on keyup',
      () => {
        host.dispatchEvent(keyEvent('keydown', 'Enter'));
        expect(host.press.pressed).toBe(true);
        expect(host.matches(':state(pressed)')).toBe(true);

        host.dispatchEvent(keyEvent('keyup', 'Enter'));
        expect(host.press.pressed).toBe(false);
        expect(host.matches(':state(pressed)')).toBe(false);
      }
    );

    await step('non-activation keys do not set :state(pressed)', () => {
      for (const key of ['ArrowDown', 'Escape', 'Tab', 'a']) {
        host.dispatchEvent(keyEvent('keydown', key));
        expect(host.press.pressed, `${key} does not press`).toBe(false);
        expect(host.matches(':state(pressed)')).toBe(false);
      }
    });

    host.remove();
  },
};

export const ModifiedAndRepeatPressTest: Story = {
  play: async ({ canvasElement, step }) => {
    const host = document.createElement('test-press-host') as TestPressHost;
    host.tabIndex = 0;
    canvasElement.appendChild(host);
    await host.updateComplete;

    await step('modified presses are ignored', () => {
      const modifiers: KeyboardEventInit[] = [
        { shiftKey: true },
        { ctrlKey: true },
        { altKey: true },
        { metaKey: true },
      ];
      for (const mod of modifiers) {
        host.dispatchEvent(keyEvent('keydown', ' ', mod));
        expect(host.press.pressed).toBe(false);
        host.dispatchEvent(keyEvent('keydown', 'Enter', mod));
        expect(host.press.pressed).toBe(false);
      }
    });

    await step('repeat keydown alone does not enter pressed state', () => {
      host.dispatchEvent(keyEvent('keydown', ' ', { repeat: true }));
      expect(host.press.pressed).toBe(false);
      expect(host.matches(':state(pressed)')).toBe(false);
    });

    await step(
      'releasing the active key while a modifier is held still clears pressed',
      () => {
        host.dispatchEvent(keyEvent('keydown', ' '));
        expect(host.press.pressed).toBe(true);

        host.dispatchEvent(keyEvent('keyup', ' ', { shiftKey: true }));
        expect(host.press.pressed).toBe(false);
        expect(host.matches(':state(pressed)')).toBe(false);
      }
    );

    await step('Meta keyup clears pressed for macOS Cmd-chord releases', () => {
      host.dispatchEvent(keyEvent('keydown', ' '));
      expect(host.press.pressed).toBe(true);

      host.dispatchEvent(keyEvent('keyup', 'Meta'));
      expect(host.press.pressed).toBe(false);
      expect(host.matches(':state(pressed)')).toBe(false);
    });

    await step(
      'pressing or releasing a second activation key while Space is held does not prematurely release',
      () => {
        host.dispatchEvent(keyEvent('keydown', ' '));
        expect(host.press.pressed).toBe(true);

        host.dispatchEvent(keyEvent('keydown', 'Enter'));
        host.dispatchEvent(keyEvent('keyup', 'Enter'));
        expect(
          host.press.pressed,
          'releasing Enter does not clear a Space press'
        ).toBe(true);

        host.dispatchEvent(keyEvent('keyup', ' '));
        expect(host.press.pressed).toBe(false);
        expect(host.matches(':state(pressed)')).toBe(false);
      }
    );

    host.remove();
  },
};

export const BlurAndDisconnectCleanupTest: Story = {
  play: async ({ canvasElement, step }) => {
    const host = document.createElement('test-press-host') as TestPressHost;
    host.tabIndex = 0;
    canvasElement.appendChild(host);
    await host.updateComplete;

    await step('blur clears :state(pressed) mid-press', () => {
      host.focus();
      host.dispatchEvent(keyEvent('keydown', ' '));
      expect(host.matches(':state(pressed)')).toBe(true);

      host.blur();
      expect(host.press.pressed).toBe(false);
      expect(host.matches(':state(pressed)')).toBe(false);
    });

    await step('window blur clears :state(pressed) mid-press', () => {
      host.focus();
      host.dispatchEvent(keyEvent('keydown', ' '));
      expect(host.matches(':state(pressed)')).toBe(true);

      window.dispatchEvent(new Event('blur'));
      expect(host.press.pressed).toBe(false);
      expect(host.matches(':state(pressed)')).toBe(false);
    });

    await step(
      'disconnecting clears :state(pressed) and removes listeners',
      () => {
        host.dispatchEvent(keyEvent('keydown', 'Enter'));
        expect(host.matches(':state(pressed)')).toBe(true);

        host.remove();
        expect(host.press.pressed).toBe(false);
        expect(host.matches(':state(pressed)')).toBe(false);

        host.dispatchEvent(keyEvent('keydown', 'Enter'));
        expect(host.press.pressed, 'disconnected host ignores keydown').toBe(
          false
        );
      }
    );
  },
};

export const DisabledGuardsTest: Story = {
  play: async ({ canvasElement, step }) => {
    const host = document.createElement('test-press-host') as TestPressHost;
    host.tabIndex = 0;
    canvasElement.appendChild(host);
    await host.updateComplete;

    await step('disabled property suppresses pressed state', async () => {
      host.disabled = true;
      await host.updateComplete;

      host.dispatchEvent(keyEvent('keydown', ' '));
      expect(host.press.pressed).toBe(false);
      expect(host.matches(':state(pressed)')).toBe(false);
    });

    await step('aria-disabled="true" suppresses pressed state', async () => {
      host.disabled = false;
      host.setAttribute('aria-disabled', 'true');
      await host.updateComplete;

      host.dispatchEvent(keyEvent('keydown', 'Enter'));
      expect(host.press.pressed).toBe(false);
      expect(host.matches(':state(pressed)')).toBe(false);
      host.removeAttribute('aria-disabled');
    });

    await step(
      'becoming disabled mid-press clears :state(pressed)',
      async () => {
        host.dispatchEvent(keyEvent('keydown', ' '));
        expect(host.matches(':state(pressed)')).toBe(true);

        host.disabled = true;
        await host.updateComplete;
        expect(host.press.pressed).toBe(false);
        expect(host.matches(':state(pressed)')).toBe(false);
      }
    );

    host.remove();
  },
};

export const CustomOptionsAndNestedTargetTest: Story = {
  play: async ({ canvasElement, step }) => {
    const host = document.createElement(
      'test-space-only-press-host'
    ) as TestSpaceOnlyPressHost;
    host.tabIndex = 0;
    const nestedButton = document.createElement('button');
    nestedButton.textContent = 'Child';
    host.appendChild(nestedButton);
    canvasElement.appendChild(host);
    await host.updateComplete;

    await step(
      'custom keys option restricts pressed keys to Space only',
      () => {
        host.dispatchEvent(keyEvent('keydown', 'Enter'));
        expect(host.press.pressed, 'Enter is ignored').toBe(false);

        host.dispatchEvent(keyEvent('keydown', ' '));
        expect(host.press.pressed, 'Space triggers pressed').toBe(true);
        host.dispatchEvent(keyEvent('keyup', ' '));
        expect(host.press.pressed).toBe(false);
        expect(host.cancelCount, 'normal keyup does not invoke onCancel').toBe(
          0
        );
      }
    );

    await step(
      'custom isDisabled callback suppresses and clears pressed state',
      async () => {
        host.locked = true;
        await host.updateComplete;

        host.dispatchEvent(keyEvent('keydown', ' '));
        expect(host.press.pressed).toBe(false);

        host.locked = false;
        await host.updateComplete;
        host.dispatchEvent(keyEvent('keydown', ' '));
        expect(host.press.pressed).toBe(true);

        host.locked = true;
        await host.updateComplete;
        expect(host.press.pressed).toBe(false);
        expect(host.cancelCount, 'disabling mid-press invokes onCancel').toBe(
          1
        );
      }
    );

    await step(
      'onCancel fires on blur, window blur, Meta keyup, and disconnect',
      async () => {
        host.locked = false;
        await host.updateComplete;
        host.cancelCount = 0;

        host.focus();
        host.dispatchEvent(keyEvent('keydown', ' '));
        host.blur();
        expect(host.cancelCount, 'host blur invokes onCancel').toBe(1);

        host.focus();
        host.dispatchEvent(keyEvent('keydown', ' '));
        window.dispatchEvent(new Event('blur'));
        expect(host.cancelCount, 'window blur invokes onCancel').toBe(2);

        host.dispatchEvent(keyEvent('keydown', ' '));
        host.dispatchEvent(keyEvent('keyup', 'Meta'));
        expect(host.cancelCount, 'Meta keyup invokes onCancel').toBe(3);

        host.dispatchEvent(keyEvent('keydown', ' '));
        host.remove();
        expect(host.cancelCount, 'disconnect invokes onCancel').toBe(4);

        canvasElement.appendChild(host);
        await host.updateComplete;
      }
    );

    await step(
      'keydown from a slotted child does not press the host',
      async () => {
        host.locked = false;
        await host.updateComplete;

        nestedButton.dispatchEvent(keyEvent('keydown', ' '));
        expect(host.press.pressed).toBe(false);
        expect(host.matches(':state(pressed)')).toBe(false);
      }
    );

    await step(
      'keydown from a shadow-root child does not press the host',
      () => {
        const shadowChild = host.shadowRoot!.querySelector(
          '#shadow-child'
        ) as HTMLButtonElement;
        shadowChild.dispatchEvent(keyEvent('keydown', ' '));
        expect(host.press.pressed).toBe(false);
        expect(host.matches(':state(pressed)')).toBe(false);
      }
    );

    await step(
      'custom key releases by event.code when a modifier changes event.key',
      async () => {
        const letterHost = document.createElement(
          'test-letter-press-host'
        ) as TestLetterPressHost;
        letterHost.tabIndex = 0;
        canvasElement.appendChild(letterHost);
        await letterHost.updateComplete;

        letterHost.dispatchEvent(keyEvent('keydown', 'a', { code: 'KeyA' }));
        expect(letterHost.press.pressed).toBe(true);
        expect(letterHost.matches(':state(pressed)')).toBe(true);

        letterHost.dispatchEvent(
          keyEvent('keyup', 'A', { code: 'KeyA', shiftKey: true })
        );
        expect(letterHost.press.pressed).toBe(false);
        expect(letterHost.matches(':state(pressed)')).toBe(false);

        letterHost.dispatchEvent(keyEvent('keydown', 'a', { code: 'KeyA' }));
        expect(
          letterHost.press.pressed,
          'subsequent press works after code-matched release'
        ).toBe(true);
        letterHost.dispatchEvent(keyEvent('keyup', 'a', { code: 'KeyA' }));
        expect(letterHost.press.pressed).toBe(false);

        letterHost.remove();
      }
    );

    host.remove();
  },
};
