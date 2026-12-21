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

import { CSSResultArray, html, TemplateResult } from 'lit';

import { ButtonGroupBase } from '@adobe/spectrum-wc-core/components/button-group/ButtonGroup.base.js';

import styles from './button-group.css';

/**
 * A button group clusters related actions together, providing consistent
 * spacing, sizing, and orientation.
 *
 * @element swc-button-group
 * @status experimental
 * @since 2.0.0-beta.1
 *
 * @slot - One or more `swc-button` elements.
 *
 * @cssprop --swc-button-group-gap - Space between buttons in the group.
 * @cssprop --swc-button-group-justify-content - Alignment of buttons within the group along the main axis.
 *
 * @example
 * <swc-button-group>
 *   <swc-button variant="secondary" fill-style="outline">Cancel</swc-button>
 *   <swc-button variant="accent">Save</swc-button>
 * </swc-button-group>
 */
export class ButtonGroup extends ButtonGroupBase {
  public static override readonly tagName = 'swc-button-group';

  // ──────────────────────────────
  //     RENDERING & STYLING
  // ──────────────────────────────

  public static override get styles(): CSSResultArray {
    return [styles];
  }

  protected override render(): TemplateResult {
    return html`
      <div class="swc-ButtonGroup">
        <slot @slotchange=${this.handleSlotchange}></slot>
      </div>
    `;
  }
}
