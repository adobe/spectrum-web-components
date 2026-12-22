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

import { html, type ReactiveElement } from 'lit';
import type { Meta, StoryObj as Story } from '@storybook/web-components';
import { takeStoryProblems } from '@swc-test-helpers/dom';
import { expect, waitFor } from 'storybook/test';

import { PageScrollLockController } from '../../controllers/page-scroll-lock-controller/src/page-scroll-lock.js';
import { SpectrumElement } from '../../element/spectrum-element.js';
import {
  collectInvariantViolations,
  installInvariantMonitor,
  scheduleInvariantCheck,
} from '../dev-invariants.js';
import { warnIf } from '../dev-validation.js';
import {
  registerDismissible,
  unregisterDismissible,
} from '../dismissible-stack.js';
import { docsUrl } from '../docs-href.js';

export default {
  title: 'Utils/Dev invariants/Tests',
  tags: ['!autodocs', 'dev'],
  render: () => html`
    <div></div>
  `,
} as Meta;

const codesIn = (root: Document | ShadowRoot): string[] =>
  collectInvariantViolations(root).map(({ code }) => code);

/** A fresh shadow root to seed markup into, so other stories don't interfere. */
const seed = (canvas: HTMLElement, markup: string): ShadowRoot => {
  const host = document.createElement('div');
  canvas.append(host);
  const root = host.attachShadow({ mode: 'open' });
  root.innerHTML = markup;
  return root;
};

// Each seeded violation must be reported, and the clean version must not.
export const StateInvariantsTest: Story = {
  play: async ({ canvasElement, step }) => {
    await step('INV-IDREF: an ID reference names exactly one element', () => {
      expect(
        codesIn(seed(canvasElement, '<label for="a">A</label><input id="a">'))
      ).toEqual([]);
      expect(
        codesIn(seed(canvasElement, '<label for="missing">A</label>'))
      ).toEqual(['INV-IDREF']);
      expect(
        codesIn(
          seed(
            canvasElement,
            '<div aria-labelledby="dup"></div><span id="dup"></span><span id="dup"></span>'
          )
        )
      ).toEqual(['INV-IDREF']);
      expect(
        codesIn(seed(canvasElement, '<div aria-labelledby=" "></div>')),
        'a whitespace-only reference names nothing'
      ).toEqual([]);
    });

    await step('INV-ELREF: element references are connected', () => {
      const root = seed(canvasElement, '<div role="button"></div>');
      // Browsers that follow the spec already leave disconnected elements out
      // of the getter, so stub it to seed the violation.
      Object.defineProperty(
        root.querySelector('div'),
        'ariaLabelledByElements',
        {
          value: [document.createElement('span')],
        }
      );
      expect(codesIn(root)).toEqual(['INV-ELREF']);
    });

    await step('INV-ROVING: a roving group has one enabled tab stop', () => {
      const tabs = (stops: [number, number]): string =>
        `<div role="tablist"><div role="tab" tabindex="${stops[0]}"></div><div role="tab" tabindex="${stops[1]}"></div></div>`;
      expect(codesIn(seed(canvasElement, tabs([0, -1])))).toEqual([]);
      expect(codesIn(seed(canvasElement, tabs([0, 0])))).toEqual([
        'INV-ROVING',
      ]);
      expect(codesIn(seed(canvasElement, tabs([-1, -1])))).toEqual([
        'INV-ROVING',
      ]);
      expect(
        codesIn(
          seed(
            canvasElement,
            '<div role="tablist" aria-disabled="true"><div role="tab" tabindex="-1"></div></div>'
          )
        ),
        'a disabled group has no tab stop'
      ).toEqual([]);
      expect(
        codesIn(
          seed(
            canvasElement,
            '<div role="menu" style="visibility: hidden"><div role="menuitem" tabindex="-1"></div></div>'
          )
        ),
        'a menu hidden with visibility has no tab stop'
      ).toEqual([]);
      expect(
        codesIn(
          seed(
            canvasElement,
            '<div role="tablist"><div role="tab" aria-disabled="true" tabindex="0"></div><div role="tab" tabindex="-1"></div></div>'
          )
        ),
        'an aria-disabled item can hold the tab stop'
      ).toEqual([]);
    });

    await step('INV-UNDEFINED: rendered swc-* elements are defined', () => {
      expect(
        codesIn(seed(canvasElement, '<swc-not-a-registered-element>'))
      ).toEqual(['INV-UNDEFINED']);
    });

    await step('INV-STACK: stack entries are connected and open', () => {
      const entry = Object.assign(document.createElement('div'), {
        open: true,
      });
      registerDismissible(entry);
      try {
        expect(
          collectInvariantViolations(document).map((v) => v.code)
        ).toContain('INV-STACK');
      } finally {
        unregisterDismissible(entry);
      }
    });

    await step('INV-LOCK: the scroll lock needs an open modal surface', () => {
      const lock = new PageScrollLockController({
        addController: () => {},
      } as unknown as ReactiveElement);
      lock.lock();
      try {
        expect(
          collectInvariantViolations(document).map((v) => v.code)
        ).toContain('INV-LOCK');
        expect(
          codesIn(seed(canvasElement, '<div></div>')),
          'a check of a shadow root leaves out the page-wide invariants'
        ).toEqual([]);
      } finally {
        lock.unlock();
      }
    });

    canvasElement.replaceChildren();
  },
};

/** A minimal surface host: an `open` property and a popover in its shadow root. */
class InvariantSurface extends HTMLElement {
  public open = false;
  public readonly surface: HTMLElement;

  constructor() {
    super();
    const root = this.attachShadow({ mode: 'open' });
    root.innerHTML = '<div popover="manual"><button>Inside</button></div>';
    this.surface = root.querySelector('div')!;
  }
}
if (!customElements.get('swc-invariant-test-surface')) {
  customElements.define('swc-invariant-test-surface', InvariantSurface);
}

const fire = (element: Element, type: string): boolean =>
  element.dispatchEvent(new Event(type, { bubbles: true, composed: true }));

export const EventInvariantsTest: Story = {
  play: async ({ canvasElement, step }) => {
    const monitor = installInvariantMonitor();
    const host = document.createElement(
      'swc-invariant-test-surface'
    ) as InvariantSurface;
    canvasElement.append(host);
    try {
      await step('INV-OPEN-NATIVE: open matches the native state', async () => {
        host.open = true;
        fire(host, 'swc-after-open');
        await monitor.settled();
        expect(monitor.takeViolations().map((v) => v.code)).toEqual([
          'INV-OPEN-NATIVE',
        ]);
        fire(host, 'swc-after-open');
        // The surface opens after the event, before the check runs.
        host.surface.showPopover();
        await monitor.settled();
        expect(monitor.takeViolations()).toEqual([]);
      });

      await step('INV-FOCUS: closing keeps focus off <body>', () => {
        const button = host.shadowRoot!.querySelector('button')!;
        button.focus();
        fire(host, 'swc-close');
        button.blur();
        host.surface.hidePopover();
        host.open = false;
        fire(host, 'swc-after-close');
        expect(monitor.takeViolations().map((v) => v.code)).toEqual([
          'INV-FOCUS',
        ]);
      });

      await step('INV-OPEN-NATIVE: the host can be the surface', async () => {
        const tooltip = Object.assign(
          document.createElement('swc-invariant-test-tooltip'),
          { open: true, popover: 'manual' }
        );
        canvasElement.append(tooltip);
        fire(tooltip, 'swc-after-open');
        await monitor.settled();
        expect(monitor.takeViolations().map((v) => v.code)).toEqual([
          'INV-OPEN-NATIVE',
        ]);
        tooltip.showPopover();
        fire(tooltip, 'swc-after-open');
        await monitor.settled();
        expect(monitor.takeViolations()).toEqual([]);
        tooltip.remove();
      });
    } finally {
      monitor.disconnect();
      // The story checks saw the same events; clear what they recorded.
      await takeStoryProblems();
      host.remove();
    }
  },
};

// The opt-in app monitor (`window.__swc.monitor = true`) reports a violation
// that an open or close event records after its scheduled check ran.
export const AppMonitorTest: Story = {
  parameters: {
    expectedWarnings: ['SWC-INVARIANT-VIOLATION'],
    invariants: {
      disable: {
        'INV-OPEN-NATIVE':
          'Seeds an open state that the surface does not match.',
      },
    },
  },
  play: async ({ canvasElement, step }) => {
    const warnings: SWCWarning[] = [];
    const stop = window.__swc.onWarning?.((warning) => warnings.push(warning));
    const host = document.createElement(
      'swc-invariant-test-surface'
    ) as InvariantSurface;
    host.id = 'app-monitor-surface';
    canvasElement.append(host);
    try {
      await step('reports INV-OPEN-NATIVE as a dev warning', async () => {
        // The scheduled check runs before the open check below settles.
        scheduleInvariantCheck();
        host.open = true;
        fire(host, 'swc-after-open');
        await waitFor(() =>
          expect(
            warnings.some(
              ({ code, subject }) =>
                code === 'SWC-INVARIANT-VIOLATION' &&
                subject?.startsWith('INV-OPEN-NATIVE:') === true
            )
          ).toBe(true)
        );
      });
    } finally {
      stop?.();
      host.remove();
      await takeStoryProblems();
    }
  },
};

/** Warns once, the first time it renders. */
class StoryChecksHost extends SpectrumElement {
  protected override firstUpdated(): void {
    warnIf(this, true, 'Seeded warning.', docsUrl('guides-dev-mode-warnings'), {
      code: 'SWC-VALUE-INVALID',
      subject: 'story-checks-test',
    });
  }
}
if (!customElements.get('demo-story-checks-host')) {
  customElements.define('demo-story-checks-host', StoryChecksHost);
}

// Proof that the project-level story checks fail on an undeclared warning
// and on a broken invariant.
const renderStoryChecksHost = () => html`
  <demo-story-checks-host></demo-story-checks-host>
  <label for="story-checks-missing-id">Label</label>
`;

export const StoryChecksReportProblemsTest: Story = {
  render: renderStoryChecksHost,
  play: async ({ step }) => {
    await step(
      'an undeclared warning and a broken invariant fail',
      async () => {
        const problems = await takeStoryProblems();
        expect(problems).toHaveLength(2);
        expect(problems[0]).toContain(
          'Unexpected dev warning [SWC-VALUE-INVALID] Seeded warning.'
        );
        expect(problems[1]).toContain('[INV-IDREF]');
      }
    );
    // Fix the invariant so the story itself passes.
    document
      .querySelector('label[for="story-checks-missing-id"]')
      ?.removeAttribute('for');
  },
};

export const StoryChecksDeclaredTest: Story = {
  parameters: {
    expectedWarnings: ['SWC-VALUE-INVALID'],
    invariants: {
      disable: { 'INV-IDREF': 'Proves that a disabled invariant is skipped.' },
    },
  },
  render: renderStoryChecksHost,
  play: async ({ step }) => {
    await step('declared warnings and disabled invariants pass', async () => {
      expect(await takeStoryProblems()).toEqual([]);
    });
  },
};
