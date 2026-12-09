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
 * Trusted-input keyboard contract for radio groups (APG radio group pattern):
 * Tab enters on the checked radio (or the first enabled one), every arrow key
 * moves and checks with wrapping, disabled and hidden radios are skipped,
 * Space checks the focused radio, and Tab leaves the group.
 */

import {
  type ContractCase,
  describeKeyboardContract,
} from '@swc-test-helpers/playwright';

const radio = (id: string, value: string, attributes = ''): string =>
  `<swc-radio id="${id}" value="${value}" ${attributes}><span slot="label">${value}</span></swc-radio>`;

const group = ({
  attributes = '',
  items = [radio('r1', 'a'), radio('r2', 'b'), radio('r3', 'c')],
} = {}): string => `
  <swc-radio-group id="group" name="contract" ${attributes}>
    <span slot="label">Contract options</span>
    ${items.join('')}
  </swc-radio-group>
`;

const selected = (value: string) => ({ group: { selected: value } });

const cases: ContractCase[] = [
  {
    name: 'arrows on both axes move, check, and wrap',
    html: group({ attributes: 'selected="a"' }),
    steps: [
      { press: 'Tab', focus: 'r1', state: selected('a') },
      { press: 'ArrowDown', focus: 'r2', state: selected('b') },
      { press: 'ArrowRight', focus: 'r3', state: selected('c') },
      { press: 'ArrowDown', focus: 'r1', state: selected('a') },
      { press: 'ArrowUp', focus: 'r3', state: selected('c') },
      { press: 'ArrowLeft', focus: 'r2', state: selected('b') },
      { press: 'Tab', focus: 'after', state: selected('b') },
      { press: 'Shift+Tab', focus: 'r2', state: selected('b') },
      { press: 'Shift+Tab', focus: 'before' },
    ],
  },
  {
    name: 'horizontal orientation keeps both axes',
    html: group({ attributes: 'selected="a" orientation="horizontal"' }),
    steps: [
      { press: 'Tab', focus: 'r1' },
      { press: 'ArrowRight', focus: 'r2', state: selected('b') },
      { press: 'ArrowDown', focus: 'r3', state: selected('c') },
      { press: 'ArrowLeft', focus: 'r2', state: selected('b') },
    ],
  },
  {
    name: 'Tab enters on the checked radio',
    html: group({ attributes: 'selected="c"' }),
    steps: [{ press: 'Tab', focus: 'r3', state: selected('c') }],
  },
  {
    name: 'with nothing checked, Tab focuses the first radio without checking it, and Space checks it',
    html: group(),
    steps: [
      { press: 'Tab', focus: 'r1', state: selected('') },
      { press: 'Space', focus: 'r1', state: selected('a') },
    ],
  },
  {
    name: 'disabled radios are skipped',
    html: group({
      attributes: 'selected="a"',
      items: [radio('r1', 'a'), radio('r2', 'b', 'disabled'), radio('r3', 'c')],
    }),
    steps: [
      { press: 'Tab', focus: 'r1' },
      { press: 'ArrowDown', focus: 'r3', state: selected('c') },
      { press: 'ArrowDown', focus: 'r1', state: selected('a') },
    ],
  },
  {
    name: 'with the first radio disabled and nothing checked, Tab focuses the first enabled radio',
    html: group({
      items: [radio('r1', 'a', 'disabled'), radio('r2', 'b'), radio('r3', 'c')],
    }),
    steps: [{ press: 'Tab', focus: 'r2', state: selected('') }],
  },
  {
    name: 'hidden radios are skipped',
    html: group({
      attributes: 'selected="a"',
      items: [radio('r1', 'a'), radio('r2', 'b', 'hidden'), radio('r3', 'c')],
    }),
    steps: [
      { press: 'Tab', focus: 'r1' },
      { press: 'ArrowDown', focus: 'r3', state: selected('c') },
    ],
  },
  {
    name: 'a radio added after the first render joins the sequence',
    html: group({ attributes: 'selected="a"' }),
    mutate: (fixture) => {
      const item = document.createElement('swc-radio');
      item.id = 'r4';
      item.setAttribute('value', 'd');
      item.innerHTML = '<span slot="label">d</span>';
      fixture.querySelector('swc-radio-group')!.append(item);
    },
    steps: [
      { press: 'Tab', focus: 'r1' },
      { press: 'ArrowUp', focus: 'r4', state: selected('d') },
      { press: 'ArrowDown', focus: 'r1', state: selected('a') },
    ],
  },
  {
    name: 'a radio removed after the first render leaves the sequence',
    html: group({ attributes: 'selected="a"' }),
    mutate: (fixture) => fixture.querySelector('#r2')!.remove(),
    steps: [
      { press: 'Tab', focus: 'r1' },
      { press: 'ArrowDown', focus: 'r3', state: selected('c') },
    ],
  },
  {
    name: 'a radio disabled after the first render is skipped',
    html: group({ attributes: 'selected="a"' }),
    mutate: (fixture) =>
      fixture.querySelector('#r2')!.setAttribute('disabled', ''),
    steps: [
      { press: 'Tab', focus: 'r1' },
      { press: 'ArrowDown', focus: 'r3', state: selected('c') },
    ],
  },
  {
    name: 'a disabled group is skipped by Tab',
    html: group({ attributes: 'selected="a" disabled' }),
    steps: [{ press: 'Tab', focus: 'after' }],
  },
];

describeKeyboardContract({
  component: 'Radio group',
  storyId: 'components-radio-group--overview',
  readySelector: 'swc-radio-group',
  cases,
});
