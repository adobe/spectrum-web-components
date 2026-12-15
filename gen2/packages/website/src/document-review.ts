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

import { TextField } from '@adobe/spectrum-wc/components/text-field';

import '@adobe/spectrum-wc/components/action-button/swc-action-button.js';
import '@adobe/spectrum-wc/components/action-group/swc-action-group.js';
import '@adobe/spectrum-wc/components/button/swc-button.js';
import '@adobe/spectrum-wc/components/text-field/swc-text-field.js';
import '@adobe/spectrum-wc/components/thumbnail/swc-thumbnail.js';
import '@adobe/spectrum-wc/components/tooltip/swc-tooltip.js';

import { projectArtwork } from './artwork.js';
import {
  renderComponentAnnotation,
  renderComponentGuide,
} from './component-annotations.js';
import { renderExpandButton } from './example-controls.js';

import './document-review.css';

interface PageEdits {
  heading: string;
  body: string;
}

interface DocumentPage extends PageEdits {
  section: string;
  image: string;
  detailHeading: string;
  details: readonly string[];
}

interface ReviewComment {
  id: number;
  page: number;
  text: string;
  resolved: boolean;
}

const originalPages: readonly DocumentPage[] = [
  {
    section: 'Overview',
    heading: 'Made for the moment.',
    body: 'A new perspective on everyday creativity. A collection of expressive forms, considered colors, and small surprises.\n\nOur next collection brings a little more possibility to the things we make and the spaces we share.',
    image: projectArtwork.orbit,
    detailHeading: 'A clear point of view',
    details: [
      'Make the familiar feel unexpected.',
      'Lead with one strong visual idea.',
      'Leave room for people to make it their own.',
    ],
  },
  {
    section: 'Direction',
    heading: 'Small details. Lasting impressions.',
    body: 'Pair sculptural shapes with quiet typography. Use generous space to give each idea room to breathe.\n\nThe visual direction balances a confident accent with soft, neutral surfaces. Every detail should feel intentional.',
    image: projectArtwork.ribbon,
    detailHeading: 'The creative ingredients',
    details: [
      'Color with purpose, not decoration.',
      'Tactile materials and dimensional light.',
      'A consistent rhythm across every format.',
    ],
  },
  {
    section: 'Delivery',
    heading: 'Ready for launch.',
    body: 'Bring the direction together in a small, cohesive collection. Review the final artwork in context before preparing delivery files.\n\nUse the milestones below to keep the work moving, with time set aside for feedback and a final accessibility review.',
    image: projectArtwork.prism,
    detailHeading: 'The next three milestones',
    details: [
      '01 / Align on the creative direction.',
      '02 / Review the collection together.',
      '03 / Prepare the final delivery package.',
    ],
  },
];

const tools = [
  {
    id: 'pages',
    label: 'Page thumbnails',
    path: 'M6 3h12v18H6zM9 7h6M9 11h6M9 15h4',
  },
  {
    id: 'edit',
    label: 'Edit document',
    path: 'm4 16 11-11 4 4L8 20H4zM13 7l4 4',
  },
  {
    id: 'comments',
    label: 'Review comments',
    path: 'M4 4h16v13H9l-5 4zM8 8h8M8 12h5',
  },
] as const;
type Tool = (typeof tools)[number]['id'];
const zoomLevels = [0.5, 0.75, 1, 1.25, 1.5, 2] as const;
const paperWidth = 560;
const documentationBase =
  'https://spectrum-web-components.adobe.com/?path=/docs/components-';
const components = {
  search: {
    label: 'Text field',
    description: 'Finds text across the document.',
    href: `${documentationBase}text-field--docs`,
  },
  tools: {
    label: 'Action group',
    description: 'Switches between pages, editing, and comments.',
    href: `${documentationBase}action-group--docs`,
  },
  export: {
    label: 'Button',
    description: 'Downloads the document text and review notes.',
    href: `${documentationBase}button--docs`,
  },
  pages: {
    label: 'Thumbnail',
    description: 'Navigates between document pages.',
    href: `${documentationBase}thumbnail--docs`,
  },
};

function icon(path: string) {
  return html`
    <svg
      slot="icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.5"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <path d=${path}></path>
    </svg>
  `;
}

class WebsiteDocumentReview extends LitElement {
  public static override properties = {
    pages: { state: true },
    pageIndex: { state: true },
    tool: { state: true },
    query: { state: true },
    drafts: { state: true },
    comments: { state: true },
    commentDrafts: { state: true },
    zoom: { state: true },
    fitScale: { state: true },
    paperHeight: { state: true },
    compact: { state: true },
    notice: { state: true },
    error: { state: true },
  };

  private pages = originalPages;
  private pageIndex = 0;
  private tool: Tool = 'edit';
  private query = '';
  private drafts: Partial<Record<number, PageEdits>> = {};
  private comments: readonly ReviewComment[] = [
    {
      id: 1,
      page: 0,
      text: 'Keep the opening statement clear and concise.',
      resolved: false,
    },
    {
      id: 2,
      page: 1,
      text: 'Check the contrast of the accent colors.',
      resolved: false,
    },
  ];
  private commentDrafts: Partial<Record<number, string>> = {};
  private nextCommentId = 3;
  private zoom: 'fit' | number = 'fit';
  private fitScale = 0.6;
  private paperHeight = 740;
  private compact = matchMedia('(width <= 700px)').matches;
  private notice = '';
  private error = '';
  private readonly layoutObserver = new ResizeObserver(() =>
    this.measureLayout()
  );

  private get page(): DocumentPage {
    return this.pages[this.pageIndex];
  }

  private get draft(): PageEdits {
    return this.drafts[this.pageIndex] ?? this.page;
  }

  private get currentZoom(): number {
    return this.zoom === 'fit' ? this.fitScale : this.zoom;
  }

  private get searchPattern(): RegExp | undefined {
    const query = this.query.trim();
    return query
      ? new RegExp(query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i')
      : undefined;
  }

  private get matchingPages(): number[] {
    const pattern = this.searchPattern;
    return pattern
      ? this.pages.flatMap((page, index) =>
          pattern.test(
            [page.heading, page.body, page.detailHeading, ...page.details].join(
              '\n'
            )
          )
            ? [index]
            : []
        )
      : [];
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
      const viewport = this.querySelector('.document-viewport');
      const paper = this.querySelector('.document-paper');
      if (!viewport || !paper) {
        throw new Error('The document canvas is missing.');
      }
      this.layoutObserver.observe(viewport);
      this.layoutObserver.observe(paper);
      this.measureLayout();
    });
  }

  public override disconnectedCallback(): void {
    this.layoutObserver.disconnect();
    super.disconnectedCallback();
  }

  protected override updated(changes: PropertyValues): void {
    super.updated(changes);
    if (changes.has('zoom') || changes.has('pageIndex')) {
      const viewport = this.querySelector('.document-viewport');
      if (viewport) {
        viewport.scrollLeft = (viewport.scrollWidth - viewport.clientWidth) / 2;
        viewport.scrollTop = 0;
      }
    }
  }

  private measureLayout(): void {
    this.compact = matchMedia('(width <= 700px)').matches;
    const viewport = this.querySelector<HTMLElement>('.document-viewport');
    const paper = this.querySelector<HTMLElement>('.document-paper');
    if (viewport?.clientWidth && viewport.clientHeight && paper) {
      this.paperHeight = paper.offsetHeight;
      const styles = getComputedStyle(viewport);
      const width =
        viewport.clientWidth -
        parseFloat(styles.paddingLeft) -
        parseFloat(styles.paddingRight);
      const height =
        viewport.clientHeight -
        parseFloat(styles.paddingTop) -
        parseFloat(styles.paddingBottom);
      this.fitScale = Math.min(
        1,
        width / paperWidth,
        height / this.paperHeight
      );
    }
  }

  private changeTool(event: Event): void {
    if (!(event.currentTarget instanceof HTMLElement)) {
      throw new TypeError('Expected a document tool.');
    }
    const { tool } = event.currentTarget.dataset;
    if (tool !== 'pages' && tool !== 'edit' && tool !== 'comments') {
      throw new Error(`Unknown document tool: ${tool}`);
    }
    this.tool = tool;
    this.error = '';
  }

  private goToPage(index: number): void {
    if (!Number.isInteger(index) || index < 0 || index >= this.pages.length) {
      throw new RangeError('That document page does not exist.');
    }
    this.pageIndex = index;
    this.error = '';
    this.notice = `Page ${index + 1} of ${this.pages.length}.`;
  }

  private selectPage(event: Event): void {
    if (!(event.currentTarget instanceof HTMLElement)) {
      throw new TypeError('Expected a page thumbnail.');
    }
    this.goToPage(Number(event.currentTarget.dataset.page));
  }

  private previousPage(): void {
    this.goToPage(this.pageIndex - 1);
  }

  private nextPage(): void {
    this.goToPage(this.pageIndex + 1);
  }

  private search(event: Event): void {
    if (!(event.currentTarget instanceof TextField)) {
      throw new TypeError('Expected the document search field.');
    }
    this.query = event.currentTarget.value;
    const matches = this.matchingPages;
    if (matches.length && !matches.includes(this.pageIndex)) {
      this.goToPage(matches[0]);
    }
  }

  private moveMatch(direction: number): void {
    const matches = this.matchingPages;
    if (!matches.length) {
      return;
    }
    const current = matches.indexOf(this.pageIndex);
    const next =
      current < 0
        ? direction > 0
          ? 0
          : matches.length - 1
        : (current + direction + matches.length) % matches.length;
    this.goToPage(matches[next]);
  }

  private previousMatch(): void {
    this.moveMatch(-1);
  }

  private nextMatch(): void {
    this.moveMatch(1);
  }

  private highlight(text: string) {
    const pattern = this.searchPattern;
    return pattern
      ? text
          .split(new RegExp(`(${pattern.source})`, 'gi'))
          .map((part, index) =>
            index % 2
              ? html`
                  <mark>${part}</mark>
                `
              : part
          )
      : text;
  }

  private editHeading(event: Event): void {
    if (!(event.currentTarget instanceof TextField)) {
      throw new TypeError('Expected the page heading field.');
    }
    this.drafts = {
      ...this.drafts,
      [this.pageIndex]: { ...this.draft, heading: event.currentTarget.value },
    };
  }

  private editBody(event: Event): void {
    if (!(event.currentTarget instanceof HTMLTextAreaElement)) {
      throw new TypeError('Expected the page text field.');
    }
    this.drafts = {
      ...this.drafts,
      [this.pageIndex]: { ...this.draft, body: event.currentTarget.value },
    };
  }

  private clearDraft(): void {
    const drafts = { ...this.drafts };
    delete drafts[this.pageIndex];
    this.drafts = drafts;
  }

  private applyChanges(): void {
    const heading = this.draft.heading.trim();
    const body = this.draft.body.trim();
    if (!heading || !body) {
      this.error = 'Enter a heading and document text before applying changes.';
      return;
    }
    this.pages = this.pages.map((page, index) =>
      index === this.pageIndex ? { ...page, heading, body } : page
    );
    this.clearDraft();
    this.error = '';
    this.notice = `Changes applied to page ${this.pageIndex + 1}.`;
  }

  private resetPage(): void {
    this.pages = this.pages.map((page, index) =>
      index === this.pageIndex ? originalPages[index] : page
    );
    this.clearDraft();
    this.error = '';
    this.notice = `Page ${this.pageIndex + 1} restored. Comments are unchanged.`;
  }

  private editComment(event: Event): void {
    if (!(event.currentTarget instanceof HTMLTextAreaElement)) {
      throw new TypeError('Expected the comment field.');
    }
    this.commentDrafts = {
      ...this.commentDrafts,
      [this.pageIndex]: event.currentTarget.value,
    };
  }

  private postComment(): void {
    const text = this.commentDrafts[this.pageIndex]?.trim();
    if (!text) {
      this.error = 'Write a comment before posting.';
      return;
    }
    this.comments = [
      ...this.comments,
      { id: this.nextCommentId++, page: this.pageIndex, text, resolved: false },
    ];
    this.commentDrafts = { ...this.commentDrafts, [this.pageIndex]: '' };
    this.error = '';
    this.notice = `Comment added to page ${this.pageIndex + 1}.`;
  }

  private toggleComment(event: Event): void {
    if (!(event.currentTarget instanceof HTMLElement)) {
      throw new TypeError('Expected a comment action.');
    }
    const id = Number(event.currentTarget.dataset.comment);
    const comment = this.comments.find((item) => item.id === id);
    if (!comment) {
      throw new Error('That review comment does not exist.');
    }
    this.comments = this.comments.map((item) =>
      item.id === id ? { ...item, resolved: !item.resolved } : item
    );
    this.notice = `Comment ${comment.resolved ? 'reopened' : 'resolved'}.`;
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

  private fitPage(): void {
    this.zoom = 'fit';
  }

  private actualSize(): void {
    this.zoom = 1;
  }

  private exportReview(): void {
    this.error = '';
    try {
      const review = {
        version: 1,
        title: 'Creative brief',
        pages: this.pages.map((page, index) => ({
          number: index + 1,
          heading: page.heading,
          body: page.body,
        })),
        comments: this.comments.map((comment) => ({
          ...comment,
          page: comment.page + 1,
        })),
      };
      const url = URL.createObjectURL(
        new Blob([JSON.stringify(review, null, 2)], {
          type: 'application/json',
        })
      );
      const link = document.createElement('a');
      link.href = url;
      link.download = 'creative-brief-review.json';
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      this.notice =
        'Downloaded creative-brief-review.json. Only applied edits are included.';
    } catch (error) {
      this.error =
        error instanceof Error
          ? error.message
          : 'The review could not be exported. Try again.';
    }
  }

  private renderSidebar() {
    if (this.tool === 'pages') {
      return html`
        <h4>
          Pages
          <span>3</span>
        </h4>
        <div
          class="document-thumbnails"
          role="group"
          aria-label="Document pages"
        >
          ${this.pages.map(
            (page, index) => html`
              <swc-action-button
                class=${this.pageIndex === index
                  ? 'document-page-choice is-current'
                  : 'document-page-choice'}
                accessible-label=${`Go to page ${index + 1}: ${page.section}`}
                data-page=${index}
                @click=${this.selectPage}
              >
                <swc-thumbnail slot="icon" size="700" decorative>
                  <svg viewBox="0 0 48 48" aria-hidden="true">
                    <rect
                      x="7"
                      y="2"
                      width="34"
                      height="44"
                      rx="1"
                      fill="#fff"
                    ></rect>
                    <path
                      d="M12 10h14M12 14h23M12 18h23M12 36h23M12 40h16"
                      stroke="#525252"
                      stroke-width="1.5"
                    ></path>
                    <rect
                      x="12"
                      y="23"
                      width="23"
                      height="8"
                      fill="#b3332c"
                    ></rect>
                  </svg>
                </swc-thumbnail>
                ${String(index + 1).padStart(2, '0')} / ${page.section}
              </swc-action-button>
            `
          )}
        </div>
      `;
    }
    if (this.tool === 'comments') {
      const comments = this.comments.filter(
        (comment) => comment.page === this.pageIndex
      );
      return html`
        <h4>
          Comments
          <span>Page ${this.pageIndex + 1}</span>
        </h4>
        <div class="document-form">
          <label for="document-comment">
            Comment on page ${this.pageIndex + 1}
          </label>
          <textarea
            id="document-comment"
            rows="3"
            maxlength="600"
            .value=${this.commentDrafts[this.pageIndex] ?? ''}
            @input=${this.editComment}
            placeholder="Share a thought about this page."
          ></textarea>
          <swc-button size="s" variant="accent" @click=${this.postComment}>
            Post comment
          </swc-button>
        </div>
        <ul class="document-comments" aria-label="Comments on this page">
          ${comments.map(
            (comment) => html`
              <li
                class=${comment.resolved
                  ? 'document-comment is-resolved'
                  : 'document-comment'}
              >
                <div>
                  <strong>Reviewer</strong>
                  <span>${comment.resolved ? 'Resolved' : 'Open'}</span>
                </div>
                <p>${comment.text}</p>
                <swc-action-button
                  quiet
                  size="s"
                  accessible-label=${`${comment.resolved ? 'Reopen' : 'Resolve'} comment ${comment.id}`}
                  data-comment=${comment.id}
                  @click=${this.toggleComment}
                >
                  ${comment.resolved ? 'Reopen' : 'Resolve'}
                </swc-action-button>
              </li>
            `
          )}
        </ul>
        ${comments.length
          ? nothing
          : html`
              <p class="document-hint">No comments on this page yet.</p>
            `}
      `;
    }
    const unchanged =
      this.page.heading === originalPages[this.pageIndex].heading &&
      this.page.body === originalPages[this.pageIndex].body &&
      this.draft.heading === originalPages[this.pageIndex].heading &&
      this.draft.body === originalPages[this.pageIndex].body;
    return html`
      <h4>
        Edit document
        <span>Page ${this.pageIndex + 1}</span>
      </h4>
      <p class="document-hint">
        Update the heading and text on this sample page.
      </p>
      <div class="document-form">
        <swc-text-field
          maxlength="120"
          .value=${this.draft.heading}
          @input=${this.editHeading}
        >
          <span slot="label">Page heading</span>
        </swc-text-field>
        <label for="document-body">Page text</label>
        <textarea
          id="document-body"
          rows="7"
          maxlength="2400"
          .value=${this.draft.body}
          @input=${this.editBody}
        ></textarea>
        <swc-button size="s" variant="accent" @click=${this.applyChanges}>
          Apply changes
        </swc-button>
        <swc-action-button
          size="s"
          quiet
          ?disabled=${unchanged}
          @click=${this.resetPage}
        >
          Reset this page
        </swc-action-button>
      </div>
    `;
  }

  protected override render() {
    const matches = this.matchingPages;
    const matchIndex = matches.indexOf(this.pageIndex);
    const searchStatus = !this.query.trim()
      ? 'Search all 3 pages'
      : !matches.length
        ? 'No matching pages'
        : `${matchIndex >= 0 ? `${matchIndex + 1} of ` : ''}${matches.length} matching ${matches.length === 1 ? 'page' : 'pages'}`;
    const guide = [
      components.search,
      components.tools,
      components.export,
      ...(this.tool === 'pages' ? [components.pages] : []),
    ];
    return html`
      <div class="component-stage">
        <section class="document-workspace" aria-label="Document review">
          <header class="document-header">
            <h3 class="document-title">Creative brief</h3>
            <div class="document-searchbar">
              <div class="component-anchor document-search">
                ${renderComponentAnnotation(components.search)}
                <swc-text-field
                  accessible-label="Find in document"
                  placeholder="Find in document"
                  maxlength="120"
                  .value=${this.query}
                  @input=${this.search}
                ></swc-text-field>
              </div>
              <output aria-label="Search results">${searchStatus}</output>
              <swc-action-button
                size="s"
                quiet
                accessible-label="Previous match"
                ?disabled=${!matches.length}
                @click=${this.previousMatch}
              >
                ${icon('m15 6-6 6 6 6')}
              </swc-action-button>
              <swc-action-button
                size="s"
                quiet
                accessible-label="Next match"
                ?disabled=${!matches.length}
                @click=${this.nextMatch}
              >
                ${icon('m9 6 6 6-6 6')}
              </swc-action-button>
            </div>
            <div class="document-header-actions">
              <div class="component-anchor document-export">
                ${renderComponentAnnotation(components.export)}
                <swc-button
                  size="s"
                  variant="accent"
                  @click=${this.exportReview}
                >
                  Export review
                </swc-button>
              </div>
              ${renderExpandButton('Document review')}
            </div>
          </header>
          <div class="document-editor">
            <aside
              class="document-sidebar"
              aria-label="Document tools panel"
              tabindex="0"
            >
              ${this.renderSidebar()}
            </aside>
            <div class="component-anchor document-toolrail">
              ${renderComponentAnnotation(components.tools)}
              <swc-action-group
                accessible-label="Document tools"
                .orientation=${this.compact ? 'horizontal' : 'vertical'}
              >
                ${tools.map(
                  (tool) => html`
                    <swc-action-button
                      id=${`document-tool-${tool.id}`}
                      quiet
                      class=${this.tool === tool.id ? 'is-active' : ''}
                      accessible-label=${`${tool.label}${this.tool === tool.id ? ' (current)' : ''}`}
                      data-tool=${tool.id}
                      @click=${this.changeTool}
                    >
                      ${icon(tool.path)}
                    </swc-action-button>
                  `
                )}
              </swc-action-group>
              ${tools.map(
                (tool) => html`
                  <swc-tooltip for=${`document-tool-${tool.id}`}>
                    ${tool.label}
                  </swc-tooltip>
                `
              )}
            </div>
            <div
              class="document-viewport"
              role="region"
              aria-label="Document canvas"
              tabindex="0"
            >
              <div class="document-canvas">
                <div
                  class="document-sheet-size"
                  style=${`inline-size: ${paperWidth * this.currentZoom}px; block-size: ${this.paperHeight * this.currentZoom}px;`}
                >
                  <article
                    class="document-paper"
                    aria-label=${`Page ${this.pageIndex + 1}: ${this.page.section}`}
                    style=${`transform: scale(${this.currentZoom})`}
                  >
                    <div class="document-paper-masthead">
                      <strong>
                        FORM
                        <span>/</span>
                        STUDIO
                      </strong>
                      <span>
                        Creative brief /
                        ${String(this.pageIndex + 1).padStart(2, '0')}
                      </span>
                    </div>
                    <div class="document-paper-heading">
                      <span>${this.page.section}</span>
                      <h4>${this.highlight(this.page.heading)}</h4>
                    </div>
                    ${this.page.body.split('\n\n').map(
                      (paragraph) => html`
                        <p>${this.highlight(paragraph)}</p>
                      `
                    )}
                    <div class="document-paper-visual">
                      <img src=${this.page.image} alt="" />
                      <span aria-hidden="true">
                        A different
                        <br />
                        point of view.
                      </span>
                    </div>
                    <h5>${this.highlight(this.page.detailHeading)}</h5>
                    <ul>
                      ${this.page.details.map(
                        (detail) => html`
                          <li>${this.highlight(detail)}</li>
                        `
                      )}
                    </ul>
                    <footer>
                      <span>FORM / Collection notes</span>
                      <span>
                        ${String(this.pageIndex + 1).padStart(2, '0')}
                      </span>
                    </footer>
                  </article>
                </div>
              </div>
            </div>
            <div
              class="document-navigation"
              role="group"
              aria-label="Page and zoom controls"
            >
              <swc-action-button
                id="document-previous"
                quiet
                accessible-label="Previous page"
                ?disabled=${this.pageIndex === 0}
                @click=${this.previousPage}
              >
                ${icon('m6 15 6-6 6 6')}
              </swc-action-button>
              <output aria-label="Document page">
                ${this.pageIndex + 1}
                <span>of ${this.pages.length}</span>
              </output>
              <swc-action-button
                id="document-next"
                quiet
                accessible-label="Next page"
                ?disabled=${this.pageIndex === this.pages.length - 1}
                @click=${this.nextPage}
              >
                ${icon('m6 9 6 6 6-6')}
              </swc-action-button>
              <hr />
              <swc-action-button
                id="document-zoom-in"
                quiet
                accessible-label="Zoom in"
                ?disabled=${this.currentZoom >= 2}
                @click=${this.zoomIn}
              >
                ${icon('M12 5v14M5 12h14')}
              </swc-action-button>
              <span class="document-zoom-label">
                ${this.zoom === 'fit' ? 'Fit' : `${this.zoom * 100}%`}
              </span>
              <swc-action-button
                id="document-zoom-out"
                quiet
                accessible-label="Zoom out"
                ?disabled=${this.currentZoom <= 0.5}
                @click=${this.zoomOut}
              >
                ${icon('M5 12h14')}
              </swc-action-button>
              <swc-action-button
                id="document-fit"
                quiet
                accessible-label="Fit page"
                @click=${this.fitPage}
              >
                ${icon('M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6')}
              </swc-action-button>
              <swc-action-button
                id="document-actual"
                quiet
                size="s"
                accessible-label="Actual size (100%)"
                @click=${this.actualSize}
              >
                1:1
              </swc-action-button>
              <swc-tooltip for="document-previous">Previous page</swc-tooltip>
              <swc-tooltip for="document-next">Next page</swc-tooltip>
              <swc-tooltip for="document-zoom-in">Zoom in</swc-tooltip>
              <swc-tooltip for="document-zoom-out">Zoom out</swc-tooltip>
              <swc-tooltip for="document-fit">Fit page</swc-tooltip>
              <swc-tooltip for="document-actual">
                Actual size (100%)
              </swc-tooltip>
            </div>
          </div>
          <footer class="document-footer">
            <span>Changes stay in this tab</span>
            <span>
              ${this.comments.filter((comment) => !comment.resolved).length}
              open comments
            </span>
          </footer>
          <div
            class="document-announcement visually-hidden"
            role="status"
            aria-label="Document activity"
          >
            ${this.notice}
          </div>
          ${this.error
            ? html`
                <p class="document-error" role="alert">${this.error}</p>
              `
            : nothing}
        </section>
        ${renderComponentGuide(guide)}
      </div>
    `;
  }
}

customElements.define('website-document-review', WebsiteDocumentReview);
