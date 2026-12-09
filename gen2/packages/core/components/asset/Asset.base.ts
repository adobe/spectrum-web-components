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

import { PropertyValues } from 'lit';
import { property } from 'lit/decorators.js';

import { SpectrumElement } from '@adobe/spectrum-wc-core/element/index.js';
import {
  docsUrl,
  isDebug,
  validateEnum,
  warnIf,
} from '@adobe/spectrum-wc-core/utils/index.js';

import {
  ASSET_BACKGROUND_VALUES,
  ASSET_FIT_VALUES,
  ASSET_LOAD_STATE_VALUES,
  type AssetBackground,
  type AssetErrorEventDetail,
  type AssetFit,
  type AssetLoadState,
  SWC_ASSET_ERROR_EVENT,
  SWC_ASSET_LOAD_EVENT,
} from './Asset.types.js';

const DOCS_URL = docsUrl('components-asset');

// A plain CSS <number>: "16", "1.5", or ".5".
const NUMBER = String.raw`(?:\d+\.?\d*|\.\d+)`;
// A CSS <ratio>, optionally paired with `auto` on either side (both orders
// are valid, e.g. "auto 16/9" or "16/9 auto").
const RATIO = String.raw`${NUMBER}(?:\s*\/\s*${NUMBER})?`;
const ASPECT_RATIO_PATTERN = new RegExp(
  `^(?:auto|${RATIO}|auto\\s+${RATIO}|${RATIO}\\s+auto)$`
);

// object-fit doesn't apply to inline <svg>, so `fit` drives
// `preserveAspectRatio` instead.
const SVG_PRESERVE_ASPECT_RATIO: Record<AssetFit, string> = {
  cover: 'xMidYMid slice',
  contain: 'xMidYMid meet',
};

/**
 * Normalizes an `aspectRatio` value: maps the `square` keyword to `1/1`, and
 * `:`-separated ratios (e.g. `16:9`) to the CSS `<ratio>` separator (`16/9`).
 */
function normalizeAspectRatio(value: string | undefined): string | undefined {
  if (!value) {
    return value;
  }
  if (value === 'square') {
    return '1/1';
  }
  return value.replace(':', '/');
}

/**
 * Base class for the `<swc-asset>` general image/media primitive.
 *
 * @slot - a single `<img>` or `<svg>` element to display
 */
export abstract class AssetBase extends SpectrumElement {
  // ──────────────────
  //     SHARED API
  // ──────────────────

  private _aspectRatio: string | undefined;

  // The pre-normalization value, kept for the malformed-ratio warning
  private _rawAspectRatio: string | undefined;

  /**
   * The aspect ratio to apply to the asset, in CSS `<ratio>` syntax (e.g.
   * `"16/9"`), plus the `square` keyword. `:`-separated ratios (e.g.
   * `"16:9"`) are normalized to `/`. Falls through to an ancestor-supplied
   * default, else `auto`, when unset. Has no effect when both `width` and
   * `height` are also set.
   */
  @property({ attribute: 'aspect-ratio' })
  public get aspectRatio(): string | undefined {
    return this._aspectRatio;
  }

  public set aspectRatio(value: string | undefined) {
    const oldValue = this._aspectRatio;
    this._rawAspectRatio = value;
    this._aspectRatio = normalizeAspectRatio(value);
    this.requestUpdate('aspectRatio', oldValue);
  }

  /**
   * An explicit width, as a CSS `<length-percentage>` (e.g. `"100px"`,
   * `"90%"`). An alternative to `aspectRatio` for sizing the asset.
   */
  @property({ type: String })
  public width: string | undefined;

  /**
   * An explicit height, as a CSS `<length-percentage>` (e.g. `"100px"`,
   * `"90%"`). An alternative to `aspectRatio` for sizing the asset.
   */
  @property({ type: String })
  public height: string | undefined;

  /**
   * How slotted image/SVG content fits within the asset's box.
   *
   * @default cover
   */
  @property({ type: String, reflect: true })
  public fit: AssetFit = 'cover';

  /**
   * Marks the asset as decorative, removing it from the accessibility tree
   * (`aria-hidden="true"` on the host) regardless of slotted content or
   * `accessibleLabel`.
   */
  @property({ type: Boolean, reflect: true })
  public decorative = false;

  /**
   * A fallback accessible name, applied to the slotted `<img>` or `<svg>`
   * only when it doesn't already carry its own accessible name.
   */
  @property({ type: String, attribute: 'accessible-label' })
  public accessibleLabel: string | undefined;

  /**
   * The background shown behind slotted content: `transparent` (no
   * background), a `solid` color, or an opacity `checkerboard`.
   *
   * @default transparent
   */
  @property({ type: String, reflect: true })
  public background: AssetBackground = 'transparent';

  /**
   * The load status of the slotted `<img>`: `'loading'` while its request is
   * in flight, `'loaded'` on success, `'error'` on failure. Immediately
   * `'loaded'` for a slotted `<svg>` or no slotted content, since there's
   * nothing asynchronous to wait for. Set internally by Asset; a consumer
   * influences it only by changing what's slotted, not by setting it
   * directly.
   */
  @property({ type: String, reflect: true, attribute: 'load-state' })
  public loadState: AssetLoadState = 'loading';

  // ──────────────────────
  //     IMPLEMENTATION
  // ──────────────────────

  // Only clear `aria-hidden` if this instance set it, so a consumer's own
  // attribute survives.
  private _appliedAriaHidden = false;

  // `undefined` means "not yet determined" (distinct from `null`, "confirmed
  // no `<img>` child"), so the first resolution to "no `<img>`" isn't
  // mistaken for an already-processed steady state. See `updateLoadState`.
  private _trackedImg: HTMLImageElement | null | undefined = undefined;

  // The <svg> this instance owns `preserveAspectRatio` on, so a
  // consumer-set value is left alone until this instance takes over.
  private _preserveAspectRatioAppliedTo: Element | null = null;

  // The child this instance applied `accessibleLabel` to, so a later
  // change or clearing it updates/removes our own value instead of being
  // mistaken for the child's own name.
  private _appliedAccessibleLabelTo: Element | null = null;

  protected override update(changes: PropertyValues): void {
    if (process.env.NODE_ENV !== 'production') {
      if (changes.has('fit')) {
        validateEnum(this, {
          property: 'fit',
          valid: ASSET_FIT_VALUES,
          url: DOCS_URL,
        });
      }
      if (changes.has('background')) {
        validateEnum(this, {
          property: 'background',
          valid: ASSET_BACKGROUND_VALUES,
          url: DOCS_URL,
        });
      }
      if (changes.has('loadState')) {
        validateEnum(this, {
          property: 'loadState',
          valid: ASSET_LOAD_STATE_VALUES,
          url: DOCS_URL,
        });
      }
    }
    if (
      changes.has('aspectRatio') ||
      changes.has('width') ||
      changes.has('height')
    ) {
      if (process.env.NODE_ENV !== 'production') {
        warnIf(
          this,
          typeof this.aspectRatio !== 'undefined' &&
            !ASPECT_RATIO_PATTERN.test(this.aspectRatio),
          `<${this.localName}> expects "aspect-ratio" to be a CSS <ratio> (e.g. "16/9"), the "square" keyword, or a ":"-separated ratio (e.g. "16:9"). Received "${this._rawAspectRatio}".`,
          DOCS_URL,
          { code: 'SWC-VALUE-INVALID', subject: 'aspect-ratio' }
        );
        warnIf(
          this,
          typeof this.aspectRatio !== 'undefined' &&
            typeof this.width !== 'undefined' &&
            typeof this.height !== 'undefined',
          `<${this.localName}> "aspect-ratio" has no effect when both "width" and "height" are set.`,
          DOCS_URL,
          { code: 'SWC-ATTRIBUTE-CONFLICT', subject: 'aspect-ratio' }
        );
      }
    }

    const children = Array.from(this.children);
    if (isDebug()) {
      this.validateSlottedContent(children);
    }
    this.resolveAccessibleName(children);
    this.applyFitToSvg(children);
    this.updateLoadState(children);
    super.update(changes);
  }

  /**
   * Warns when the default slot receives more than one child, or a child
   * that isn't an `<img>` or `<svg>`. There is exactly one (default) slot,
   * so its assigned elements are the host's own light DOM children.
   */
  private validateSlottedContent(children: Element[]): void {
    if (process.env.NODE_ENV !== 'production') {
      warnIf(
        this,
        children.length > 1,
        `<${this.localName}> only supports a single slotted <img> or <svg> element. Received ${children.length} children.`,
        DOCS_URL,
        { code: 'SWC-SLOT-CONTENT-INVALID', subject: 'count' }
      );
    }
    const [child] = children;
    if (child) {
      const tagName = child.tagName.toLowerCase();
      if (process.env.NODE_ENV !== 'production') {
        warnIf(
          this,
          tagName !== 'img' && tagName !== 'svg',
          `<${this.localName}> expects its slotted content to be an <img> or <svg> element. Received <${tagName}>.`,
          DOCS_URL,
          { code: 'SWC-SLOT-CHILD-NOT-ALLOWED', subject: 'default' }
        );
      }
    }
  }

  /**
   * Implements `decorative` and the `accessibleLabel` fallback, in priority
   * order: `decorative` > the child's own name (self-healing a missing
   * `role="img"` on a named `<svg>`) > `accessibleLabel` > warn.
   */
  private resolveAccessibleName(children: Element[]): void {
    if (this.decorative) {
      // Only claim ownership (and write the attribute) when it isn't
      // already present, to avoid redundant attribute writes.
      if (!this.hasAttribute('aria-hidden')) {
        this._appliedAriaHidden = true;
        this.setAttribute('aria-hidden', 'true');
      }
      return;
    }
    if (this._appliedAriaHidden) {
      this.removeAttribute('aria-hidden');
      this._appliedAriaHidden = false;
    }

    const [child] = children;
    const tagName = child?.tagName.toLowerCase();
    if (child && tagName !== 'img' && tagName !== 'svg') {
      // Already warned about by validateSlottedContent.
      return;
    }

    // Excludes a name this instance applied itself from counting as the
    // child's own.
    const ownsAppliedName = !!child && this._appliedAccessibleLabelTo === child;
    const hasOwnName =
      !!child &&
      !ownsAppliedName &&
      this.hasOwnAccessibleName(child, tagName as 'img' | 'svg');

    if (child) {
      if (hasOwnName) {
        if (tagName === 'svg' && !child.hasAttribute('role')) {
          child.setAttribute('role', 'img');
        }
      } else if (this.accessibleLabel) {
        if (tagName === 'img') {
          (child as HTMLImageElement).alt = this.accessibleLabel;
        } else {
          child.setAttribute('role', 'img');
          child.setAttribute('aria-label', this.accessibleLabel);
        }
        this._appliedAccessibleLabelTo = child;
      } else if (ownsAppliedName) {
        // accessibleLabel cleared; remove the name we applied instead of
        // leaving it stale.
        if (tagName === 'img') {
          (child as HTMLImageElement).removeAttribute('alt');
        } else {
          child.removeAttribute('role');
          child.removeAttribute('aria-label');
        }
        this._appliedAccessibleLabelTo = null;
      }
    }

    if (process.env.NODE_ENV !== 'production') {
      warnIf(
        this,
        !hasOwnName && !this.accessibleLabel,
        `<${this.localName}> requires an accessible name: set "alt" on the slotted <img> (or "aria-label"/"aria-labelledby"/a child <title> on the slotted <svg>), set "accessible-label" on <${this.localName}>, or set "decorative".`,
        DOCS_URL,
        { code: 'SWC-ACCESSIBLE-NAME-MISSING' }
      );
    }
  }

  /**
   * Whether `child` already has its own accessible name. The `<svg>` branch
   * doesn't require `role="img"` — `resolveAccessibleName` self-heals a
   * missing role separately.
   */
  private hasOwnAccessibleName(
    child: Element,
    tagName: 'img' | 'svg'
  ): boolean {
    const hasAriaName =
      child.hasAttribute('aria-label') || child.hasAttribute('aria-labelledby');
    if (tagName === 'img') {
      return hasAriaName || child.hasAttribute('alt');
    }
    const hasTitleChild = !!child.querySelector(':scope > title');
    return hasAriaName || hasTitleChild;
  }

  /**
   * Applies `fit` to a slotted `<svg>` via `preserveAspectRatio`, without
   * overwriting a consumer-set value or writing on every update.
   */
  private applyFitToSvg(children: Element[]): void {
    const [child] = children;
    if (child?.tagName.toLowerCase() !== 'svg') {
      this._preserveAspectRatioAppliedTo = null;
      return;
    }
    const alreadyOwned = this._preserveAspectRatioAppliedTo === child;
    if (child.hasAttribute('preserveAspectRatio') && !alreadyOwned) {
      return;
    }
    const value =
      SVG_PRESERVE_ASPECT_RATIO[this.fit] ?? SVG_PRESERVE_ASPECT_RATIO.cover;
    if (child.getAttribute('preserveAspectRatio') !== value) {
      child.setAttribute('preserveAspectRatio', value);
    }
    this._preserveAspectRatioAppliedTo = child;
  }

  /**
   * Tracks `loadState` against the slotted `<img>`, re-wiring listeners only
   * when the tracked element actually changes (a no-op on every other
   * property update, since re-running this for the same `<img>` would
   * incorrectly reset an already-resolved `loadState` back to `'loading'`).
   */
  private updateLoadState(children: Element[]): void {
    const [child] = children;
    const img =
      child?.tagName.toLowerCase() === 'img'
        ? (child as HTMLImageElement)
        : null;

    if (img === this._trackedImg) {
      return;
    }

    if (this._trackedImg) {
      this._trackedImg.removeEventListener('load', this.handleImgLoad);
      this._trackedImg.removeEventListener('error', this.handleImgError);
    }
    this._trackedImg = img;

    if (!img) {
      // No <img> to wait for: a slotted <svg>, an unsupported child, or
      // nothing slotted at all.
      this.loadState = 'loaded';
      return;
    }

    this.loadState = 'loading';
    img.addEventListener('load', this.handleImgLoad);
    img.addEventListener('error', this.handleImgError);

    // An already-complete `<img>` (e.g. cached) already fired its native
    // `load`/`error` before these listeners attached, so schedule the
    // equivalent transition instead of skipping it - a consumer can always
    // just listen for the events without special-casing the cache case.
    // An `<img>` with no `src` yet is also `complete` but has nothing to
    // report, hence the `currentSrc` check.
    if (img.complete && img.currentSrc) {
      const succeeded = img.naturalWidth > 0;
      queueMicrotask(() => {
        if (this._trackedImg !== img) {
          return;
        }
        if (succeeded) {
          this.handleImgLoad();
        } else {
          this.handleImgError();
        }
      });
    }
  }

  private readonly handleImgLoad = (): void => {
    this.loadState = 'loaded';
    this.dispatchEvent(
      new CustomEvent(SWC_ASSET_LOAD_EVENT, {
        bubbles: true,
        composed: true,
      })
    );
  };

  private readonly handleImgError = (): void => {
    this.loadState = 'error';
    this.dispatchEvent(
      new CustomEvent<AssetErrorEventDetail>(SWC_ASSET_ERROR_EVENT, {
        bubbles: true,
        composed: true,
        detail: { src: this._trackedImg?.currentSrc ?? '' },
      })
    );
  };
}
