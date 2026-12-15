/**
 * Copyright 2026 Adobe. All rights reserved.
 * Licensed under the Apache License, Version 2.0.
 */
import { html, LitElement, nothing } from 'lit';

import { TextField } from '@adobe/spectrum-wc/components/text-field';

import '@adobe/spectrum-wc/components/action-button/swc-action-button.js';
import '@adobe/spectrum-wc/components/action-group/swc-action-group.js';
import '@adobe/spectrum-wc/components/accordion/swc-accordion.js';
import '@adobe/spectrum-wc/components/accordion/swc-accordion-item.js';
import '@adobe/spectrum-wc/components/badge/swc-badge.js';
import '@adobe/spectrum-wc/components/button/swc-button.js';
import '@adobe/spectrum-wc/components/button-group/swc-button-group.js';
import '@adobe/spectrum-wc/components/illustrated-message/swc-illustrated-message.js';
import '@adobe/spectrum-wc/components/tabs/swc-tabs.js';
import '@adobe/spectrum-wc/components/tabs/swc-tab.js';
import '@adobe/spectrum-wc/components/tabs/swc-tab-panel.js';
import '@adobe/spectrum-wc/components/text-field/swc-text-field.js';
import '@adobe/spectrum-wc/components/thumbnail/swc-thumbnail.js';
import '@adobe/spectrum-wc/components/ui-icons/swc-ui-icon.js';

import {
  library,
  originalAdjustments,
  type PhotoAdjustments,
} from './library-state.js';

function photoFilter(adjustments: Readonly<PhotoAdjustments>): string {
  return `brightness(${adjustments.exposure / 100}) contrast(${adjustments.contrast / 100}) saturate(${adjustments.saturation / 100})`;
}

class LabPhotoStudio extends LitElement {
  public static override properties = {
    draft: { state: true },
    search: { state: true },
    view: { state: true },
    zoom: { state: true },
    original: { state: true },
    photoWidth: { state: true },
    photoHeight: { state: true },
    exporting: { state: true },
    error: { state: true },
    announcement: { state: true },
  };
  private draft?: Readonly<PhotoAdjustments>;
  private search = '';
  private view = 'all';
  private zoom: 'fit' | '100' | '150' | '200' = 'fit';
  private original = false;
  private photoWidth = 0;
  private photoHeight = 0;
  private exporting = false;
  private error = '';
  private announcement = '';
  private viewedId = library.selected?.id;
  private exportAbort?: AbortController;
  private readonly refresh = () => {
    if (this.viewedId !== library.selected?.id) {
      this.viewedId = library.selected?.id;
      this.draft = undefined;
      this.zoom = 'fit';
      this.original = false;
      this.photoWidth = this.photoHeight = 0;
      this.error = '';
    }
    this.requestUpdate();
  };

  private get selected(): string {
    return library.selected?.id ?? '';
  }

  private get adjustments(): Readonly<PhotoAdjustments> {
    const photo = library.selected;
    const edit = photo?.photoHistory[photo.photoHistoryIndex];
    if (!edit) {
      throw new Error('The active photo edit is missing.');
    }
    return this.draft ?? edit.adjustments;
  }

  private get photos() {
    const search = this.search.trim().toLowerCase();
    return library.assets.filter(
      (photo) =>
        photo.name.toLowerCase().includes(search) &&
        (this.view === 'all' ||
          (this.view === 'favorites' && photo.favorite) ||
          photo.collectionIds.includes(this.view))
    );
  }

  public override connectedCallback(): void {
    super.connectedCallback();
    library.addEventListener('change', this.refresh);
  }

  public override disconnectedCallback(): void {
    library.removeEventListener('change', this.refresh);
    this.exportAbort?.abort();
    super.disconnectedCallback();
  }

  protected override createRenderRoot(): HTMLElement {
    return this;
  }

  private selectPhoto(event: Event): void {
    if (!(event.currentTarget instanceof HTMLElement)) {
      throw new TypeError('Expected a photo control.');
    }
    const id = event.currentTarget.dataset.photo;
    if (!id || !library.assets.some((photo) => photo.id === id)) {
      throw new Error('Unknown photo selection.');
    }
    library.select(id);
  }

  private adjust(event: Event): void {
    if (!(event.currentTarget instanceof HTMLInputElement)) {
      throw new TypeError('Expected an adjustment slider.');
    }
    const key = event.currentTarget.name;
    if (key !== 'exposure' && key !== 'contrast' && key !== 'saturation') {
      throw new Error('Unknown photo adjustment.');
    }
    this.draft = {
      ...this.adjustments,
      [key]: event.currentTarget.valueAsNumber,
    };
    this.original = false;
  }

  private commitAdjustment(event: Event): void {
    this.adjust(event);
    if (!(event.currentTarget instanceof HTMLInputElement) || !this.draft) {
      throw new TypeError('Expected an adjustment to commit.');
    }
    const input = event.currentTarget;
    this.applyAdjustments(
      this.draft,
      `${input.name[0].toUpperCase() + input.name.slice(1)} ${input.value}%`
    );
  }

  private applyAdjustments(
    adjustments: Readonly<PhotoAdjustments>,
    label: string
  ): void {
    this.draft = undefined;
    this.original = false;
    library.editPhoto(adjustments, label);
    this.announcement = `${label} applied.`;
  }

  private reset(): void {
    this.applyAdjustments(originalAdjustments, 'Reset adjustments');
    this.announcement = 'Adjustments reset for this photo.';
  }

  private toggleSaved(): void {
    library.toggleFavorite();
    this.announcement = library.selected?.favorite
      ? 'Photo saved to the shared library favorites.'
      : 'Photo removed from favorites.';
  }

  private autoLight(): void {
    this.applyAdjustments(
      {
        ...this.adjustments,
        exposure: 110,
        contrast: 105,
      },
      'Auto light'
    );
  }

  private blackAndWhite(): void {
    this.applyAdjustments(
      {
        ...this.adjustments,
        saturation: 0,
      },
      'Black & white'
    );
  }

  private vivid(): void {
    this.applyAdjustments(
      {
        ...this.adjustments,
        contrast: 110,
        saturation: 125,
      },
      'Vivid'
    );
  }

  private restoreHistory(event: Event): void {
    if (!(event.currentTarget instanceof HTMLElement)) {
      throw new TypeError('Expected a photo history control.');
    }
    const index = Number(event.currentTarget.dataset.edit);
    this.draft = undefined;
    this.original = false;
    library.restorePhotoEdit(index);
    this.announcement = 'Photo history restored.';
  }

  private compare(): void {
    this.original = !this.original;
    this.announcement = this.original
      ? 'Showing original.'
      : 'Showing edited photo.';
  }

  private searchPhotos(event: Event): void {
    if (!(event.currentTarget instanceof TextField)) {
      throw new TypeError('Expected the photo search field.');
    }
    this.search = event.currentTarget.value;
  }

  private browsePhotos(event: Event): void {
    if (!(event.currentTarget instanceof HTMLSelectElement)) {
      throw new TypeError('Expected the photo browser filter.');
    }
    this.view = event.currentTarget.value;
  }

  private changeZoom(event: Event): void {
    if (!(event.currentTarget instanceof HTMLSelectElement)) {
      throw new TypeError('Expected the photo zoom control.');
    }
    const value = event.currentTarget.value;
    if (
      value !== 'fit' &&
      value !== '100' &&
      value !== '150' &&
      value !== '200'
    ) {
      throw new Error('Unknown photo zoom level.');
    }
    this.zoom = value;
  }

  private imageLoaded(event: Event): void {
    if (!(event.currentTarget instanceof HTMLImageElement)) {
      throw new TypeError('Expected the photo preview.');
    }
    this.photoWidth = event.currentTarget.naturalWidth;
    this.photoHeight = event.currentTarget.naturalHeight;
  }

  private imageFailed(): void {
    this.error =
      'Could not load this photo. Try another image from the library.';
  }

  private async download(): Promise<void> {
    const photo = library.selected;
    if (!photo) {
      throw new Error('Select a photo before exporting.');
    }
    const adjustments = { ...this.adjustments };
    const abort = new AbortController();
    this.exportAbort = abort;
    this.exporting = true;
    this.error = '';
    try {
      const image = new Image();
      image.src = photo.src;
      await image.decode();
      if (abort.signal.aborted) {
        return;
      }
      if (image.naturalWidth * image.naturalHeight > 16_000_000) {
        throw new Error('PNG export supports images up to 16 megapixels.');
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
            reject(new Error('PNG encoding failed. Try another image.'));
          }
        }, 'image/png');
      });
      if (abort.signal.aborted) {
        return;
      }
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      const name = photo.name
        .replace(/\.[^.]+$/, '')
        .replace(/[^a-z0-9_-]+/gi, '-');
      link.download = `${name || 'photo'}-edited.png`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      this.announcement = `${photo.name} exported as an edited PNG.`;
    } catch (error) {
      if (!abort.signal.aborted) {
        this.error = `Could not export the photo. ${error instanceof Error ? error.message : String(error)}`;
      }
    } finally {
      this.exporting = false;
      if (this.exportAbort === abort) {
        this.exportAbort = undefined;
      }
    }
  }

  private renderAdjustments(
    keys: readonly (keyof PhotoAdjustments)[],
    adjustments: Readonly<PhotoAdjustments>
  ) {
    return keys.map(
      (key) => html`
        <label class="adjustment">
          <span>
            ${key[0].toUpperCase() + key.slice(1)}
            <output>${adjustments[key]}%</output>
          </span>
          <input
            type="range"
            name=${key}
            aria-label=${key[0].toUpperCase() + key.slice(1)}
            aria-valuetext=${`${adjustments[key]} percent`}
            min="0"
            max="200"
            step="5"
            .value=${String(adjustments[key])}
            @input=${this.adjust}
            @change=${this.commitAdjustment}
          />
        </label>
      `
    );
  }

  protected override render() {
    const photo = library.selected;
    if (!photo) {
      return html`
        <h1 tabindex="-1">Photo studio</h1>
        <swc-illustrated-message>
          <h2 slot="heading">Your library is empty</h2>
          <a slot="actions" href="#library">Import an image</a>
        </swc-illustrated-message>
      `;
    }
    const adjustments = this.adjustments;
    const photos = this.photos;
    return html`
      <div class="creative-title">
        <h1 tabindex="-1">Photo studio</h1>
        <swc-badge>
          ${library.assets.filter((asset) => asset.favorite).length} favorites
        </swc-badge>
        <swc-button
          variant="accent"
          ?disabled=${this.exporting}
          @click=${this.download}
        >
          ${this.exporting ? 'Exporting...' : 'Download PNG'}
        </swc-button>
      </div>
      ${this.error
        ? html`
            <p class="error" role="alert">${this.error}</p>
          `
        : nothing}
      <div class="photo-workspace">
        <section class="photo-browser" aria-labelledby="photo-browser-heading">
          <h2 id="photo-browser-heading">Your photos</h2>
          <swc-text-field .value=${this.search} @input=${this.searchPhotos}>
            <span slot="label">Find a photo</span>
          </swc-text-field>
          <label for="photo-view">Browse photos</label>
          <div class="photo-select">
            <select
              class="photo-select-control"
              id="photo-view"
              .value=${this.view}
              @change=${this.browsePhotos}
            >
              <option value="all">All photos</option>
              <option value="favorites">Favorites</option>
              ${library.collections.map(
                (collection) => html`
                  <option value=${collection.id}>${collection.name}</option>
                `
              )}
            </select>
            <swc-ui-icon
              class="photo-select-chevron"
              icon="chevron"
              size="xs"
              aria-hidden="true"
            ></swc-ui-icon>
          </div>
          <p role="status">
            ${photos.length} ${photos.length === 1 ? 'photo' : 'photos'}
          </p>
          <div class="filmstrip" role="group" aria-label="Photo library">
            ${photos.map(
              (item) => html`
                <div class="photo-item">
                  <swc-action-button
                    data-photo=${item.id}
                    class=${this.selected === item.id
                      ? 'photo-choice is-current'
                      : 'photo-choice'}
                    accessible-label=${`Edit ${item.name}`}
                    aria-current=${this.selected === item.id ? 'true' : nothing}
                    @click=${this.selectPhoto}
                  >
                    <swc-thumbnail
                      slot="icon"
                      size="1000"
                      fit="cover"
                      decorative
                    >
                      <img src=${item.src} alt="" />
                    </swc-thumbnail>
                  </swc-action-button>
                  <span>${item.name}</span>
                </div>
              `
            )}
          </div>
          ${photos.length === 0
            ? html`
                <p>No photos match these filters.</p>
              `
            : nothing}
          <a href="#library">Manage library</a>
        </section>
        <section class="photo-stage" aria-label="Photo preview">
          <div class="photo-tools" role="group" aria-label="Editing tools">
            <swc-action-button
              ?disabled=${photo.photoHistoryIndex === 0}
              data-edit=${photo.photoHistoryIndex - 1}
              @click=${this.restoreHistory}
            >
              Undo
            </swc-action-button>
            <swc-action-button
              ?disabled=${photo.photoHistoryIndex ===
              photo.photoHistory.length - 1}
              data-edit=${photo.photoHistoryIndex + 1}
              @click=${this.restoreHistory}
            >
              Redo
            </swc-action-button>
            <swc-action-button @click=${this.compare}>
              ${this.original ? 'Show edited' : 'Show original'}
            </swc-action-button>
            <div class="photo-zoom">
              <label for="photo-zoom">Zoom</label>
              <div class="photo-select">
                <select
                  class="photo-select-control"
                  id="photo-zoom"
                  .value=${this.zoom}
                  ?disabled=${!this.photoWidth}
                  @change=${this.changeZoom}
                >
                  <option value="fit">Fit</option>
                  <option value="100">100%</option>
                  <option value="150">150%</option>
                  <option value="200">200%</option>
                </select>
                <swc-ui-icon
                  class="photo-select-chevron"
                  icon="chevron"
                  size="xs"
                  aria-hidden="true"
                ></swc-ui-icon>
              </div>
            </div>
          </div>
          <div class="canvas-caption">
            <span>${photo.name}</span>
            <span>
              ${this.original ? 'Original' : 'Edited preview'}
              ${this.photoWidth
                ? `/ ${this.photoWidth} x ${this.photoHeight} px`
                : ''}
            </span>
          </div>
          <div
            class="photo-viewport"
            role="region"
            aria-label="Zoomable photo"
            tabindex="0"
          >
            <img
              src=${photo.src}
              alt=${`${photo.name} preview`}
              style=${`filter: ${photoFilter(this.original ? originalAdjustments : adjustments)}; inline-size: ${this.zoom === 'fit' ? '100%' : `${(this.photoWidth * Number(this.zoom)) / 100}px`}; block-size: ${this.zoom === 'fit' ? '100%' : 'auto'}`}
              @load=${this.imageLoaded}
              @error=${this.imageFailed}
            />
          </div>
          <p class="panel-note">
            Originals stay unchanged. Download exports the edited photo,
            including while comparing the original.
          </p>
        </section>
        <section class="creative-panel" aria-labelledby="adjustments-heading">
          <h2 id="adjustments-heading">Light &amp; color</h2>
          <swc-action-group accessible-label="Quick adjustments">
            <swc-action-button @click=${this.autoLight}>
              Auto light
            </swc-action-button>
            <swc-action-button @click=${this.blackAndWhite}>
              Black &amp; white
            </swc-action-button>
            <swc-action-button @click=${this.vivid}>Vivid</swc-action-button>
          </swc-action-group>
          <swc-tabs selected="adjustments" accessible-label="Photo inspector">
            <swc-tab tab-id="adjustments">Adjustments</swc-tab>
            <swc-tab tab-id="metadata">Metadata</swc-tab>
            <swc-tab tab-id="history">History</swc-tab>
            <swc-tab-panel slot="tab-panel" tab-id="adjustments">
              <swc-accordion .allowMultiple=${true}>
                <swc-accordion-item open>
                  <span slot="label">Light</span>
                  ${this.renderAdjustments(
                    ['exposure', 'contrast'],
                    adjustments
                  )}
                </swc-accordion-item>
                <swc-accordion-item open>
                  <span slot="label">Color</span>
                  ${this.renderAdjustments(['saturation'], adjustments)}
                </swc-accordion-item>
              </swc-accordion>
            </swc-tab-panel>
            <swc-tab-panel slot="tab-panel" tab-id="history">
              <ol class="photo-history" aria-label="Edit history">
                ${photo.photoHistory.map(
                  (edit, index) => html`
                    <li>
                      <swc-action-button
                        accessible-label=${edit.label}
                        data-edit=${index}
                        aria-current=${photo.photoHistoryIndex === index
                          ? 'step'
                          : nothing}
                        @click=${this.restoreHistory}
                      >
                        ${edit.label}${photo.photoHistoryIndex === index
                          ? ' (current)'
                          : ''}
                      </swc-action-button>
                    </li>
                  `
                )}
              </ol>
            </swc-tab-panel>
            <swc-tab-panel slot="tab-panel" tab-id="metadata">
              <dl class="photo-metadata">
                <dt>Name</dt>
                <dd>${photo.name}</dd>
                <dt>Description</dt>
                <dd>${photo.description}</dd>
                <dt>Source</dt>
                <dd>
                  ${photo.origin === 'sample'
                    ? 'Sample collection'
                    : 'Imported locally'}
                </dd>
              </dl>
            </swc-tab-panel>
          </swc-tabs>
          <swc-button-group>
            <swc-button variant="accent" @click=${this.toggleSaved}>
              ${photo.favorite ? 'Unsave photo' : 'Save photo'}
            </swc-button>
            <swc-button
              variant="secondary"
              fill-style="outline"
              @click=${this.reset}
            >
              Reset adjustments
            </swc-button>
          </swc-button-group>
          <p class="panel-note">
            Each photo keeps its edits and history across mini apps until the
            library is reset or this page is reloaded.
          </p>
        </section>
      </div>
      <p class="announcement" role="status">${this.announcement}</p>
    `;
  }
}

customElements.define('lab-photo-studio', LabPhotoStudio);
