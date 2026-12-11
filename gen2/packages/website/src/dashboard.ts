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

import { Menu } from '@adobe/spectrum-wc/components/menu';
import { Tabs } from '@adobe/spectrum-wc/components/tabs';
import { TextField } from '@adobe/spectrum-wc/components/text-field';

import '@adobe/spectrum-wc/components/action-button/swc-action-button.js';
import '@adobe/spectrum-wc/components/avatar/swc-avatar.js';
import '@adobe/spectrum-wc/components/badge/swc-badge.js';
import '@adobe/spectrum-wc/components/button/swc-button.js';
import '@adobe/spectrum-wc/components/card/swc-card.js';
import '@adobe/spectrum-wc/components/dropzone/swc-dropzone.js';
import '@adobe/spectrum-wc/components/illustrated-message/swc-illustrated-message.js';
import '@adobe/spectrum-wc/components/menu/swc-menu.js';
import '@adobe/spectrum-wc/components/menu/swc-menu-item.js';
import '@adobe/spectrum-wc/components/popover/swc-popover.js';
import '@adobe/spectrum-wc/components/status-light/swc-status-light.js';
import '@adobe/spectrum-wc/components/tabs/swc-tabs.js';
import '@adobe/spectrum-wc/components/tabs/swc-tab.js';
import '@adobe/spectrum-wc/components/tabs/swc-tab-panel.js';
import '@adobe/spectrum-wc/components/text-field/swc-text-field.js';
import '@adobe/spectrum-wc/components/tooltip/swc-tooltip.js';

import { projectArtwork } from './artwork.js';

const studioAvatar = new URL('./studio-avatar.svg', import.meta.url).href;
const documentationBase =
  'https://spectrum-web-components.adobe.com/?path=/docs/';

const componentDescriptions = {
  badge: {
    label: 'Badge',
    description: 'Displays the total number of projects.',
    href: `${documentationBase}components-badge--docs`,
  },
  button: {
    label: 'Button',
    description: 'Starts a new project.',
    href: `${documentationBase}components-button--docs`,
  },
  popover: {
    label: 'Popover',
    description: 'Explains how this example works.',
    href: `${documentationBase}components-popover--docs`,
  },
  avatar: {
    label: 'Avatar',
    description: 'Identifies the workspace and project teams.',
    href: `${documentationBase}components-avatar--docs`,
  },
  status: {
    label: 'Status light',
    description: 'Shows whether a project is in progress or completed.',
    href: `${documentationBase}components-status-light--docs`,
  },
  search: {
    label: 'Text field',
    description: 'Filters projects by name or category.',
    href: `${documentationBase}components-text-field--docs`,
  },
  tabs: {
    label: 'Tabs',
    description: 'Filters by status or saved projects.',
    href: `${documentationBase}components-tabs--docs`,
  },
  card: {
    label: 'Card',
    description: 'Groups artwork, team, status, and actions.',
    href: `${documentationBase}components-card--docs`,
  },
  dropzone: {
    label: 'Dropzone',
    description: 'Selects a local image for a new project.',
    href: `${documentationBase}components-dropzone--docs`,
  },
} as const;

interface Project {
  id: number;
  name: string;
  category: string;
  complete: boolean;
  saved: boolean;
  artwork: keyof typeof projectArtwork;
  image?: { url: string; name: string };
  owner: string;
}

const filters = [
  { id: 'all', label: 'All projects' },
  { id: 'active', label: 'In progress' },
  { id: 'complete', label: 'Completed' },
  { id: 'saved', label: 'Saved' },
] as const;

class WebsiteDashboard extends LitElement {
  public static override properties = {
    projects: { state: true },
    search: { state: true },
    filter: { state: true },
    creating: { state: true },
    announcement: { state: true },
    view: { state: true },
    editingId: { state: true },
    archived: { state: true },
    draftImage: { state: true },
    imageError: { state: true },
    imageLoading: { state: true },
  };

  private projects: Project[] = [
    {
      id: 1,
      name: 'Orbit',
      category: 'Brand identity',
      complete: false,
      saved: false,
      artwork: 'orbit',
      owner: 'Brand team',
    },
    {
      id: 2,
      name: 'Soft signals',
      category: 'Digital experience',
      complete: true,
      saved: false,
      artwork: 'ribbon',
      owner: 'Design team',
    },
    {
      id: 3,
      name: 'New wave',
      category: 'Art direction',
      complete: false,
      saved: false,
      artwork: 'wave',
      owner: 'Studio team',
    },
    {
      id: 4,
      name: 'Common ground',
      category: 'Design system',
      complete: true,
      saved: false,
      artwork: 'layers',
      owner: 'Design team',
    },
    {
      id: 5,
      name: 'Off the grid',
      category: 'Editorial design',
      complete: false,
      saved: false,
      artwork: 'planes',
      owner: 'Studio team',
    },
    {
      id: 6,
      name: 'Another angle',
      category: 'Creative exploration',
      complete: true,
      saved: false,
      artwork: 'prism',
      owner: 'Brand team',
    },
  ];
  private search = '';
  private filter = 'all';
  private creating = false;
  private announcement = '';
  private view: 'grid' | 'list' = 'grid';
  private editingId: number | null = null;
  private projectName = '';
  private teamName = '';
  private archived: { project: Project; index: number } | null = null;
  private nextProjectId = 7;
  private toastTimeout: ReturnType<typeof setTimeout> | undefined;
  private draftImage: Project['image'];
  private imageError = '';
  private imageLoading = false;
  private imageRequest = 0;
  private readonly imageUrls = new Set<string>();

  protected override createRenderRoot(): HTMLElement {
    return this;
  }

  public override disconnectedCallback(): void {
    clearTimeout(this.toastTimeout);
    this.resetDraftImage();
    for (const url of this.imageUrls) {
      URL.revokeObjectURL(url);
    }
    this.imageUrls.clear();
    super.disconnectedCallback();
  }

  private notify(message: string): void {
    clearTimeout(this.toastTimeout);
    this.announcement = message;
    this.toastTimeout = setTimeout(() => {
      this.announcement = '';
      this.toastTimeout = undefined;
    }, 5000);
  }

  private searchProjects(event: Event): void {
    if (event.currentTarget instanceof TextField) {
      this.search = event.currentTarget.value;
    }
  }

  private changeFilter(event: Event): void {
    if (event.currentTarget instanceof Tabs) {
      this.filter = event.currentTarget.selected;
    }
  }

  private changeView(event: Event): void {
    if (!(event.currentTarget instanceof HTMLElement)) {
      throw new TypeError('Expected a project view control.');
    }
    const value = event.currentTarget.dataset.view;
    if (value !== 'grid' && value !== 'list') {
      throw new Error(`Unknown project view: ${value}`);
    }
    this.view = value;
  }

  private openCreate(): Promise<void> {
    return this.openEditor(null);
  }

  private async openEditor(id: number | null): Promise<void> {
    if (!this.creating || this.editingId !== id) {
      this.resetDraftImage();
      this.projectName = id === null ? '' : this.getProject(id).name;
      this.teamName = '';
    }
    this.editingId = id;
    this.creating = true;
    await this.updateComplete;
    await this.querySelector<Tabs>('.project-tabs')?.updateComplete;
    await this.querySelector<LitElement>(
      `swc-tab-panel[tab-id="${this.filter}"]`
    )?.updateComplete;
    const field = this.querySelector<TextField>('[name="project-name"]');
    if (!field) {
      throw new Error('The project editor is missing.');
    }
    field.fieldStatus = undefined;
    await field.updateComplete;
    field.focus();
    if (id !== null) {
      field.select();
    }
  }

  private handleEditorKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      void this.cancelCreate();
    } else if (
      event.key === 'Enter' &&
      !event.isComposing &&
      event.keyCode !== 229 &&
      this.editingId === null &&
      event.target instanceof TextField
    ) {
      event.preventDefault();
      this.submitProjectForm(event);
    }
  }

  private submitProjectForm(event: Event): void {
    const form =
      event.currentTarget instanceof HTMLElement
        ? event.currentTarget.closest('form')
        : null;
    if (!form) {
      throw new Error('The project form is missing.');
    }
    form.requestSubmit();
  }

  private async cancelCreate(): Promise<void> {
    const id = this.editingId;
    this.creating = false;
    this.editingId = null;
    this.resetDraftImage();
    await this.focusProject(id);
  }

  private async createProject(event: SubmitEvent): Promise<void> {
    event.preventDefault();
    if (this.imageLoading) {
      this.notify('Wait for the image preview before creating the project.');
      return;
    }
    const field = this.querySelector<TextField>('[name="project-name"]');
    if (!field) {
      throw new Error('The project name field is missing.');
    }
    const name = field.value.trim();
    if (!name) {
      field.fieldStatus = 'invalid';
      await field.updateComplete;
      field.reportValidity();
      return;
    }
    const id = this.editingId;
    if (id !== null) {
      const project = this.getProject(id);
      this.projects = this.projects.map((item) =>
        item.id === id ? { ...item, name } : item
      );
      this.notify(`${project.name} renamed to ${name}.`);
    } else {
      const team = this.querySelector<TextField>('[name="project-team"]');
      if (!team) {
        throw new Error('The team name field is missing.');
      }
      this.projects = [
        {
          id: this.nextProjectId++,
          name,
          category: 'Uncategorized',
          complete: false,
          saved: false,
          artwork: 'orbit',
          image: this.draftImage,
          owner: team.value.trim() || 'Your team',
        },
        ...this.projects,
      ];
      this.search = '';
      this.filter = 'all';
      this.notify(`${name} created.`);
    }
    this.creating = false;
    this.editingId = null;
    this.resetDraftImage(true);
    await this.focusProject(id);
  }

  private resetDraftImage(keepImage = false): void {
    this.imageRequest++;
    this.imageLoading = false;
    this.imageError = '';
    if (this.draftImage && !keepImage) {
      URL.revokeObjectURL(this.draftImage.url);
      this.imageUrls.delete(this.draftImage.url);
    }
    this.draftImage = undefined;
  }

  private browseImage(): void {
    const input = this.querySelector<HTMLInputElement>('#project-image-input');
    if (!input) {
      throw new Error('The project image input is missing.');
    }
    input.click();
  }

  private selectImage(event: Event): void {
    if (!(event.currentTarget instanceof HTMLInputElement)) {
      throw new TypeError('Expected an image file input.');
    }
    const files = Array.from(event.currentTarget.files ?? []);
    event.currentTarget.value = '';
    if (files.length) {
      void this.acceptImage(files);
    }
  }

  private acceptDraggedFiles(event: CustomEvent<DragEvent>): void {
    const items = Array.from(event.detail.dataTransfer?.items ?? []);
    if (!items.length || items.some((item) => item.kind !== 'file')) {
      event.preventDefault();
    }
  }

  private dropImage(event: CustomEvent<DragEvent>): void {
    void this.acceptImage(Array.from(event.detail.dataTransfer?.files ?? []));
  }

  private async acceptImage(files: File[]): Promise<void> {
    const request = ++this.imageRequest;
    this.imageLoading = false;
    this.imageError = '';
    if (files.length !== 1 || !files[0].type.startsWith('image/')) {
      this.imageError = 'Choose one image file.';
      return;
    }
    const file = files[0];
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.src = url;
    this.imageLoading = true;
    try {
      await image.decode();
    } catch (error) {
      URL.revokeObjectURL(url);
      if (!(error instanceof DOMException) || error.name !== 'EncodingError') {
        throw error;
      }
      if (request === this.imageRequest) {
        this.imageLoading = false;
        this.imageError =
          'This image could not be opened. Choose another image.';
      }
      return;
    }
    if (request !== this.imageRequest) {
      URL.revokeObjectURL(url);
      return;
    }
    const restoreFocus = this.querySelector('.project-draft-preview')?.contains(
      this.ownerDocument.activeElement
    );
    if (this.draftImage) {
      URL.revokeObjectURL(this.draftImage.url);
      this.imageUrls.delete(this.draftImage.url);
    }
    this.imageUrls.add(url);
    this.draftImage = { url, name: file.name };
    this.imageLoading = false;
    await this.updateComplete;
    await this.querySelector<LitElement>('swc-dropzone')?.updateComplete;
    if (restoreFocus) {
      const replace = this.querySelector<LitElement>('.project-image-replace');
      await replace?.updateComplete;
      replace?.focus();
    }
  }

  private clearNameError(event: Event): void {
    if (event.currentTarget instanceof TextField) {
      this.projectName = event.currentTarget.value;
      event.currentTarget.fieldStatus = undefined;
    }
  }

  private updateTeamName(event: Event): void {
    if (event.currentTarget instanceof TextField) {
      this.teamName = event.currentTarget.value;
    }
  }

  private getProject(id: number): Project {
    const project = this.projects.find((item) => item.id === id);
    if (!project) {
      throw new Error(`Project ${id} could not be found.`);
    }
    return project;
  }

  private async focusProject(id: number | null): Promise<void> {
    await this.updateComplete;
    await this.querySelector<Tabs>('.project-tabs')?.updateComplete;
    await this.querySelector<LitElement>(
      `swc-tab-panel[tab-id="${this.filter}"]`
    )?.updateComplete;
    const action =
      id === null
        ? null
        : this.querySelector<LitElement>(`#project-actions-${id}`);
    await action?.updateComplete;
    (action ?? this.querySelector<HTMLElement>('#new-project'))?.focus();
  }

  private projectFromAction(event: Event): Project {
    if (!(event.currentTarget instanceof HTMLElement)) {
      throw new TypeError('Expected a project action.');
    }
    return this.getProject(Number(event.currentTarget.dataset.project));
  }

  private async toggleSaved(event: Event): Promise<void> {
    const project = this.projectFromAction(event);
    const { id } = project;
    this.projects = this.projects.map((item) =>
      item.id === id ? { ...item, saved: !item.saved } : item
    );
    this.notify(
      project.saved
        ? `${project.name} removed from saved projects.`
        : `${project.name} saved.`
    );
    if (this.filter === 'saved' && project.saved) {
      await this.updateComplete;
      this.querySelector<HTMLElement>('swc-tab[tab-id="saved"]')?.focus();
    }
  }

  private async actOnProject(event: Event): Promise<void> {
    const project = this.projectFromAction(event);
    if (!(event.currentTarget instanceof HTMLElement)) {
      throw new TypeError('Expected a project action.');
    }
    const { action } = event.currentTarget.dataset;
    if (
      action !== 'rename' &&
      action !== 'duplicate' &&
      action !== 'complete' &&
      action !== 'archive'
    ) {
      throw new Error(`Unknown project action: ${action}`);
    }
    const menu = this.querySelector<Menu>(`#project-menu-${project.id}`);
    if (!menu) {
      throw new Error(`The action menu for ${project.name} is missing.`);
    }
    menu.open = false;
    await menu.updateComplete;
    if (action === 'rename') {
      await this.openEditor(project.id);
      return;
    }
    let focusId: number | null = project.id;
    if (action === 'duplicate') {
      const copy = {
        ...project,
        id: this.nextProjectId++,
        name: `${project.name} copy`,
        saved: false,
      };
      this.projects = [copy, ...this.projects];
      this.search = '';
      this.filter = 'all';
      focusId = copy.id;
      this.notify(`${project.name} duplicated as ${copy.name}.`);
    } else if (action === 'complete') {
      this.projects = this.projects.map((item) =>
        item.id === project.id ? { ...item, complete: !item.complete } : item
      );
      this.notify(
        `${project.name} marked ${project.complete ? 'in progress' : 'completed'}.`
      );
    } else {
      this.archived = {
        project,
        index: this.projects.findIndex((item) => item.id === project.id),
      };
      if (this.editingId === project.id) {
        this.creating = false;
        this.editingId = null;
      }
      this.projects = this.projects.filter((item) => item.id !== project.id);
      focusId = null;
      this.notify(`${project.name} archived.`);
    }
    await this.focusProject(focusId);
  }

  private async undoArchive(): Promise<void> {
    if (!this.archived) {
      throw new Error('There is no archived project to restore.');
    }
    const { project, index } = this.archived;
    this.projects = [
      ...this.projects.slice(0, index),
      project,
      ...this.projects.slice(index),
    ];
    this.archived = null;
    this.search = '';
    this.filter = 'all';
    this.notify(`${project.name} restored.`);
    await this.focusProject(project.id);
  }

  private async resetFilters(): Promise<void> {
    this.search = '';
    this.filter = 'all';
    await this.updateComplete;
    this.querySelector<TextField>('.project-search')?.focus();
  }

  private renderAnnotation(component: keyof typeof componentDescriptions) {
    const { label, description, href } = componentDescriptions[component];
    return html`
      <a
        class="component-label"
        href=${href}
        target="_blank"
        rel="noopener noreferrer"
        title=${`${description} Opens documentation in a new tab.`}
      >
        ${label}
      </a>
    `;
  }

  private renderActions(project: Project) {
    return html`
      <div slot="actions" class="project-actions">
        <swc-action-button
          id=${`project-actions-${project.id}`}
          quiet
          accessible-label=${`Actions for ${project.name}`}
        >
          <svg
            slot="icon"
            viewBox="0 0 24 24"
            fill="currentColor"
            aria-hidden="true"
          >
            <circle cx="5" cy="12" r="1.8"></circle>
            <circle cx="12" cy="12" r="1.8"></circle>
            <circle cx="19" cy="12" r="1.8"></circle>
          </svg>
        </swc-action-button>
        <swc-menu
          id=${`project-menu-${project.id}`}
          for=${`project-actions-${project.id}`}
          placement="bottom-end"
        >
          <swc-menu-item
            data-project=${project.id}
            data-action="rename"
            @click=${this.actOnProject}
          >
            <span slot="label">Rename</span>
          </swc-menu-item>
          <swc-menu-item
            data-project=${project.id}
            data-action="duplicate"
            @click=${this.actOnProject}
          >
            <span slot="label">Duplicate</span>
          </swc-menu-item>
          <swc-menu-item
            data-project=${project.id}
            data-action="complete"
            @click=${this.actOnProject}
          >
            <span slot="label">
              ${project.complete ? 'Mark in progress' : 'Mark completed'}
            </span>
          </swc-menu-item>
          <swc-menu-item
            data-project=${project.id}
            data-action="archive"
            @click=${this.actOnProject}
          >
            <span slot="label">Archive</span>
          </swc-menu-item>
        </swc-menu>
      </div>
    `;
  }

  private renderArtwork(project: Project) {
    return html`
      <img
        slot="preview"
        class="project-art"
        src=${project.image?.url ?? projectArtwork[project.artwork]}
        alt=""
        width="459"
        height="384"
        decoding="async"
      />
    `;
  }

  private renderOwner(project: Project) {
    return html`
      <span class="project-owner">
        <swc-avatar src=${studioAvatar} alt="" size="50"></swc-avatar>
        <span>${project.owner}</span>
      </span>
    `;
  }

  private renderSave(project: Project) {
    return html`
      <swc-button
        size="s"
        variant="secondary"
        fill-style="outline"
        accessible-label=${`${project.saved ? 'Unsave' : 'Save'} ${project.name}`}
        data-project=${project.id}
        @click=${this.toggleSaved}
      >
        ${project.saved ? 'Saved' : 'Save'}
      </swc-button>
    `;
  }

  private renderStatus(project: Project, annotated = false) {
    const status = html`
      <swc-status-light
        size="s"
        variant=${project.complete ? 'positive' : 'info'}
      >
        ${project.complete ? 'Completed' : 'In progress'}
      </swc-status-light>
    `;
    return annotated
      ? html`
          <span class="component-anchor annotated-status">
            ${this.renderAnnotation('status')} ${status}
          </span>
        `
      : status;
  }

  private renderNameForm(slot?: 'title') {
    const renaming = this.editingId !== null;
    return html`
      <form
        slot=${slot ?? nothing}
        class=${renaming
          ? 'project-name-form project-rename-form'
          : 'project-name-form'}
        aria-label=${renaming ? 'Rename a project' : 'Create a project'}
        @submit=${this.createProject}
        @keydown=${this.handleEditorKeydown}
      >
        <swc-text-field
          name="project-name"
          accessible-label=${renaming ? 'Project name' : nothing}
          required
          maxlength="80"
          .value=${this.projectName}
          @input=${this.clearNameError}
        >
          ${renaming
            ? nothing
            : html`
                <span slot="label">Project name</span>
              `}
          <span slot="error-text">Enter a project name.</span>
        </swc-text-field>
        ${renaming
          ? nothing
          : html`
              <swc-text-field
                name="project-team"
                necessity-indicator="text"
                placeholder="Your team"
                maxlength="80"
                .value=${this.teamName}
                @input=${this.updateTeamName}
              >
                <span slot="label">Team name</span>
              </swc-text-field>
            `}
        ${!renaming && this.imageError
          ? html`
              <p
                id="project-image-error"
                class="project-image-error error-message"
                role="alert"
              >
                ${this.imageError}
              </p>
            `
          : nothing}
        <div class="project-form-actions">
          ${renaming
            ? html`
                <swc-action-button
                  class="save-project-name"
                  accessible-label="Save name"
                  @click=${this.submitProjectForm}
                >
                  <svg
                    slot="icon"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2"
                    aria-hidden="true"
                  >
                    <path d="m5 12 4 4L19 6"></path>
                  </svg>
                </swc-action-button>
                <swc-action-button
                  quiet
                  accessible-label="Cancel"
                  @click=${this.cancelCreate}
                >
                  <svg
                    slot="icon"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.8"
                    aria-hidden="true"
                  >
                    <path d="m6 6 12 12M6 18 18 6"></path>
                  </svg>
                </swc-action-button>
              `
            : html`
                <swc-button
                  variant="secondary"
                  fill-style="outline"
                  @click=${this.cancelCreate}
                >
                  Cancel
                </swc-button>
                <swc-button
                  variant="accent"
                  ?disabled=${this.imageLoading}
                  @click=${this.submitProjectForm}
                >
                  Create project
                </swc-button>
              `}
        </div>
      </form>
    `;
  }

  private renderDraftPreview() {
    return html`
      <div slot="preview" class="project-draft-preview">
        <input
          id="project-image-input"
          type="file"
          accept="image/*"
          hidden
          @change=${this.selectImage}
        />
        <swc-dropzone
          class="project-image-dropzone"
          aria-label="New project image"
          aria-describedby=${this.imageError ? 'project-image-error' : nothing}
          .filled=${Boolean(this.draftImage)}
          @swc-dropzone-should-accept=${this.acceptDraggedFiles}
          @swc-dropzone-drop=${this.dropImage}
        >
          <div class="project-image-empty">
            <swc-action-button
              quiet
              accessible-label="Add project image"
              @click=${this.browseImage}
            >
              <svg
                slot="icon"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="1.5"
                aria-hidden="true"
              >
                <path d="M12 5v14M5 12h14"></path>
              </svg>
            </swc-action-button>
            <span class="project-image-hint">
              ${this.imageLoading
                ? 'Opening image...'
                : 'Add image or drop here'}
            </span>
          </div>
          ${this.draftImage
            ? html`
                <div slot="filled-content" class="project-image-filled">
                  <img
                    class="project-image-preview"
                    src=${this.draftImage.url}
                    alt=${`Selected project image: ${this.draftImage.name}`}
                  />
                  <swc-action-button
                    class="project-image-replace"
                    accessible-label=${`Replace image: ${this.draftImage.name}`}
                    title="Replace image"
                    @click=${this.browseImage}
                  >
                    <svg
                      slot="icon"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="1.5"
                      aria-hidden="true"
                    >
                      <path
                        d="m15 4 5 5M4 20l5-1L21 7a2 2 0 0 0-5-5L4 14Z"
                      ></path>
                    </svg>
                  </swc-action-button>
                </div>
              `
            : nothing}
        </swc-dropzone>
      </div>
    `;
  }

  private renderProjects(projects: Project[]) {
    const creating = this.creating && this.editingId === null;
    if (this.view === 'list') {
      return html`
        <ul class="project-list" aria-label="Projects">
          ${creating
            ? html`
                <li class="project-row project-draft-row">
                  <div class="list-art">${this.renderDraftPreview()}</div>
                  <div class="project-row-title">
                    <h4>New project</h4>
                    ${this.renderNameForm()}
                  </div>
                </li>
              `
            : nothing}
          ${repeat(
            projects,
            (project) => project.id,
            (project) => html`
              <li class="project-row">
                <div class="list-art">${this.renderArtwork(project)}</div>
                <div class="project-row-title">
                  ${this.editingId === project.id
                    ? this.renderNameForm()
                    : html`
                        <h4>${project.name}</h4>
                      `}
                </div>
                ${this.renderOwner(project)} ${this.renderStatus(project)}
                ${this.renderSave(project)} ${this.renderActions(project)}
              </li>
            `
          )}
        </ul>
      `;
    }
    return html`
      <div class="project-grid">
        ${creating
          ? html`
              <div class="component-anchor annotated-card">
                ${this.renderAnnotation('card')}
                <swc-card class="project-card project-card-editing" size="s">
                  ${this.renderDraftPreview()}
                  <h4 slot="title">New project</h4>
                  ${this.renderNameForm()}
                </swc-card>
              </div>
            `
          : nothing}
        ${repeat(
          projects,
          (project) => project.id,
          (project, index) => html`
            <div class="component-anchor annotated-card">
              ${index === 0 && !creating
                ? this.renderAnnotation('card')
                : nothing}
              <swc-card
                class=${this.editingId === project.id
                  ? 'project-card project-card-editing'
                  : 'project-card'}
                size="s"
              >
                ${this.renderArtwork(project)}
                ${this.editingId === project.id
                  ? this.renderNameForm('title')
                  : html`
                      <span slot="title">${project.name}</span>
                      ${this.renderActions(project)}
                    `}
                <div class="project-card-details">
                  ${this.renderOwner(project)}
                  ${this.renderStatus(project, index === projects.length - 1)}
                </div>
              </swc-card>
            </div>
          `
        )}
      </div>
    `;
  }

  protected override render() {
    const hasDraft = this.creating && this.editingId === null;
    const query = this.search.trim().toLocaleLowerCase();
    const visible = this.projects.filter(
      (project) =>
        `${project.name} ${project.category}`
          .toLocaleLowerCase()
          .includes(query) &&
        (this.filter === 'all' ||
          (this.filter === 'saved'
            ? project.saved
            : project.complete === (this.filter === 'complete')))
    );
    return html`
      <div class="component-stage">
        <section class="dashboard" aria-label="Project dashboard">
          <div class="dashboard-body">
            <div class="dashboard-heading">
              <div class="dashboard-title">
                <h3>Projects</h3>
                <div class="component-anchor annotated-badge">
                  ${this.renderAnnotation('badge')}
                  <swc-badge variant="neutral" size="s" subtle>
                    <span class="visually-hidden">Total projects:</span>
                    ${this.projects.length}
                  </swc-badge>
                </div>
              </div>
              <fieldset class="project-view">
                <legend class="visually-hidden">Project view</legend>
                <swc-action-button
                  id="project-view-grid"
                  quiet
                  class=${this.view === 'grid' ? 'is-selected' : nothing}
                  accessible-label=${this.view === 'grid'
                    ? 'Grid view (current)'
                    : 'Grid view'}
                  data-view="grid"
                  @click=${this.changeView}
                >
                  <svg
                    slot="icon"
                    viewBox="0 0 24 24"
                    fill=${this.view === 'grid' ? 'currentColor' : 'none'}
                    stroke="currentColor"
                    stroke-width="1.7"
                    aria-hidden="true"
                  >
                    <rect x="3" y="3" width="7" height="7" rx="1"></rect>
                    <rect x="14" y="3" width="7" height="7" rx="1"></rect>
                    <rect x="3" y="14" width="7" height="7" rx="1"></rect>
                    <rect x="14" y="14" width="7" height="7" rx="1"></rect>
                  </svg>
                </swc-action-button>
                <swc-tooltip for="project-view-grid">Grid view</swc-tooltip>
                <swc-action-button
                  id="project-view-list"
                  quiet
                  class=${this.view === 'list' ? 'is-selected' : nothing}
                  accessible-label=${this.view === 'list'
                    ? 'List view (current)'
                    : 'List view'}
                  data-view="list"
                  @click=${this.changeView}
                >
                  <svg
                    slot="icon"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.7"
                    aria-hidden="true"
                  >
                    <path
                      d="M8 5h13M8 12h13M8 19h13M3 5h1M3 12h1M3 19h1"
                    ></path>
                  </svg>
                </swc-action-button>
                <swc-tooltip for="project-view-list">List view</swc-tooltip>
              </fieldset>
              <div class="dashboard-actions">
                <div class="component-anchor annotated-button">
                  ${this.renderAnnotation('button')}
                  <swc-button
                    id="new-project"
                    variant="accent"
                    @click=${this.openCreate}
                  >
                    New project
                  </swc-button>
                  <swc-tooltip for="new-project">
                    Create a project in this demo.
                  </swc-tooltip>
                </div>
                <div class="workspace-controls">
                  <div class="component-anchor annotated-popover">
                    ${this.renderAnnotation('popover')}
                    <swc-action-button
                      id="workspace-about"
                      quiet
                      accessible-label="About this workspace"
                    >
                      <svg
                        slot="icon"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="1.7"
                        aria-hidden="true"
                      >
                        <circle cx="12" cy="12" r="9" fill="none"></circle>
                        <path d="M12 11v6M12 7v1"></path>
                      </svg>
                    </swc-action-button>
                    <swc-popover
                      for="workspace-about"
                      accessible-label="About this workspace"
                      placement="bottom-end"
                      size="s"
                    >
                      <div class="workspace-explanation">
                        <h3>About this example</h3>
                        <p>
                          Explore project views, search, and actions using the
                          actual Spectrum 2 components.
                        </p>
                        <p>
                          This demo runs in your browser. Changes reset when you
                          leave or reload.
                        </p>
                        <a
                          href="https://spectrum-web-components.adobe.com/?path=/story/components-button--playground"
                          target="_blank"
                          rel="noopener noreferrer"
                          title="Opens the Storybook playground in a new tab."
                        >
                          Explore the Button playground
                        </a>
                      </div>
                    </swc-popover>
                  </div>
                  <div class="component-anchor annotated-avatar">
                    ${this.renderAnnotation('avatar')}
                    <swc-avatar
                      src=${studioAvatar}
                      alt="Studio demo workspace"
                      size="100"
                    ></swc-avatar>
                  </div>
                </div>
              </div>
            </div>
            <div class="collection-tools">
              <div class="component-anchor annotated-search">
                ${this.renderAnnotation('search')}
                <swc-text-field
                  class="project-search"
                  accessible-label="Search projects"
                  .value=${this.search}
                  @input=${this.searchProjects}
                  placeholder="Search by name or category"
                ></swc-text-field>
              </div>
              <div class="component-anchor annotated-tabs">
                ${this.renderAnnotation('tabs')}
                <swc-tabs
                  class="project-tabs"
                  density="compact"
                  .selected=${this.filter}
                  accessible-label="Project status"
                  @change=${this.changeFilter}
                >
                  ${filters.map(
                    (filter) => html`
                      <swc-tab tab-id=${filter.id}>${filter.label}</swc-tab>
                    `
                  )}
                  ${filters.map(
                    (filter) => html`
                      <swc-tab-panel tab-id=${filter.id}>
                        ${this.filter === filter.id
                          ? html`
                              <p class="visually-hidden" aria-live="polite">
                                ${visible.length}
                                ${visible.length === 1 ? 'project' : 'projects'}
                              </p>
                              ${visible.length || hasDraft
                                ? this.renderProjects(visible)
                                : html`
                                    <swc-illustrated-message
                                      class="empty-state"
                                      size="s"
                                    >
                                      <svg
                                        viewBox="0 0 96 96"
                                        fill="none"
                                        stroke="currentColor"
                                        stroke-width="2"
                                        aria-hidden="true"
                                      >
                                        <rect
                                          x="14"
                                          y="24"
                                          width="56"
                                          height="48"
                                          rx="8"
                                        ></rect>
                                        <path
                                          d="M24 24v-8h56v48H70M28 42h28M28 54h18"
                                        ></path>
                                        <circle cx="68" cy="68" r="15"></circle>
                                        <path d="m79 79 9 9"></path>
                                      </svg>
                                      <h4 slot="heading">
                                        ${this.filter === 'saved' && !query
                                          ? 'No saved projects yet'
                                          : 'No projects found'}
                                      </h4>
                                      <p slot="description">
                                        ${this.filter === 'saved' && !query
                                          ? 'Save a project to keep your favorites together.'
                                          : 'Try a different search or another tab.'}
                                      </p>
                                      <swc-button
                                        slot="actions"
                                        variant="secondary"
                                        fill-style="outline"
                                        @click=${this.resetFilters}
                                      >
                                        Show all projects
                                      </swc-button>
                                    </swc-illustrated-message>
                                  `}
                            `
                          : nothing}
                      </swc-tab-panel>
                    `
                  )}
                </swc-tabs>
              </div>
            </div>
            <p
              class=${this.announcement ? 'dashboard-toast' : 'visually-hidden'}
              role="status"
              aria-atomic="true"
            >
              ${this.announcement}
            </p>
            ${this.archived
              ? html`
                  <div class="workspace-feedback">
                    <swc-button
                      size="s"
                      variant="secondary"
                      fill-style="outline"
                      @click=${this.undoArchive}
                    >
                      Undo archive
                    </swc-button>
                  </div>
                `
              : nothing}
          </div>
        </section>
      </div>
      <aside class="component-guide" aria-label="Components in this example">
        <h3>Components in this example</h3>
        <p>Links open component documentation in a new tab.</p>
        <ul>
          ${Object.entries(componentDescriptions)
            .filter(
              ([component]) =>
                (component !== 'card' ||
                  (this.view === 'grid' && (visible.length > 0 || hasDraft))) &&
                (component !== 'status' || visible.length > 0) &&
                (component !== 'dropzone' || hasDraft)
            )
            .map(
              ([, { label, description, href }]) => html`
                <li>
                  <a
                    href=${href}
                    target="_blank"
                    rel="noopener noreferrer"
                    title="Opens documentation in a new tab."
                  >
                    ${label}
                  </a>
                  <span>${description}</span>
                </li>
              `
            )}
        </ul>
      </aside>
    `;
  }
}

customElements.define('website-dashboard', WebsiteDashboard);
