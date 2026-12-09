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

import styles from './conversation-turn.css';

export const CONVERSATION_TURN_TYPES = ['system', 'user'] as const;

export type ConversationTurnType = (typeof CONVERSATION_TURN_TYPES)[number];

/**
 * Aligns one turn in a chat column: user content toward the end (right in LTR)
 * and system content toward the start at full width.
 *
 * Slot **`swc-user-message`** or **`swc-system-message`** inside each turn
 * Multiple slotted messages are stacked automatically.
 * User content is capped at 75% of the column, with a 25ch minimum where
 * space permits and a 536px maximum. System content remains full width.
 *
 * The inner layout root is exposed as **`role="group"`** with an **`aria-label`**
 * derived from **`type`** (**"User message"** / **"System message"**) so assistive
 * technology can distinguish user turns from assistant turns, not only alignment.
 * Use `accessible-label` to override this label (for localization or product-specific phrasing).
 *
 * @element swc-conversation-turn
 * @slot - Turn body (message stack or bubble)
 *
 * @since 2.0.0-beta.3
 *
 * @example
 * <swc-conversation-turn type="user">
 *   <swc-user-message>Summarize this report.</swc-user-message>
 * </swc-conversation-turn>
 */
export class ConversationTurn extends SpectrumElement {
  public static override readonly tagName = 'swc-conversation-turn';

  /** @internal */
  static override readonly docsSlug = 'patterns-ai-toolkit-conversation-turn';

  /**
   * `user` — end-aligned; `system` — start-aligned, full width of the column.
   * Drives the accessible name of the turn (`User message` vs `System message`).
   */
  @property({ type: String, reflect: true })
  public type: ConversationTurnType = 'user';

  /**
   * Optional accessible label override for the turn group.
   * When omitted, the label falls back to `type` ("User message" / "System message").
   */
  @property({ type: String, attribute: 'accessible-label' })
  public accessibleLabel = '';

  public static override get styles(): CSSResultArray {
    return [styles];
  }

  private get _turnAriaLabel(): string {
    if (this.accessibleLabel.trim().length > 0) {
      return this.accessibleLabel.trim();
    }
    return this.type === 'user' ? 'User message' : 'System message';
  }

  public override connectedCallback(): void {
    super.connectedCallback();
    this._applyHostSemantics();
  }

  protected override update(changedProperties: PropertyValues<this>): void {
    if (process.env.NODE_ENV !== 'production') {
      validateEnum(this, {
        property: 'type',
        valid: CONVERSATION_TURN_TYPES,
        url: docsUrl('patterns-ai-toolkit-conversation-turn'),
      });
    }
    super.update(changedProperties);
  }

  protected override willUpdate(changedProperties: PropertyValues<this>): void {
    if (
      changedProperties.has('type') ||
      changedProperties.has('accessibleLabel')
    ) {
      this._applyHostSemantics();
    }
  }

  private _applyHostSemantics(): void {
    this.setAttribute('role', 'group');
    this.setAttribute('aria-label', this._turnAriaLabel);
  }

  protected override render(): TemplateResult {
    return html`
      <div class="swc-ConversationTurn"><slot></slot></div>
    `;
  }
}
