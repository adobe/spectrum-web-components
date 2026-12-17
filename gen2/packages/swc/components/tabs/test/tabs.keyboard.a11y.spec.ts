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
 * Trusted-input keyboard contract for tabs (APG tabs pattern): arrows on the
 * tab list's axis move focus with wrapping, Home and End jump, automatic
 * activation selects the focused tab, manual activation waits for Enter or
 * Space, and Tab leaves the tab list for the selected panel.
 */

import {
  type ContractCase,
  describeKeyboardContract,
} from '@swc-test-helpers/playwright';

const tabs = ({
  attributes = '',
  items = [
    '<swc-tab id="t1" tab-id="1">One</swc-tab>',
    '<swc-tab id="t2" tab-id="2">Two</swc-tab>',
    '<swc-tab id="t3" tab-id="3">Three</swc-tab>',
  ],
} = {}): string => `
  <swc-tabs id="tabs" accessible-label="Contract tabs" ${attributes}>
    ${items.join('')}
    <swc-tab-panel id="p1" tab-id="1"><p>Panel one</p></swc-tab-panel>
    <swc-tab-panel id="p2" tab-id="2"><p>Panel two</p></swc-tab-panel>
    <swc-tab-panel id="p3" tab-id="3"><p>Panel three</p></swc-tab-panel>
    <swc-tab-panel id="p4" tab-id="4"><p>Panel four</p></swc-tab-panel>
  </swc-tabs>
`;

const selected = (id: string) => ({ tabs: { selected: id } });

const cases: ContractCase[] = [
  {
    name: 'horizontal automatic: arrows wrap, Home and End jump, selection follows focus',
    html: tabs({ attributes: 'selected="1"' }),
    steps: [
      { press: 'Tab', focus: 't1', state: selected('1') },
      { press: 'ArrowRight', focus: 't2', state: selected('2') },
      { press: 'ArrowRight', focus: 't3', state: selected('3') },
      { press: 'ArrowRight', focus: 't1', state: selected('1') },
      { press: 'ArrowLeft', focus: 't3', state: selected('3') },
      { press: 'Home', focus: 't1', state: selected('1') },
      { press: 'End', focus: 't3', state: selected('3') },
      { press: 'ArrowDown', focus: 't3', state: selected('3') },
      { press: 'Tab', focus: 'p3' },
      { press: 'Shift+Tab', focus: 't3', state: selected('3') },
      { press: 'Shift+Tab', focus: 'before' },
    ],
  },
  {
    name: 'Tab enters on the selected tab, not the first',
    html: tabs({ attributes: 'selected="2"' }),
    steps: [
      { press: 'Tab', focus: 't2', state: selected('2') },
      { press: 'Tab', focus: 'p2' },
      { press: 'Tab', focus: 'after' },
    ],
  },
  {
    name: 'manual activation: arrows move focus, Enter and Space select',
    html: tabs({ attributes: 'selected="1" keyboard-activation="manual"' }),
    steps: [
      { press: 'Tab', focus: 't1', state: selected('1') },
      { press: 'ArrowRight', focus: 't2', state: selected('1') },
      { press: 'Enter', focus: 't2', state: selected('2') },
      { press: 'ArrowRight', focus: 't3', state: selected('2') },
      { press: 'Space', focus: 't3', state: selected('3') },
    ],
  },
  {
    name: 'vertical: Up and Down move, Left and Right do nothing',
    html: tabs({ attributes: 'selected="1" direction="vertical"' }),
    steps: [
      { press: 'Tab', focus: 't1' },
      { press: 'ArrowDown', focus: 't2', state: selected('2') },
      { press: 'ArrowRight', focus: 't2', state: selected('2') },
      { press: 'ArrowLeft', focus: 't2', state: selected('2') },
      { press: 'ArrowUp', focus: 't1', state: selected('1') },
      { press: 'ArrowUp', focus: 't3', state: selected('3') },
    ],
  },
  {
    name: 'a disabled tab is never selected',
    html: tabs({
      attributes: 'selected="1"',
      items: [
        '<swc-tab id="t1" tab-id="1">One</swc-tab>',
        '<swc-tab id="t2" tab-id="2" disabled>Two</swc-tab>',
        '<swc-tab id="t3" tab-id="3">Three</swc-tab>',
      ],
    }),
    steps: [
      { press: 'Tab', focus: 't1' },
      { press: 'ArrowRight', focus: 't2', state: selected('1') },
      { press: 'ArrowRight', focus: 't3', state: selected('3') },
    ],
  },
  {
    name: 'a disabled tab list is skipped by Tab',
    html: tabs({ attributes: 'selected="1" disabled' }),
    steps: [
      { press: 'Tab', focus: 'p1' },
      { press: 'Shift+Tab', focus: 'before' },
    ],
  },
  {
    name: 'a hidden tab is skipped',
    html: tabs({
      attributes: 'selected="1"',
      items: [
        '<swc-tab id="t1" tab-id="1">One</swc-tab>',
        '<swc-tab id="t2" tab-id="2" hidden>Two</swc-tab>',
        '<swc-tab id="t3" tab-id="3">Three</swc-tab>',
      ],
    }),
    steps: [
      { press: 'Tab', focus: 't1' },
      { press: 'ArrowRight', focus: 't3', state: selected('3') },
      { press: 'ArrowLeft', focus: 't1', state: selected('1') },
    ],
  },
  {
    name: 'a tab added after the first render joins the sequence',
    html: tabs({ attributes: 'selected="1"' }),
    mutate: (fixture) => {
      const tab = document.createElement('swc-tab');
      tab.id = 't4';
      tab.setAttribute('tab-id', '4');
      tab.textContent = 'Four';
      fixture.querySelector('#t3')!.after(tab);
    },
    steps: [
      { press: 'Tab', focus: 't1' },
      { press: 'End', focus: 't4', state: selected('4') },
      { press: 'ArrowRight', focus: 't1', state: selected('1') },
      { press: 'ArrowLeft', focus: 't4', state: selected('4') },
      { press: 'Tab', focus: 'p4' },
    ],
  },
  {
    name: 'a tab removed after the first render leaves the sequence',
    html: tabs({ attributes: 'selected="1"' }),
    mutate: (fixture) => fixture.querySelector('#t2')!.remove(),
    steps: [
      { press: 'Tab', focus: 't1' },
      { press: 'ArrowRight', focus: 't3', state: selected('3') },
      { press: 'ArrowRight', focus: 't1', state: selected('1') },
    ],
  },
  {
    name: 'removing the selected tab moves the tab stop to a remaining tab',
    html: tabs({ attributes: 'selected="2"' }),
    mutate: (fixture) => fixture.querySelector('#t2')!.remove(),
    steps: [
      { press: 'Tab', focus: 't1' },
      { press: 'ArrowRight', focus: 't3', state: selected('3') },
    ],
  },
];

describeKeyboardContract({
  component: 'Tabs',
  storyId: 'components-tabs--overview',
  readySelector: 'swc-tabs',
  cases,
});
