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
 * Dynamic children conformance: for components with slotted items or slotted
 * text, change the children after the first render (add, remove, replace all)
 * and check the result the same way as a first render: roles and names in the
 * accessibility tree, exactly one roving tab stop, and the committed
 * selection. Covers the class of bug where logic runs only in `firstUpdated`
 * (#6811, #6586).
 *
 * To cover another component, add an entry to `SUITES`.
 */

import type { Page } from '@playwright/test';
import { expect, test } from '@swc-test-helpers/playwright';
import {
  FIXTURE_ID,
  mountFixture,
  readProperties,
  settleFixture,
  type StateExpectation,
} from '@swc-test-helpers/playwright';

type Expectation = {
  /** A Playwright ARIA snapshot template for the fixture. */
  aria: string;
  /** For composites: the `id`s of the items, in order; exactly one has `tabindex="0"`. */
  rovingItems?: string[];
  /** The `id` of the item that holds the roving tab stop. */
  tabStop?: string;
  /** Public properties by element `id`. */
  state?: StateExpectation;
  /** Shadow-root class names by host `id`, for slot-text state that has no ARIA. */
  shadowClasses?: Record<string, Record<string, boolean>>;
};

type Change = {
  name: string;
  /** Runs in the browser, so it can't use variables from this file. */
  mutate: (fixture: HTMLElement) => void;
  expect: Expectation;
  /** Warning codes the change triggers on purpose. */
  expectedWarnings?: string[];
  /** Marks the case with `test.fail`, with the reason. */
  knownFailure?: string;
};

type Suite = {
  component: string;
  storyId: string;
  readySelector: string;
  html: string;
  initial: Expectation;
  changes: Change[];
};

const SUITES: Suite[] = [
  {
    component: 'Tabs',
    storyId: 'components-tabs--overview',
    readySelector: 'swc-tabs',
    html: `
      <swc-tabs id="tabs" accessible-label="Dynamic tabs" selected="2">
        <swc-tab id="t1" tab-id="1">One</swc-tab>
        <swc-tab id="t2" tab-id="2">Two</swc-tab>
        <swc-tab-panel id="p1" tab-id="1">Panel one</swc-tab-panel>
        <swc-tab-panel id="p2" tab-id="2">Panel two</swc-tab-panel>
        <swc-tab-panel id="p3" tab-id="3">Panel three</swc-tab-panel>
      </swc-tabs>
    `,
    initial: {
      aria: `
        - tablist "Dynamic tabs":
          - tab "One"
          - tab "Two" [selected]
        - tabpanel "Two": Panel two
      `,
      rovingItems: ['t1', 't2'],
      tabStop: 't2',
      state: { tabs: { selected: '2' }, t2: { selected: true } },
    },
    changes: [
      {
        name: 'add a tab',
        mutate: (fixture) => {
          const tab = document.createElement('swc-tab');
          tab.id = 't3';
          tab.setAttribute('tab-id', '3');
          tab.textContent = 'Three';
          fixture.querySelector('#t2')!.after(tab);
        },
        expect: {
          aria: `
            - tablist "Dynamic tabs":
              - tab "One"
              - tab "Two" [selected]
              - tab "Three"
          `,
          rovingItems: ['t1', 't2', 't3'],
          tabStop: 't2',
          state: { tabs: { selected: '2' }, t3: { selected: false } },
        },
      },
      {
        name: 'remove the selected tab',
        mutate: (fixture) => fixture.querySelector('#t2')!.remove(),
        expect: {
          aria: `
            - tablist "Dynamic tabs":
              - tab "One"
          `,
          rovingItems: ['t1'],
          tabStop: 't1',
        },
      },
      {
        name: 'replace every tab',
        mutate: (fixture) => {
          const tabs = fixture.querySelector('swc-tabs')!;
          tabs.querySelectorAll('swc-tab').forEach((tab) => tab.remove());
          for (const [id, label] of [
            ['3', 'Three'],
            ['1', 'Uno'],
          ]) {
            const tab = document.createElement('swc-tab');
            tab.id = `n${id}`;
            tab.setAttribute('tab-id', id);
            tab.textContent = label;
            tabs.prepend(tab);
          }
          tabs.setAttribute('selected', '3');
        },
        expect: {
          aria: `
            - tablist "Dynamic tabs":
              - tab "Uno"
              - tab "Three" [selected]
            - tabpanel "Three": Panel three
          `,
          rovingItems: ['n1', 'n3'],
          tabStop: 'n3',
          state: { tabs: { selected: '3' }, n3: { selected: true } },
        },
      },
    ],
  },
  {
    component: 'Radio group',
    storyId: 'components-radio-group--overview',
    readySelector: 'swc-radio-group',
    html: `
      <swc-radio-group id="group" name="dynamic" selected="b">
        <span slot="label">Dynamic options</span>
        <swc-radio id="ra" value="a"><span slot="label">Alpha</span></swc-radio>
        <swc-radio id="rb" value="b"><span slot="label">Bravo</span></swc-radio>
      </swc-radio-group>
    `,
    initial: {
      aria: `
        - radiogroup "Dynamic options":
          - radio "Alpha"
          - radio "Bravo" [checked]
      `,
      rovingItems: ['ra', 'rb'],
      tabStop: 'rb',
      state: { group: { selected: 'b' }, rb: { checked: true } },
    },
    changes: [
      {
        name: 'add a radio',
        mutate: (fixture) => {
          const radio = document.createElement('swc-radio');
          radio.id = 'rc';
          radio.setAttribute('value', 'c');
          radio.innerHTML = '<span slot="label">Charlie</span>';
          fixture.querySelector('swc-radio-group')!.append(radio);
        },
        expect: {
          aria: `
            - radiogroup "Dynamic options":
              - radio "Alpha"
              - radio "Bravo" [checked]
              - radio "Charlie"
          `,
          rovingItems: ['ra', 'rb', 'rc'],
          tabStop: 'rb',
          state: { rc: { checked: false, setSize: 3, posInSet: 3 } },
        },
      },
      {
        // The group owns `checked`: a radio added as checked doesn't take the
        // selection from `selected` (RadioGroup.base.ts, `setItemChecked`).
        name: 'add a radio that is checked',
        // The group warns that `checked` was set on a radio directly.
        expectedWarnings: ['SWC-SELECTION-CONFLICT'],
        mutate: (fixture) => {
          const radio = document.createElement('swc-radio');
          radio.id = 'rc';
          radio.setAttribute('value', 'c');
          radio.setAttribute('checked', '');
          radio.innerHTML = '<span slot="label">Charlie</span>';
          fixture.querySelector('swc-radio-group')!.append(radio);
        },
        expect: {
          aria: `
            - radiogroup "Dynamic options":
              - radio "Alpha"
              - radio "Bravo" [checked]
              - radio "Charlie"
          `,
          rovingItems: ['ra', 'rb', 'rc'],
          tabStop: 'rb',
          state: { group: { selected: 'b' }, rc: { checked: false } },
        },
      },
      {
        // `selected` keeps its value, but no radio is checked and the group
        // submits nothing until a radio with that value returns
        // (RadioGroup.base.ts, the submitted value).
        name: 'remove the checked radio',
        mutate: (fixture) => fixture.querySelector('#rb')!.remove(),
        expect: {
          aria: `
            - radiogroup "Dynamic options":
              - radio "Alpha"
          `,
          rovingItems: ['ra'],
          tabStop: 'ra',
          state: { ra: { checked: false, setSize: 1 } },
        },
      },
      {
        name: 'rename a radio',
        mutate: (fixture) => {
          fixture.querySelector('#ra [slot="label"]')!.textContent = 'Apple';
        },
        expect: {
          aria: `
            - radiogroup "Dynamic options":
              - radio "Apple"
              - radio "Bravo" [checked]
          `,
        },
      },
    ],
  },
  {
    component: 'Action group',
    storyId: 'components-action-group--overview',
    readySelector: 'swc-action-group',
    html: `
      <swc-action-group id="group" accessible-label="Dynamic actions">
        <swc-action-button id="b1">Cut</swc-action-button>
        <swc-action-button id="b2">Copy</swc-action-button>
      </swc-action-group>
    `,
    initial: {
      aria: `
        - group "Dynamic actions":
          - button "Cut"
          - button "Copy"
      `,
      rovingItems: ['b1', 'b2'],
      tabStop: 'b1',
    },
    changes: [
      {
        name: 'add a button',
        mutate: (fixture) => {
          const button = document.createElement('swc-action-button');
          button.id = 'b3';
          button.textContent = 'Paste';
          fixture.querySelector('swc-action-group')!.append(button);
        },
        expect: {
          aria: `
            - group "Dynamic actions":
              - button "Cut"
              - button "Copy"
              - button "Paste"
          `,
          rovingItems: ['b1', 'b2', 'b3'],
          tabStop: 'b1',
        },
      },
      {
        name: 'remove the button that holds the tab stop',
        mutate: (fixture) => fixture.querySelector('#b1')!.remove(),
        expect: {
          aria: `
            - group "Dynamic actions":
              - button "Copy"
          `,
          rovingItems: ['b2'],
          tabStop: 'b2',
        },
      },
      {
        name: 'add a button to a disabled group',
        mutate: (fixture) => {
          const group = fixture.querySelector('swc-action-group')!;
          group.setAttribute('disabled', '');
          const button = document.createElement('swc-action-button');
          button.id = 'b3';
          button.textContent = 'Paste';
          group.append(button);
        },
        expect: {
          aria: `
            - group "Dynamic actions":
              - button "Cut" [disabled]
              - button "Copy" [disabled]
              - button "Paste" [disabled]
          `,
        },
      },
    ],
  },
  {
    component: 'Accordion',
    storyId: 'components-accordion--overview',
    readySelector: 'swc-accordion',
    html: `
      <swc-accordion id="accordion">
        <swc-accordion-item id="a1" open><span slot="label">One</span>First</swc-accordion-item>
      </swc-accordion>
    `,
    initial: {
      aria: `
        - heading "One":
          - button "One" [expanded]
      `,
      state: { a1: { open: true } },
    },
    changes: [
      {
        // Like the first render, the first open item stays open.
        name: 'add an open item to a single-expand accordion',
        // Remove once #6982 lands.
        knownFailure:
          'Known bug, fixed in #6982: a late open item leaves two items open.',
        mutate: (fixture) => {
          const item = document.createElement('swc-accordion-item');
          item.id = 'a2';
          item.setAttribute('open', '');
          item.innerHTML = '<span slot="label">Two</span>Second';
          fixture.querySelector('swc-accordion')!.append(item);
        },
        expect: {
          aria: `
            - heading "One":
              - button "One" [expanded]
            - heading "Two":
              - button "Two" [expanded=false]
          `,
          state: { a1: { open: true }, a2: { open: false } },
        },
      },
      {
        name: 'add an item to a disabled accordion',
        mutate: (fixture) => {
          const accordion = fixture.querySelector('swc-accordion')!;
          accordion.setAttribute('disabled', '');
          const item = document.createElement('swc-accordion-item');
          item.id = 'a2';
          item.innerHTML = '<span slot="label">Two</span>Second';
          accordion.append(item);
        },
        expect: {
          aria: `
            - heading "One":
              - button "One" [disabled] [expanded]
            - heading "Two":
              - button "Two" [disabled]
          `,
        },
      },
    ],
  },
  {
    component: 'Menu',
    storyId: 'components-menu--overview',
    readySelector: 'swc-button',
    html: `
      <swc-button id="trigger">Edit</swc-button>
      <swc-menu id="menu" for="trigger" open>
        <swc-menu-item id="m1"><span slot="label">Cut</span></swc-menu-item>
        <swc-menu-item id="m2"><span slot="label">Copy</span></swc-menu-item>
      </swc-menu>
    `,
    initial: {
      aria: `
        - menu:
          - menuitem "Cut"
          - menuitem "Copy"
      `,
      rovingItems: ['m1', 'm2'],
    },
    changes: [
      {
        name: 'add a row',
        mutate: (fixture) => {
          const row = document.createElement('swc-menu-item');
          row.id = 'm3';
          row.innerHTML = '<span slot="label">Paste</span>';
          fixture.querySelector('swc-menu')!.append(row);
        },
        expect: {
          aria: `
            - menu:
              - menuitem "Cut"
              - menuitem "Copy"
              - menuitem "Paste"
          `,
          rovingItems: ['m1', 'm2', 'm3'],
        },
      },
      {
        name: 'remove a row',
        mutate: (fixture) => fixture.querySelector('#m1')!.remove(),
        expect: {
          aria: `
            - menu:
              - menuitem "Copy"
          `,
          rovingItems: ['m2'],
          tabStop: 'm2',
        },
      },
    ],
  },
  {
    component: 'Badge',
    storyId: 'components-badge--overview',
    readySelector: 'swc-badge',
    html: `<swc-badge id="badge" variant="positive"></swc-badge>`,
    initial: {
      aria: ``,
      shadowClasses: { badge: { 'swc-Badge--no-label': true } },
    },
    changes: [
      {
        name: 'add a label',
        mutate: (fixture) => {
          fixture.querySelector('swc-badge')!.textContent = 'Approved';
        },
        expect: {
          aria: `- text: Approved`,
          shadowClasses: { badge: { 'swc-Badge--no-label': false } },
        },
      },
    ],
  },
  {
    component: 'Button',
    storyId: 'components-button--overview',
    readySelector: 'swc-button',
    html: `<swc-button id="button">Save</swc-button>`,
    initial: {
      aria: `- button "Save"`,
      shadowClasses: { button: { 'swc-Button--iconOnly': false } },
    },
    changes: [
      {
        name: 'replace the label',
        mutate: (fixture) => {
          fixture.querySelector('swc-button')!.textContent = 'Publish';
        },
        expect: { aria: `- button "Publish"` },
      },
      {
        name: 'replace the label with an icon and an accessible label',
        mutate: (fixture) => {
          const button = fixture.querySelector('swc-button')!;
          button.textContent = '';
          button.setAttribute('accessible-label', 'Save');
          const icon = document.createElement('span');
          icon.slot = 'icon';
          icon.textContent = '★';
          icon.setAttribute('aria-hidden', 'true');
          button.append(icon);
        },
        expect: {
          aria: `- button "Save"`,
          shadowClasses: { button: { 'swc-Button--iconOnly': true } },
        },
      },
    ],
  },
];

const tabStops = (page: Page, ids: string[]): Promise<string[]> =>
  page.evaluate(
    (ids) => ids.filter((id) => document.getElementById(id)?.tabIndex === 0),
    ids
  );

const shadowClassState = (
  page: Page,
  classes: Record<string, Record<string, boolean>>
): Promise<Record<string, Record<string, boolean>>> =>
  page.evaluate((classes) => {
    const result: Record<string, Record<string, boolean>> = {};
    for (const [id, names] of Object.entries(classes)) {
      const root = document.getElementById(id)?.shadowRoot;
      result[id] = {};
      for (const name of Object.keys(names)) {
        result[id][name] = !!root?.querySelector(`.${name}`);
      }
    }
    return result;
  }, classes);

async function check(page: Page, expected: Expectation): Promise<void> {
  const fixture = page.locator(`#${FIXTURE_ID}`);
  if (expected.aria.trim()) {
    await expect(fixture).toMatchAriaSnapshot(expected.aria);
  }
  if (expected.rovingItems) {
    await expect
      .poll(() => tabStops(page, expected.rovingItems!), {
        message: 'exactly one item holds the roving tab stop',
      })
      .toHaveLength(1);
    const others = await page.evaluate(
      (ids) =>
        ids.filter((id) => {
          const element = document.getElementById(id);
          return element && element.tabIndex !== 0 && element.tabIndex !== -1;
        }),
      expected.rovingItems
    );
    expect(others, 'every other item has tabindex -1').toEqual([]);
  }
  if (expected.tabStop) {
    await expect
      .poll(() => tabStops(page, expected.rovingItems ?? [expected.tabStop!]))
      .toEqual([expected.tabStop]);
  }
  if (expected.state) {
    const names = Object.fromEntries(
      Object.entries(expected.state).map(([id, values]) => [
        id,
        Object.keys(values),
      ])
    );
    await expect
      .poll(() => readProperties(page, names))
      .toEqual(expected.state);
  }
  if (expected.shadowClasses) {
    await expect
      .poll(() => shadowClassState(page, expected.shadowClasses!))
      .toEqual(expected.shadowClasses);
  }
}

for (const suite of SUITES) {
  test.describe(`${suite.component} dynamic children`, () => {
    test('first render', async ({ page }) => {
      await mountFixture(page, suite.storyId, suite.readySelector, suite.html);
      await check(page, suite.initial);
    });

    for (const change of suite.changes) {
      test.describe(() => {
        test.use({ expectedWarnings: change.expectedWarnings ?? [] });
        test(`after first render: ${change.name}`, async ({ page }) => {
          if (change.knownFailure) {
            test.fail(true, change.knownFailure);
          }
          await mountFixture(
            page,
            suite.storyId,
            suite.readySelector,
            suite.html
          );
          await check(page, suite.initial);
          await page.locator(`#${FIXTURE_ID}`).evaluate(change.mutate);
          await settleFixture(page);
          await check(page, change.expect);
        });
      });
    }
  });
}
