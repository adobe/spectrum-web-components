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

import { MenuSeparatorBase } from '@adobe/spectrum-wc-core/components/menu-separator/MenuSeparator.base.js';

import styles from './menu-separator.css';

/**
 * A menu separator separates groups of items inside a menu.
 *
 * @example
 * <swc-button id="edit-trigger">Edit</swc-button>
 * <swc-menu for="edit-trigger">
 *   <swc-menu-item><span slot="label">Cut</span></swc-menu-item>
 *   <swc-menu-separator></swc-menu-separator>
 *   <swc-menu-item><span slot="label">Paste</span></swc-menu-item>
 * </swc-menu>
 *
 * @element swc-menu-separator
 * @status experimental
 * @since next
 */
export class MenuSeparator extends MenuSeparatorBase {
  public static override readonly tagName = 'swc-menu-separator';

  /** @internal */
  static override readonly docsSlug = 'components-menu-menu-separator';

  // ──────────────────────────────
  //     RENDERING & STYLING
  // ──────────────────────────────

  public static override get styles(): CSSResultArray {
    return [styles];
  }

  protected override render(): TemplateResult {
    return html`
      <div class="swc-MenuSeparator"></div>
    `;
  }
}
