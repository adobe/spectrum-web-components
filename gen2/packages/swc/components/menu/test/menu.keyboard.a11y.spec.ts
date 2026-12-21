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
 * Trusted-input keyboard contract for menus (APG menu button and menu
 * patterns): Enter or Space on the trigger opens the menu on its first row,
 * Up and Down wrap, Home and End jump, a printable key moves to the next
 * matching row, Escape closes and returns focus to the trigger, and choosing
 * a row closes the menu.
 */

import {
  type ContractCase,
  describeKeyboardContract,
} from '@swc-test-helpers/playwright';

const row = (id: string, label: string, attributes = ''): string =>
  `<swc-menu-item id="${id}" ${attributes}><span slot="label">${label}</span></swc-menu-item>`;

const menu = ({
  items = [row('m1', 'Cut'), row('m2', 'Copy'), row('m3', 'Paste')],
} = {}): string => `
  <swc-button id="trigger">Edit</swc-button>
  <swc-menu id="menu" for="trigger">${items.join('')}</swc-menu>
`;

const isOpen = (open: boolean) => ({ menu: { open } });

const cases: ContractCase[] = [
  {
    name: 'Enter opens on the first row, arrows wrap, Home and End jump, Escape returns focus',
    html: menu(),
    steps: [
      { press: 'Tab', focus: 'trigger', state: isOpen(false) },
      { press: 'Enter', focus: 'm1', state: isOpen(true) },
      { press: 'ArrowDown', focus: 'm2' },
      { press: 'ArrowDown', focus: 'm3' },
      { press: 'ArrowDown', focus: 'm1' },
      { press: 'ArrowUp', focus: 'm3' },
      { press: 'Home', focus: 'm1' },
      { press: 'End', focus: 'm3' },
      { press: 'ArrowRight', focus: 'm3', state: isOpen(true) },
      { press: 'ArrowLeft', focus: 'm3', state: isOpen(true) },
      { press: 'Escape', focus: 'trigger', state: isOpen(false) },
    ],
  },
  {
    name: 'Space opens the menu',
    html: menu(),
    steps: [
      { press: 'Tab', focus: 'trigger' },
      { press: 'Space', focus: 'm1', state: isOpen(true) },
    ],
  },
  {
    name: 'a printable key moves to the next row that starts with it',
    html: menu(),
    steps: [
      { press: 'Tab', focus: 'trigger' },
      { press: 'Enter', focus: 'm1' },
      { press: 'p', focus: 'm3' },
    ],
  },
  {
    name: 'choosing a row closes the menu and returns focus to the trigger',
    html: menu(),
    steps: [
      { press: 'Tab', focus: 'trigger' },
      { press: 'Enter', focus: 'm1' },
      { press: 'ArrowDown', focus: 'm2' },
      { press: 'Enter', focus: 'trigger', state: isOpen(false) },
    ],
  },
  {
    name: 'Tab closes the menu',
    html: menu(),
    steps: [
      { press: 'Tab', focus: 'trigger' },
      { press: 'Enter', focus: 'm1', state: isOpen(true) },
      { press: 'Tab', focus: 'after', state: isOpen(false) },
    ],
  },
  {
    name: 'a disabled row is focusable but Enter does not choose it',
    html: menu({
      items: [
        row('m1', 'Cut'),
        row('m2', 'Copy', 'disabled'),
        row('m3', 'Paste'),
      ],
    }),
    steps: [
      { press: 'Tab', focus: 'trigger' },
      { press: 'Enter', focus: 'm1' },
      { press: 'ArrowDown', focus: 'm2' },
      { press: 'Enter', focus: 'm2', state: isOpen(true) },
      { press: 'ArrowDown', focus: 'm3' },
    ],
  },
  {
    name: 'a hidden row is skipped',
    html: menu({
      items: [
        row('m1', 'Cut'),
        row('m2', 'Copy', 'hidden'),
        row('m3', 'Paste'),
      ],
    }),
    steps: [
      { press: 'Tab', focus: 'trigger' },
      { press: 'Enter', focus: 'm1' },
      { press: 'ArrowDown', focus: 'm3' },
      { press: 'ArrowDown', focus: 'm1' },
    ],
  },
  {
    name: 'a row added after the first render joins the sequence',
    html: menu(),
    mutate: (fixture) => {
      const added = document.createElement('swc-menu-item');
      added.id = 'm4';
      added.innerHTML = '<span slot="label">Delete</span>';
      fixture.querySelector('swc-menu')!.append(added);
    },
    steps: [
      { press: 'Tab', focus: 'trigger' },
      { press: 'Enter', focus: 'm1' },
      { press: 'End', focus: 'm4' },
      { press: 'ArrowDown', focus: 'm1' },
      { press: 'd', focus: 'm4' },
    ],
  },
  {
    name: 'a row removed after the first render leaves the sequence',
    html: menu(),
    mutate: (fixture) => fixture.querySelector('#m1')!.remove(),
    steps: [
      { press: 'Tab', focus: 'trigger' },
      { press: 'Enter', focus: 'm2' },
      { press: 'ArrowUp', focus: 'm3' },
    ],
  },
];

describeKeyboardContract({
  component: 'Menu',
  storyId: 'components-menu--overview',
  readySelector: 'swc-button',
  cases,
});
