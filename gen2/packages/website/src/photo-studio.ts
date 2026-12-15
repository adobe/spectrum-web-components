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
import { html, LitElement, nothing, type PropertyValues } from 'lit';

import '@adobe/spectrum-wc/components/accordion/swc-accordion.js';
import '@adobe/spectrum-wc/components/accordion/swc-accordion-item.js';
import '@adobe/spectrum-wc/components/action-button/swc-action-button.js';
import '@adobe/spectrum-wc/components/action-group/swc-action-group.js';
import '@adobe/spectrum-wc/components/button/swc-button.js';
import '@adobe/spectrum-wc/components/thumbnail/swc-thumbnail.js';
import '@adobe/spectrum-wc/components/tooltip/swc-tooltip.js';

import { projectArtwork } from './artwork.js';
import {
  renderComponentAnnotation,
  renderComponentGuide,
} from './component-annotations.js';
import { renderExpandButton } from './example-controls.js';

import './photo-studio.css';

const photos = [
  { id: 'orbit', name: 'Orbit', src: projectArtwork.orbit },
  { id: 'ribbon', name: 'Soft signals', src: projectArtwork.ribbon },
  { id: 'wave', name: 'New wave', src: projectArtwork.wave },
  { id: 'layers', name: 'Common ground', src: projectArtwork.layers },
  { id: 'planes', name: 'Off the grid', src: projectArtwork.planes },
  { id: 'prism', name: 'Another angle', src: projectArtwork.prism },
] as const;
type Photo = (typeof photos)[number];

interface Adjustments {
  exposure: number;
  contrast: number;
  saturation: number;
}

const original: Readonly<Adjustments> = {
  exposure: 100,
  contrast: 100,
  saturation: 100,
};
const adjustmentLabels = {
  exposure: 'Exposure',
  contrast: 'Contrast',
  saturation: 'Saturation',
};
const presets = [
  {
    label: 'Auto light',
    caption: 'Auto',
    values: { exposure: 110, contrast: 105 },
  },
  { label: 'Black & white', caption: 'B&W', values: { saturation: 0 } },
  {
    label: 'Vivid',
    caption: 'Vivid',
    values: { contrast: 110, saturation: 125 },
  },
] as const;
const documentationBase =
  'https://spectrum-web-components.adobe.com/?path=/docs/components-';
const components = {
  thumbnail: {
    label: 'Thumbnail',
    description: 'Previews the photos available to edit.',
    href: `${documentationBase}thumbnail--docs`,
  },
  presets: {
    label: 'Action group',
    description: 'Groups quick light and color adjustments.',
    href: `${documentationBase}action-group--docs`,
  },
  accordion: {
    label: 'Accordion',
    description: 'Organizes light and color controls.',
    href: `${documentationBase}accordion--docs`,
  },
  button: {
    label: 'Button',
    description: 'Downloads an edited copy as a PNG.',
    href: `${documentationBase}button--docs`,
  },
};

function photoFilter(values: Readonly<Adjustments>): string {
  return `brightness(${values.exposure / 100}) contrast(${values.contrast / 100}) saturate(${values.saturation / 100})`;
}

const zoomLevels = [0.1, 0.25, 0.5, 1, 1.5, 2] as const;

class WebsitePhotoStudio extends LitElement {
  public static override properties = {
    active: { type: Boolean },
    photo: { state: true },
    edits: { state: true },
    comparing: { state: true },
    exporting: { state: true },
    error: { state: true },
    notice: { state: true },
    showPhotos: { state: true },
    showAdjustments: { state: true },
    zoom: { state: true },
    fitScale: { state: true },
    photoWidth: { state: true },
    photoHeight: { state: true },
  };

  public active = false;
  private photo: Photo = photos[0];
  private edits: Partial<Record<Photo['id'], Readonly<Adjustments>>> = {};
  private comparing = false;
  private exporting = false;
  private error = '';
  private notice = '';
  private showPhotos = true;
  private showAdjustments = true;
  private zoom: 'fit' | number = 'fit';
  private fitScale = 1;
  private photoWidth = 0;
  private photoHeight = 0;
  private exportRequest?: AbortController;
  private readonly canvasObserver = new ResizeObserver(() => this.measureFit());

  private get adjustments(): Readonly<Adjustments> {
    return this.edits[this.photo.id] ?? original;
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
      const canvas = this.querySelector('.studio-image-area');
      if (!canvas) {
        throw new Error('The photo editing canvas is missing.');
      }
      this.canvasObserver.observe(canvas);
      this.measureFit();
    });
  }

  protected override willUpdate(changes: PropertyValues): void {
    super.willUpdate(changes);
    if (changes.has('active') && !this.active && this.exportRequest) {
      this.exportRequest.abort();
      this.notice = 'Export canceled.';
    }
  }

  public override disconnectedCallback(): void {
    this.exportRequest?.abort();
    this.canvasObserver.disconnect();
    super.disconnectedCallback();
  }

  protected override updated(changes: PropertyValues): void {
    super.updated(changes);
    if (
      changes.has('photoWidth') ||
      changes.has('photoHeight') ||
      changes.has('comparing')
    ) {
      this.measureFit();
    }
    if (
      changes.has('zoom') ||
      changes.has('comparing') ||
      changes.has('photo')
    ) {
      for (const viewport of this.querySelectorAll<HTMLElement>(
        '.studio-image-viewport'
      )) {
        viewport.scrollLeft = (viewport.scrollWidth - viewport.clientWidth) / 2;
        viewport.scrollTop =
          (viewport.scrollHeight - viewport.clientHeight) / 2;
      }
    }
  }

  private selectPhoto(event: Event): void {
    if (!(event.currentTarget instanceof HTMLElement)) {
      throw new TypeError('Expected a photo selection control.');
    }
    const { photo: id } = event.currentTarget.dataset;
    const photo = photos.find((item) => item.id === id);
    if (!photo) {
      throw new Error('The selected photo is not available.');
    }
    if (photo === this.photo) {
      return;
    }
    this.photo = photo;
    this.photoWidth = 0;
    this.photoHeight = 0;
    this.zoom = 'fit';
    this.error = '';
    this.notice = '';
  }

  private applyAdjustments(values: Readonly<Adjustments>): void {
    this.edits = { ...this.edits, [this.photo.id]: { ...values } };
    this.error = '';
    this.notice = '';
  }

  private adjust(event: Event): void {
    if (!(event.currentTarget instanceof HTMLInputElement)) {
      throw new TypeError('Expected a photo adjustment slider.');
    }
    const key = event.currentTarget.name;
    if (key !== 'exposure' && key !== 'contrast' && key !== 'saturation') {
      throw new Error(`Unknown photo adjustment: ${key}`);
    }
    this.applyAdjustments({
      ...this.adjustments,
      [key]: event.currentTarget.valueAsNumber,
    });
  }

  private compare(): void {
    this.comparing = !this.comparing;
  }

  private imageLoaded(event: Event): void {
    if (!(event.currentTarget instanceof HTMLImageElement)) {
      throw new TypeError('Expected the photo preview image.');
    }
    this.photoWidth = event.currentTarget.naturalWidth;
    this.photoHeight = event.currentTarget.naturalHeight;
  }

  private measureFit(): void {
    const viewport = this.querySelector<HTMLElement>('.studio-image-viewport');
    if (
      viewport?.clientWidth &&
      viewport.clientHeight &&
      this.photoWidth &&
      this.photoHeight
    ) {
      const style = getComputedStyle(viewport);
      const width =
        viewport.clientWidth -
        parseFloat(style.paddingLeft) -
        parseFloat(style.paddingRight);
      const height =
        viewport.clientHeight -
        parseFloat(style.paddingTop) -
        parseFloat(style.paddingBottom);
      this.fitScale = Math.min(
        1,
        width / this.photoWidth,
        height / this.photoHeight
      );
    }
  }

  private get currentZoom(): number {
    return this.zoom === 'fit' ? this.fitScale : this.zoom;
  }

  private zoomIn(): void {
    const next = zoomLevels.find((level) => level > this.currentZoom + 0.001);
    if (next !== undefined) {
      this.zoom = next;
    }
  }

  private zoomOut(): void {
    const next = [...zoomLevels]
      .reverse()
      .find((level) => level < this.currentZoom - 0.001);
    if (next !== undefined) {
      this.zoom = next;
    }
  }

  private fitPhoto(): void {
    this.zoom = 'fit';
  }

  private actualSize(): void {
    this.zoom = 1;
  }

  private syncComparison(event: Event): void {
    if (!(event.currentTarget instanceof HTMLElement)) {
      throw new TypeError('Expected a photo viewport.');
    }
    const source = event.currentTarget;
    for (const viewport of this.querySelectorAll<HTMLElement>(
      '.studio-image-viewport'
    )) {
      if (viewport !== source) {
        viewport.scrollLeft = source.scrollLeft;
        viewport.scrollTop = source.scrollTop;
      }
    }
  }

  private resetEdits(): void {
    this.applyAdjustments(original);
  }

  private togglePhotos(): void {
    this.showPhotos = !this.showPhotos;
  }

  private toggleAdjustments(): void {
    this.showAdjustments = !this.showAdjustments;
  }

  private applyPreset(event: Event): void {
    if (!(event.currentTarget instanceof HTMLElement)) {
      throw new TypeError('Expected a photo preset control.');
    }
    const { preset: caption } = event.currentTarget.dataset;
    const preset = presets.find((item) => item.caption === caption);
    if (!preset) {
      throw new Error('The selected photo preset is not available.');
    }
    this.applyAdjustments({ ...this.adjustments, ...preset.values });
  }

  private imageFailed(): void {
    this.error =
      'This photo could not be loaded. Select another photo or reload the page.';
  }

  private async downloadPng(): Promise<void> {
    const photo = this.photo;
    const adjustments = { ...this.adjustments };
    const request = new AbortController();
    this.exportRequest = request;
    this.exporting = true;
    this.error = '';
    this.notice = '';
    try {
      const image = new Image();
      image.src = photo.src;
      await image.decode();
      if (request.signal.aborted) {
        return;
      }
      const canvas = document.createElement('canvas');
      canvas.width = image.naturalWidth;
      canvas.height = image.naturalHeight;
      const context = canvas.getContext('2d');
      if (!context || !('filter' in context)) {
        throw new Error('This browser does not support filtered image export.');
      }
      context.filter = photoFilter(adjustments);
      context.drawImage(image, 0, 0);
      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob((result) => {
          if (result) {
            resolve(result);
          } else {
            reject(new Error('PNG encoding failed. Try again.'));
          }
        }, 'image/png');
      });
      if (request.signal.aborted) {
        return;
      }
      const url = URL.createObjectURL(blob);
      const filename = `${photo.name.toLowerCase().replaceAll(' ', '-')}-edited.png`;
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      this.notice = `Downloaded ${filename}.`;
    } catch (error) {
      if (!request.signal.aborted) {
        this.error =
          error instanceof Error
            ? error.message
            : 'Photo export failed. Try again.';
      }
    } finally {
      this.exporting = false;
      this.exportRequest = undefined;
    }
  }

  private renderAdjustments(keys: readonly (keyof Adjustments)[]) {
    return html`
      <div class="studio-sliders">
        ${keys.map(
          (key) => html`
            <div class="studio-slider">
              <div class="studio-slider-label">
                <label for=${`studio-${key}`}>${adjustmentLabels[key]}</label>
                <output for=${`studio-${key}`}>
                  ${this.adjustments[key]}%
                </output>
              </div>
              <input
                id=${`studio-${key}`}
                name=${key}
                type="range"
                min="0"
                max="200"
                step="1"
                .value=${String(this.adjustments[key])}
                aria-valuetext=${`${this.adjustments[key]}%`}
                @input=${this.adjust}
              />
            </div>
          `
        )}
      </div>
    `;
  }

  private renderImagePane(before: boolean) {
    const dimensions =
      this.zoom === 'fit'
        ? ''
        : `inline-size: ${this.photoWidth * this.zoom}px; block-size: ${this.photoHeight * this.zoom}px;`;
    return html`
      <div class="studio-image-pane">
        <div
          class="studio-image-viewport"
          role="region"
          aria-label=${before ? 'Original photo' : 'Edited photo'}
          tabindex=${this.zoom === 'fit' ? '-1' : '0'}
          @scroll=${this.syncComparison}
        >
          <div
            class=${this.zoom === 'fit'
              ? 'studio-image-content is-fit'
              : 'studio-image-content'}
          >
            <img
              src=${this.photo.src}
              alt=${`${this.photo.name} ${before ? 'original' : 'preview'}`}
              style=${`filter: ${photoFilter(before ? original : this.adjustments)}; ${dimensions}`}
              @load=${this.imageLoaded}
              @error=${this.imageFailed}
            />
          </div>
        </div>
        ${this.comparing
          ? html`
              <span class="studio-image-label">
                ${before ? 'Before' : 'After'}
              </span>
            `
          : nothing}
      </div>
    `;
  }

  protected override render() {
    const unchanged = (Object.keys(original) as (keyof Adjustments)[]).every(
      (key) => this.adjustments[key] === original[key]
    );
    return html`
      <div class="component-stage">
        <section class="studio-workspace" aria-label="Photo studio">
          <header class="studio-heading">
            <div class="studio-title">
              <h3>Photo studio</h3>
              <span class="studio-title-divider" aria-hidden="true">/</span>
              <span class="studio-document-title">${this.photo.name}</span>
            </div>
            <div class="studio-tools">
              <swc-action-button quiet size="s" @click=${this.compare}>
                ${this.comparing ? 'Show edited only' : 'Compare original'}
              </swc-action-button>
              <swc-action-button
                quiet
                size="s"
                accessible-label="Reset edits"
                ?disabled=${unchanged}
                @click=${this.resetEdits}
              >
                Reset
              </swc-action-button>
              <div class="component-anchor studio-export">
                ${renderComponentAnnotation(components.button)}
                <swc-button
                  variant="accent"
                  size="s"
                  ?disabled=${this.exporting}
                  aria-busy=${this.exporting}
                  @click=${this.downloadPng}
                >
                  ${this.exporting ? 'Exporting...' : 'Download PNG'}
                </swc-button>
              </div>
              ${renderExpandButton('Photo studio')}
            </div>
          </header>
          <div
            class=${this.showAdjustments
              ? 'studio-editor'
              : 'studio-editor is-inspector-hidden'}
          >
            <div class="studio-toolrail" role="group" aria-label="Studio tools">
              <swc-action-button
                id="studio-photos-tool"
                quiet
                class=${this.showPhotos ? 'is-active' : ''}
                accessible-label=${this.showPhotos
                  ? 'Hide photos'
                  : 'Show photos'}
                aria-expanded=${this.showPhotos}
                @click=${this.togglePhotos}
              >
                <svg
                  slot="icon"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.5"
                  aria-hidden="true"
                >
                  <rect x="3" y="4" width="18" height="16" rx="2"></rect>
                  <path d="M3 15h18M9 15v5M15 15v5"></path>
                </svg>
              </swc-action-button>
              <swc-tooltip for="studio-photos-tool">
                ${this.showPhotos ? 'Hide photos' : 'Show photos'}
              </swc-tooltip>
              <hr class="studio-rail-divider" />
              <swc-action-button
                id="studio-zoom-in"
                quiet
                accessible-label="Zoom in"
                ?disabled=${!this.photoWidth || this.currentZoom >= 2}
                @click=${this.zoomIn}
              >
                <svg
                  slot="icon"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.5"
                  aria-hidden="true"
                >
                  <circle cx="10" cy="10" r="6"></circle>
                  <path d="m15 15 6 6M7 10h6M10 7v6"></path>
                </svg>
              </swc-action-button>
              <swc-tooltip for="studio-zoom-in">Zoom in</swc-tooltip>
              <swc-action-button
                id="studio-fit"
                quiet
                accessible-label="Fit photo"
                @click=${this.fitPhoto}
              >
                <svg
                  slot="icon"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.5"
                  aria-hidden="true"
                >
                  <path d="M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6"></path>
                  <rect x="7" y="7" width="10" height="10" rx="1"></rect>
                </svg>
              </swc-action-button>
              <swc-tooltip for="studio-fit">
                Fit photo without enlarging the source
              </swc-tooltip>
              <swc-action-button
                id="studio-zoom-out"
                quiet
                accessible-label="Zoom out"
                ?disabled=${!this.photoWidth || this.currentZoom <= 0.1}
                @click=${this.zoomOut}
              >
                <svg
                  slot="icon"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.5"
                  aria-hidden="true"
                >
                  <circle cx="10" cy="10" r="6"></circle>
                  <path d="m15 15 6 6M7 10h6"></path>
                </svg>
              </swc-action-button>
              <swc-tooltip for="studio-zoom-out">Zoom out</swc-tooltip>
              <swc-action-button
                id="studio-actual-size"
                quiet
                size="s"
                accessible-label="Actual size (100%)"
                ?disabled=${!this.photoWidth}
                @click=${this.actualSize}
              >
                1:1
              </swc-action-button>
              <swc-tooltip for="studio-actual-size">
                Actual size (100%)
              </swc-tooltip>
              <hr class="studio-rail-divider" />
              <swc-action-button
                id="studio-adjustments-tool"
                quiet
                class=${this.showAdjustments ? 'is-active' : ''}
                accessible-label=${this.showAdjustments
                  ? 'Hide adjustments'
                  : 'Show adjustments'}
                aria-expanded=${this.showAdjustments}
                @click=${this.toggleAdjustments}
              >
                <svg
                  slot="icon"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.5"
                  aria-hidden="true"
                >
                  <path d="M3 7h4M11 7h10M3 17h10M17 17h4"></path>
                  <circle cx="9" cy="7" r="2"></circle>
                  <circle cx="15" cy="17" r="2"></circle>
                </svg>
              </swc-action-button>
              <swc-tooltip for="studio-adjustments-tool">
                ${this.showAdjustments
                  ? 'Hide adjustments'
                  : 'Show adjustments'}
              </swc-tooltip>
            </div>
            <figure class="studio-preview">
              <div
                class=${this.comparing
                  ? 'studio-image-area is-comparing'
                  : 'studio-image-area'}
              >
                ${this.comparing ? this.renderImagePane(true) : nothing}
                ${this.renderImagePane(false)}
              </div>
              <figcaption aria-live="polite" aria-atomic="true">
                <span>
                  ${photos.indexOf(this.photo) + 1} of ${photos.length}
                </span>
                ${this.photoWidth
                  ? html`
                      <span>${this.photoWidth} x ${this.photoHeight} px</span>
                    `
                  : nothing}
                <span class="studio-zoom-label">
                  ${this.zoom === 'fit' ? 'Fit' : `${this.zoom * 100}%`}
                </span>
                <span>
                  ${this.comparing ? 'Before / After' : 'Edited preview'}
                </span>
              </figcaption>
            </figure>
            <div
              class="component-anchor studio-filmstrip-anchor"
              ?hidden=${!this.showPhotos}
            >
              ${renderComponentAnnotation(components.thumbnail)}
              <div
                class="studio-filmstrip"
                role="group"
                aria-label="Choose a photo"
                tabindex="0"
              >
                ${photos.map(
                  (photo) => html`
                    <div class="studio-photo">
                      <swc-action-button
                        class=${this.photo === photo
                          ? 'studio-photo-choice is-current'
                          : 'studio-photo-choice'}
                        accessible-label=${`Edit ${photo.name}${this.photo === photo ? ' (current)' : ''}`}
                        data-photo=${photo.id}
                        @click=${this.selectPhoto}
                      >
                        <swc-thumbnail
                          slot="icon"
                          size="1000"
                          fit="cover"
                          decorative
                        >
                          <img src=${photo.src} alt="" />
                        </swc-thumbnail>
                      </swc-action-button>
                      <span>${photo.name}</span>
                    </div>
                  `
                )}
              </div>
            </div>
            <aside
              class="studio-inspector"
              aria-label="Photo adjustments"
              ?hidden=${!this.showAdjustments}
            >
              <div class="studio-inspector-heading">
                <h4>Edit</h4>
                <span>Light &amp; color</span>
              </div>
              <div class="component-anchor studio-presets">
                ${renderComponentAnnotation(components.presets)}
                <h5>Quick presets</h5>
                <swc-action-group accessible-label="Photo presets">
                  ${presets.map((preset) => {
                    const values = { ...this.adjustments, ...preset.values };
                    return html`
                      <swc-action-button
                        class="studio-preset-choice"
                        accessible-label=${preset.label}
                        data-preset=${preset.caption}
                        @click=${this.applyPreset}
                      >
                        <span class="studio-preset-content">
                          <swc-thumbnail size="700" fit="cover" decorative>
                            <img
                              src=${this.photo.src}
                              alt=""
                              style=${`filter: ${photoFilter(values)}`}
                            />
                          </swc-thumbnail>
                          <span>${preset.caption}</span>
                        </span>
                      </swc-action-button>
                    `;
                  })}
                </swc-action-group>
              </div>
              <div class="component-anchor studio-adjustments">
                ${renderComponentAnnotation(components.accordion)}
                <swc-accordion .allowMultiple=${true} level="5">
                  <swc-accordion-item open>
                    <span slot="label">Light</span>
                    ${this.renderAdjustments(['exposure', 'contrast'])}
                  </swc-accordion-item>
                  <swc-accordion-item open>
                    <span slot="label">Color</span>
                    ${this.renderAdjustments(['saturation'])}
                  </swc-accordion-item>
                </swc-accordion>
              </div>
              <p class="studio-note">
                Originals stay unchanged. Downloads include your edits, even
                while comparing the original.
              </p>
            </aside>
          </div>
          ${this.error
            ? html`
                <p class="studio-error" role="alert">${this.error}</p>
              `
            : nothing}
          <p
            class=${this.notice ? 'studio-notice' : 'visually-hidden'}
            role="status"
            aria-label="Photo export"
            aria-atomic="true"
          >
            ${this.notice}
          </p>
        </section>
      </div>
      ${renderComponentGuide(Object.values(components))}
    `;
  }
}

customElements.define('website-photo-studio', WebsitePhotoStudio);
