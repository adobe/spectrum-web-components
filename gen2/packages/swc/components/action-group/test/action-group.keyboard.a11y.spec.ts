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
 * Trusted-input keyboard contract for action groups (APG toolbar pattern):
 * one tab stop, arrows on the group's axis move with wrapping, Home and End
 * jump, disabled buttons stay focusable, and Tab returns to the last focused
 * button.
 */

import {
  type ContractCase,
  describeKeyboardContract,
} from '@swc-test-helpers/playwright';

const button = (id: string, label: string, attributes = ''): string =>
  `<swc-action-button id="${id}" ${attributes}>${label}</swc-action-button>`;

const group = ({
  attributes = '',
  items = [button('b1', 'Cut'), button('b2', 'Copy'), button('b3', 'Paste')],
} = {}): string => `
  <swc-action-group id="group" accessible-label="Clipboard" ${attributes}>
    ${items.join('')}
  </swc-action-group>
`;

const cases: ContractCase[] = [
  {
    name: 'horizontal: one tab stop, arrows wrap, Home and End jump',
    html: group(),
    steps: [
      { press: 'Tab', focus: 'b1' },
      { press: 'ArrowRight', focus: 'b2' },
      { press: 'ArrowRight', focus: 'b3' },
      { press: 'ArrowRight', focus: 'b1' },
      { press: 'ArrowLeft', focus: 'b3' },
      { press: 'Home', focus: 'b1' },
      { press: 'End', focus: 'b3' },
      { press: 'ArrowDown', focus: 'b3' },
      { press: 'Tab', focus: 'after' },
      { press: 'Shift+Tab', focus: 'b3' },
      { press: 'Shift+Tab', focus: 'before' },
    ],
  },
  {
    name: 'vertical: Up and Down move, Left and Right do nothing',
    html: group({ attributes: 'orientation="vertical"' }),
    steps: [
      { press: 'Tab', focus: 'b1' },
      { press: 'ArrowDown', focus: 'b2' },
      { press: 'ArrowRight', focus: 'b2' },
      { press: 'ArrowUp', focus: 'b1' },
      { press: 'ArrowUp', focus: 'b3' },
    ],
  },
  {
    name: 'an aria-disabled button stays in the arrow sequence',
    html: group({
      items: [
        button('b1', 'Cut'),
        button('b2', 'Copy', 'aria-disabled="true"'),
        button('b3', 'Paste'),
      ],
    }),
    steps: [
      { press: 'Tab', focus: 'b1' },
      { press: 'ArrowRight', focus: 'b2' },
      { press: 'ArrowRight', focus: 'b3' },
    ],
  },
  {
    // A natively disabled button can't take focus, so arrows step over it
    // rather than stopping on the button before it.
    name: 'a disabled button is stepped over',
    // Remove once #6982 lands.
    knownFailure:
      'Known bug, fixed in #6982: arrows and Home stop on the button before a disabled one.',
    html: group({
      items: [
        button('b1', 'Cut'),
        button('b2', 'Copy', 'disabled'),
        button('b3', 'Paste'),
      ],
    }),
    steps: [
      { press: 'Tab', focus: 'b1' },
      { press: 'ArrowRight', focus: 'b3' },
      { press: 'ArrowLeft', focus: 'b1' },
      { press: 'End', focus: 'b3' },
    ],
  },
  {
    name: 'a disabled first button is skipped by Tab and Home',
    // Remove once #6982 lands.
    knownFailure:
      'Known bug, fixed in #6982: arrows and Home stop on the button before a disabled one.',
    html: group({
      items: [
        button('b1', 'Cut', 'disabled'),
        button('b2', 'Copy'),
        button('b3', 'Paste'),
      ],
    }),
    steps: [
      { press: 'Tab', focus: 'b2' },
      { press: 'End', focus: 'b3' },
      { press: 'Home', focus: 'b2' },
    ],
  },
  {
    name: 'a hidden button is skipped',
    html: group({
      items: [
        button('b1', 'Cut'),
        button('b2', 'Copy', 'hidden'),
        button('b3', 'Paste'),
      ],
    }),
    steps: [
      { press: 'Tab', focus: 'b1' },
      { press: 'ArrowRight', focus: 'b3' },
      { press: 'ArrowLeft', focus: 'b1' },
    ],
  },
  {
    name: 'a button added after the first render joins the sequence',
    html: group(),
    mutate: (fixture) => {
      const added = document.createElement('swc-action-button');
      added.id = 'b4';
      added.textContent = 'Delete';
      fixture.querySelector('swc-action-group')!.append(added);
    },
    steps: [
      { press: 'Tab', focus: 'b1' },
      { press: 'End', focus: 'b4' },
      { press: 'ArrowRight', focus: 'b1' },
      { press: 'ArrowLeft', focus: 'b4' },
    ],
  },
  {
    name: 'a button removed after the first render leaves the sequence',
    html: group(),
    mutate: (fixture) => fixture.querySelector('#b2')!.remove(),
    steps: [
      { press: 'Tab', focus: 'b1' },
      { press: 'ArrowRight', focus: 'b3' },
    ],
  },
  {
    name: 'removing the first button moves the tab stop to the next one',
    html: group(),
    mutate: (fixture) => fixture.querySelector('#b1')!.remove(),
    steps: [{ press: 'Tab', focus: 'b2' }],
  },
];

describeKeyboardContract({
  component: 'Action group',
  storyId: 'components-action-group--overview',
  readySelector: 'swc-action-group',
  cases,
});
