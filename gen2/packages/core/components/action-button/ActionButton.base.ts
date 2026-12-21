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

import { ButtonBase } from '@adobe/spectrum-wc-core/components/button/Button.base.js';

import {
  ACTION_BUTTON_VALID_SIZES,
  type ActionButtonSize,
} from './ActionButton.types.js';

/**
 * Abstract base class for action buttons. Extends ButtonBase with the action
 * button size set, which adds `xs`.
 *
 * @attribute {ElementSize} size - The size of the action button.
 */
export abstract class ActionButtonBase extends ButtonBase<ActionButtonSize> {
  // ────────────────────
  //     API OVERRIDES
  // ────────────────────

  /** @internal */
  static override readonly VALID_SIZES: readonly ActionButtonSize[] =
    ACTION_BUTTON_VALID_SIZES;

  /**
   * The `m` size is the default and most frequently used option. Use the other sizes sparingly; they should be used to create a hierarchy of importance within the page.
   *
   * @default m
   */
  declare public size: ActionButtonSize;
}
