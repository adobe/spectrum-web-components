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
 * Equivalent gen1 and gen2 fixtures for the parity spec. Each side names a
 * story that defines the elements its markup uses. Give focusable elements an
 * `id`, so keyboard traces compare by `id` rather than by tag name.
 */

export type Aspect = 'aria' | 'properties' | 'keyboard';

export type Side = {
  storyId: string;
  /** gen2 only: an element the story renders, used to detect that it loaded. */
  readySelector: string;
  html: string;
};

export type ParityCase = {
  name: string;
  gen1: Side;
  gen2: Side;
  /** Keys to press from a button before the fixture, for the keyboard trace. */
  keys?: string[];
};

export type ParityComponent = {
  component: string;
  cases: ParityCase[];
};

const gen1 = (storyId: string, html: string): Side => ({
  storyId,
  readySelector: 'sp-story-decorator',
  html,
});

const gen2 = (component: string, html: string): Side => ({
  storyId: `components-${component}--overview`,
  readySelector: `swc-${component}`,
  html,
});

const TAB_THROUGH = ['Tab', 'Tab', 'Shift+Tab', 'Shift+Tab'];

export const PARITY: ParityComponent[] = [
  {
    component: 'Badge',
    cases: [
      {
        name: 'label',
        gen1: gen1(
          'badge--default',
          '<sp-badge variant="positive">Approved</sp-badge>'
        ),
        gen2: gen2(
          'badge',
          '<swc-badge variant="positive">Approved</swc-badge>'
        ),
        keys: TAB_THROUGH,
      },
    ],
  },
  {
    component: 'Status light',
    cases: [
      {
        name: 'label',
        gen1: gen1(
          'statuslight--m',
          '<sp-status-light variant="negative">Failed</sp-status-light>'
        ),
        gen2: gen2(
          'status-light',
          '<swc-status-light variant="negative">Failed</swc-status-light>'
        ),
        keys: TAB_THROUGH,
      },
    ],
  },
  {
    component: 'Divider',
    cases: [
      {
        name: 'horizontal',
        gen1: gen1('divider--medium', '<sp-divider></sp-divider>'),
        gen2: gen2('divider', '<swc-divider></swc-divider>'),
        keys: TAB_THROUGH,
      },
      {
        name: 'vertical',
        gen1: gen1('divider--medium', '<sp-divider vertical></sp-divider>'),
        gen2: gen2('divider', '<swc-divider vertical></swc-divider>'),
      },
    ],
  },
  {
    component: 'Progress bar',
    cases: [
      {
        name: 'determinate with a visible label',
        gen1: gen1(
          'progress-bar--label',
          '<sp-progress-bar label="Uploading" progress="40"></sp-progress-bar>'
        ),
        gen2: gen2(
          'progress-bar',
          '<swc-progress-bar value="40"><span slot="label">Uploading</span></swc-progress-bar>'
        ),
        keys: TAB_THROUGH,
      },
      {
        name: 'indeterminate',
        gen1: gen1(
          'progress-bar--label',
          '<sp-progress-bar label="Loading" indeterminate></sp-progress-bar>'
        ),
        gen2: gen2(
          'progress-bar',
          '<swc-progress-bar indeterminate><span slot="label">Loading</span></swc-progress-bar>'
        ),
      },
    ],
  },
  {
    component: 'Meter',
    cases: [
      {
        name: 'determinate with a visible label',
        gen1: gen1(
          'meter--side-label',
          '<sp-meter label="Storage" progress="72"></sp-meter>'
        ),
        gen2: gen2(
          'meter',
          '<swc-meter value="72"><span slot="label">Storage</span></swc-meter>'
        ),
        keys: TAB_THROUGH,
      },
    ],
  },
  {
    component: 'Action button',
    cases: [
      {
        name: 'text label: Tab, Enter, and Space',
        gen1: gen1(
          'action-button--toggles',
          '<sp-action-button id="action">Edit</sp-action-button>'
        ),
        gen2: gen2(
          'action-button',
          '<swc-action-button id="action">Edit</swc-action-button>'
        ),
        keys: ['Tab', 'Enter', 'Space', 'Tab', 'Shift+Tab'],
      },
      {
        name: 'disabled',
        gen1: gen1(
          'action-button--toggles',
          '<sp-action-button id="action" disabled>Edit</sp-action-button>'
        ),
        gen2: gen2(
          'action-button',
          '<swc-action-button id="action" disabled>Edit</swc-action-button>'
        ),
        keys: ['Tab', 'Shift+Tab'],
      },
      {
        name: 'icon only with an accessible name',
        gen1: gen1(
          'action-button--toggles',
          '<sp-action-button id="action" label="Edit"><sp-icon-edit slot="icon"></sp-icon-edit></sp-action-button>'
        ),
        gen2: gen2(
          'action-button',
          '<swc-action-button id="action" accessible-label="Edit"><span slot="icon" aria-hidden="true">✎</span></swc-action-button>'
        ),
        keys: ['Tab', 'Enter'],
      },
    ],
  },
];
