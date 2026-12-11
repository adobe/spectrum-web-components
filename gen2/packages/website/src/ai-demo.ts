/**
 * Copyright 2026 Adobe. All rights reserved.
 * Licensed under the Apache License, Version 2.0.
 */
import { html, LitElement, nothing } from 'lit';
import { repeat } from 'lit/directives/repeat.js';

import {
  filesToAttachments,
  revokeAttachment,
  revokeAttachments,
  type UploadAttachmentData,
} from '@adobe/spectrum-wc/patterns/ai-toolkit/upload-attachment';

import '@adobe/spectrum-wc/components/action-button/swc-action-button.js';
import '@adobe/spectrum-wc/components/asset/swc-asset.js';
import '@adobe/spectrum-wc/components/card/swc-card.js';
import '@adobe/spectrum-wc/patterns/ai-toolkit/conversation-thread/swc-conversation-thread.js';
import '@adobe/spectrum-wc/patterns/ai-toolkit/conversation-turn/swc-conversation-turn.js';
import '@adobe/spectrum-wc/patterns/ai-toolkit/user-message/swc-user-message.js';
import '@adobe/spectrum-wc/patterns/ai-toolkit/system-message/swc-system-message.js';
import '@adobe/spectrum-wc/patterns/ai-toolkit/prompt-field/swc-prompt-field.js';
import '@adobe/spectrum-wc/patterns/ai-toolkit/response-status/swc-response-status.js';
import '@adobe/spectrum-wc/patterns/ai-toolkit/message-feedback/swc-message-feedback.js';
import '@adobe/spectrum-wc/patterns/ai-toolkit/suggestion/swc-suggestion-group.js';
import '@adobe/spectrum-wc/patterns/ai-toolkit/suggestion-item/swc-suggestion-item.js';
import '@adobe/spectrum-wc/patterns/ai-toolkit/upload-attachment/swc-upload-attachment.js';

import { projectArtwork } from './artwork.js';

import './ai-demo.css';

const visualDirections = [
  {
    name: 'Soft signals',
    image: projectArtwork.ribbon,
    description: 'Quiet color and flowing glass forms',
    launch:
      'Meet Soft signals: flowing glass, quiet color, and a softer way to see the everyday.',
  },
  {
    name: 'Light play',
    image: projectArtwork.orbit,
    description: 'Playful curves and unexpected reflections',
    launch:
      'Meet Light play: a brighter collection of playful curves, unexpected reflections, and everyday moments seen anew.',
  },
  {
    name: 'Common ground',
    image: projectArtwork.layers,
    description: 'Layered color and sculptural landscapes',
    launch:
      'Meet Common ground: layered color and sculptural landscapes that bring a fresh perspective to familiar places.',
  },
  {
    name: 'New wave',
    image: projectArtwork.wave,
    description: 'Fluid shapes and a fresh sense of movement',
    launch:
      'Meet New wave: fluid shapes and luminous color, bringing a fresh sense of movement to your next chapter.',
  },
];

type VisualDirection = (typeof visualDirections)[number];

type Turn = {
  id: number;
  role: 'user' | 'system';
  text: string;
  attachments?: UploadAttachmentData[];
  status?: 'active' | 'complete' | 'stopped';
  feedback?: 'positive' | 'negative';
  visualDirections?: boolean;
  selectedDirection?: string;
};

const prompts = [
  'Explore visual directions',
  'Name this collection',
  'Write a creative brief',
  'Suggest a launch description',
];

const toolkitDocumentationUrl =
  'https://spectrum-web-components.adobe.com/?path=/docs/patterns-ai-toolkit-conversational-pattern-overview--docs';

const toolkitComponents = {
  thread: {
    label: 'Conversation thread',
    slug: 'conversation-thread',
    description:
      'Groups messages and provides keyboard navigation between turns.',
  },
  suggestions: {
    label: 'Suggestion group',
    slug: 'suggestion-group',
    description: 'Offers follow-up prompts with interactive Suggestion items.',
  },
  prompt: {
    label: 'Prompt field',
    slug: 'prompt-field',
    description: 'Composes prompts, stages attachments, and stops generation.',
  },
  feedback: {
    label: 'Message feedback',
    slug: 'message-feedback',
    description: 'Collects positive or negative feedback on a response.',
  },
  attachment: {
    label: 'Upload attachment',
    slug: 'upload-attachment',
    description: 'Previews local files in the composer and sent messages.',
  },
};

const toolkitComponentUrl = (slug: string) =>
  `https://spectrum-web-components.adobe.com/?path=/docs/patterns-ai-toolkit-${slug}--docs`;

const welcome = (): Turn => ({
  id: 0,
  role: 'system',
  text: "Let's make something of it. Explore collection names, shape a creative brief, or find the words for your next launch.",
});

function demoReply(prompt: string, direction?: VisualDirection): string {
  if (/visual directions/i.test(prompt)) {
    return 'Four visual directions from the artwork collection. Choose one to take it further.';
  }
  if (/brief/i.test(prompt)) {
    if (direction) {
      return `Objective: Bring ${direction.name} to life.\nDirection: ${direction.description}.\nAudience: Curious creatives looking for a fresh perspective.\nDeliverable: An expressive image collection for a launch campaign.`;
    }
    return 'Objective: Turn everyday light into something unexpected.\nDirection: Translucent glass, soft gradients, and playful sculptural forms.\nAudience: Curious creatives looking for a fresh perspective.\nDeliverable: A small collection of expressive images for a launch campaign.';
  }
  if (/description|launch/i.test(prompt)) {
    if (direction) {
      return direction.launch;
    }
    return 'Meet Soft signals: a collection of glass sculptures that catches the light and changes the mood. Soft color, unexpected shapes, and a little room for imagination.';
  }
  if (/name|collection/i.test(prompt)) {
    if (direction) {
      return `A name for this direction: ${direction.name}.\n${direction.description}, with room for imagination.`;
    }
    return 'Three directions for the collection:\nSoft signals: quiet color, expressive forms.\nLight play: a brighter, more playful direction.\nThrough the looking glass: a little curiosity and discovery.';
  }
  return 'This example offers prepared starting points: visual directions, collection names, a creative brief, or a launch description. Choose a suggestion to explore one.';
}

class WebsiteAiDemo extends LitElement {
  public static override properties = {
    turns: { state: true },
    draft: { state: true },
    attachments: { state: true },
    generating: { state: true },
    announcement: { state: true },
    error: { state: true },
    selectedDirection: { state: true },
    feedbackOffset: { state: true },
    attachmentOffset: { state: true },
  };

  private turns: Turn[] = [welcome()];
  private draft = '';
  private attachments: UploadAttachmentData[] = [];
  private generating = false;
  private announcement = '';
  private error = '';
  private nextId = 1;
  private responseTimer?: ReturnType<typeof setTimeout>;
  private selectedDirection?: VisualDirection;
  private feedbackOffset?: number;
  private attachmentOffset?: number;
  private annotationFrame?: number;
  private readonly annotationObserver = new ResizeObserver(() =>
    this.scheduleAnnotations()
  );

  protected override createRenderRoot(): HTMLElement {
    return this;
  }

  public override connectedCallback(): void {
    super.connectedCallback();
    void this.updateComplete.then(() => {
      if (this.isConnected) {
        this.querySelectorAll(
          '.assistant-shell, .assistant-messages, swc-conversation-thread, swc-prompt-field'
        ).forEach((element) => this.annotationObserver.observe(element));
        this.scheduleAnnotations();
      }
    });
  }

  protected override updated(): void {
    this.scheduleAnnotations();
  }

  public override disconnectedCallback(): void {
    this.annotationObserver.disconnect();
    if (this.annotationFrame !== undefined) {
      cancelAnimationFrame(this.annotationFrame);
      this.annotationFrame = undefined;
    }
    this.clearResponseTimer();
    this.releaseAttachments();
    super.disconnectedCallback();
  }

  private scheduleAnnotations(): void {
    if (!this.isConnected || this.annotationFrame !== undefined) {
      return;
    }
    this.annotationFrame = requestAnimationFrame(() => {
      this.annotationFrame = undefined;
      this.measureAnnotations();
    });
  }

  private measureAnnotations(): void {
    const shell = this.querySelector('.assistant-shell');
    const messages = this.querySelector('.assistant-messages');
    if (!shell || !messages) {
      return;
    }
    const shellRect = shell.getBoundingClientRect();
    const viewport = messages.getBoundingClientRect();
    const visibleTarget = (selector: string) =>
      Array.from(messages.querySelectorAll(selector))
        .reverse()
        .find((element) => {
          const rect = element.getBoundingClientRect();
          return (
            rect.height > 0 &&
            rect.top >= viewport.top &&
            rect.bottom <= viewport.bottom
          );
        });
    const offset = (element?: Element | null) => {
      const rect = element?.getBoundingClientRect();
      return rect
        ? Math.round(rect.top + rect.height / 2 - shellRect.top)
        : undefined;
    };
    const threadOffset = offset(
      this.querySelector('.assistant-thread-anchor > .component-label')
    );
    const feedbackOffset = offset(visibleTarget('swc-message-feedback'));
    const attachmentOffset = offset(
      this.querySelector('swc-prompt-field swc-upload-attachment') ??
        visibleTarget('swc-upload-attachment')
    );
    const overlaps = (a?: number, b?: number) =>
      a !== undefined && b !== undefined && Math.abs(a - b) < 40;
    this.feedbackOffset = overlaps(feedbackOffset, threadOffset)
      ? undefined
      : feedbackOffset;
    this.attachmentOffset =
      overlaps(attachmentOffset, threadOffset) ||
      overlaps(attachmentOffset, this.feedbackOffset)
        ? undefined
        : attachmentOffset;
  }

  private clearResponseTimer(): void {
    clearTimeout(this.responseTimer);
    this.responseTimer = undefined;
  }

  private releaseAttachments(): void {
    revokeAttachments(this.attachments);
    this.turns.forEach((turn) => revokeAttachments(turn.attachments ?? []));
  }

  private focusPrompt(): void {
    this.querySelector('swc-prompt-field')
      ?.shadowRoot?.querySelector<HTMLTextAreaElement>('textarea')
      ?.focus();
  }

  private scrollConversation(): void {
    const messages = this.querySelector('.assistant-messages');
    if (messages) {
      messages.scrollTop = messages.scrollHeight;
    }
  }

  private async submitPrompt(prompt: string): Promise<void> {
    const text = prompt.trim();
    if (this.generating || (!text && !this.attachments.length)) {
      return;
    }
    const id = this.nextId++;
    const direction = this.selectedDirection;
    this.turns = [
      ...this.turns,
      {
        id: this.nextId++,
        role: 'user',
        text,
        attachments: this.attachments,
      },
      { id, role: 'system', text: '', status: 'active' },
    ];
    this.attachments = [];
    this.draft = '';
    this.error = '';
    this.generating = true;
    this.announcement = 'Preparing a response.';
    this.responseTimer = setTimeout(async () => {
      const messages = this.querySelector('.assistant-messages');
      const pinned =
        !messages ||
        messages.scrollHeight - messages.scrollTop - messages.clientHeight < 48;
      const reply = demoReply(text, direction);
      this.turns = this.turns.map((turn) =>
        turn.id === id
          ? {
              ...turn,
              text: reply,
              status: 'complete',
              visualDirections: /visual directions/i.test(text),
              selectedDirection: direction?.name,
            }
          : turn
      );
      this.responseTimer = undefined;
      this.generating = false;
      this.announcement = `Response ready. ${reply}`;
      await this.updateComplete;
      if (pinned) {
        this.scrollConversation();
      }
    }, 1800);
    await this.updateComplete;
    this.focusPrompt();
    this.scrollConversation();
  }

  private async stopGeneration(): Promise<void> {
    this.clearResponseTimer();
    this.turns = this.turns.map((turn) =>
      turn.status === 'active'
        ? {
            ...turn,
            status: 'stopped',
            text: 'Response stopped. Try another prompt.',
          }
        : turn
    );
    this.generating = false;
    this.announcement = 'Response stopped.';
    await this.updateComplete;
    this.focusPrompt();
  }

  private async reset(): Promise<void> {
    this.clearResponseTimer();
    this.releaseAttachments();
    this.turns = [welcome()];
    this.attachments = [];
    this.draft = '';
    this.error = '';
    this.generating = false;
    this.selectedDirection = undefined;
    this.announcement = 'Conversation cleared.';
    await this.updateComplete;
    this.focusPrompt();
    this.scrollConversation();
  }

  private async addFiles(files: Iterable<File>): Promise<void> {
    this.attachments = [...this.attachments, ...filesToAttachments(files)];
    this.error = '';
    this.announcement = `${this.attachments.length} local attachments. Files are not uploaded or analyzed.`;
    await this.updateComplete;
    this.focusPrompt();
  }

  private handleFileSelection(event: Event): void {
    if (event.currentTarget instanceof HTMLInputElement) {
      void this.addFiles(event.currentTarget.files ?? []);
      event.currentTarget.value = '';
    }
  }

  private async dismissAttachment(id: string): Promise<void> {
    const attachment = this.attachments.find((item) => item.id === id);
    if (attachment) {
      revokeAttachment(attachment);
      this.attachments = this.attachments.filter((item) => item.id !== id);
      this.announcement = `${attachment.name} removed.`;
      await this.updateComplete;
      this.focusPrompt();
    }
  }

  private previewFailed(attachment: UploadAttachmentData): void {
    revokeAttachment(attachment);
    const withoutPreview = (item: UploadAttachmentData) =>
      item.id === attachment.id ? { ...item, thumbnailUrl: undefined } : item;
    this.attachments = this.attachments.map(withoutPreview);
    this.turns = this.turns.map((turn) => ({
      ...turn,
      attachments: turn.attachments?.map(withoutPreview),
    }));
    this.error = `Cannot preview ${attachment.name}. The file remains attached locally and will not be analyzed.`;
  }

  private handlePreviewError(event: Event): void {
    if (event.currentTarget instanceof HTMLImageElement) {
      const id = event.currentTarget.dataset.attachmentId;
      const attachment = [
        ...this.attachments,
        ...this.turns.flatMap((turn) => turn.attachments ?? []),
      ].find((item) => item.id === id);
      if (attachment) {
        this.previewFailed(attachment);
      }
    }
  }

  private handleDismiss(event: CustomEvent<{ attachment: HTMLElement }>): void {
    const id = event.detail.attachment.dataset.attachmentId;
    if (id) {
      void this.dismissAttachment(id);
    }
  }

  private handleSuggestion(event: CustomEvent<{ label: string }>): void {
    void this.submitPrompt(event.detail.label);
  }

  private selectDirection(event: Event): void {
    if (!(event.currentTarget instanceof HTMLElement) || this.generating) {
      return;
    }
    const { directionName, turnId } = event.currentTarget.dataset;
    const direction = visualDirections.find(
      (item) => item.name === directionName
    );
    if (direction) {
      this.selectedDirection = direction;
      this.turns = this.turns.map((turn) =>
        String(turn.id) === turnId
          ? { ...turn, selectedDirection: direction.name }
          : turn
      );
      this.announcement = `${direction.name} selected. Follow-up prompts now use this direction.`;
    }
  }

  private handleFeedback(
    event: CustomEvent<{ status?: 'positive' | 'negative' }>
  ): void {
    if (event.currentTarget instanceof HTMLElement) {
      const id = event.currentTarget.dataset.turnId;
      this.turns = this.turns.map((turn) =>
        String(turn.id) === id
          ? { ...turn, feedback: event.detail.status }
          : turn
      );
      this.announcement = event.detail.status
        ? 'Feedback saved for this session only.'
        : 'Feedback cleared.';
    }
  }

  private handlePromptInput(event: CustomEvent<{ value: string }>): void {
    this.draft = event.detail.value;
  }

  private handlePromptSubmit(event: CustomEvent<{ value: string }>): void {
    void this.submitPrompt(event.detail.value);
  }

  private openFilePicker(): void {
    this.querySelector<HTMLInputElement>('input[type="file"]')?.click();
  }

  private handleDrop(event: CustomEvent<{ files: File[] }>): void {
    void this.addFiles(event.detail.files);
  }

  private renderAttachment(attachment: UploadAttachmentData, sent: boolean) {
    return html`
      <swc-upload-attachment
        slot=${sent ? 'thumbnail' : 'attachment'}
        type="media"
        ?dismissible=${!sent}
        accessible-label=${attachment.name}
        data-attachment-id=${attachment.id}
        @swc-upload-attachment-dismiss=${this.handleDismiss}
      >
        <span slot="title">${attachment.name}</span>
        <span slot="subtitle">${attachment.sizeLabel}</span>
        ${attachment.thumbnailUrl
          ? html`
              <swc-asset slot="thumbnail">
                <img
                  src=${attachment.thumbnailUrl}
                  alt=${attachment.name}
                  data-attachment-id=${attachment.id}
                  @error=${this.handlePreviewError}
                />
              </swc-asset>
            `
          : html`
              <span slot="thumbnail" class="assistant-file-kind">
                ${attachment.badgeLabel ?? 'File'}
              </span>
            `}
      </swc-upload-attachment>
    `;
  }

  private renderSuggestions() {
    const suggestions = this.selectedDirection
      ? [
          'Name this direction',
          'Write a launch description',
          'Explore visual directions',
        ]
      : prompts;
    return html`
      <swc-suggestion-group>
        ${suggestions.map(
          (prompt) => html`
            <swc-suggestion-item @swc-suggestion=${this.handleSuggestion}>
              ${prompt}
            </swc-suggestion-item>
          `
        )}
      </swc-suggestion-group>
    `;
  }

  private renderVisualDirections(turn: Turn) {
    return html`
      <div
        class="assistant-visual-grid"
        role="group"
        aria-label="Visual directions"
      >
        ${visualDirections.map(
          (direction) => html`
            <swc-card
              selectable
              size="s"
              ?disabled=${this.generating}
              role="button"
              aria-label=${`Use ${direction.name}`}
              aria-pressed=${turn.selectedDirection === direction.name}
              data-direction-name=${direction.name}
              data-turn-id=${turn.id}
              @swc-card-click=${this.selectDirection}
            >
              <swc-asset slot="preview" width="100%" height="88px">
                <img
                  src=${direction.image}
                  alt=${direction.description}
                  width="459"
                  height="384"
                />
              </swc-asset>
              <span slot="title">${direction.name}</span>
            </swc-card>
          `
        )}
      </div>
    `;
  }

  private renderAnnotation(component: keyof typeof toolkitComponents) {
    const { label, slug, description } = toolkitComponents[component];
    return html`
      <a
        class="component-label"
        href=${toolkitComponentUrl(slug)}
        target="_blank"
        rel="noopener noreferrer"
        title=${`${description} Opens documentation in a new tab.`}
      >
        ${label}
      </a>
    `;
  }

  private renderTurn(turn: Turn) {
    return html`
      <swc-conversation-turn type=${turn.role}>
        ${turn.role === 'user'
          ? html`
              ${turn.attachments?.length
                ? html`
                    <swc-user-message type="media">
                      ${turn.attachments.map((attachment) =>
                        this.renderAttachment(attachment, true)
                      )}
                    </swc-user-message>
                  `
                : nothing}
              ${turn.text
                ? html`
                    <swc-user-message>${turn.text}</swc-user-message>
                  `
                : nothing}
            `
          : html`
              <swc-system-message>
                ${turn.status
                  ? html`
                      <swc-response-status
                        slot="status"
                        status=${turn.status}
                      ></swc-response-status>
                    `
                  : nothing}
                <p class="assistant-response">${turn.text}</p>
                ${turn.visualDirections
                  ? this.renderVisualDirections(turn)
                  : nothing}
                ${turn.status === 'complete' && turn === this.turns.at(-1)
                  ? html`
                      <swc-message-feedback
                        slot="feedback"
                        .status=${turn.feedback}
                        data-turn-id=${turn.id}
                        @swc-message-feedback-change=${this.handleFeedback}
                      ></swc-message-feedback>
                    `
                  : nothing}
              </swc-system-message>
            `}
      </swc-conversation-turn>
    `;
  }

  protected override render() {
    return html`
      <section class="assistant-section" aria-labelledby="assistant-title">
        <div class="assistant-intro">
          <p class="eyebrow">AI toolkit</p>
          <h2 id="assistant-title">An idea, a conversation away.</h2>
          <p>
            Build AI experiences with a toolkit of composable web components.
            Bring prompts, conversations, attachments, and feedback together,
            with your choice of AI model.
          </p>
          <a
            class="text-link assistant-toolkit-link"
            href=${toolkitDocumentationUrl}
            target="_blank"
            rel="noopener noreferrer"
            title="Opens documentation in a new tab."
          >
            Explore the AI toolkit
            <span aria-hidden="true">&nearr;</span>
          </a>
        </div>
        <div class="assistant-stage">
          <div
            class="assistant-shell"
            role="region"
            aria-label="Creative assistant"
          >
            <header class="assistant-header">
              <span>Creative assistant</span>
              <swc-action-button @click=${this.reset}>
                Start over
              </swc-action-button>
            </header>
            <div class="component-anchor assistant-thread-anchor">
              <div
                class="assistant-messages"
                @scroll=${this.scheduleAnnotations}
              >
                <swc-conversation-thread>
                  ${repeat(
                    this.turns,
                    (turn) => turn.id,
                    (turn) => this.renderTurn(turn)
                  )}
                </swc-conversation-thread>
              </div>
              ${this.renderAnnotation('thread')}
            </div>
            ${!this.generating
              ? html`
                  <div class="component-anchor assistant-suggestions">
                    ${this.renderSuggestions()}
                    ${this.renderAnnotation('suggestions')}
                  </div>
                `
              : nothing}
            <div class="component-anchor assistant-composer">
              <swc-prompt-field
                .value=${this.draft}
                ?generating=${this.generating}
                animate-loader
                size="s"
                variant="balanced"
                accessible-label="Creative prompt"
                placeholder="What would you like to create?"
                upload-accessible-label="Attach files"
                @swc-prompt-field-input=${this.handlePromptInput}
                @swc-prompt-field-submit=${this.handlePromptSubmit}
                @swc-prompt-field-stop=${this.stopGeneration}
                @swc-prompt-field-upload-click=${this.openFilePicker}
                @swc-prompt-field-drop=${this.handleDrop}
              >
                ${repeat(
                  this.attachments,
                  (attachment) => attachment.id,
                  (attachment) => this.renderAttachment(attachment, false)
                )}
              </swc-prompt-field>
              ${this.renderAnnotation('prompt')}
              <input
                type="file"
                multiple
                hidden
                @change=${this.handleFileSelection}
              />
              <p class="assistant-error" role="alert">${this.error}</p>
            </div>
            ${this.feedbackOffset !== undefined
              ? html`
                  <div
                    class="component-anchor assistant-context-pointer"
                    style=${`inset-block-start: ${this.feedbackOffset}px`}
                  >
                    ${this.renderAnnotation('feedback')}
                  </div>
                `
              : nothing}
            ${this.attachmentOffset !== undefined
              ? html`
                  <div
                    class="component-anchor assistant-context-pointer"
                    style=${`inset-block-start: ${this.attachmentOffset}px`}
                  >
                    ${this.renderAnnotation('attachment')}
                  </div>
                `
              : nothing}
          </div>
          <aside
            class="component-guide assistant-component-guide"
            aria-label="AI toolkit components in this example"
          >
            <h3>AI toolkit components</h3>
            <p>Links open component documentation in a new tab.</p>
            <ul>
              ${Object.entries(toolkitComponents)
                .filter(
                  ([key]) =>
                    (key !== 'feedback' ||
                      this.turns.at(-1)?.status === 'complete') &&
                    (key !== 'attachment' ||
                      this.attachments.length > 0 ||
                      this.turns.some((turn) => turn.attachments?.length))
                )
                .map(
                  ([, { label, slug, description }]) => html`
                    <li>
                      <a
                        href=${toolkitComponentUrl(slug)}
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
          <p class="visually-hidden" role="status" aria-atomic="true">
            ${this.announcement}
          </p>
        </div>
      </section>
    `;
  }
}

customElements.define('website-ai-demo', WebsiteAiDemo);
