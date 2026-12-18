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

import type { Placement } from '@adobe/spectrum-wc-core/controllers.js';
import type { ElementSize } from '@adobe/spectrum-wc-core/mixins.js';

// ──────────────────
//     SHARED
// ──────────────────

export const MENU_VALID_SIZES = [
  's',
  'm',
  'l',
  'xl',
] as const satisfies readonly ElementSize[];

/**
 * The placement values `<swc-menu>` supports: React Spectrum S2's
 * `MenuTrigger.direction` sides (`bottom`, `top`, `left`, `right`, `start`,
 * `end`), each with its two `MenuTrigger.align` alignments. A single
 * hyphenated property, matching `Tooltip`/`Popover`'s `placement` shape
 * (`Popover.types.ts`), rather than a separate `direction`/`align` pair;
 * unlike `Popover`, which narrows to its logical sides only, this keeps
 * `left`/`right` since `MenuTrigger.direction` supports them.
 */
export const MENU_PLACEMENTS = [
  'bottom-start',
  'bottom-end',
  'top-start',
  'top-end',
  'left-top',
  'left-bottom',
  'right-top',
  'right-bottom',
  'start-top',
  'start-bottom',
  'end-top',
  'end-bottom',
] as const satisfies readonly Placement[];

/**
 * Tag name for the section container accepted inside `swc-menu`.
 */
export const MENU_SECTION_TAG = 'swc-menu-section' as const;

/**
 * Menu row tag names recognized by `swc-menu`. Additional row components
 * (`swc-menu-item-checkbox`, `swc-menu-item-radio`, `swc-menu-item-link`)
 * append here as they land.
 */
export const MENU_ITEM_TAGS = ['swc-menu-item'] as const;

/**
 * Tag names `swc-menu` accepts in its default slot.
 */
export const MENU_ALLOWED_CHILDREN = [
  ...MENU_ITEM_TAGS,
  MENU_SECTION_TAG,
  'swc-menu-separator',
] as const;

// ──────────────────
//     TYPES
// ──────────────────

export type MenuSize = (typeof MENU_VALID_SIZES)[number];
export type MenuPlacement = (typeof MENU_PLACEMENTS)[number];
export type MenuSelectionKind =
  | 'menuitem'
  | 'menuitemcheckbox'
  | 'menuitemradio';
export type MenuActivationInput = 'enter' | 'space' | 'pointer';
