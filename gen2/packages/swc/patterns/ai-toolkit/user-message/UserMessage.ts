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

import { SpectrumElement } from '@adobe/spectrum-wc-core/element/index.js';
import { docsUrl, validateEnum } from '@adobe/spectrum-wc-core/utils/index.js';

import styles from './user-message.css';

export const USER_MESSAGE_TYPES = ['copy', 'card', 'media'] as const;

export type UserMessageType = (typeof USER_MESSAGE_TYPES)[number];

/**
 * User-authored conversation bubble for AI Toolkit pattern exploration.
 * Default slot content is rendered for `type="copy"` (the default) or when
 * the `type` attribute is removed, and ignored for `type="card"` or `type="media"`.
 *
 * @element swc-user-message
 * @slot - Message text for `type="copy"` (the default) or when the `type` attribute is removed.
 * @slot thumbnail - Attachments grouped by their card or media presentation, regardless of file format.
 * @since 2.0.0-beta.3
 *
 * @example
 * <swc-user-message>Summarize this report.</swc-user-message>
 */
export class UserMessage extends SpectrumElement {
  public static override readonly tagName = 'swc-user-message';

  /** @internal */
  static override readonly docsSlug = 'patterns-ai-toolkit-user-message';

  /** Visual content type. Defaults to `copy` for message text. */
  @property({ type: String, reflect: true })
  public type: UserMessageType = 'copy';

  public static override get styles(): CSSResultArray {
    return [styles];
  }

  protected override update(changedProperties: PropertyValues<this>): void {
    if (process.env.NODE_ENV !== 'production') {
      // A removed `type` attribute renders as `copy`.
      if (this.type) {
        validateEnum(this, {
          property: 'type',
          valid: USER_MESSAGE_TYPES,
          url: docsUrl('patterns-ai-toolkit-user-message'),
        });
      }
    }
    super.update(changedProperties);
  }

  protected override render(): TemplateResult {
    return !this.type || this.type === 'copy'
      ? html`
          <slot></slot>
        `
      : html`
          <div
            class="swc-UserMessage-galleryViewport"
            role="group"
            aria-label="Uploaded attachments"
            tabindex="0"
          >
            <slot name="thumbnail" class="swc-UserMessage-gallery"></slot>
          </div>
        `;
  }
}
