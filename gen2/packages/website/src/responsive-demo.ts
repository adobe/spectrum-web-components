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
import { html, LitElement, nothing } from 'lit';
import { repeat } from 'lit/directives/repeat.js';

import { TextField } from '@adobe/spectrum-wc/components/text-field';

import '@adobe/spectrum-wc/components/action-button/swc-action-button.js';
import '@adobe/spectrum-wc/components/avatar/swc-avatar.js';
import '@adobe/spectrum-wc/components/button/swc-button.js';
import '@adobe/spectrum-wc/components/card/swc-card.js';
import '@adobe/spectrum-wc/components/text-field/swc-text-field.js';

import { projectArtwork } from './artwork.js';

import './responsive-demo.css';

const studioAvatar = new URL('./studio-avatar.svg', import.meta.url).href;
const assets = [
  { id: 'orbit', name: 'Orbit', image: projectArtwork.orbit },
  { id: 'ribbon', name: 'Soft signals', image: projectArtwork.ribbon },
  { id: 'wave', name: 'New wave', image: projectArtwork.wave },
  { id: 'layers', name: 'Common ground', image: projectArtwork.layers },
  { id: 'planes', name: 'Off the grid', image: projectArtwork.planes },
  { id: 'prism', name: 'Another angle', image: projectArtwork.prism },
];
const previewSizes = [
  { name: 'xs', width: 0 },
  { name: 'sm', width: 400 },
  { name: 'md', width: 560 },
  { name: 'lg', width: 900 },
  { name: 'xl', width: 1040 },
];

class WebsiteResponsiveDemo extends LitElement {
  public static override properties = {
    requestedWidth: { state: true },
    availableWidth: { state: true },
    search: { state: true },
    savedOnly: { state: true },
    saved: { state: true },
    announcement: { state: true },
    drag: { state: true },
  };

  private requestedWidth = 1040;
  private availableWidth = 1040;
  private search = '';
  private savedOnly = false;
  private saved = new Set<string>();
  private announcement = '';
  private collectionFocused = false;
  private drag?: { pointerId: number; x: number; width: number };
  private readonly resizeObserver = new ResizeObserver(([entry]) => {
    const compact = this.querySelector<HTMLElement>(
      '.responsive-library-mobile-collection'
    );
    const wasCompact = this.width < 560;
    this.availableWidth = Math.min(1040, Math.floor(entry.contentRect.width));
    const isCompact = this.width < 560;
    if (this.collectionFocused && wasCompact !== isCompact) {
      void this.updateComplete.then(() => {
        if (this.width < 560) {
          compact?.focus();
        } else {
          this.querySelector<HTMLElement>(
            '.responsive-library-nav-button[aria-pressed="true"]'
          )?.focus();
        }
      });
    }
  });

  private get width(): number {
    return Math.min(this.requestedWidth, this.availableWidth);
  }

  private get minimumWidth(): number {
    return Math.min(320, this.availableWidth);
  }

  protected override createRenderRoot(): HTMLElement {
    return this;
  }

  public override connectedCallback(): void {
    super.connectedCallback();
    void this.updateComplete.then(() => {
      if (!this.isConnected) {
        return;
      }
      const track = this.querySelector('.responsive-demo-track');
      if (!track) {
        throw new Error('The responsive preview requires a resize track.');
      }
      this.resizeObserver.observe(track);
    });
  }

  public override disconnectedCallback(): void {
    this.resizeObserver.disconnect();
    this.drag = undefined;
    super.disconnectedCallback();
  }

  private resize(width: number): void {
    this.requestedWidth = Math.round(
      Math.max(this.minimumWidth, Math.min(this.availableWidth, width))
    );
  }

  private startResize(event: PointerEvent): void {
    if (
      event.button !== 0 ||
      !event.isPrimary ||
      this.minimumWidth === this.availableWidth
    ) {
      return;
    }
    const handle = event.currentTarget;
    if (!(handle instanceof HTMLElement)) {
      return;
    }
    event.preventDefault();
    handle.focus();
    handle.setPointerCapture(event.pointerId);
    this.drag = {
      pointerId: event.pointerId,
      x: event.clientX,
      width: this.width,
    };
  }

  private moveResize(event: PointerEvent): void {
    if (this.drag?.pointerId === event.pointerId) {
      this.resize(this.drag.width + event.clientX - this.drag.x);
    }
  }

  private finishResize(event: PointerEvent): void {
    if (this.drag?.pointerId !== event.pointerId) {
      return;
    }
    this.drag = undefined;
    const handle = event.currentTarget;
    if (
      handle instanceof HTMLElement &&
      handle.hasPointerCapture(event.pointerId)
    ) {
      handle.releasePointerCapture(event.pointerId);
    }
  }

  private resizeWithKeyboard(event: KeyboardEvent): void {
    const step = event.shiftKey ? 64 : 16;
    switch (event.key) {
      case 'ArrowLeft':
        this.resize(this.width - step);
        break;
      case 'ArrowRight':
        this.resize(this.width + step);
        break;
      case 'Home':
        this.resize(this.minimumWidth);
        break;
      case 'End':
        this.resize(this.availableWidth);
        break;
      default:
        return;
    }
    event.preventDefault();
  }

  private searchAssets(event: Event): void {
    if (event.currentTarget instanceof TextField) {
      this.search = event.currentTarget.value;
      this.announcement = '';
    }
  }

  private trackCollectionFocus(event: FocusEvent): void {
    this.collectionFocused =
      event.target instanceof Element &&
      !!event.target.closest(
        '.responsive-library-sidebar, .responsive-library-mobile-collection'
      );
  }

  private leaveCollectionFocus(event: FocusEvent): void {
    const collection =
      event.target instanceof Element
        ? event.target.closest(
            '.responsive-library-sidebar, .responsive-library-mobile-collection'
          )
        : null;
    if (
      event.relatedTarget === null &&
      collection &&
      getComputedStyle(collection).display === 'none'
    ) {
      return;
    }
    this.collectionFocused = false;
  }

  private selectCollection(event: Event): void {
    if (event.currentTarget instanceof HTMLButtonElement) {
      this.savedOnly = event.currentTarget.dataset.saved === 'true';
      this.announcement = '';
    }
  }

  private toggleCollection(): void {
    this.savedOnly = !this.savedOnly;
    this.announcement = '';
  }

  private async toggleSave(event: Event): Promise<void> {
    const id =
      event.currentTarget instanceof HTMLElement
        ? event.currentTarget.dataset.asset
        : undefined;
    const asset = assets.find((asset) => asset.id === id);
    if (!asset) {
      throw new Error('Asset save actions require a known asset.');
    }
    const saved = new Set(this.saved);
    if (saved.has(asset.id)) {
      saved.delete(asset.id);
    } else {
      saved.add(asset.id);
    }
    this.saved = saved;
    this.announcement = `${asset.name} ${saved.has(asset.id) ? 'saved' : 'removed from saved assets'}.`;
    if (this.savedOnly && !saved.has(asset.id)) {
      await this.updateComplete;
      this.querySelector<HTMLElement>('.responsive-library-gallery')?.focus();
    }
  }

  private renderIcon(star: boolean) {
    return html`
      <svg
        class="responsive-library-icon"
        viewBox="0 0 24 24"
        aria-hidden="true"
      >
        <path
          d=${star
            ? 'm12 3 2.8 5.7 6.3.9-4.5 4.4 1 6.2-5.6-2.9-5.6 2.9 1-6.2L2.9 9.6l6.3-.9Z'
            : 'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z'}
        ></path>
      </svg>
    `;
  }

  protected override render() {
    const query = this.search.trim().toLocaleLowerCase();
    const visible = assets.filter(
      (asset) =>
        (!this.savedOnly || this.saved.has(asset.id)) &&
        asset.name.toLocaleLowerCase().includes(query)
    );
    const size = previewSizes.reduce(
      (name, point) => (this.width >= point.width ? point.name : name),
      'xs'
    );
    const resizable = this.minimumWidth < this.availableWidth;
    return html`
      <section
        class="responsive-demo-section"
        aria-labelledby="responsive-demo-title"
        @focusin=${this.trackCollectionFocus}
        @focusout=${this.leaveCollectionFocus}
      >
        <div class="responsive-demo-intro">
          <p class="eyebrow">Room to adapt</p>
          <h2 id="responsive-demo-title">Designed for every screen</h2>
          <p>
            One asset library, from a roomy workspace to a pocket-sized view.
            Shared component sizing and native CSS let the layout find its fit.
            Drag the edge to see it adapt.
          </p>
        </div>
        <div class="responsive-demo-stage">
          <div class="responsive-demo-track">
            <div
              class="responsive-demo-ruler"
              aria-hidden="true"
              style="inline-size: ${this
                .availableWidth}px; --responsive-preview-width: ${this.width}px"
            >
              ${previewSizes
                .filter((point) => point.width <= this.availableWidth)
                .map(
                  (point) => html`
                    <span
                      class="responsive-demo-ruler-tick"
                      style="inset-inline-start: ${point.width}px"
                    ></span>
                    <span
                      class=${point.name === size
                        ? 'responsive-demo-ruler-label is-active'
                        : 'responsive-demo-ruler-label'}
                      style="inset-inline-start: clamp(0px, ${point.width}px, calc(100% - 3em))"
                    >
                      ${point.name}
                    </span>
                  `
                )}
              <span class="responsive-demo-ruler-position"></span>
            </div>
            <div
              class=${this.drag
                ? 'responsive-demo-frame is-resizing'
                : 'responsive-demo-frame'}
              style="inline-size: ${this.width}px"
            >
              <section
                class="responsive-library"
                id="responsive-library-preview"
                aria-label="Responsive asset library"
              >
                <header class="responsive-library-header">
                  <div class="responsive-library-brand">
                    ${this.renderIcon(false)}
                    <h3>Studio assets</h3>
                  </div>
                  <swc-text-field
                    class="responsive-library-search"
                    accessible-label="Search assets"
                    placeholder="Search assets"
                    .value=${this.search}
                    @input=${this.searchAssets}
                  ></swc-text-field>
                  <swc-avatar
                    src=${studioAvatar}
                    alt="Asset library workspace"
                    size="100"
                  ></swc-avatar>
                </header>
                <div class="responsive-library-body">
                  <div
                    class="responsive-library-sidebar"
                    role="group"
                    aria-label="Asset collections"
                  >
                    <p class="responsive-library-nav-label">Collections</p>
                    ${[false, true].map(
                      (saved) => html`
                        <button
                          type="button"
                          class="responsive-library-nav-button"
                          aria-label=${saved ? 'Saved assets' : 'All assets'}
                          aria-pressed=${this.savedOnly === saved}
                          data-saved=${saved}
                          @click=${this.selectCollection}
                        >
                          ${this.renderIcon(saved)}
                          <span class="responsive-library-nav-label">
                            ${saved ? 'Saved assets' : 'All assets'}
                          </span>
                        </button>
                      `
                    )}
                  </div>
                  <div class="responsive-library-main">
                    <div class="responsive-library-heading">
                      <div>
                        <h4 id="responsive-library-collection">
                          ${this.savedOnly ? 'Saved assets' : 'All assets'}
                        </h4>
                        <p>
                          ${visible.length}
                          ${visible.length === 1 ? 'asset' : 'assets'}
                        </p>
                      </div>
                      <swc-button
                        class="responsive-library-mobile-collection"
                        size="s"
                        variant="secondary"
                        fill-style="outline"
                        accessible-label=${this.savedOnly
                          ? 'Show all assets'
                          : 'Show saved assets'}
                        @click=${this.toggleCollection}
                      >
                        ${this.savedOnly ? 'All assets' : 'Saved assets'}
                      </swc-button>
                    </div>
                    <div
                      class="responsive-library-gallery"
                      role="region"
                      aria-labelledby="responsive-library-collection"
                      tabindex="0"
                    >
                      <div class="responsive-library-grid">
                        ${repeat(
                          visible,
                          (asset) => asset.id,
                          (asset) => html`
                            <swc-card class="responsive-library-card" size="s">
                              <img
                                class="responsive-library-image"
                                slot="preview"
                                src=${asset.image}
                                alt=""
                                loading="lazy"
                              />
                              <span slot="title">${asset.name}</span>
                              <swc-action-button
                                class=${this.saved.has(asset.id)
                                  ? 'responsive-library-save is-saved'
                                  : 'responsive-library-save'}
                                slot="actions"
                                quiet
                                accessible-label="${this.saved.has(asset.id)
                                  ? 'Unsave'
                                  : 'Save'} ${asset.name}"
                                data-asset=${asset.id}
                                @click=${this.toggleSave}
                              >
                                ${this.renderIcon(true)}
                              </swc-action-button>
                            </swc-card>
                          `
                        )}
                        ${visible.length
                          ? nothing
                          : html`
                              <p class="responsive-library-empty">
                                No assets match. Try another search or
                                collection.
                              </p>
                            `}
                      </div>
                    </div>
                    <p class="visually-hidden" role="status">
                      ${visible.length}
                      ${visible.length === 1 ? 'asset' : 'assets'} shown.
                      ${this.announcement}
                    </p>
                  </div>
                </div>
              </section>
              <div
                class="responsive-demo-handle"
                role="separator"
                tabindex=${resizable ? '0' : '-1'}
                aria-label="Preview width"
                aria-disabled=${!resizable}
                aria-orientation="vertical"
                aria-controls="responsive-library-preview"
                aria-describedby="responsive-demo-help"
                aria-valuemin=${this.minimumWidth}
                aria-valuemax=${this.availableWidth}
                aria-valuenow=${this.width}
                aria-valuetext="${this.width} pixels, ${size} preview"
                @keydown=${this.resizeWithKeyboard}
                @pointerdown=${this.startResize}
                @pointermove=${this.moveResize}
                @pointerup=${this.finishResize}
                @pointercancel=${this.finishResize}
                @lostpointercapture=${this.finishResize}
              >
                <svg
                  class="responsive-demo-handle-icon"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path d="m8 7-5 5 5 5m8-10 5 5-5 5M3 12h18"></path>
                </svg>
              </div>
            </div>
          </div>
        </div>
        <p class="responsive-demo-help" id="responsive-demo-help">
          Drag the edge to resize. With the edge focused, use Left and Right
          arrows to resize; Home and End reach the limits. The preview always
          fits the available space.
        </p>
        <p class="responsive-demo-credit">
          Real components. Native CSS container queries. No scaled screenshots.
        </p>
      </section>
    `;
  }
}

customElements.define('website-responsive-demo', WebsiteResponsiveDemo);
