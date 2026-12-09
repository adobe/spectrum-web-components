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

import {
  CSSResultArray,
  html,
  nothing,
  PropertyValues,
  TemplateResult,
} from 'lit';
import { unsafeSVG } from 'lit/directives/unsafe-svg.js';

import { Icon } from '@adobe/spectrum-wc/components/icon/Icon.js';
import { SpectrumElement } from '@adobe/spectrum-wc-core/element/index.js';
import { docsUrl, warnIf } from '@adobe/spectrum-wc-core/utils/index.js';
import { Icon_AlertDiamond } from '@adobe/spectrum-wc-icons/AlertDiamond.js';
import { Icon_AlertTriangle } from '@adobe/spectrum-wc-icons/AlertTriangle.js';
import { Icon_CheckmarkCircle } from '@adobe/spectrum-wc-icons/CheckmarkCircle.js';
import { Icon_InfoCircle } from '@adobe/spectrum-wc-icons/InfoCircle.js';

import styles from './thread-alert.css';

export const THREAD_ALERT_VARIANTS = [
  'informative',
  'positive',
  'notice',
  'negative',
  'neutral',
] as const;

export type ThreadAlertVariant = (typeof THREAD_ALERT_VARIANTS)[number];

/**
 * A rendering-only message with a status icon, required close button, and optional action.
 *
 * The message host is non-interactive and has no role or live region.
 * Applications own announcements, retry, dismissal, and named slotted controls.
 * The `variant` HTML attribute has no corresponding JavaScript property.
 *
 * @element swc-thread-alert
 * @attr {'informative' | 'positive' | 'notice' | 'negative' | 'neutral'} variant - Visual status. Defaults to informative when omitted.
 * @slot - Meaningful message text or inline HTML, including content links.
 * @slot actions - Optional single named action button.
 * @slot dismiss - Required single swc-close-button with a localized accessible-label.
 * @cssprop --swc-thread-alert-background-color - Message surface color.
 * @cssprop --swc-thread-alert-border-color - Decorative border color.
 * @cssprop --swc-thread-alert-border-width - Decorative border width.
 * @cssprop --swc-thread-alert-border-radius - Surface radius.
 * @cssprop --swc-thread-alert-content-color - Message text color.
 * @cssprop --swc-thread-alert-icon-color - Status icon color.
 * @cssprop --swc-thread-alert-icon-size - Status icon dimensions.
 * @cssprop --swc-thread-alert-min-block-size - Minimum message height.
 * @cssprop --swc-thread-alert-gap - Space between the icon, content, and controls.
 * @cssprop --swc-thread-alert-padding-block - Surface block padding.
 * @cssprop --swc-thread-alert-padding-inline-start - Surface inline-start padding.
 * @cssprop --swc-thread-alert-padding-inline-end - Surface inline-end padding.
 * @cssprop --swc-thread-alert-trailing-gap - Space before the inline dismiss control.
 * @cssprop --swc-thread-alert-font-family - Message font family.
 * @cssprop --swc-thread-alert-font-size - Message font size.
 * @cssprop --swc-thread-alert-font-weight - Message font weight.
 * @cssprop --swc-thread-alert-line-height - Message line height.
 *
 * @example
 * <swc-thread-alert variant="positive">
 *   Your request is ready.
 *   <swc-close-button
 *     slot="dismiss"
 *     size="s"
 *     accessible-label="Dismiss message"
 *   ></swc-close-button>
 * </swc-thread-alert>
 */
export class ThreadAlert extends SpectrumElement {
  public static override readonly tagName = 'swc-thread-alert';

  /** @internal */
  static override readonly docsSlug = 'patterns-ai-toolkit-thread-alert';

  public static override readonly dependencies = [Icon];

  public static override get observedAttributes(): string[] {
    return [...super.observedAttributes, 'variant'];
  }

  public override attributeChangedCallback(
    name: string,
    oldValue: string | null,
    newValue: string | null
  ): void {
    super.attributeChangedCallback(name, oldValue, newValue);
    if (name === 'variant' && oldValue !== newValue) {
      this.requestUpdate();
    }
  }

  protected override update(changedProperties: PropertyValues<this>): void {
    // `variant` has no property, so `validateEnum` can't check it.
    const variant = this.getAttribute('variant');
    if (process.env.NODE_ENV !== 'production') {
      warnIf(
        this,
        variant !== null &&
          !(THREAD_ALERT_VARIANTS as readonly string[]).includes(variant),
        `<${this.localName}> expects "variant" to be one of: ${THREAD_ALERT_VARIANTS.join(', ')}. Received "${variant}".`,
        docsUrl('patterns-ai-toolkit-thread-alert'),
        {
          issues: [`variant="${variant}"`],
          code: 'SWC-ENUM-INVALID',
          subject: 'variant',
        }
      );
    }
    super.update(changedProperties);
  }

  public static override get styles(): CSSResultArray {
    return [styles];
  }

  protected renderIcon(variant: string): TemplateResult | typeof nothing {
    switch (variant) {
      case 'informative':
        return html`
          <swc-icon>${unsafeSVG(Icon_InfoCircle())}</swc-icon>
        `;
      case 'positive':
        return html`
          <swc-icon>${unsafeSVG(Icon_CheckmarkCircle())}</swc-icon>
        `;
      case 'notice':
        return html`
          <swc-icon>${unsafeSVG(Icon_AlertDiamond())}</swc-icon>
        `;
      case 'negative':
        return html`
          <swc-icon>${unsafeSVG(Icon_AlertTriangle())}</swc-icon>
        `;
      default:
        return nothing;
    }
  }

  protected override render(): TemplateResult {
    const variant = this.getAttribute('variant') ?? 'informative';
    const icon = this.renderIcon(variant);
    return html`
      <div class="swc-ThreadAlert">
        ${icon === nothing
          ? nothing
          : html`
              <span
                class="swc-ThreadAlert-icon swc-ThreadAlert-icon--${variant}"
                aria-hidden="true"
              >
                ${icon}
              </span>
            `}
        <span class="swc-ThreadAlert-content">
          <slot></slot>
        </span>
        <slot name="actions"></slot>
        <slot name="dismiss"></slot>
      </div>
    `;
  }
}
