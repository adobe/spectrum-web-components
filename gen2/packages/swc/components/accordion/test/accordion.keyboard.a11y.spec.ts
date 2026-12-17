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
 * Trusted-input keyboard contract for accordions (APG accordion pattern):
 * every header is in the Tab sequence, Enter and Space toggle the focused
 * item, a single-expand accordion closes the other item, and a disabled item
 * keeps focus but doesn't change.
 */

import {
  type ContractCase,
  describeKeyboardContract,
} from '@swc-test-helpers/playwright';

const item = (id: string, label: string, attributes = ''): string =>
  `<swc-accordion-item id="${id}" ${attributes}><span slot="label">${label}</span><p>${label} content</p></swc-accordion-item>`;

const accordion = ({
  attributes = '',
  items = [item('a1', 'One'), item('a2', 'Two'), item('a3', 'Three')],
} = {}): string => `
  <swc-accordion id="accordion" ${attributes}>${items.join('')}</swc-accordion>
`;

const open = (a1: boolean, a2: boolean, a3: boolean) => ({
  a1: { open: a1 },
  a2: { open: a2 },
  a3: { open: a3 },
});

const cases: ContractCase[] = [
  {
    name: 'Tab moves through headers, Enter and Space toggle',
    html: accordion(),
    steps: [
      { press: 'Tab', focus: 'a1', state: open(false, false, false) },
      { press: 'Enter', focus: 'a1', state: open(true, false, false) },
      { press: 'Space', focus: 'a1', state: open(false, false, false) },
      { press: 'Tab', focus: 'a2' },
      { press: 'Tab', focus: 'a3' },
      { press: 'Tab', focus: 'after' },
      { press: 'Shift+Tab', focus: 'a3' },
    ],
  },
  {
    name: 'single expand: opening an item closes the open one',
    html: accordion(),
    steps: [
      { press: 'Tab', focus: 'a1' },
      { press: 'Enter', focus: 'a1', state: open(true, false, false) },
      { press: 'Tab', focus: 'a2' },
      { press: 'Enter', focus: 'a2', state: open(false, true, false) },
    ],
  },
  {
    name: 'allow-multiple keeps every opened item open',
    html: accordion({ attributes: 'allow-multiple' }),
    steps: [
      { press: 'Tab', focus: 'a1' },
      { press: 'Enter', focus: 'a1', state: open(true, false, false) },
      { press: 'Tab', focus: 'a2' },
      { press: 'Space', focus: 'a2', state: open(true, true, false) },
    ],
  },
  {
    name: 'a disabled item keeps focus and ignores Enter and Space',
    html: accordion({
      items: [
        item('a1', 'One'),
        item('a2', 'Two', 'disabled'),
        item('a3', 'Three'),
      ],
    }),
    steps: [
      { press: 'Tab', focus: 'a1' },
      { press: 'Tab', focus: 'a2' },
      { press: 'Enter', focus: 'a2', state: open(false, false, false) },
      { press: 'Space', focus: 'a2', state: open(false, false, false) },
      { press: 'Tab', focus: 'a3' },
    ],
  },
  {
    name: 'a hidden item is skipped',
    html: accordion({
      items: [
        item('a1', 'One'),
        item('a2', 'Two', 'hidden'),
        item('a3', 'Three'),
      ],
    }),
    steps: [
      { press: 'Tab', focus: 'a1' },
      { press: 'Tab', focus: 'a3' },
    ],
  },
  {
    name: 'an item added after the first render is reachable and toggles',
    html: accordion(),
    mutate: (fixture) => {
      const added = document.createElement('swc-accordion-item');
      added.id = 'a4';
      added.innerHTML = '<span slot="label">Four</span><p>Four content</p>';
      fixture.querySelector('swc-accordion')!.append(added);
    },
    steps: [
      { press: 'Tab', focus: 'a1' },
      { press: 'Tab', focus: 'a2' },
      { press: 'Tab', focus: 'a3' },
      { press: 'Tab', focus: 'a4' },
      { press: 'Enter', focus: 'a4', state: { a4: { open: true } } },
    ],
  },
  {
    name: 'an item removed after the first render leaves the sequence',
    html: accordion(),
    mutate: (fixture) => fixture.querySelector('#a2')!.remove(),
    steps: [
      { press: 'Tab', focus: 'a1' },
      { press: 'Tab', focus: 'a3' },
      { press: 'Tab', focus: 'after' },
    ],
  },
];

describeKeyboardContract({
  component: 'Accordion',
  storyId: 'components-accordion--overview',
  readySelector: 'swc-accordion',
  cases,
});
