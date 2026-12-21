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
import { CSSResultArray, html, PropertyValues, TemplateResult } from 'lit';
import { property } from 'lit/decorators.js';

import { IconBase } from '@adobe/spectrum-wc-core/components/icon/Icon.base.js';
import { docsUrl, validateEnum } from '@adobe/spectrum-wc-core/utils.js';

import { UI_ICONS, UiIconName } from './icon-set.js';
import { resolveUiIconArt } from './ui-icons.types.js';

import iconBaseStyles from '../../stylesheets/_lit-styles/icon-base.css';
import uiIconDirectionStyles from './ui-icon-direction.css';
import uiIconSizeStyles from './ui-icon-sizes.css';

const UI_ICON_NAMES = Object.keys(UI_ICONS) as UiIconName[];

/**
 * Renders a Spectrum UI icon (chevrons, checkmarks, arrows, and other control
 * internals) selected by name. The `icon` attribute selects the icon-set, and the
 * element renders the optically-tuned step that matches its `size`. Extends
 * `IconBase` for size and host-owned accessibility. A curated set of directional
 * icons (chevrons, arrows, corner-triangle) mirror automatically in RTL; consuming
 * components do not need their own mirror rule for these icons. Rendered by Spectrum
 * controls and available directly from `@adobe/spectrum-wc`.
 *
 * @element swc-ui-icon
 * @status experimental
 * @since 2.0.0-beta.5
 *
 * @example
 * <swc-ui-icon icon="chevron" size="m" accessible-label="Expand"></swc-ui-icon>
 *
 * @cssprop --swc-icon-color - Color of the icon.
 */
export class UiIcon extends IconBase {
  public static override readonly tagName = 'swc-ui-icon';

  /** @internal */
  static override readonly docsSlug = 'components-ui-icons';

  /**
   * The logical UI icon to render, matching a key in the icon-set registry (for
   * example `chevron` or `corner-triangle`). Reflected so RTL mirroring can key off
   * the host attribute regardless of whether a consumer sets `icon` via markup or a
   * property binding.
   */
  @property({ type: String, reflect: true })
  public icon!: UiIconName;

  public static override get styles(): CSSResultArray {
    return [iconBaseStyles, uiIconSizeStyles, uiIconDirectionStyles];
  }

  protected override willUpdate(changed: PropertyValues<this>): void {
    super.willUpdate(changed);
    if (process.env.NODE_ENV !== 'production') {
      // An unknown icon renders nothing.
      if (changed.has('icon') && this.icon) {
        validateEnum(this, {
          property: 'icon',
          valid: UI_ICON_NAMES,
          url: docsUrl('components-ui-icons'),
        });
      }
    }
  }

  protected override render(): TemplateResult {
    // Prefer the step for the current size; `resolveUiIconArt` falls back to the
    // nearest available step when a logical icon does not ship every step.
    const art = resolveUiIconArt(UI_ICONS[this.icon], this.resolvedSize);
    return html`
      ${art}
    `;
  }
}
