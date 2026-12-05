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

import { CSSResultArray, html, nothing, TemplateResult } from 'lit';
import { property } from 'lit/decorators.js';

import { SpectrumElement } from '@adobe/spectrum-wc-core/element/index.js';
import { stringAttribute } from '@adobe/spectrum-wc-core/utils';

import { uniqueId } from '../../../utils/id.js';

import styles from './tool-call.css';

/**
 * Shows one tool execution with collapsible input and output.
 *
 * @element swc-tool-call
 * @status experimental
 * @slot parameters - Tool input. Do not include secrets.
 * @slot result - Tool output.
 * @slot error - Error explanation and recovery guidance.
 * @slot actions - Optional supplementary controls, outside the disclosure.
 * @fires swc-tool-call-toggle - User toggled the disclosure. Detail: `{ toolName: string, expanded: boolean }`.
 * @fires swc-tool-call-approve - User requested approval. Detail: `{ toolName: string }`. The application owns authorization and status updates.
 * @fires swc-tool-call-deny - User requested denial. Detail: `{ toolName: string }`. The application owns status updates.
 * @cssprop --swc-tool-call-background-color - Card surface color.
 * @cssprop --swc-tool-call-border-color - Card border color.
 * @cssprop --swc-tool-call-border-radius - Card corner radius.
 * @cssprop --swc-tool-call-content-color - Card text color.
 * @cssprop --swc-tool-call-status-color - Status indicator color.
 * @cssprop --swc-tool-call-padding - Card padding.
 * @cssprop --swc-tool-call-gap - Space between card parts.
 */
export class ToolCall extends SpectrumElement {
  private readonly panelId = uniqueId('swc-tool-call-panel');

  /** Name of the tool being executed. */
  @property({
    type: String,
    attribute: 'tool-name',
    converter: stringAttribute(''),
  })
  public toolName = '';

  /** Execution lifecycle. Approval does not itself execute a tool. */
  @property({
    type: String,
    reflect: true,
    converter: stringAttribute('pending'),
  })
  public status:
    | 'pending'
    | 'running'
    | 'complete'
    | 'error'
    | 'awaiting-approval'
    | 'denied' = 'pending';

  /** Whether tool parameters, output, and errors are visible. */
  @property({ type: Boolean, reflect: true })
  public expanded = false;

  /** Optional formatted execution duration, for example "140ms". */
  @property({ type: String, converter: stringAttribute('') })
  public duration = '';

  /** Optional short status explanation. */
  @property({ type: String, converter: stringAttribute('') })
  public summary = '';

  public static override get styles(): CSSResultArray {
    return [styles];
  }

  private handleToggle(): void {
    this.expanded = !this.expanded;
    this.dispatchEvent(
      new CustomEvent('swc-tool-call-toggle', {
        bubbles: true,
        composed: true,
        detail: { toolName: this.toolName, expanded: this.expanded },
      })
    );
  }

  private handleApproval(action: 'approve' | 'deny'): void {
    if (this.status !== 'awaiting-approval') {
      return;
    }
    this.dispatchEvent(
      new CustomEvent(`swc-tool-call-${action}`, {
        bubbles: true,
        composed: true,
        detail: { toolName: this.toolName },
      })
    );
  }

  private handleApprove(): void {
    this.handleApproval('approve');
  }

  private handleDeny(): void {
    this.handleApproval('deny');
  }

  protected override render(): TemplateResult {
    const labels = {
      pending: 'Pending',
      running: 'Running',
      complete: 'Complete',
      error: 'Error',
      'awaiting-approval': 'Awaiting approval',
      denied: 'Denied',
    };
    return html`
      <div class="swc-ToolCall">
        <button
          class="swc-ToolCall-header"
          type="button"
          aria-expanded=${this.expanded ? 'true' : 'false'}
          aria-controls=${this.panelId}
          @click=${this.handleToggle}
        >
          <span class="swc-ToolCall-chevron" aria-hidden="true">
            ${this.expanded ? '−' : '+'}
          </span>
          <span class="swc-ToolCall-name">
            ${this.toolName || 'Tool execution'}
          </span>
          ${this.duration
            ? html`
                <span class="swc-ToolCall-duration">${this.duration}</span>
              `
            : nothing}
        </button>
        <div class="swc-ToolCall-status" role="status" aria-atomic="true">
          <span class="swc-ToolCall-indicator" aria-hidden="true"></span>
          <span>
            ${labels[this.status] ?? labels.pending}${this.summary
              ? `: ${this.summary}`
              : ''}
          </span>
        </div>
        <div
          class="swc-ToolCall-panel"
          id=${this.panelId}
          ?hidden=${!this.expanded}
        >
          <slot name="parameters"></slot>
          <slot name="result"></slot>
          <slot name="error"></slot>
        </div>
        <div class="swc-ToolCall-actions">
          ${this.status === 'awaiting-approval'
            ? html`
                <button
                  type="button"
                  data-action="approve"
                  @click=${this.handleApprove}
                >
                  Approve
                </button>
                <button
                  type="button"
                  data-action="deny"
                  @click=${this.handleDeny}
                >
                  Deny
                </button>
              `
            : nothing}
          <slot name="actions"></slot>
        </div>
      </div>
    `;
  }
}
