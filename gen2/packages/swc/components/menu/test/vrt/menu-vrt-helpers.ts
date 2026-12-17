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

import { html, nothing } from 'lit';
import type { StoryObj as Story } from '@storybook/web-components';
import { expect, waitFor } from 'storybook/test';

import { Menu } from '@adobe/spectrum-wc/components/menu.js';

import { vrtParameters } from '../../../../.storybook/helpers/index.js';

// Scaffolding shared by the Menu and Menu item VRT suites. Both render rows
// inside a real menu, so the page wrapper, the open-for-snapshot play
// function and the layout constants live here rather than in either suite.

export const GROUP_GAP = 152;

export const ITEM_GAP = 120;

export const SHADOW_BLEED = 24;

export const VRT_MIN_INLINE_SIZE = 900;

export const menuVrtParameters = {
  ...vrtParameters,
  styles: {
    ...vrtParameters.styles,
    paddingBlock: `${SHADOW_BLEED}px`,
    paddingBlockEnd: `${SHADOW_BLEED + 220}px`,
    paddingInline: `${SHADOW_BLEED * 2}px`,
  },
};

export const row = (
  children: readonly unknown[],
  label?: string,
  gap: number = ITEM_GAP
) => html`
  <div style="display: flex; flex-direction: column; gap: 8px;">
    ${label
      ? html`
          <span class="swc-Detail swc-Detail--sizeM">${label}</span>
        `
      : nothing}
    <div
      style="display: flex; gap: ${gap}px; justify-content: center; align-items: center;"
    >
      ${children}
    </div>
  </div>
`;

export const vrtPage = (children: unknown) => html`
  <div
    style="display: flex; flex-direction: column; gap: ${GROUP_GAP}px; min-inline-size: ${VRT_MIN_INLINE_SIZE}px;"
  >
    ${children}
  </div>
`;

// One group per base side, each holding its two alignment variants. The
// alignment is what shifts the surface along the trigger's edge, so pairing
// them makes that offset the obvious difference within a row.
export type PlacementBase =
  | 'start'
  | 'end'
  | 'left'
  | 'right'
  | 'top'
  | 'bottom';

// Side placements first: `shift` clamps their cross axis (vertical) against
// the viewport, so they're the ones that drift down a long page.

export const createOpenPlay =
  ({ uncapped = false } = {}): NonNullable<Story['play']> =>
  async ({ canvasElement }) => {
    const menus = [...canvasElement.querySelectorAll<Menu>('swc-menu')];
    await Promise.all(menus.map((menu) => menu.updateComplete));
    menus.forEach((menu) => {
      // Property, not attribute: `should-flip="false"` still reads as true.
      menu.shouldFlip = false;
      const surface = menu.shadowRoot?.querySelector<HTMLElement>('.swc-Menu');
      surface?.setAttribute('popover', 'manual');
      if (uncapped) {
        surface?.style.setProperty('max-block-size', 'none');
      }
    });
    menus.forEach((menu) => {
      menu.open = true;
    });
    // `actual-placement` lands only after PlacementController's async compute;
    // `menu.css` gates `opacity` on it, so capturing earlier would snapshot
    // invisible surfaces.
    await Promise.all(
      menus.map((menu) =>
        waitFor(() => expect(menu.hasAttribute('actual-placement')).toBe(true))
      )
    );
    // Each menu focuses its first row, so the race winner is arbitrary and
    // would park a focus ring somewhere different each run.
    (document.activeElement as HTMLElement | null)?.blur();
  };

// `popover="auto"` light-dismisses the others, so only one could be open at
// a time. Flipping to `manual` renders the whole matrix. VRT-only.
