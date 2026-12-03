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
import { html, LitElement } from 'lit';

import './button-page.js';
import './dashboard.js';

import '@adobe/spectrum-wc/swc.css';
import './styles.css';

const documentationUrl =
  'https://spectrum-web-components.adobe.com/?path=/docs/learn-about-swc-overview--docs';

class WebsiteApp extends LitElement {
  public static override properties = {
    page: { state: true },
    dark: { state: true },
    titlePaused: { state: true },
  };

  private page = this.currentPage();
  private dark = matchMedia('(prefers-color-scheme: dark)').matches;
  private titlePaused = false;

  protected override createRenderRoot(): HTMLElement {
    return this;
  }

  public override connectedCallback(): void {
    super.connectedCallback();
    window.addEventListener('hashchange', this.navigate);
    this.applyTheme();
    this.updateTitle();
  }

  public override disconnectedCallback(): void {
    window.removeEventListener('hashchange', this.navigate);
    super.disconnectedCallback();
  }

  private currentPage(): 'home' | 'button' {
    return location.hash === '#/components/button' ? 'button' : 'home';
  }

  private navigate = async (): Promise<void> => {
    const next = this.currentPage();
    if (this.page === next) {
      return;
    }
    this.page = next;
    this.updateTitle();
    await this.updateComplete;
    await this.querySelector<LitElement>('website-button-page')?.updateComplete;
    this.querySelector<HTMLElement>('h1')?.focus();
    window.scrollTo(0, 0);
  };

  private updateTitle(): void {
    document.title =
      this.page === 'button'
        ? 'Button | Spectrum Web Components'
        : 'Spectrum Web Components';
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

  private skipToContent(event: MouseEvent): void {
    event.preventDefault();
    const main = this.querySelector('main');
    main?.focus();
    main?.scrollIntoView();
  }

  protected override render() {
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
            href="#/components/button"
            aria-current=${this.page === 'button' ? 'page' : 'false'}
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
        ${this.page === 'home'
          ? html`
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
                      <svg
                        viewBox="0 0 24 24"
                        fill="currentColor"
                        aria-hidden="true"
                      >
                        <path
                          d=${this.titlePaused
                            ? 'M8 5v14l11-7z'
                            : 'M7 5h4v14H7zM14 5h4v14h-4z'}
                        ></path>
                      </svg>
                    </button>
                  </div>
                  <p class="hero-description">
                    Bring Adobe's design system to your application with
                    reusable web components, built-in interactions, and flexible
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
                    <a class="text-link" href="#dashboard">
                      Explore the components
                      <span aria-hidden="true">&darr;</span>
                    </a>
                  </div>
                </section>
                <section
                  class="demo-section"
                  id="dashboard"
                  aria-labelledby="demo-heading"
                >
                  <h2 class="visually-hidden" id="demo-heading">
                    Components in context
                  </h2>
                  <website-dashboard></website-dashboard>
                </section>
              </div>
              <section class="workspace-story" aria-labelledby="story-title">
                <div class="story-heading">
                  <p class="eyebrow">A shared foundation</p>
                  <h2 id="story-title">Components that work together</h2>
                  <p>
                    A consistent interface helps people move between tasks with
                    confidence. Spectrum components share visual and interaction
                    patterns, while leaving your application in control of its
                    content and workflows.
                  </p>
                </div>
                <div class="story-details">
                  <article>
                    <div>
                      <h3>Communicate status</h3>
                      <p>
                        Cards group project details. Avatars identify each team.
                        Status lights distinguish active and completed work.
                      </p>
                      <p class="component-credits">
                        Card &middot; Avatar &middot; Status light
                      </p>
                    </div>
                  </article>
                  <article>
                    <div>
                      <h3>Organize related actions</h3>
                      <p>
                        A project's action menu keeps related commands together.
                        Rename, duplicate, complete, or archive a project. Undo
                        restores the most recently archived project.
                      </p>
                      <p class="component-credits">
                        Action button &middot; Menu &middot; Button
                      </p>
                    </div>
                  </article>
                  <article>
                    <div>
                      <h3>Support different ways of working</h3>
                      <p>
                        Search by name or category, filter with tabs, and switch
                        between grid and list views. Saved projects stay
                        together in their own tab.
                      </p>
                      <p class="component-credits">
                        Tabs &middot; Text field &middot; Illustrated message
                      </p>
                    </div>
                  </article>
                </div>
              </section>
              <section
                class="principles"
                aria-label="Why Spectrum Web Components"
              >
                <article>
                  <span class="principle-number">Web standards</span>
                  <h2>Use the platform</h2>
                  <p>
                    Work with HTML, CSS, and JavaScript. Custom elements connect
                    to your application through properties, slots, and events,
                    without requiring a specific framework.
                  </p>
                </article>
                <article>
                  <span class="principle-number">Design foundations</span>
                  <h2>Build with a common language</h2>
                  <p>
                    Shared design tokens, themes, and sizing conventions help
                    teams create a consistent interface and adapt it to the
                    needs of their product.
                  </p>
                </article>
                <article>
                  <span class="principle-number">Interaction patterns</span>
                  <h2>Consider the complete experience</h2>
                  <p>
                    Components provide keyboard behavior, focus handling, and
                    accessible semantics. Test these behaviors alongside your
                    application's content and workflows.
                  </p>
                </article>
              </section>
              <section class="start-building" aria-labelledby="start-title">
                <div>
                  <p class="eyebrow">Explore a component</p>
                  <h2 id="start-title">From component to implementation</h2>
                  <p>
                    Use the live playground to review the Button's options and
                    states. The guide includes setup instructions, a matching
                    HTML example, and API details.
                  </p>
                  <a class="primary-link" href="#/components/button">
                    Explore the Button playground
                    <span aria-hidden="true">&rarr;</span>
                  </a>
                </div>
                <div class="start-code">
                  <span class="code-language">HTML / Custom elements</span>
                  <pre><code>&lt;swc-button variant="accent"&gt;
  Create project
&lt;/swc-button&gt;</code></pre>
                  <p>
                    Define the component in HTML, then connect your application
                    logic.
                  </p>
                </div>
              </section>
            `
          : html`
              <website-button-page></website-button-page>
            `}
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
