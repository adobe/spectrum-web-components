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
import { classMap } from 'lit/directives/class-map.js';

import { DividerBase } from '@adobe/spectrum-wc-core/components/divider/Divider.base.js';
import { capitalize } from '@adobe/spectrum-wc-core/utils.js';

import styles from './divider.css';

/**
 * A divider separates and distinguishes sections of content or groups of menu items.
 *
 * @element swc-divider
 * @status experimental
 * @since 2.0.0-beta.1
 *
 * @cssprop --swc-divider-background-color - Background color of the divider.
 * @cssprop --swc-divider-minimum-block-size - Minimum block size of a vertical divider defaults to one line of text.
 * @cssprop --swc-divider-minimum-inline-size - Minimum inline size of a horizontal divider, capped at the width of its container.
 * @cssprop --swc-divider-thickness - Thickness of the divider.
 *
 * @example
 * <p>Section one</p>
 * <swc-divider size="s"></swc-divider>
 * <p>Section two</p>
 */
export class Divider extends DividerBase {
  public static override readonly tagName = 'swc-divider';

  // ──────────────────────────────
  //     RENDERING & STYLING
  // ──────────────────────────────

  public static override get styles(): CSSResultArray {
    return [styles];
  }

  protected override render(): TemplateResult {
    return html`
      <div
        class=${classMap({
          ['swc-Divider']: true,
          [`swc-Divider--size${this.resolvedSize.toUpperCase()}`]: true,
          [`swc-Divider--static${capitalize(this.staticColor)}`]:
            this.staticColor != null,
          ['swc-Divider--vertical']: this.vertical,
        })}
      ></div>
    `;
  }
}
