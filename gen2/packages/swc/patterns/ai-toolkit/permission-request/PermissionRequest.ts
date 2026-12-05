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
import { property } from 'lit/decorators.js';

import { SpectrumElement } from '@adobe/spectrum-wc-core/element/index.js';
import { stringAttribute } from '@adobe/spectrum-wc-core/utils';

import { uniqueId } from '../../../utils/id.js';

import styles from './permission-request.css';

/**
 * Collects a decision for one named resource and action.
 *
 * This presentation component does not grant capabilities or execute tools.
 *
 * @element swc-permission-request
 * @status experimental
 * @slot - Description of the requested action and its consequences.
 * @slot details - Optional supporting details, such as a diff or scope.
 * @slot actions - Supplementary controls, such as inspecting a diff. Built-in decision buttons remain available.
 * @fires swc-permission-allow - User allowed this request once. Detail: `{ resource: string }`.
 * @fires swc-permission-deny - User denied this request. Detail: `{ resource: string }`.
 * @cssprop --swc-permission-request-background-color - Card surface color.
 * @cssprop --swc-permission-request-border-color - Card border color.
 * @cssprop --swc-permission-request-border-radius - Card corner radius.
 * @cssprop --swc-permission-request-content-color - Card text color.
 * @cssprop --swc-permission-request-risk-color - Risk indicator color.
 * @cssprop --swc-permission-request-padding - Card padding.
 * @cssprop --swc-permission-request-gap - Space between card parts.
 */
export class PermissionRequest extends SpectrumElement {
  private readonly headingId = uniqueId('swc-permission-request-heading');

  /** Accessible region heading. */
  @property({ type: String, converter: stringAttribute('Permission required') })
  public heading = 'Permission required';

  /** Exact resource and capability involved in this request. */
  @property({ type: String, converter: stringAttribute('') })
  public resource = '';

  /** Risk classification supplied by the application, not inferred by this card. */
  @property({
    type: String,
    reflect: true,
    converter: stringAttribute('medium'),
  })
  public risk: 'low' | 'medium' | 'high' = 'medium';

  /** Decision for this request. The application owns enforcement and persistence. */
  @property({
    type: String,
    reflect: true,
    converter: stringAttribute('pending'),
  })
  public decision: 'pending' | 'allowed' | 'denied' = 'pending';

  /** Label for the one-request allow action. */
  @property({
    type: String,
    attribute: 'allow-label',
    converter: stringAttribute('Allow once'),
  })
  public allowLabel = 'Allow once';

  /** Label for the deny action. */
  @property({
    type: String,
    attribute: 'deny-label',
    converter: stringAttribute('Deny'),
  })
  public denyLabel = 'Deny';

  public static override get styles(): CSSResultArray {
    return [styles];
  }

  private handleDecision(decision: 'allowed' | 'denied'): void {
    if (this.decision !== 'pending') {
      return;
    }
    this.decision = decision;
    this.dispatchEvent(
      new CustomEvent(
        decision === 'allowed' ? 'swc-permission-allow' : 'swc-permission-deny',
        {
          bubbles: true,
          composed: true,
          detail: { resource: this.resource },
        }
      )
    );
  }

  private handleAllow(): void {
    this.handleDecision('allowed');
  }

  private handleDeny(): void {
    this.handleDecision('denied');
  }

  protected override render(): TemplateResult {
    const riskLabels = {
      low: 'Low risk',
      medium: 'Medium risk',
      high: 'High risk',
    };
    const decisionLabels = {
      pending: 'Awaiting your decision',
      allowed: 'Allowed once',
      denied: 'Denied',
    };
    const decided = this.decision !== 'pending';
    return html`
      <div
        class="swc-PermissionRequest"
        role="region"
        aria-labelledby=${this.headingId}
      >
        <div class="swc-PermissionRequest-heading" id=${this.headingId}>
          ${this.heading || 'Permission required'}
        </div>
        <div class="swc-PermissionRequest-resource">${this.resource}</div>
        <div class="swc-PermissionRequest-risk">
          <span
            class="swc-PermissionRequest-indicator"
            aria-hidden="true"
          ></span>
          ${riskLabels[this.risk] ?? riskLabels.medium}
        </div>
        <slot></slot>
        <slot name="details"></slot>
        <div
          class="swc-PermissionRequest-status"
          role="status"
          aria-atomic="true"
        >
          ${decisionLabels[this.decision] ?? decisionLabels.pending}
        </div>
        <div class="swc-PermissionRequest-actions">
          <button
            type="button"
            data-action="allow"
            ?disabled=${decided}
            @click=${this.handleAllow}
          >
            ${this.allowLabel}
          </button>
          <button
            type="button"
            data-action="deny"
            ?disabled=${decided}
            @click=${this.handleDeny}
          >
            ${this.denyLabel}
          </button>
          <slot name="actions"></slot>
        </div>
      </div>
    `;
  }
}
