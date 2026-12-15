/**
 * Copyright 2026 Adobe. All rights reserved.
 * Licensed under the Apache License, Version 2.0.
 */
import { artwork } from './artwork.js';

export interface PhotoAdjustments {
  exposure: number;
  contrast: number;
  saturation: number;
}

export const originalAdjustments: Readonly<PhotoAdjustments> = {
  exposure: 100,
  contrast: 100,
  saturation: 100,
};

interface PhotoEdit {
  label: string;
  adjustments: Readonly<PhotoAdjustments>;
}

const originalPhotoHistory: readonly PhotoEdit[] = [
  { label: 'Original', adjustments: originalAdjustments },
];

export interface LibraryAsset {
  id: string;
  name: string;
  description: string;
  src: string;
  origin: 'sample' | 'imported';
  favorite: boolean;
  collectionIds: readonly string[];
  photoHistory: readonly PhotoEdit[];
  photoHistoryIndex: number;
}

export interface LibraryCollection {
  id: string;
  name: string;
}

export function readAsDataURL(
  blob: Blob,
  onProgress?: (fraction: number) => void,
  signal?: AbortSignal
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    const abort = () => reader.abort();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new TypeError('The image could not be read as a data URL.'));
      }
    };
    reader.onerror = () => reject(reader.error);
    reader.onabort = () =>
      reject(new DOMException('Import canceled.', 'AbortError'));
    reader.onprogress = (event) => {
      if (event.lengthComputable) {
        onProgress?.(event.loaded / event.total);
      }
    };
    reader.onloadend = () => signal?.removeEventListener('abort', abort);
    if (signal?.aborted) {
      reject(new DOMException('Import canceled.', 'AbortError'));
      return;
    }
    signal?.addEventListener('abort', abort, { once: true });
    reader.readAsDataURL(blob);
  });
}

class LibraryState extends EventTarget {
  public readonly capacity = 32;
  private items: LibraryAsset[] = this.samples();
  private groups = this.sampleCollections();
  private selectedId: string | undefined = this.items[0]?.id;
  private reference?: LibraryAsset;

  public get assets(): readonly LibraryAsset[] {
    return this.items;
  }

  public get selected(): LibraryAsset | undefined {
    return this.items.find((asset) => asset.id === this.selectedId);
  }

  public get collections(): readonly LibraryCollection[] {
    return this.groups;
  }

  public renameSelected(name: string): void {
    const trimmed = name.trim();
    if (!trimmed) {
      throw new Error('Enter an asset name.');
    }
    this.updateSelected((asset) => ({ ...asset, name: trimmed }));
  }

  public toggleFavorite(): void {
    this.updateSelected((asset) => ({ ...asset, favorite: !asset.favorite }));
  }

  public editPhoto(
    adjustments: Readonly<PhotoAdjustments>,
    label: string
  ): void {
    if (
      Object.values(adjustments).some(
        (value) => !Number.isFinite(value) || value < 0 || value > 200
      )
    ) {
      throw new Error('Photo adjustments must be between 0 and 200 percent.');
    }
    this.updateSelected((asset) => {
      const current = asset.photoHistory[asset.photoHistoryIndex];
      if (!current) {
        throw new Error('The active photo edit is missing.');
      }
      if (
        current.adjustments.exposure === adjustments.exposure &&
        current.adjustments.contrast === adjustments.contrast &&
        current.adjustments.saturation === adjustments.saturation
      ) {
        return asset;
      }
      const history = asset.photoHistory.slice(0, asset.photoHistoryIndex + 1);
      return {
        ...asset,
        photoHistory: [...history, { label, adjustments: { ...adjustments } }],
        photoHistoryIndex: history.length,
      };
    });
  }

  public restorePhotoEdit(index: number): void {
    this.updateSelected((asset) => {
      if (!Number.isInteger(index) || !asset.photoHistory[index]) {
        throw new Error('The requested photo edit does not exist.');
      }
      return { ...asset, photoHistoryIndex: index };
    });
  }

  public createCollection(name: string): string {
    const trimmed = name.trim();
    if (!trimmed) {
      throw new Error('Enter a collection name.');
    }
    if (
      this.groups.some(
        (group) => group.name.toLowerCase() === trimmed.toLowerCase()
      )
    ) {
      throw new Error('A collection with this name already exists.');
    }
    const id = crypto.randomUUID();
    this.groups = [...this.groups, { id, name: trimmed }];
    this.dispatchEvent(new Event('change'));
    return id;
  }

  public setCollectionMembership(id: string, included: boolean): void {
    if (!this.groups.some((group) => group.id === id)) {
      throw new Error('The selected collection does not exist.');
    }
    this.updateSelected((asset) => ({
      ...asset,
      collectionIds: included
        ? [...new Set([...asset.collectionIds, id])]
        : asset.collectionIds.filter((collectionId) => collectionId !== id),
    }));
  }

  private updateSelected(update: (asset: LibraryAsset) => LibraryAsset): void {
    const selected = this.selected;
    if (!selected) {
      throw new Error('Select an asset before editing it.');
    }
    this.items = this.items.map((asset) =>
      asset.id === selected.id ? update(asset) : asset
    );
    this.dispatchEvent(new Event('change'));
  }

  public select(id: string): void {
    if (!this.items.some((asset) => asset.id === id)) {
      throw new Error('The selected library asset does not exist.');
    }
    this.selectedId = id;
    this.dispatchEvent(new Event('change'));
  }

  public add(name: string, src: string): void {
    if (this.items.length >= this.capacity) {
      throw new Error(
        `The library holds at most ${this.capacity} images. Remove an image first.`
      );
    }
    const asset: LibraryAsset = {
      id: crypto.randomUUID(),
      name,
      src,
      description: `Imported image: ${name}`,
      origin: 'imported',
      favorite: false,
      collectionIds: [],
      photoHistory: originalPhotoHistory,
      photoHistoryIndex: 0,
    };
    this.items = [...this.items, asset];
    this.select(asset.id);
  }

  public removeSelected(): void {
    const selected = this.selected;
    if (!selected) {
      throw new Error('Select an asset before removing it.');
    }
    this.items = this.items.filter((asset) => asset.id !== selected.id);
    this.selectedId = this.items[0]?.id;
    this.dispatchEvent(new Event('change'));
  }

  public reset(): void {
    this.items = this.samples();
    this.groups = this.sampleCollections();
    this.selectedId = this.items[0]?.id;
    this.reference = undefined;
    this.dispatchEvent(new Event('change'));
  }

  public useAsReference(): void {
    if (!this.selected) {
      throw new Error('Select an asset before attaching a reference.');
    }
    this.reference = this.selected;
  }

  public takeReference(): LibraryAsset | undefined {
    const reference = this.reference;
    this.reference = undefined;
    return reference;
  }

  private samples(): LibraryAsset[] {
    return artwork.map((asset, index) => ({
      ...asset,
      origin: 'sample',
      favorite: false,
      collectionIds: [index < 2 ? 'campaign' : 'textures'],
      photoHistory: originalPhotoHistory,
      photoHistoryIndex: 0,
    }));
  }

  private sampleCollections(): LibraryCollection[] {
    return [
      { id: 'campaign', name: 'Campaign inspiration' },
      { id: 'textures', name: 'Textures and color' },
    ];
  }
}

export const library = new LibraryState();
