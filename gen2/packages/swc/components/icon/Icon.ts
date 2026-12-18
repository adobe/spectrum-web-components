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

import { IconBase } from '@adobe/spectrum-wc-core/components/icon/Icon.base.js';

import styles from '../../stylesheets/_lit-styles/icon-base.css';

/**
 * The frame for a custom, non-Spectrum SVG: slot an `<svg>` and it gets a
 * Spectrum size box, color, and host-owned accessibility. For Spectrum's own
 * art, use a workflow icon or a UI icon instead.
 *
 * @element swc-icon
 * @status experimental
 * @since 2.0.0-beta.4
 *
 * @example
 * <swc-icon accessible-label="Search">
 *   <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16">
 *     <path d="M14.5 13.09 11.41 10a6 6 0 1 0-1.41 1.41l3.09 3.09a1 1 0 0 0 1.41-1.41zM3 7a4 4 0 1 1 8 0 4 4 0 0 1-8 0z"/>
 *   </svg>
 * </swc-icon>
 *
 * @cssprop --swc-icon-color - Color of the icon.
 * @cssprop --swc-icon-inline-size - Inline size of the icon.
 * @cssprop --swc-icon-block-size - Block size of the icon.
 */
export class Icon extends IconBase {
  public static override readonly tagName = 'swc-icon';

  // ──────────────────────────────
  //     RENDERING & STYLING
  // ──────────────────────────────

  public static override get styles(): CSSResultArray {
    return [styles];
  }

  protected override render(): TemplateResult {
    return html`
      <slot></slot>
    `;
  }
}
