/**
 * Copyright 2026 Adobe. All rights reserved.
 * Licensed under the Apache License, Version 2.0.
 */
import { html, LitElement, nothing, type PropertyValues } from 'lit';
import { repeat } from 'lit/directives/repeat.js';

import { TextField } from '@adobe/spectrum-wc/components/text-field';

import '@adobe/spectrum-wc/components/action-button/swc-action-button.js';
import '@adobe/spectrum-wc/components/badge/swc-badge.js';
import '@adobe/spectrum-wc/components/button/swc-button.js';
import '@adobe/spectrum-wc/components/card/swc-card.js';
import '@adobe/spectrum-wc/components/menu/swc-menu.js';
import '@adobe/spectrum-wc/components/menu/swc-menu-item.js';
import '@adobe/spectrum-wc/components/status-light/swc-status-light.js';
import '@adobe/spectrum-wc/components/text-field/swc-text-field.js';
import '@adobe/spectrum-wc/components/ui-icons/swc-ui-icon.js';
import './photo-studio.js';
import './poster-maker.js';
import './creative-assistant.js';
import './asset-library.js';

import { type LabRoute, labs, miniApps } from './apps.js';
import { artwork } from './artwork.js';

import '@adobe/spectrum-wc/swc.css';
import './styles.css';
import './creative.css';

const components = __SWC_COMPONENT_TAGS__;
const componentTags = new Set(components);
const storageKey = 'swc-consumer-labs-findings-v1';
const routes = [
  'apps',
  'library',
  'photos',
  'posters',
  'assistant',
  'projects',
  'components',
  'findings',
] as const;
type Route = (typeof routes)[number];
interface Project {
  id: string;
  name: string;
  complete: boolean;
}
interface Finding {
  id: string;
  title: string;
  component: string;
  kind: string;
  steps: string;
  expected: string;
  actual: string;
  environment: string;
  created: string;
  resolved: boolean;
}

function isFinding(value: unknown): value is Finding {
  if (!value || typeof value !== 'object') {
    return false;
  }
  return (
    [
      'id',
      'title',
      'component',
      'kind',
      'steps',
      'expected',
      'actual',
      'environment',
      'created',
    ].every(
      (key) => key in value && typeof Reflect.get(value, key) === 'string'
    ) &&
    'resolved' in value &&
    typeof value.resolved === 'boolean'
  );
}

class ConsumerLabs extends LitElement {
  public static override properties = {
    route: { state: true },
    dark: { state: true },
    search: { state: true },
    componentSearch: { state: true },
    onlyUnassigned: { state: true },
    projects: { state: true },
    findings: { state: true },
    error: { state: true },
    announcement: { state: true },
    usage: { state: true },
  };

  private route: Route = this.readRoute();
  private dark = matchMedia('(prefers-color-scheme: dark)').matches;
  private search = '';
  private componentSearch = '';
  private onlyUnassigned = false;
  private projects: Project[] = [
    { id: 'release', name: 'Prepare the next release', complete: false },
    { id: 'keyboard', name: 'Explore keyboard journeys', complete: false },
    { id: 'themes', name: 'Review light and dark themes', complete: true },
  ];
  private findings: Finding[] = [];
  private error = '';
  private announcement = '';
  private storageReadable = true;
  private usage: Partial<Record<LabRoute, Readonly<Record<string, number>>>> =
    {};
  private usageObserver?: MutationObserver;
  private readonly navigate = () => {
    this.route = this.readRoute();
    void this.updateComplete.then(async () => {
      await this.querySelector<LitElement>(
        'lab-asset-library, lab-photo-studio, lab-poster-maker, lab-creative-assistant'
      )?.updateComplete;
      this.querySelector<HTMLElement>('h1')?.focus();
    });
  };

  protected override createRenderRoot(): HTMLElement {
    return this;
  }

  public override connectedCallback(): void {
    super.connectedCallback();
    this.applyTheme();
    window.addEventListener('hashchange', this.navigate);
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved !== null) {
        const parsed: unknown = JSON.parse(saved);
        if (!Array.isArray(parsed) || !parsed.every(isFinding)) {
          throw new Error('The saved findings have an unsupported format.');
        }
        this.findings = parsed;
      }
    } catch (error) {
      this.storageReadable = false;
      this.error = `Could not read saved findings. Existing storage has not been changed. ${this.errorMessage(error)}`;
    }
  }

  public override disconnectedCallback(): void {
    window.removeEventListener('hashchange', this.navigate);
    this.usageObserver?.disconnect();
    super.disconnectedCallback();
  }

  protected override updated(changed: PropertyValues): void {
    if (changed.has('route')) {
      this.observeLab();
    }
  }

  private observeLab(): void {
    this.usageObserver?.disconnect();
    const lab = labs.find((app) => app.route === this.route);
    if (!lab) {
      return;
    }
    const root = this.querySelector(`[data-lab="${lab.route}"]`);
    if (!root) {
      throw new Error(`Missing lab root: ${lab.route}.`);
    }
    const capture = () => {
      const counts: Record<string, number> = {};
      for (const element of root.querySelectorAll('*')) {
        const tag = element.localName;
        if (componentTags.has(tag)) {
          counts[tag] = (counts[tag] ?? 0) + 1;
        }
      }
      const previous = this.usage[lab.route] ?? lab.initialInstances;
      if (
        components.some((tag) => (previous[tag] ?? 0) !== (counts[tag] ?? 0))
      ) {
        this.usage = { ...this.usage, [lab.route]: counts };
      }
    };
    this.usageObserver = new MutationObserver(capture);
    this.usageObserver.observe(root, { childList: true, subtree: true });
    queueMicrotask(capture);
  }

  private readRoute(): Route {
    const hash = location.hash.slice(1);
    if (/^library\/(?:favorites|collections(?:\/[a-z0-9-]+)?)$/.test(hash)) {
      return 'library';
    }
    return routes.find((route) => route === hash) ?? 'apps';
  }

  private selectApp(event: Event): void {
    if (!(event.currentTarget instanceof HTMLElement)) {
      throw new TypeError('Expected an app menu item.');
    }
    const route = event.currentTarget.dataset.route;
    if (
      !route ||
      (route !== 'apps' && !miniApps.some((app) => app.route === route))
    ) {
      throw new Error('The app menu destination is not recognized.');
    }
    location.hash = route;
  }

  private applyTheme(): void {
    document.documentElement.classList.toggle('swc-theme--dark', this.dark);
    document.documentElement.classList.toggle('swc-theme--light', !this.dark);
  }

  private toggleTheme(): void {
    this.dark = !this.dark;
    this.applyTheme();
  }

  private fieldValue(event: Event): string {
    if (!(event.currentTarget instanceof TextField)) {
      throw new TypeError('Expected a Text field.');
    }
    return event.currentTarget.value;
  }

  private searchProjects(event: Event): void {
    this.search = this.fieldValue(event);
  }

  private searchComponents(event: Event): void {
    this.componentSearch = this.fieldValue(event);
  }

  private filterUnassigned(event: Event): void {
    if (!(event.currentTarget instanceof HTMLInputElement)) {
      throw new TypeError('Expected the component filter.');
    }
    this.onlyUnassigned = event.currentTarget.checked;
  }

  private handleProjectKeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter' && !event.isComposing && event.keyCode !== 229) {
      this.createProject(event);
    }
  }

  private skipToContent(event: Event): void {
    event.preventDefault();
    this.querySelector<HTMLElement>('main')?.focus();
  }

  private actionId(event: Event): string {
    if (
      !(event.currentTarget instanceof HTMLElement) ||
      !event.currentTarget.dataset.id
    ) {
      throw new TypeError('Expected an identified action.');
    }
    return event.currentTarget.dataset.id;
  }

  private createProject(event: Event): void {
    event.preventDefault();
    const field = this.querySelector<TextField>('#project-name');
    if (!field) {
      throw new Error('The project name field is missing.');
    }
    const name = field.value.trim();
    if (!name) {
      field.fieldStatus = 'invalid';
      this.announcement = 'Enter a project name.';
      field.focus();
      return;
    }
    this.projects = [
      { id: crypto.randomUUID(), name, complete: false },
      ...this.projects,
    ];
    this.search = '';
    field.value = '';
    field.fieldStatus = undefined;
    field.focus();
    this.announcement = `${name} created.`;
  }

  private toggleProject(event: Event): void {
    const id = this.actionId(event);
    this.projects = this.projects.map((project) =>
      project.id === id ? { ...project, complete: !project.complete } : project
    );
    this.announcement = 'Project status updated.';
  }

  private errorMessage(error: unknown): string {
    return error instanceof Error ? error.message : String(error);
  }

  private persistFindings(findings: Finding[]): boolean {
    if (!this.storageReadable) {
      this.announcement =
        'Saving is unavailable because existing findings could not be read.';
      return false;
    }
    try {
      localStorage.setItem(storageKey, JSON.stringify(findings));
    } catch (error) {
      this.error = `Could not save findings. Your changes have not been saved. ${this.errorMessage(error)}`;
      return false;
    }
    this.findings = findings;
    this.error = '';
    return true;
  }

  private saveFinding(event: SubmitEvent): void {
    event.preventDefault();
    if (!(event.currentTarget instanceof HTMLFormElement)) {
      throw new TypeError('Expected the finding form.');
    }
    const form = event.currentTarget;
    const data = new FormData(form);
    const value = (name: string) => String(data.get(name) ?? '').trim();
    if (['title', 'steps', 'expected', 'actual'].some((name) => !value(name))) {
      this.announcement =
        'Complete all required finding fields with more than whitespace.';
      return;
    }
    const finding: Finding = {
      id: crypto.randomUUID(),
      title: value('title'),
      component: value('component'),
      kind: value('kind'),
      steps: value('steps'),
      expected: value('expected'),
      actual: value('actual'),
      environment: `${navigator.userAgent}; ${window.innerWidth}×${window.innerHeight}; ${this.dark ? 'dark' : 'light'} theme`,
      created: new Date().toISOString(),
      resolved: false,
    };
    if (this.persistFindings([finding, ...this.findings])) {
      form.reset();
      this.announcement = 'Finding saved in this browser.';
    }
  }

  private toggleFinding(event: Event): void {
    const id = this.actionId(event);
    if (
      this.persistFindings(
        this.findings.map((finding) =>
          finding.id === id
            ? { ...finding, resolved: !finding.resolved }
            : finding
        )
      )
    ) {
      this.announcement = 'Finding status saved.';
    }
  }

  private exportFindings(): void {
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(this.findings, null, 2)], {
        type: 'application/json',
      })
    );
    const link = document.createElement('a');
    link.href = url;
    link.download = 'consumer-labs-findings.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  private issueUrl(finding: Finding): string {
    const body = `## Consumer labs finding\n\nComponent: ${finding.component}\nCategory: ${finding.kind}\n\n### Steps to reproduce\n${finding.steps}\n\n### Expected behavior\n${finding.expected}\n\n### Actual behavior\n${finding.actual}\n\n### Environment\n${finding.environment}\n\nCaptured: ${finding.created}`;
    return `https://github.com/adobe/spectrum-web-components/issues/new?${new URLSearchParams({ title: finding.title, body })}`;
  }

  private renderAppPreview(route: (typeof miniApps)[number]['route']) {
    if (route === 'library') {
      return html`
        <div class="preview-library">
          ${artwork.map(
            (image) => html`
              <img src=${image.src} alt="" />
            `
          )}
        </div>
      `;
    }
    if (route === 'photos') {
      return html`
        <div class="preview-photo">
          <img src=${artwork[1].src} alt="" />
          <div class="preview-adjustments">
            <span></span>
            <span></span>
            <span></span>
          </div>
        </div>
      `;
    }
    if (route === 'posters') {
      return html`
        <svg viewBox="0 0 640 360" focusable="false">
          <rect width="640" height="360" fill="#f1f16a"></rect>
          <circle cx="520" cy="70" r="180" fill="#c763ed"></circle>
          <circle cx="520" cy="70" r="110" fill="#f1f16a"></circle>
          <path d="M-50 150 40 60 290 310 200 400Z" fill="#25251b"></path>
          <text x="290" y="270" font-size="46" font-weight="700" fill="#25251b">
            Make room
          </text>
          <text x="290" y="320" font-size="46" font-weight="700" fill="#25251b">
            for ideas.
          </text>
        </svg>
      `;
    }
    return html`
      <div class="preview-assistant">
        <span>Explore visual directions</span>
        <div class="preview-results">
          ${artwork.slice(0, 3).map(
            (image) => html`
              <img src=${image.src} alt="" />
            `
          )}
        </div>
      </div>
    `;
  }

  private renderApps() {
    return html`
      <h1 tabindex="-1">Mini apps</h1>
      <div class="lab-launchers">
        ${miniApps.map(
          (app) => html`
            <a
              class="app-launch"
              href=${`#${app.route}`}
              aria-label=${`Open ${app.name}`}
            >
              <swc-card size="l">
                <div slot="preview" class="app-preview" aria-hidden="true">
                  ${this.renderAppPreview(app.route)}
                </div>
                <h2 slot="title">${app.name}</h2>
                <p slot="description">${app.description}</p>
                <span slot="footer" class="app-launch-footer">
                  Open app
                  <swc-ui-icon icon="chevron" aria-hidden="true"></swc-ui-icon>
                </span>
              </swc-card>
            </a>
          `
        )}
      </div>
    `;
  }

  private componentUsage(tag: string) {
    return labs
      .map((app) => ({
        route: app.route,
        name: app.name,
        count: (this.usage[app.route] ?? app.initialInstances)[tag] ?? 0,
        integrated:
          Object.hasOwn(app.initialInstances, tag) ||
          Boolean(app.conditionalComponents?.includes(tag)),
      }))
      .filter((app) => app.count > 0 || app.integrated);
  }

  private renderProjects() {
    const projects = this.projects.filter((project) =>
      project.name.toLowerCase().includes(this.search.toLowerCase())
    );
    return html`
      <p class="eyebrow">Mini app / 01</p>
      <h1 tabindex="-1">Project tracker</h1>
      <p>
        A small workspace for testing everyday journeys. Project data resets on
        reload; findings do not.
      </p>
      <details class="note">
        <summary>What to try</summary>
        <p>
          Create a project using the keyboard. Complete it and check focus.
          Search until the collection is empty. Try a long name, a narrow
          screen, and both themes.
        </p>
        <p>
          Uses Button, Text field, Card, Badge, and Status light through public
          package exports. Integration is not a claim of exhaustive test
          coverage.
        </p>
      </details>
      <div class="workspace" data-lab="projects">
        <div class="section-heading">
          <h2>Team projects</h2>
          <swc-badge>${this.projects.length} projects</swc-badge>
        </div>
        <form class="project-form" @submit=${this.createProject}>
          <swc-text-field
            id="project-name"
            @keydown=${this.handleProjectKeydown}
          >
            <span slot="label">Project name</span>
            <span slot="error-text">Enter a project name.</span>
          </swc-text-field>
          <swc-button variant="accent" @click=${this.createProject}>
            Create project
          </swc-button>
        </form>
        <swc-text-field .value=${this.search} @input=${this.searchProjects}>
          <span slot="label">Search projects</span>
        </swc-text-field>
        <div class="project-grid">
          ${repeat(
            projects,
            (project) => project.id,
            (project) => html`
              <article aria-label=${project.name}>
                <swc-card>
                  <h3 slot="title">${project.name}</h3>
                  <swc-status-light
                    slot="description"
                    variant=${project.complete ? 'positive' : 'info'}
                  >
                    ${project.complete ? 'Completed' : 'In progress'}
                  </swc-status-light>
                  <swc-button
                    slot="footer"
                    variant="secondary"
                    fill-style="outline"
                    data-id=${project.id}
                    @click=${this.toggleProject}
                  >
                    ${project.complete ? 'Reopen project' : 'Mark complete'}
                  </swc-button>
                </swc-card>
              </article>
            `
          )}
        </div>
        ${projects.length
          ? nothing
          : html`
              <p>No matching projects.</p>
            `}
      </div>
      <p><a href="#findings">Something feel wrong? Record a finding.</a></p>
    `;
  }

  private renderComponents() {
    const filtered = components.filter(
      (tag) =>
        tag.includes(this.componentSearch.toLowerCase()) &&
        (!this.onlyUnassigned || !this.componentUsage(tag).length)
    );
    return html`
      <h1 tabindex="-1">S2 components</h1>
      <p>
        Instances in consumer markup, excluding component internals and lab
        tools. Counts start from each lab's default screen and update to its
        last observed state. Workflow links include conditional states; zero
        instances does not mean unintegrated.
      </p>
      <div class="toolbar">
        <swc-text-field
          .value=${this.componentSearch}
          @input=${this.searchComponents}
        >
          <span slot="label">Find a component</span>
        </swc-text-field>
        <label class="checkbox">
          <input
            type="checkbox"
            .checked=${this.onlyUnassigned}
            @change=${this.filterUnassigned}
          />
          Only without a workflow
        </label>
      </div>
      <p role="status">
        ${filtered.length} of ${components.length} component elements /
        ${components.filter((tag) => this.componentUsage(tag).length).length} in
        workflows
      </p>
      <ul class="component-list">
        ${filtered.map((tag) => {
          const usage = this.componentUsage(tag);
          const count = usage.reduce((total, app) => total + app.count, 0);
          return html`
            <li data-component=${tag}>
              <code>${tag}</code>
              <span class="instance-total">
                <strong data-instance-count>${count}</strong>
                ${count === 1 ? 'instance' : 'instances'}
              </span>
              <span class="component-usage">
                ${usage.length
                  ? html`
                      ${usage.map(
                        (app) => html`
                          <a
                            href=${`#${app.route}`}
                            data-lab-usage=${app.route}
                          >
                            ${app.name}:
                            ${app.count}${app.count === 0
                              ? ' (conditional)'
                              : ''}
                          </a>
                        `
                      )}
                    `
                  : html`
                      <span>Not used</span>
                    `}
              </span>
            </li>
          `;
        })}
      </ul>
      ${filtered.length
        ? nothing
        : html`
            <p>No matching components.</p>
          `}
    `;
  }

  private renderFindings() {
    return html`
      <h1 tabindex="-1">Findings</h1>
      <div class="note">
        <strong>Stored in this browser only.</strong>
        <p>
          Export a backup or open a GitHub issue for the team. Nothing is
          submitted automatically. Do not include private data.
        </p>
      </div>
      <div class="findings-layout">
        <form class="finding-form" @submit=${this.saveFinding}>
          <h2>Record a finding</h2>
          <label for="finding-component">Component</label>
          <select id="finding-component" name="component">
            <option value="App / integration">App / integration</option>
            ${components.map(
              (tag) => html`
                <option value=${tag}>${tag}</option>
              `
            )}
          </select>
          <label for="finding-kind">Category</label>
          <select id="finding-kind" name="kind">
            <option>Component bug</option>
            <option>API friction</option>
            <option>Documentation gap</option>
            <option>App bug</option>
          </select>
          <label>
            Finding title
            <input name="title" required />
          </label>
          <label>
            Steps to reproduce
            <textarea name="steps" required rows="3"></textarea>
          </label>
          <label>
            Expected behavior
            <textarea name="expected" required rows="2"></textarea>
          </label>
          <label>
            Actual behavior
            <textarea name="actual" required rows="2"></textarea>
          </label>
          <button
            class="primary-link"
            type="submit"
            ?disabled=${!this.storageReadable}
          >
            Save finding
          </button>
        </form>
        <section aria-labelledby="saved-title">
          <div class="section-heading">
            <h2 id="saved-title">Your findings</h2>
            <button
              type="button"
              @click=${this.exportFindings}
              ?disabled=${!this.findings.length}
            >
              Export findings
            </button>
          </div>
          ${this.findings.length
            ? this.findings.map(
                (finding) => html`
                  <article class="finding">
                    <span class="eyebrow">
                      ${finding.kind} /
                      ${finding.resolved ? 'Resolved' : 'Open'}
                    </span>
                    <h3>${finding.title}</h3>
                    <code>${finding.component}</code>
                    <dl>
                      <dt>Steps to reproduce</dt>
                      <dd>${finding.steps}</dd>
                      <dt>Expected</dt>
                      <dd>${finding.expected}</dd>
                      <dt>Actual</dt>
                      <dd>${finding.actual}</dd>
                    </dl>
                    <p>
                      <span>${finding.resolved ? 'Resolved' : 'Open'}</span>
                      · ${new Date(finding.created).toLocaleDateString()}
                    </p>
                    <div class="toolbar">
                      <button
                        type="button"
                        data-id=${finding.id}
                        @click=${this.toggleFinding}
                      >
                        ${finding.resolved ? 'Reopen finding' : 'Mark resolved'}
                      </button>
                      <a
                        href=${this.issueUrl(finding)}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Draft GitHub issue (new tab)
                      </a>
                    </div>
                  </article>
                `
              )
            : html`
                <p>
                  No findings yet. Try a journey and capture what you notice.
                </p>
              `}
        </section>
      </div>
    `;
  }

  protected override render() {
    return html`
      <a class="skip-link" href="#main-content" @click=${this.skipToContent}>
        Skip to content
      </a>
      <header>
        <a class="brand" href="#apps">Consumer labs</a>
        <nav aria-label="Main">
          <swc-action-button
            id="mini-apps-trigger"
            class=${this.route === 'apps' ||
            miniApps.some((app) => app.route === this.route)
              ? 'apps-menu-trigger is-current'
              : 'apps-menu-trigger'}
            quiet
          >
            <span class="apps-menu-label">
              Mini apps
              <swc-ui-icon
                class="apps-menu-chevron"
                icon="chevron"
                aria-hidden="true"
              ></swc-ui-icon>
            </span>
          </swc-action-button>
          <swc-menu for="mini-apps-trigger">
            <swc-menu-item
              aria-current=${this.route === 'apps' ? 'page' : nothing}
              data-route="apps"
              @click=${this.selectApp}
            >
              <span slot="label">All mini apps</span>
            </swc-menu-item>
            ${miniApps.map(
              (app) => html`
                <swc-menu-item
                  aria-current=${this.route === app.route ? 'page' : nothing}
                  data-route=${app.route}
                  @click=${this.selectApp}
                >
                  <span slot="label">${app.name}</span>
                </swc-menu-item>
              `
            )}
          </swc-menu>
          <a
            href="#components"
            aria-current=${this.route === 'components' ? 'page' : nothing}
          >
            S2 components
          </a>
          <a
            href="#findings"
            aria-current=${this.route === 'findings' ? 'page' : nothing}
          >
            Findings
          </a>
        </nav>
        <button
          type="button"
          aria-label="Dark theme"
          aria-pressed=${this.dark}
          @click=${this.toggleTheme}
        >
          ${this.dark ? 'Light theme' : 'Dark theme'}
        </button>
      </header>
      <main
        id="main-content"
        tabindex="-1"
        class=${this.route === 'library'
          ? 'library-page'
          : this.route === 'photos'
            ? 'photo-page'
            : ''}
      >
        ${this.error
          ? html`
              <p class="error" role="alert">${this.error}</p>
            `
          : nothing}
        ${this.route === 'apps'
          ? this.renderApps()
          : this.route === 'library'
            ? html`
                <lab-asset-library data-lab="library"></lab-asset-library>
              `
            : this.route === 'photos'
              ? html`
                  <lab-photo-studio data-lab="photos"></lab-photo-studio>
                `
              : this.route === 'posters'
                ? html`
                    <lab-poster-maker data-lab="posters"></lab-poster-maker>
                  `
                : this.route === 'assistant'
                  ? html`
                      <lab-creative-assistant
                        data-lab="assistant"
                      ></lab-creative-assistant>
                    `
                  : this.route === 'projects'
                    ? this.renderProjects()
                    : this.route === 'components'
                      ? this.renderComponents()
                      : this.renderFindings()}
        <p class="announcement" role="status">${this.announcement}</p>
      </main>
      <footer>
        <a href="https://spectrum-web-components.adobe.com/">
          Component documentation
        </a>
      </footer>
    `;
  }
}

customElements.define('consumer-labs', ConsumerLabs);
