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
import { property, query } from 'lit/decorators.js';
import { ifDefined } from 'lit/directives/if-defined.js';

import { ActionButton } from '@adobe/spectrum-wc/components/action-button/ActionButton.js';
import { Card } from '@adobe/spectrum-wc/components/card/Card.js';
import { ProgressCircle } from '@adobe/spectrum-wc/components/progress-circle/ProgressCircle.js';
import { SpectrumElement } from '@adobe/spectrum-wc-core/element/index.js';
import {
  Clock,
  defaultClock,
  docsUrl,
  getLabelFromSlot,
  validateEnum,
} from '@adobe/spectrum-wc-core/utils/index.js';

import { CrossIcon } from '../utils/icons/index.js';

import visuallyHiddenStyles from '../../../stylesheets/_lit-styles/visually-hidden.css';
import styles from './upload-attachment.css';

export const UPLOAD_ATTACHMENT_TYPES = ['card', 'media'] as const;

export type UploadAttachmentType = (typeof UPLOAD_ATTACHMENT_TYPES)[number];

export const UPLOAD_ATTACHMENT_SIZES = ['m', 'l'] as const;

export type UploadAttachmentSize = (typeof UPLOAD_ATTACHMENT_SIZES)[number];

/** Docs URL attributed to dev-mode validation warnings. */
const DOCS_URL = docsUrl('patterns-ai-toolkit-upload-attachment');

/** How long an upload has to run before the progress circle shows, in ms. */
export const UPLOAD_PROGRESS_DELAY_MS = 1000;

/**
 * Shared upload attachment primitive with card and media types.
 * Do not mix `type="card"` and `type="media"` in the same attachment strip.
 * When uploads mix images and documents, normalize to one layout (typically all `type="media"` with thumbnails and optional badges).
 *
 * This tile has no default `tabindex` of its own. Its dismiss button is natively
 * tabbable when used standalone; `swc-prompt-field` manages its Tab-key sequence
 * for tiles slotted into its `attachment` slot.
 *
 * @element swc-upload-attachment
 *
 * @example
 * <swc-upload-attachment type="card" dismissible>
 *   <span slot="title">Brief.pdf</span>
 * </swc-upload-attachment>
 *
 * @example
 * <swc-upload-attachment type="media" dismissible progress="42">
 *   <swc-asset slot="thumbnail">
 *     <img src="photo.jpg" alt="Campaign still" />
 *   </swc-asset>
 * </swc-upload-attachment>
 *
 * @slot thumbnail - Shared visual slot for icon/thumbnail/preview image. When slotting `swc-asset`, it defaults to a square aspect ratio; pass `aspect-ratio` on it to override.
 * @slot badge - Optional file-type badge rendered over `type="media"` previews (for example, "PDF"). Requires a `swc-badge` element; other content (for example a bare `<span>`) isn't positioned and gets clipped. Use only at `size="l"` and above; it crowds the default `size="m"` (64px) preview.
 * @slot title - Primary text label.
 * @slot subtitle - Secondary text label.
 * @slot actions - Optional trailing actions.
 * @fires swc-upload-attachment-dismiss - Dispatched when the dismiss button is pressed.
 * Detail: `{ attachment: this }`
 *
 * @cssprop --swc-upload-attachment-focus-indicator-color - Focus ring color for the tile and its dismiss button. Defaults to the themed static focus indicator (black on light, white on dark).
 * @cssprop --swc-upload-attachment-card-min-block-size - Minimum block size of the surface for `type="card"`. Defaults to 72px.
 * @cssprop --swc-upload-attachment-card-thumbnail-size - Inline and block size of the thumbnail for `type="card"`. Defaults to 48px.
 * @cssprop --swc-upload-attachment-dismiss-visual-size - Rendered size of the dismiss button's circular hit area. Defaults to 20px.
 * @cssprop --swc-upload-attachment-dismiss-icon-size - Inline and block size of the dismiss icon. Defaults to 8px.
 * @since 2.0.0-beta.3
 */
export class UploadAttachment extends SpectrumElement {
  public static override readonly tagName = 'swc-upload-attachment';

  /** @internal */
  static override readonly docsSlug = 'patterns-ai-toolkit-upload-attachment';

  public static override readonly dependencies = [
    ActionButton,
    Card,
    ProgressCircle,
  ];

  /** Visual treatment type for this attachment. */
  @property({ type: String, reflect: true })
  public type: UploadAttachmentType = 'card';

  /** Tile size for `type="media"` (64px `m`, 96px `l`). Has no effect on `type="card"`. */
  @property({ type: String, reflect: true })
  public size: UploadAttachmentSize = 'm';

  /** When `true`, show a dismiss affordance and emit `swc-upload-attachment-dismiss` on click. */
  @property({ type: Boolean, reflect: true })
  public dismissible = false;

  /**
   * Accessible label for the dismiss/remove attachment button. When unset, derives
   * "Remove [title]" from the `title` slot, falling back to "Remove attachment".
   * Appends nonempty `badge` slot text for media attachments.
   */
  @property({ type: String, attribute: 'dismiss-label' })
  public dismissLabel = '';

  /** Accessible label for the upload-progress circle shown while `loading`. */
  @property({ type: String, attribute: 'progress-label' })
  public progressLabel = 'Uploading';

  /**
   * Accessible name for the tile itself. When unset, derives from the `title`
   * slot's text content (typically the file name and type).
   */
  @property({ type: String, attribute: 'accessible-label' })
  public accessibleLabel = '';

  /**
   * Upload progress percentage (0-100), shown as a `swc-progress-circle`
   * overlay on the `type="media"` preview. Hidden when unset or at 100
   * (complete); update as the upload advances to show it mid-transfer.
   * The thumbnail itself stays hidden for the whole transfer so a partially
   * uploaded asset is never shown; the progress-circle overlay is delayed by
   * 1s after upload starts, so a fast upload doesn't flash the loading state.
   */
  @property({ type: Number, reflect: true })
  public progress?: number | undefined;

  @query('slot[name="title"]')
  private _titleSlot?: HTMLSlotElement;

  @query('slot[name="badge"]')
  private _badgeSlot?: HTMLSlotElement;

  private _labelObserver = new MutationObserver(() => this.requestUpdate());

  /** Whether the delayed progress-circle visual is currently shown; see {@link _syncProgressVisibility}. */
  private _progressVisible = false;

  /** Tracks the last-seen `_shouldShowProgress()` value so `_syncProgressVisibility` only reacts to transitions. */
  private _wasLoading = false;

  private _progressTimer: ReturnType<Clock['setTimeout']> | null = null;

  /**
   * @internal
   *
   * Timer source for the progress-circle delay. Tests replace it with a
   * manual clock.
   */
  protected clock: Clock = defaultClock;

  public static override get styles(): CSSResultArray {
    return [styles, visuallyHiddenStyles];
  }

  protected override firstUpdated(_changed: PropertyValues<this>): void {
    super.firstUpdated(_changed);
    this.setAttribute('role', 'group');
  }

  public override connectedCallback(): void {
    super.connectedCallback();
    this._observeLabelSlots();
    // Force a re-sync: `_wasLoading` was reset in `disconnectedCallback`, so
    // if still loading, this re-arms a fresh 1s delay instead of staying
    // stuck hidden (the edge-detection in `_syncProgressVisibility` would
    // otherwise see `loading === _wasLoading` as unchanged and no-op).
    this.requestUpdate();
  }

  public override disconnectedCallback(): void {
    super.disconnectedCallback();
    this._labelObserver.disconnect();
    this._clearProgressTimer();
    // Reset the edge-detection flag so reconnecting (e.g. the attachment
    // strip reordering tiles) re-arms the delay instead of leaving the
    // progress circle stuck hidden; see `_syncProgressVisibility`.
    this._wasLoading = false;
  }

  protected override update(changed: PropertyValues<this>): void {
    if (process.env.NODE_ENV !== 'production') {
      validateEnum(this, {
        property: 'type',
        valid: UPLOAD_ATTACHMENT_TYPES,
        url: DOCS_URL,
      });
      validateEnum(this, {
        property: 'size',
        valid: UPLOAD_ATTACHMENT_SIZES,
        url: DOCS_URL,
      });
    }
    super.update(changed);
  }

  protected override willUpdate(_changed: PropertyValues<this>): void {
    this._syncHostAccessibleLabel();
    this._syncProgressVisibility();
  }

  private _titleText(): string {
    return this._titleSlot ? (getLabelFromSlot('', this._titleSlot) ?? '') : '';
  }

  /**
   * Splits a filename for middle truncation: the end keeps the extension plus
   * a few leading characters (so the file type stays visible even when the
   * name is clipped), everything before that is left for the start span to
   * ellipsize.
   */
  private _splitTitleForMiddleTruncation(name: string): {
    start: string;
    end: string;
  } {
    const dot = name.lastIndexOf('.');
    // Keep the extension and three preceding characters visible; extensionless names use the same six-character tail budget.
    const tailLength = dot > -1 ? name.length - dot + 3 : 6;
    const keep = Math.min(tailLength, Math.max(0, name.length - 1));
    return {
      start: name.slice(0, name.length - keep),
      end: name.slice(name.length - keep),
    };
  }

  private _syncHostAccessibleLabel(): void {
    const label = this.accessibleLabel.trim() || this._titleText();
    if (label) {
      this.setAttribute('aria-label', label);
    } else {
      this.removeAttribute('aria-label');
    }
  }

  private _resolvedDismissLabel(): string {
    const explicit = this.dismissLabel.trim();
    if (explicit) {
      return explicit;
    }
    const title = this._titleText();
    const label = title ? `Remove ${title}` : 'Remove attachment';
    const badge =
      this.type === 'media' && this._badgeSlot
        ? getLabelFromSlot('', this._badgeSlot)
        : null;
    return badge ? `${label}, ${badge}` : label;
  }

  private _observeLabelSlots(): void {
    this._labelObserver.disconnect();
    for (const slot of [this._titleSlot, this._badgeSlot]) {
      for (const node of slot?.assignedNodes({ flatten: true }) ?? []) {
        this._labelObserver.observe(node, {
          characterData: true,
          childList: true,
          subtree: true,
        });
      }
    }
  }

  private _handleLabelSlotChange(): void {
    this._observeLabelSlots();
    this._syncHostAccessibleLabel();
    this.requestUpdate();
  }

  private _handleDismissClick(): void {
    this.dispatchEvent(
      new CustomEvent('swc-upload-attachment-dismiss', {
        bubbles: true,
        composed: true,
        detail: { attachment: this },
      })
    );
  }

  private _renderDismissButton(): TemplateResult {
    return html`
      <swc-action-button
        class="swc-UploadAttachment-dismiss"
        tabindex=${ifDefined(this.closest('swc-prompt-field') ? -1 : undefined)}
        accessible-label=${this._resolvedDismissLabel()}
        ?hidden=${!this.dismissible}
        @click=${this._handleDismissClick}
      >
        <span
          slot="icon"
          class="swc-UploadAttachment-dismiss-icon"
          aria-hidden="true"
        >
          ${CrossIcon()}
        </span>
      </swc-action-button>
    `;
  }

  private _shouldShowProgress(): boolean {
    return typeof this.progress === 'number' && this.progress < 100;
  }

  /**
   * Delays showing the progress circle for 1s after an upload starts, so a
   * fast upload doesn't flash the loading state (mirrors the delayed busy
   * visual used for `pending` buttons). Only reacts to transitions, so
   * progress updates during an already-armed delay don't restart the timer.
   */
  private _syncProgressVisibility(): void {
    const loading = this._shouldShowProgress();
    if (loading === this._wasLoading) {
      return;
    }
    this._wasLoading = loading;
    this._clearProgressTimer();
    if (loading) {
      this._progressTimer = this.clock.setTimeout(() => {
        this._progressTimer = null;
        // Guard against the upload finishing after the timer fired but
        // before this callback ran.
        if (!this._shouldShowProgress()) {
          return;
        }
        this._progressVisible = true;
        this.requestUpdate();
      }, UPLOAD_PROGRESS_DELAY_MS);
    } else {
      this._progressVisible = false;
    }
  }

  private _clearProgressTimer(): void {
    if (this._progressTimer !== null) {
      this.clock.clearTimeout(this._progressTimer);
      this._progressTimer = null;
    }
  }

  private _renderMediaSurface(): TemplateResult {
    // The thumbnail hides immediately once an upload starts (not delayed
    // like the progress circle below), so a partially-uploaded asset is
    // never revealed before it's complete.
    const loading = this._shouldShowProgress();
    return html`
      <swc-card class="swc-UploadAttachment-surface" variant="quiet">
        ${loading
          ? nothing
          : html`
              <slot name="thumbnail" slot="preview"></slot>
            `}
        ${this._progressVisible
          ? html`
              <swc-progress-circle
                class="swc-UploadAttachment-progress"
                slot="media"
                size="s"
                progress=${ifDefined(this.progress)}
                label=${this.progressLabel}
              ></swc-progress-circle>
            `
          : nothing}
        <slot
          name="badge"
          slot="media"
          @slotchange=${this._handleLabelSlotChange}
        ></slot>
      </swc-card>
      <div class="swc-UploadAttachment-actions">
        <slot name="actions"></slot>
      </div>
      <slot
        name="title"
        hidden
        @slotchange=${this._handleLabelSlotChange}
      ></slot>
    `;
  }

  private _renderCardSurface(): TemplateResult {
    const { start, end } = this._splitTitleForMiddleTruncation(
      this._titleText()
    );
    return html`
      <div class="swc-UploadAttachment-surface">
        <div class="swc-UploadAttachment-thumbnail">
          <slot name="thumbnail"></slot>
        </div>
        <div class="swc-UploadAttachment-meta">
          <div class="swc-UploadAttachment-title">
            <span class="swc-UploadAttachment-title-start" aria-hidden="true">
              ${start}
            </span>
            <span class="swc-UploadAttachment-title-end" aria-hidden="true">
              ${end}
            </span>
            <slot
              name="title"
              class="swc-VisuallyHidden"
              hidden
              @slotchange=${this._handleLabelSlotChange}
            ></slot>
          </div>
          <div class="swc-UploadAttachment-subtitle">
            <slot name="subtitle"></slot>
          </div>
        </div>
        <div class="swc-UploadAttachment-actions">
          <slot name="actions"></slot>
        </div>
      </div>
    `;
  }

  protected override render(): TemplateResult {
    return html`
      ${this._renderDismissButton()}
      <div class="swc-UploadAttachment">
        ${this.type === 'media'
          ? this._renderMediaSurface()
          : this._renderCardSurface()}
      </div>
    `;
  }
}
