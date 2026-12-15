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

import '@adobe/spectrum-wc/components/action-button/swc-action-button.js';
import './dashboard.js';
import './document-review.js';
import './photo-studio.js';
import './responsive-demo.js';

import '@adobe/spectrum-wc/swc.css';
import './styles.css';
import './expanded-example.css';

await import('./ai-demo.js');

const documentationUrl =
  'https://spectrum-web-components.adobe.com/?path=/docs/learn-about-swc-overview--docs';
const playgroundUrl =
  'https://spectrum-web-components.adobe.com/?path=/story/components-button--playground';
const exampleApps = {
  projects: 'Projects',
  photos: 'Photo studio',
  documents: 'Document review',
};

class WebsiteApp extends LitElement {
  public static override properties = {
    dark: { state: true },
    titlePaused: { state: true },
    example: { state: true },
    expanded: { type: Boolean, reflect: true },
  };

  private dark = matchMedia('(prefers-color-scheme: dark)').matches;
  private titlePaused = false;
  private example: 'projects' | 'photos' | 'documents' = 'projects';
  private expanded = false;
  private returnTarget?: HTMLElement;
  private websiteScroll = 0;

  private readonly handleExpandedKeydown = (event: KeyboardEvent): void => {
    if (
      !this.expanded ||
      event.key !== 'Escape' ||
      event.defaultPrevented ||
      this.querySelector('swc-menu[open], swc-popover[open]')
    ) {
      return;
    }
    event.preventDefault();
    void this.collapseExample();
  };

  protected override createRenderRoot(): HTMLElement {
    return this;
  }

  public override connectedCallback(): void {
    super.connectedCallback();
    this.applyTheme();
    document.title = 'Spectrum Web Components';
    document.addEventListener('keydown', this.handleExpandedKeydown);
  }

  public override disconnectedCallback(): void {
    document.removeEventListener('keydown', this.handleExpandedKeydown);
    super.disconnectedCallback();
  }

  private applyTheme(): void {
    document.documentElement.classList.toggle('swc-theme--dark', this.dark);
    document.documentElement.classList.toggle('swc-theme--light', !this.dark);
  }

  private toggleTheme(): void {
    this.dark = !this.dark;
    this.applyTheme();
  }

  private toggleTitleAnimation(): void {
    this.titlePaused = !this.titlePaused;
  }

  private changeExample(event: Event): void {
    const selected =
      event.currentTarget instanceof HTMLElement
        ? event.currentTarget.dataset.example
        : undefined;
    if (
      selected !== 'projects' &&
      selected !== 'photos' &&
      selected !== 'documents'
    ) {
      throw new Error(`Unknown example app: ${selected}`);
    }
    if (this.expanded && this.returnTarget?.id !== 'explore-components') {
      const target = this.querySelector<HTMLElement>(
        `#homepage-${selected} .expand-example-control swc-action-button`
      );
      if (!target) {
        throw new Error('Missing the selected app expansion control.');
      }
      this.returnTarget = target;
    }
    this.example = selected;
  }

  private async expandExample(event: Event): Promise<void> {
    const target =
      event.type === 'expand-example' ? event.target : event.currentTarget;
    if (!(target instanceof HTMLElement)) {
      throw new TypeError('Expected an example expansion control.');
    }
    this.returnTarget = target;
    this.websiteScroll = window.scrollY;
    await this.setExpandedView(true);
  }

  private async collapseExample(): Promise<void> {
    await this.setExpandedView(false);
  }

  private async setExpandedView(expanded: boolean): Promise<void> {
    const update = async (): Promise<void> => {
      this.expanded = expanded;
      await this.updateComplete;
      const target = expanded
        ? this.querySelector<HTMLElement>('.close-expanded-view')
        : this.returnTarget;
      if (!target) {
        throw new Error('Missing the example view focus target.');
      }
      target.focus({ preventScroll: true });
      window.scrollTo({
        top: expanded ? 0 : this.websiteScroll,
        behavior: 'instant',
      });
    };
    if (
      typeof document.startViewTransition === 'function' &&
      !matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      await document.startViewTransition(update).updateCallbackDone;
    } else {
      await update();
    }
  }

  private skipToContent(event: MouseEvent): void {
    event.preventDefault();
    const main = this.querySelector('main');
    main?.focus();
    main?.scrollIntoView();
  }

  protected override render() {
    const examples = Object.keys(exampleApps);
    const index = examples.indexOf(this.example);
    const previous = examples[(index + examples.length - 1) % examples.length];
    const next = examples[(index + 1) % examples.length];
    const titleAnimationLabel = this.titlePaused
      ? 'Resume title animation'
      : 'Pause title animation';
    return html`
      <a class="skip-link" href="#main-content" @click=${this.skipToContent}>
        Skip to content
      </a>
      <header class="site-header">
        <a class="wordmark" href="#/" aria-label="Spectrum Web Components home">
          <svg
            class="brand-mark"
            viewBox="0 0 501.71 444.05"
            fill="currentColor"
            aria-hidden="true"
            focusable="false"
          >
            <path
              d="m297.58 444.05-36.45-101.4h-91.46l76.87-193.53 116.65 294.93h138.52L316.8 0H186.23L0 444.05h297.58z"
            ></path>
          </svg>
          <span>Spectrum Web Components</span>
        </a>
        <nav class="site-nav" aria-label="Main">
          <a
            href=${documentationUrl}
            target="_blank"
            rel="noopener noreferrer"
            title="Opens documentation in a new tab."
          >
            Docs
          </a>
          <a
            href=${playgroundUrl}
            target="_blank"
            rel="noopener noreferrer"
            title="Opens the Storybook playground in a new tab."
          >
            Playground
          </a>
          <a href="https://github.com/adobe/spectrum-web-components">GitHub</a>
          <button
            class="theme-toggle"
            type="button"
            aria-label="Dark theme"
            aria-pressed=${this.dark}
            @click=${this.toggleTheme}
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.7"
              aria-hidden="true"
            >
              <path d="M20 14a8 8 0 0 1-10-10 8.5 8.5 0 1 0 10 10Z"></path>
            </svg>
          </button>
        </nav>
      </header>
      <main id="main-content" tabindex="-1">
        ${this.expanded
          ? html`
              <h1 class="visually-hidden">Expanded example app</h1>
            `
          : nothing}
        <div class="home-showcase">
          <section class="hero" aria-labelledby="hero-title">
            <div class="hero-heading">
              <h1 id="hero-title" tabindex="-1">
                <span class="visually-hidden">
                  Build apps with Spectrum Web Components.
                </span>
                <span aria-hidden="true">
                  <span class="hero-title-prefix">Build apps with</span>
                  <span
                    class=${this.titlePaused
                      ? 'hero-title-words is-paused'
                      : 'hero-title-words'}
                  >
                    <span class="hero-title-word">accessibility.</span>
                    <span class="hero-title-word">ease.</span>
                    <span class="hero-title-word">consistency.</span>
                    <span class="hero-title-word">polish.</span>
                    <span class="hero-title-word">speed.</span>
                    <span class="hero-title-word">any framework.</span>
                    <span class="hero-title-word">
                      Spectrum Web Components.
                    </span>
                  </span>
                </span>
              </h1>
              <button
                class="hero-title-toggle"
                type="button"
                aria-label=${titleAnimationLabel}
                title=${titleAnimationLabel}
                @click=${this.toggleTitleAnimation}
              >
                <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path
                    d=${this.titlePaused
                      ? 'M8 5v14l11-7z'
                      : 'M7 5h4v14H7zM14 5h4v14h-4z'}
                  ></path>
                </svg>
              </button>
            </div>
            <p class="hero-description">
              Bring Adobe's design system to your application with reusable web
              components, built-in interactions, and flexible
              theming&mdash;whatever your framework.
            </p>
            <div class="hero-actions">
              <a
                class="primary-link"
                href=${documentationUrl}
                target="_blank"
                rel="noopener noreferrer"
                title="Opens documentation in a new tab."
              >
                Get started
                <span aria-hidden="true">&nearr;</span>
              </a>
              <button
                class="text-link explore-app-trigger"
                id="explore-components"
                type="button"
                @click=${this.expandExample}
              >
                See components in action
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.5"
                  aria-hidden="true"
                >
                  <path d="M8 3H3v5M16 3h5v5M3 16v5h5M21 16v5h-5"></path>
                </svg>
              </button>
            </div>
          </section>
          <section
            class="demo-section"
            id="dashboard"
            aria-labelledby="demo-heading"
            @expand-example=${this.expandExample}
          >
            <h2 class="visually-hidden" id="demo-heading">
              Components in context
            </h2>
            ${this.expanded
              ? html`
                  <div class="expanded-view-controls">
                    <nav
                      class="expanded-app-navigation"
                      aria-label="Example apps"
                    >
                      <swc-action-button
                        quiet
                        accessible-label="Previous app"
                        title="Previous app"
                        data-example=${previous}
                        @click=${this.changeExample}
                      >
                        <svg
                          slot="icon"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                          stroke-width="1.7"
                          stroke-linecap="round"
                          stroke-linejoin="round"
                          aria-hidden="true"
                        >
                          <path d="m14 6-6 6 6 6"></path>
                        </svg>
                      </swc-action-button>
                      <span
                        class="expanded-app-name"
                        role="status"
                        aria-label="Current example app"
                      >
                        ${exampleApps[this.example]}
                      </span>
                      <swc-action-button
                        quiet
                        accessible-label="Next app"
                        title="Next app"
                        data-example=${next}
                        @click=${this.changeExample}
                      >
                        <svg
                          slot="icon"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                          stroke-width="1.7"
                          stroke-linecap="round"
                          stroke-linejoin="round"
                          aria-hidden="true"
                        >
                          <path d="m10 6 6 6-6 6"></path>
                        </svg>
                      </swc-action-button>
                    </nav>
                    <swc-action-button
                      class="close-expanded-view"
                      quiet
                      accessible-label="Close expanded view"
                      title="Close expanded view (Esc)"
                      aria-keyshortcuts="Escape"
                      @click=${this.collapseExample}
                    >
                      <svg
                        slot="icon"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        stroke-width="1.7"
                        stroke-linecap="round"
                        aria-hidden="true"
                      >
                        <path d="m6 6 12 12M18 6 6 18"></path>
                      </svg>
                    </swc-action-button>
                  </div>
                `
              : nothing}
            <div class="demo-app-panels">
              <div
                class="demo-app-panel"
                id="homepage-projects"
                role="region"
                tabindex="-1"
                aria-label="Projects example"
                aria-hidden=${this.example !== 'projects'}
                ?inert=${this.example !== 'projects'}
              >
                <website-dashboard></website-dashboard>
              </div>
              <div
                class="demo-app-panel"
                id="homepage-photos"
                role="region"
                tabindex="-1"
                aria-label="Photo studio example"
                aria-hidden=${this.example !== 'photos'}
                ?inert=${this.example !== 'photos'}
              >
                <website-photo-studio
                  .active=${this.example === 'photos'}
                ></website-photo-studio>
              </div>
              <div
                class="demo-app-panel"
                id="homepage-documents"
                role="region"
                tabindex="-1"
                aria-label="Document review example"
                aria-hidden=${this.example !== 'documents'}
                ?inert=${this.example !== 'documents'}
              >
                <website-document-review></website-document-review>
              </div>
            </div>
          </section>
        </div>
        <website-ai-demo></website-ai-demo>
        <website-responsive-demo></website-responsive-demo>
        <section class="start-building" aria-labelledby="start-title">
          <div>
            <p class="eyebrow">Built on web standards</p>
            <h2 id="start-title">From code to interface</h2>
            <p>
              Start with HTML. Connect through properties, slots, and events in
              the framework you already use.
            </p>
            <a
              class="primary-link"
              href=${playgroundUrl}
              target="_blank"
              rel="noopener noreferrer"
              title="Opens the Storybook playground in a new tab."
            >
              Explore the Button playground
              <span aria-hidden="true">&nearr;</span>
            </a>
          </div>
          <div class="start-code">
            <div class="start-code-heading">
              <span class="code-language">HTML</span>
              <span>your-app.html</span>
            </div>
            <pre><code><span class="start-code-tag">&lt;swc-button variant="accent"&gt;</span>
  Create project
<span class="start-code-tag">&lt;/swc-button&gt;</span></code></pre>
            <p class="start-code-caption">
              Custom elements. No framework required.
            </p>
          </div>
        </section>
      </main>
      <footer class="site-footer">
        <span>Spectrum Web Components</span>
        <span>
          Spectrum 2 website prototype
          <span aria-hidden="true">&middot;</span>
          Built with SWC
        </span>
        <a href="https://github.com/adobe/spectrum-web-components">
          Open source on GitHub
          <span aria-hidden="true">&nearr;</span>
        </a>
      </footer>
    `;
  }
}

customElements.define('website-app', WebsiteApp);
