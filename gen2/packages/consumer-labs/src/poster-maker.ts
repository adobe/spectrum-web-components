/**
 * Copyright 2026 Adobe. All rights reserved.
 * Licensed under the Apache License, Version 2.0.
 */
import { html, LitElement, nothing, svg } from 'lit';

import { RadioGroup } from '@adobe/spectrum-wc/components/radio-group';
import { TextField } from '@adobe/spectrum-wc/components/text-field';

import '@adobe/spectrum-wc/components/button/swc-button.js';
import '@adobe/spectrum-wc/components/action-button/swc-action-button.js';
import '@adobe/spectrum-wc/components/color-handle/swc-color-handle.js';
import '@adobe/spectrum-wc/components/color-loupe/swc-color-loupe.js';
import '@adobe/spectrum-wc/components/infield-button/swc-infield-button.js';
import '@adobe/spectrum-wc/components/radio-group/swc-radio-group.js';
import '@adobe/spectrum-wc/components/radio-group/swc-radio.js';
import '@adobe/spectrum-wc/components/text-field/swc-text-field.js';
import '@adobe/spectrum-wc/components/ui-icons/swc-ui-icon.js';

import { library, readAsDataURL } from './library-state.js';

const palettes = [
  { name: 'Citrus', background: '#f1f16a', ink: '#25251b', accent: '#c763ed' },
  {
    name: 'Midnight',
    background: '#1e1847',
    ink: '#ffffff',
    accent: '#b7acf8',
  },
  { name: 'Coral', background: '#ffd5c4', ink: '#562415', accent: '#e65f36' },
] as const;

class LabPosterMaker extends LitElement {
  public static override properties = {
    headline: { state: true },
    supporting: { state: true },
    palette: { state: true },
    announcement: { state: true },
    headlineSize: { state: true },
    hue: { state: true },
    picking: { state: true },
    useImage: { state: true },
    error: { state: true },
  };
  private headline = 'Make room for ideas';
  private supporting = 'A creative gathering / Friday, 6 PM';
  private palette: string = 'Citrus';
  private announcement = '';
  private headlineSize = 52;
  private hue: number | undefined;
  private picking = false;
  private useImage = false;
  private error = '';
  private readonly refresh = () => this.requestUpdate();

  public override connectedCallback(): void {
    super.connectedCallback();
    library.addEventListener('change', this.refresh);
  }

  public override disconnectedCallback(): void {
    library.removeEventListener('change', this.refresh);
    super.disconnectedCallback();
  }

  protected override createRenderRoot(): HTMLElement {
    return this;
  }

  private edit(event: Event): void {
    if (!(event.currentTarget instanceof TextField)) {
      throw new TypeError('Expected a poster text field.');
    }
    if (event.currentTarget.name === 'headline') {
      this.headline = event.currentTarget.value;
    } else {
      this.supporting = event.currentTarget.value;
    }
  }

  private changePalette(event: Event): void {
    if (!(event.currentTarget instanceof RadioGroup)) {
      throw new TypeError('Expected the poster palette.');
    }
    this.palette = event.currentTarget.selected;
    this.hue = undefined;
  }

  private changeSize(event: Event): void {
    if (!(event.currentTarget instanceof HTMLInputElement)) {
      throw new TypeError('Expected the headline size input.');
    }
    if (
      !event.currentTarget.validity.valid ||
      !Number.isFinite(event.currentTarget.valueAsNumber)
    ) {
      this.error = 'Headline size must be between 12 and 72.';
      return;
    }
    this.headlineSize = event.currentTarget.valueAsNumber;
    this.error = '';
  }

  private smaller(): void {
    this.headlineSize = Math.max(12, this.headlineSize - 1);
  }
  private larger(): void {
    this.headlineSize = Math.min(72, this.headlineSize + 1);
  }
  private toggleImage(): void {
    this.useImage = !this.useImage;
  }
  private startPicking(): void {
    this.picking = true;
  }
  private stopPicking(): void {
    this.picking = false;
  }
  private changeHue(event: Event): void {
    if (!(event.currentTarget instanceof HTMLInputElement)) {
      throw new TypeError('Expected the accent hue range.');
    }
    this.hue = event.currentTarget.valueAsNumber;
  }

  private reset(): void {
    this.headline = 'Make room for ideas';
    this.supporting = 'A creative gathering / Friday, 6 PM';
    this.palette = 'Citrus';
    this.headlineSize = 52;
    this.hue = undefined;
    this.useImage = false;
    this.error = '';
    this.announcement = 'Poster reset.';
  }

  private async download(): Promise<void> {
    const poster = this.querySelector('svg');
    if (!poster) {
      throw new Error('The poster preview is missing.');
    }
    const exported = poster.cloneNode(true);
    if (!(exported instanceof SVGElement)) {
      throw new TypeError('Expected an SVG export.');
    }
    try {
      const image = exported.querySelector('image');
      if (image) {
        const src = image.getAttribute('href');
        if (!src) {
          throw new Error('The poster image source is missing.');
        }
        const response = await fetch(src);
        if (!response.ok) {
          throw new Error(`Image read failed (${response.status}).`);
        }
        image.setAttribute('href', await readAsDataURL(await response.blob()));
      }
    } catch (error) {
      this.error = `Could not export the poster. ${error instanceof Error ? error.message : String(error)}`;
      return;
    }
    const url = URL.createObjectURL(
      new Blob([new XMLSerializer().serializeToString(exported)], {
        type: 'image/svg+xml',
      })
    );
    const link = document.createElement('a');
    link.href = url;
    link.download = 'consumer-labs-poster.svg';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    this.announcement = 'Poster exported as an SVG.';
    this.error = '';
  }

  protected override render() {
    const palette = palettes.find((item) => item.name === this.palette);
    if (!palette) {
      throw new Error('The poster palette is missing.');
    }
    const accent =
      this.hue === undefined ? palette.accent : `hsl(${this.hue} 70% 55%)`;
    return html`
      <div class="creative-title">
        <h1 tabindex="-1">Poster maker</h1>
      </div>
      <div class="poster-workspace">
        <section class="creative-panel" aria-labelledby="design-heading">
          <h2 id="design-heading">Design details</h2>
          <swc-text-field
            name="headline"
            maxlength="48"
            .value=${this.headline}
            @input=${this.edit}
          >
            <span slot="label">Headline</span>
          </swc-text-field>
          <label for="headline-size">Headline size</label>
          <div class="number-field">
            <swc-infield-button
              accessible-label="Decrease headline size"
              ?disabled=${this.headlineSize <= 12}
              @click=${this.smaller}
            >
              <swc-ui-icon slot="icon" icon="dash"></swc-ui-icon>
            </swc-infield-button>
            <input
              id="headline-size"
              type="number"
              min="12"
              max="72"
              required
              .value=${String(this.headlineSize)}
              @change=${this.changeSize}
            />
            <swc-infield-button
              accessible-label="Increase headline size"
              ?disabled=${this.headlineSize >= 72}
              @click=${this.larger}
            >
              <swc-ui-icon slot="icon" icon="add"></swc-ui-icon>
            </swc-infield-button>
          </div>
          <swc-text-field
            name="supporting"
            maxlength="64"
            .value=${this.supporting}
            @input=${this.edit}
          >
            <span slot="label">Supporting text</span>
          </swc-text-field>
          <swc-radio-group
            .selected=${this.palette}
            @change=${this.changePalette}
          >
            <span slot="label">Color story</span>
            ${palettes.map(
              (item) => html`
                <swc-radio value=${item.name}>
                  <span slot="label">${item.name}</span>
                </swc-radio>
              `
            )}
          </swc-radio-group>
          <label class="hue-label" for="accent-hue">Accent hue</label>
          <div class="hue-control">
            <input
              id="accent-hue"
              type="range"
              min="0"
              max="360"
              step="1"
              .value=${String(this.hue ?? 280)}
              aria-valuetext=${`${this.hue ?? 280} degrees`}
              @input=${this.changeHue}
              @focus=${this.startPicking}
              @blur=${this.stopPicking}
              @pointerdown=${this.startPicking}
            />
            <span
              class="hue-marker"
              style=${`inset-inline-start: ${((this.hue ?? 280) / 360) * 100}%`}
            >
              <swc-color-handle color=${accent}></swc-color-handle>
              <swc-color-loupe
                color=${accent}
                ?open=${this.picking}
              ></swc-color-loupe>
            </span>
          </div>
          <swc-action-button
            ?disabled=${!library.selected}
            @click=${this.toggleImage}
          >
            ${this.useImage ? 'Remove library image' : 'Add library image'}
          </swc-action-button>
          <span class="panel-note">
            Library asset: ${library.selected?.name ?? 'None'}
          </span>
          <swc-button variant="accent" @click=${this.download}>
            Download SVG
          </swc-button>
          <swc-button
            variant="secondary"
            fill-style="outline"
            @click=${this.reset}
          >
            Reset poster
          </swc-button>
          <p class="panel-note">
            Your text and color choices update the preview immediately. The
            download is a standalone SVG, not a screenshot.
          </p>
        </section>
        <div class="poster-stage">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 640 800"
            role="img"
            aria-label="Poster preview"
          >
            <rect width="640" height="800" fill=${palette.background}></rect>
            ${this.useImage && library.selected
              ? svg`<image href=${library.selected.src} x="0" y="0" width="640" height="510" preserveAspectRatio="xMidYMid slice"></image>`
              : nothing}
            <circle cx="480" cy="210" r="220" fill=${accent}></circle>
            <circle
              cx="480"
              cy="210"
              r="138"
              fill=${palette.background}
            ></circle>
            <path
              d="M-40 490 L310 140 L390 220 L40 570 Z"
              fill=${palette.ink}
            ></path>
            <text
              x="48"
              y="65"
              fill=${palette.ink}
              font-family="sans-serif"
              font-size="16"
              letter-spacing="3"
            >
              IDEAS WELCOME / CONSUMER LABS
            </text>
            <rect
              x="28"
              y="525"
              width="584"
              height="230"
              rx="8"
              fill=${palette.background}
            ></rect>
            <text
              x="48"
              y="605"
              fill=${palette.ink}
              font-family="sans-serif"
              font-weight="700"
              font-size=${Math.min(
                this.headlineSize,
                920 / Math.max(1, this.headline.length)
              )}
            >
              ${this.headline}
            </text>
            <text
              x="48"
              y="693"
              fill=${palette.ink}
              font-family="sans-serif"
              font-size=${Math.min(
                20,
                880 / Math.max(1, this.supporting.length)
              )}
            >
              ${this.supporting}
            </text>
          </svg>
          <span class="canvas-caption">Original template / Portrait 4:5</span>
        </div>
        ${this.error
          ? html`
              <p class="error" role="alert">${this.error}</p>
            `
          : nothing}
      </div>
      <p class="announcement" role="status">${this.announcement}</p>
    `;
  }
}

customElements.define('lab-poster-maker', LabPosterMaker);
