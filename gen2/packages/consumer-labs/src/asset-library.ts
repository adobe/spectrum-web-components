/**
 * Copyright 2026 Adobe. All rights reserved.
 * Licensed under the Apache License, Version 2.0.
 */
import { html, LitElement, nothing } from 'lit';
import { repeat } from 'lit/directives/repeat.js';

import { Popover } from '@adobe/spectrum-wc/components/popover';
import { TextField } from '@adobe/spectrum-wc/components/text-field';

import '@adobe/spectrum-wc/components/action-button/swc-action-button.js';
import '@adobe/spectrum-wc/components/asset/swc-asset.js';
import '@adobe/spectrum-wc/components/avatar/swc-avatar.js';
import '@adobe/spectrum-wc/components/badge/swc-badge.js';
import '@adobe/spectrum-wc/components/button/swc-button.js';
import '@adobe/spectrum-wc/components/button-group/swc-button-group.js';
import '@adobe/spectrum-wc/components/card/swc-card.js';
import '@adobe/spectrum-wc/components/close-button/swc-close-button.js';
import '@adobe/spectrum-wc/components/divider/swc-divider.js';
import '@adobe/spectrum-wc/components/dropzone/swc-dropzone.js';
import '@adobe/spectrum-wc/components/icon/swc-icon.js';
import '@adobe/spectrum-wc/components/illustrated-message/swc-illustrated-message.js';
import '@adobe/spectrum-wc/components/menu/swc-menu.js';
import '@adobe/spectrum-wc/components/menu/swc-menu-item.js';
import '@adobe/spectrum-wc/components/meter/swc-meter.js';
import '@adobe/spectrum-wc/components/popover/swc-popover.js';
import '@adobe/spectrum-wc/components/progress-bar/swc-progress-bar.js';
import '@adobe/spectrum-wc/components/progress-circle/swc-progress-circle.js';
import '@adobe/spectrum-wc/components/status-light/swc-status-light.js';
import '@adobe/spectrum-wc/components/text-field/swc-text-field.js';
import '@adobe/spectrum-wc/components/tooltip/swc-tooltip.js';
import '@adobe/spectrum-wc/components/ui-icons/swc-ui-icon.js';

import { artwork } from './artwork.js';
import { library, type LibraryAsset, readAsDataURL } from './library-state.js';

class LabAssetLibrary extends LitElement {
  public static override properties = {
    search: { state: true },
    loading: { state: true },
    progress: { state: true },
    error: { state: true },
    announcement: { state: true },
    actionsOpen: { state: true },
    sort: { state: true },
    renameDraft: { state: true },
    collectionDraft: { state: true },
    detailError: { state: true },
    collectionError: { state: true },
  };
  private search = '';
  private loading = false;
  private progress = 0;
  private error = '';
  private announcement = '';
  private actionsOpen = false;
  private sort: 'recent' | 'name-asc' | 'name-desc' = 'recent';
  private renameDraft = library.selected?.name ?? '';
  private collectionDraft = '';
  private detailError = '';
  private collectionError = '';
  private editingAsset = library.selected;
  private abort?: AbortController;
  private readonly refresh = () => {
    const selected = library.selected;
    if (
      this.editingAsset?.id !== selected?.id ||
      this.editingAsset?.name !== selected?.name
    ) {
      this.editingAsset = selected;
      this.renameDraft = selected?.name ?? '';
      this.detailError = '';
    }
    this.requestUpdate();
  };
  private readonly navigate = () => {
    this.search = '';
    this.detailError = '';
    this.requestUpdate();
  };

  private get view(): string {
    return location.hash.split('/')[1] ?? 'all';
  }

  private get collectionId(): string | undefined {
    return location.hash.split('/')[2];
  }

  private get activeCollection() {
    return library.collections.find(
      (collection) => collection.id === this.collectionId
    );
  }

  private get visibleCollections() {
    const query = this.search.trim().toLowerCase();
    return library.collections.filter((collection) =>
      collection.name.toLowerCase().includes(query)
    );
  }

  private get visibleAssets(): LibraryAsset[] {
    const query = this.search.trim().toLowerCase();
    const assets = library.assets.filter(
      (asset) =>
        asset.name.toLowerCase().includes(query) &&
        (this.view !== 'favorites' || asset.favorite) &&
        (!this.collectionId || asset.collectionIds.includes(this.collectionId))
    );
    if (this.sort === 'recent') {
      return assets.reverse();
    }
    return assets.sort((a, b) =>
      this.sort === 'name-asc'
        ? a.name.localeCompare(b.name)
        : b.name.localeCompare(a.name)
    );
  }

  protected override createRenderRoot(): HTMLElement {
    return this;
  }

  public override connectedCallback(): void {
    super.connectedCallback();
    library.addEventListener('change', this.refresh);
    window.addEventListener('hashchange', this.navigate);
  }

  public override disconnectedCallback(): void {
    this.abort?.abort();
    library.removeEventListener('change', this.refresh);
    window.removeEventListener('hashchange', this.navigate);
    super.disconnectedCallback();
  }

  private browse(): void {
    const input = this.querySelector<HTMLInputElement>('input[type="file"]');
    if (!input) {
      throw new Error('The image picker is missing.');
    }
    input.click();
  }

  private filesChanged(event: Event): void {
    if (!(event.currentTarget instanceof HTMLInputElement)) {
      throw new TypeError('Expected the image picker.');
    }
    const files = [...(event.currentTarget.files ?? [])];
    event.currentTarget.value = '';
    void this.importFiles(files);
  }

  private drop(event: CustomEvent<DragEvent>): void {
    void this.importFiles([...(event.detail.dataTransfer?.files ?? [])]);
  }

  private acceptDrop(event: Event): void {
    if (this.loading) {
      event.preventDefault();
    }
  }

  private async importFiles(files: File[]): Promise<void> {
    if (this.loading || !files.length) {
      this.error = this.loading
        ? 'Wait for the current import to finish.'
        : 'Choose at least one image.';
      return;
    }
    this.abort = new AbortController();
    const { signal } = this.abort;
    this.loading = true;
    this.progress = 0;
    this.error = '';
    const errors: string[] = [];
    let imported = 0;
    for (const [index, file] of files.entries()) {
      try {
        if (!/^image\/(png|jpeg|webp|gif|avif)$/.test(file.type)) {
          throw new Error('Use a PNG, JPEG, WebP, GIF, or AVIF image.');
        }
        if (file.size > 8 * 1024 * 1024) {
          throw new Error('Images must be no larger than 8 MB.');
        }
        const src = await readAsDataURL(
          file,
          (fraction) => {
            this.progress = ((index + fraction) / files.length) * 100;
          },
          signal
        );
        const image = new Image();
        const cancel = () => {
          image.src = '';
        };
        signal.addEventListener('abort', cancel, { once: true });
        try {
          image.src = src;
          await image.decode();
        } finally {
          signal.removeEventListener('abort', cancel);
        }
        if (signal.aborted) {
          return;
        }
        library.add(file.name, src);
        imported++;
      } catch (error) {
        if (signal.aborted) {
          return;
        }
        errors.push(
          `Could not import ${file.name}. ${error instanceof Error ? error.message : String(error)}`
        );
      }
    }
    if (!signal.aborted) {
      this.error = errors.join(' ');
      this.loading = false;
      this.progress = 100;
      this.announcement = `${imported} ${imported === 1 ? 'image' : 'images'} imported.`;
      if (imported) {
        this.search = '';
        location.hash = 'library';
      }
    }
  }

  private fieldValue(event: Event): string {
    if (!(event.currentTarget instanceof TextField)) {
      throw new TypeError('Expected a library text field.');
    }
    return event.currentTarget.value;
  }

  private filter(event: Event): void {
    this.search = this.fieldValue(event);
  }

  private changeSort(event: Event): void {
    if (!(event.currentTarget instanceof HTMLSelectElement)) {
      throw new TypeError('Expected the asset sort control.');
    }
    const value = event.currentTarget.value;
    if (value !== 'recent' && value !== 'name-asc' && value !== 'name-desc') {
      throw new Error('Unknown asset sort order.');
    }
    this.sort = value;
  }

  private editName(event: Event): void {
    this.renameDraft = this.fieldValue(event);
  }

  private renameAsset(): void {
    try {
      library.renameSelected(this.renameDraft);
      this.detailError = '';
      this.announcement = 'Asset name updated across the labs.';
      if (
        !this.visibleAssets.some((asset) => asset.id === library.selected?.id)
      ) {
        this.focusViewHeading();
      }
    } catch (error) {
      this.detailError = error instanceof Error ? error.message : String(error);
    }
  }

  private renameOnEnter(event: KeyboardEvent): void {
    if (event.key === 'Enter' && !event.isComposing && event.keyCode !== 229) {
      event.preventDefault();
      this.renameAsset();
    }
  }

  private editCollection(event: Event): void {
    this.collectionDraft = this.fieldValue(event);
  }

  private createCollection(): void {
    try {
      const id = library.createCollection(this.collectionDraft);
      this.collectionError = '';
      this.collectionDraft = '';
      this.announcement =
        'Collection created. Select assets from All assets to add them.';
      location.hash = `library/collections/${id}`;
    } catch (error) {
      this.collectionError =
        error instanceof Error ? error.message : String(error);
    }
  }

  private collectionOnEnter(event: KeyboardEvent): void {
    if (event.key === 'Enter' && !event.isComposing && event.keyCode !== 229) {
      event.preventDefault();
      this.createCollection();
    }
  }

  private focusViewHeading(): void {
    void this.updateComplete.then(() => {
      const heading = this.querySelector<HTMLElement>('#library-view-heading');
      if (!heading) {
        throw new Error('The library view heading is missing.');
      }
      heading.focus();
    });
  }

  private toggleFavorite(): void {
    library.toggleFavorite();
    this.announcement = library.selected?.favorite
      ? 'Asset added to favorites.'
      : 'Asset removed from favorites.';
    if (this.view === 'favorites' && !library.selected?.favorite) {
      this.focusViewHeading();
    }
  }

  private changeMembership(event: Event): void {
    const input = event.currentTarget;
    if (!(input instanceof HTMLInputElement) || !input.dataset.collection) {
      throw new TypeError('Expected an identified collection checkbox.');
    }
    library.setCollectionMembership(input.dataset.collection, input.checked);
    this.announcement = input.checked
      ? 'Asset added to collection.'
      : 'Asset removed from collection.';
    if (this.collectionId === input.dataset.collection && !input.checked) {
      this.focusViewHeading();
    }
  }

  private select(event: Event): void {
    if (
      !(event.currentTarget instanceof HTMLElement) ||
      !event.currentTarget.dataset.asset
    ) {
      throw new TypeError('Expected an identified asset.');
    }
    library.select(event.currentTarget.dataset.asset);
    this.announcement = `${library.selected?.name} selected.`;
  }

  private openPhoto(): void {
    location.hash = 'photos';
  }
  private openPoster(): void {
    location.hash = 'posters';
  }
  private useReference(): void {
    library.useAsReference();
    location.hash = 'assistant';
  }

  private removeAsset(): void {
    library.removeSelected();
    this.announcement = 'Asset removed from this session.';
  }

  private reset(): void {
    library.reset();
    this.search = '';
    this.error = '';
    this.detailError = '';
    this.collectionError = '';
    this.collectionDraft = '';
    this.renameDraft = library.selected?.name ?? '';
    this.announcement = 'Sample library restored.';
  }

  private closeDetails(): void {
    const popover = this.querySelector<Popover>('#collection-details');
    if (!popover) {
      throw new Error('The collection details popover is missing.');
    }
    popover.open = false;
  }

  private handleActionsOpen(): void {
    this.actionsOpen = true;
  }

  private handleActionsClose(): void {
    this.actionsOpen = false;
  }

  private renderToolbar(selected?: LibraryAsset) {
    return html`
      <div class="creative-title">
        <h1 tabindex="-1">Asset library</h1>
        <span class="collection-owner">
          <swc-avatar src=${artwork[0].src} alt="" size="75"></swc-avatar>
          Local collection
          <swc-badge>${library.assets.length} images</swc-badge>
        </span>
      </div>
      <div class="library-tools">
        <swc-text-field .value=${this.search} @input=${this.filter}>
          <span slot="label">
            ${this.view === 'collections' && !this.collectionId
              ? 'Search collections'
              : 'Search assets'}
          </span>
        </swc-text-field>
        <div class="library-tool-actions">
          <swc-action-button id="collection-info">
            Collection details
          </swc-action-button>
          <swc-popover
            id="collection-details"
            for="collection-info"
            accessible-label="Collection details"
          >
            <div class="collection-details">
              <swc-close-button
                accessible-label="Close collection details"
                @click=${this.closeDetails}
              ></swc-close-button>
              <h2>Local collection</h2>
              <p>
                Shared by the photo, poster, and assistant labs. Imported images
                stay in memory until removed, reset, or reloaded.
              </p>
            </div>
          </swc-popover>
          <swc-action-button id="library-actions">
            <span class="library-action-label">
              <span>Library actions</span>
              <swc-ui-icon
                class=${this.actionsOpen
                  ? 'library-actions-chevron is-open'
                  : 'library-actions-chevron'}
                icon="chevron"
                size="xs"
                aria-hidden="true"
              ></swc-ui-icon>
            </span>
          </swc-action-button>
          <swc-tooltip for="library-actions" ?disabled=${this.actionsOpen}>
            Manage this session's images
          </swc-tooltip>
          <swc-menu
            for="library-actions"
            accessible-label="Library actions"
            @swc-open=${this.handleActionsOpen}
            @swc-close=${this.handleActionsClose}
          >
            <swc-menu-item
              ?disabled=${!selected || this.loading}
              @click=${this.removeAsset}
            >
              <span slot="label">Remove selected asset</span>
            </swc-menu-item>
            <swc-menu-item ?disabled=${this.loading} @click=${this.reset}>
              <span slot="label">Reset library</span>
            </swc-menu-item>
          </swc-menu>
          <swc-button
            variant="accent"
            ?disabled=${this.loading}
            @click=${this.browse}
          >
            Import images
          </swc-button>
        </div>
      </div>
    `;
  }

  private renderImport() {
    return html`
      <details class="library-import-panel">
        <summary>Import options</summary>
        <div class="library-import">
          <swc-dropzone
            size="l"
            aria-label="Import images"
            @swc-dropzone-drop=${this.drop}
            @swc-dropzone-should-accept=${this.acceptDrop}
          >
            <swc-illustrated-message size="s">
              <h2 slot="heading">Import images</h2>
              <span slot="description" class="library-import-description">
                Drop raster images here. Maximum 8 MB per image.
              </span>
              <swc-button
                slot="actions"
                class="library-import-action"
                ?disabled=${this.loading}
                @click=${this.browse}
              >
                <swc-icon slot="icon">
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      d="M12 4v16M4 12h16"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="2"
                    ></path>
                  </svg>
                </swc-icon>
                Browse images
              </swc-button>
            </swc-illustrated-message>
          </swc-dropzone>
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif,image/avif"
            multiple
            hidden
            @change=${this.filesChanged}
          />
        </div>
      </details>
      ${this.loading
        ? html`
            <div class="import-progress">
              <swc-progress-bar .value=${this.progress}>
                <span slot="label">Import images</span>
              </swc-progress-bar>
              <swc-progress-circle
                indeterminate
                label="Decode image"
              ></swc-progress-circle>
            </div>
          `
        : nothing}
      ${this.error
        ? html`
            <p class="error" role="alert">${this.error}</p>
          `
        : nothing}
    `;
  }

  private renderInspector(selected?: LibraryAsset) {
    return html`
      <aside class="library-inspector" aria-labelledby="asset-details-heading">
        <h2 id="asset-details-heading">Asset details</h2>
        ${selected
          ? html`
              <swc-asset width="100%" height="180px">
                <img src=${selected.src} alt=${selected.description} />
              </swc-asset>
              <section class="library-selection" aria-label="Selected asset">
                <p>
                  <span>Selected asset</span>
                  <strong>${selected.name}</strong>
                </p>
                <swc-text-field
                  .value=${this.renameDraft}
                  @input=${this.editName}
                  @keydown=${this.renameOnEnter}
                  ?invalid=${!!this.detailError}
                >
                  <span slot="label">Asset name</span>
                </swc-text-field>
                ${this.detailError
                  ? html`
                      <p class="error" role="alert">${this.detailError}</p>
                    `
                  : nothing}
                <swc-button
                  variant="secondary"
                  fill-style="outline"
                  @click=${this.renameAsset}
                >
                  Save name
                </swc-button>
                <swc-button
                  variant="secondary"
                  fill-style="outline"
                  @click=${this.toggleFavorite}
                >
                  ${selected.favorite
                    ? 'Remove from favorites'
                    : 'Add to favorites'}
                </swc-button>
                <dl class="asset-metadata">
                  <dt>Source</dt>
                  <dd>
                    ${selected.origin === 'sample'
                      ? 'Sample artwork'
                      : 'Imported locally'}
                  </dd>
                  <dt>Storage</dt>
                  <dd>This session only</dd>
                </dl>
                <fieldset class="library-memberships">
                  <legend>Collections</legend>
                  ${library.collections.map(
                    (collection) => html`
                      <label>
                        <input
                          type="checkbox"
                          data-collection=${collection.id}
                          .checked=${selected.collectionIds.includes(
                            collection.id
                          )}
                          @change=${this.changeMembership}
                        />
                        <span>${collection.name}</span>
                      </label>
                    `
                  )}
                </fieldset>
                <swc-divider></swc-divider>
                <swc-button-group
                  orientation="vertical"
                  aria-label="Open asset in another app"
                >
                  <swc-button @click=${this.openPhoto}>
                    Edit in Photo studio
                  </swc-button>
                  <swc-button @click=${this.openPoster}>
                    Use in Poster maker
                  </swc-button>
                  <swc-button @click=${this.useReference}>
                    Use as AI reference
                  </swc-button>
                </swc-button-group>
              </section>
            `
          : html`
              <p>
                Select an asset in this view to inspect it, organize it, or open
                it in another app.
              </p>
            `}
      </aside>
    `;
  }

  private renderSidebar() {
    return html`
      <aside
        class="library-sidebar"
        aria-labelledby="library-workspace-heading"
      >
        <h2 id="library-workspace-heading">Workspace</h2>
        <nav class="library-navigation" aria-label="Asset library">
          <a
            href="#library"
            aria-current=${this.view === 'all' ? 'page' : nothing}
          >
            <span>All assets</span>
            <span>${library.assets.length}</span>
          </a>
          <a
            href="#library/favorites"
            aria-current=${this.view === 'favorites' ? 'page' : nothing}
          >
            <span>Favorites</span>
            <span>
              ${library.assets.filter((asset) => asset.favorite).length}
            </span>
          </a>
          <a
            href="#library/collections"
            aria-current=${this.view === 'collections' && !this.collectionId
              ? 'page'
              : nothing}
          >
            <span>Collections</span>
            <span>${library.collections.length}</span>
          </a>
          <h3>Your collections</h3>
          ${library.collections.map(
            (collection) => html`
              <a
                href=${`#library/collections/${collection.id}`}
                aria-current=${this.collectionId === collection.id
                  ? 'page'
                  : nothing}
              >
                <span>${collection.name}</span>
                <span>
                  ${library.assets.filter((asset) =>
                    asset.collectionIds.includes(collection.id)
                  ).length}
                </span>
              </a>
            `
          )}
        </nav>
        <div class="library-storage">
          <swc-meter
            .value=${library.assets.length}
            .maxValue=${library.capacity}
          >
            <span slot="label">Library capacity</span>
            <span slot="description">
              ${library.assets.length} of ${library.capacity} images
            </span>
          </swc-meter>
          <p>Session only. Images and organization reset when you reload.</p>
        </div>
      </aside>
    `;
  }

  private renderCollections() {
    return html`
      <section class="collection-create" aria-label="Create a collection">
        <swc-text-field
          .value=${this.collectionDraft}
          @input=${this.editCollection}
          @keydown=${this.collectionOnEnter}
          ?invalid=${!!this.collectionError}
        >
          <span slot="label">Collection name</span>
        </swc-text-field>
        <swc-button @click=${this.createCollection}>
          Create collection
        </swc-button>
        ${this.collectionError
          ? html`
              <p class="error" role="alert">${this.collectionError}</p>
            `
          : nothing}
      </section>
      <div class="collection-grid">
        ${this.visibleCollections.map((collection) => {
          const members = library.assets.filter((asset) =>
            asset.collectionIds.includes(collection.id)
          );
          return html`
            <a
              class="collection-card"
              href=${`#library/collections/${collection.id}`}
              aria-label=${`Open ${collection.name}`}
            >
              <swc-card size="s">
                <div slot="preview" class="collection-preview">
                  ${members.slice(0, 2).map(
                    (asset) => html`
                      <img src=${asset.src} alt="" />
                    `
                  )}
                  ${members.length
                    ? nothing
                    : html`
                        <span>Empty collection</span>
                      `}
                </div>
                <span slot="title">${collection.name}</span>
                <span slot="description">
                  ${members.length} ${members.length === 1 ? 'asset' : 'assets'}
                </span>
              </swc-card>
            </a>
          `;
        })}
      </div>
      ${this.visibleCollections.length
        ? nothing
        : html`
            <p>
              No matching collections. Clear the search or create a collection.
            </p>
          `}
    `;
  }

  private renderAssets(assets: readonly LibraryAsset[]) {
    return html`
      <div class="asset-grid">
        ${repeat(
          assets,
          (asset) => asset.id,
          (asset) => html`
            <article
              aria-label=${asset.name}
              class=${library.selected?.id === asset.id
                ? 'asset-card is-selected'
                : 'asset-card'}
            >
              <swc-card size="s">
                <swc-asset slot="preview" width="100%" height="180px">
                  <img src=${asset.src} alt=${asset.description} />
                </swc-asset>
                <span slot="title">${asset.name}</span>
                <swc-status-light slot="description" variant="positive">
                  ${asset.origin === 'sample'
                    ? 'Sample image'
                    : 'Imported locally'}
                </swc-status-light>
                <swc-button
                  slot="footer"
                  variant=${library.selected?.id === asset.id
                    ? 'accent'
                    : 'secondary'}
                  fill-style=${library.selected?.id === asset.id
                    ? 'fill'
                    : 'outline'}
                  data-asset=${asset.id}
                  @click=${this.select}
                >
                  Select ${asset.name}
                </swc-button>
              </swc-card>
            </article>
          `
        )}
      </div>
      ${assets.length
        ? nothing
        : html`
            <swc-illustrated-message>
              <h2 slot="heading">
                ${this.search
                  ? 'No matching assets'
                  : this.view === 'favorites'
                    ? 'No favorites yet'
                    : this.collectionId
                      ? 'No assets in this collection'
                      : 'Your library is empty'}
              </h2>
              <span slot="description">
                ${this.view === 'favorites' || this.collectionId
                  ? 'Select an image in All assets and organize it in Asset details.'
                  : 'Clear the search or import an image.'}
              </span>
            </swc-illustrated-message>
          `}
    `;
  }

  protected override render() {
    const assets = this.visibleAssets;
    const collections = this.view === 'collections' && !this.collectionId;
    const missingCollection = !!this.collectionId && !this.activeCollection;
    const selected = collections
      ? undefined
      : assets.find((asset) => asset.id === library.selected?.id);
    const title = missingCollection
      ? 'Collection unavailable'
      : (this.activeCollection?.name ??
        (collections
          ? 'Collections'
          : this.view === 'favorites'
            ? 'Favorites'
            : 'All assets'));
    return html`
      ${this.renderToolbar(selected)}
      <div class="library-workspace">
        ${this.renderSidebar()}
        <section class="library-content" aria-labelledby="library-view-heading">
          <div class="library-view-title">
            <div>
              <h2 id="library-view-heading" tabindex="-1">${title}</h2>
              <p aria-live="polite">
                ${collections
                  ? `${this.visibleCollections.length} collections`
                  : `${assets.length} ${assets.length === 1 ? 'asset' : 'assets'}`}
              </p>
            </div>
            ${collections || missingCollection
              ? nothing
              : html`
                  <div class="library-sort">
                    <label for="library-sort">Sort by</label>
                    <select
                      id="library-sort"
                      .value=${this.sort}
                      @change=${this.changeSort}
                    >
                      <option value="recent">Recently added</option>
                      <option value="name-asc">Name A to Z</option>
                      <option value="name-desc">Name Z to A</option>
                    </select>
                  </div>
                `}
          </div>
          ${this.renderImport()}
          ${missingCollection
            ? html`
                <p>
                  This collection is no longer available. Custom collections are
                  cleared when the library is reset or reloaded.
                </p>
                <a href="#library/collections">View collections</a>
              `
            : collections
              ? this.renderCollections()
              : this.renderAssets(assets)}
        </section>
        ${this.renderInspector(selected)}
      </div>
      <p class="announcement" role="status">${this.announcement}</p>
    `;
  }
}

customElements.define('lab-asset-library', LabAssetLibrary);
