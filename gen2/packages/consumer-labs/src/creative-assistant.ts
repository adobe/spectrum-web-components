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
import '@adobe/spectrum-wc/components/button/swc-button.js';
import '@adobe/spectrum-wc/components/card/swc-card.js';
import '@adobe/spectrum-wc/components/close-button/swc-close-button.js';
import '@adobe/spectrum-wc/patterns/ai-toolkit/ai-button/swc-ai-button.js';
import '@adobe/spectrum-wc/patterns/ai-toolkit/conversation-thread/swc-conversation-thread.js';
import '@adobe/spectrum-wc/patterns/ai-toolkit/conversation-turn/swc-conversation-turn.js';
import '@adobe/spectrum-wc/patterns/ai-toolkit/message-feedback/swc-message-feedback.js';
import '@adobe/spectrum-wc/patterns/ai-toolkit/message-sources/swc-message-sources.js';
import '@adobe/spectrum-wc/patterns/ai-toolkit/pixel-loader/swc-pixel-loader.js';
import '@adobe/spectrum-wc/patterns/ai-toolkit/prompt-field/swc-prompt-field.js';
import '@adobe/spectrum-wc/patterns/ai-toolkit/response-status/swc-response-status.js';
import '@adobe/spectrum-wc/patterns/ai-toolkit/suggestion/swc-suggestion-group.js';
import '@adobe/spectrum-wc/patterns/ai-toolkit/suggestion-item/swc-suggestion-item.js';
import '@adobe/spectrum-wc/patterns/ai-toolkit/system-message/swc-system-message.js';
import '@adobe/spectrum-wc/patterns/ai-toolkit/thread-alert/swc-thread-alert.js';
import '@adobe/spectrum-wc/patterns/ai-toolkit/upload-attachment/swc-upload-attachment.js';
import '@adobe/spectrum-wc/patterns/ai-toolkit/user-message/swc-user-message.js';

import { artwork } from './artwork.js';
import { library, type LibraryAsset } from './library-state.js';

interface Turn {
  id: number;
  role: 'user' | 'system';
  text: string;
  attachments?: UploadAttachmentData[];
  status?: 'active' | 'complete' | 'stopped';
  visuals?: boolean;
  feedback?: 'positive' | 'negative';
  libraryAsset?: LibraryAsset;
}
const welcome = (): Turn => ({
  id: 0,
  role: 'system',
  text: 'Start with a spark. Explore visual directions, name a collection, or shape a launch caption.',
});

class LabCreativeAssistant extends LitElement {
  public static override properties = {
    turns: { state: true },
    draft: { state: true },
    attachments: { state: true },
    generating: { state: true },
    selected: { state: true },
    announcement: { state: true },
    error: { state: true },
    reference: { state: true },
    failNext: { state: true },
    failed: { state: true },
  };
  private turns: Turn[] = [welcome()];
  private draft = '';
  private attachments: UploadAttachmentData[] = [];
  private generating = false;
  private selected = '';
  private announcement = '';
  private error = '';
  private nextId = 1;
  private responseTimer?: ReturnType<typeof setTimeout>;
  private reference = library.takeReference();
  private failNext = false;
  private failed = false;
  private lastPrompt = '';

  protected override createRenderRoot(): HTMLElement {
    return this;
  }

  public override disconnectedCallback(): void {
    clearTimeout(this.responseTimer);
    this.releaseAttachments();
    super.disconnectedCallback();
  }

  private releaseAttachments(): void {
    revokeAttachments(this.attachments);
    this.turns.forEach((turn) => revokeAttachments(turn.attachments ?? []));
  }

  private submit(text: string): void {
    if (
      this.generating ||
      (!text.trim() && !this.attachments.length && !this.reference)
    ) {
      return;
    }
    const id = this.nextId++;
    const prompt = text.trim();
    this.turns = [
      ...this.turns,
      {
        id: this.nextId++,
        role: 'user',
        text: prompt,
        attachments: this.attachments,
        libraryAsset: this.reference,
      },
      { id, role: 'system', text: '', status: 'active' },
    ];
    this.attachments = [];
    this.reference = undefined;
    this.draft = '';
    this.generateResponse(id, prompt);
  }

  private generateResponse(id: number, prompt: string): void {
    this.generating = true;
    this.error = '';
    this.failed = false;
    this.lastPrompt = prompt;
    const fail = this.failNext;
    this.failNext = false;
    this.announcement = 'Preparing a simulated response.';
    this.responseTimer = setTimeout(() => {
      if (fail) {
        this.turns = this.turns.map((turn) =>
          turn.id === id
            ? { ...turn, text: 'No result was generated.', status: 'stopped' }
            : turn
        );
        this.generating = false;
        this.responseTimer = undefined;
        this.failed = true;
        this.announcement =
          'Simulated generation failed. Try again or dismiss the error.';
        return;
      }
      const visuals = /visual|direction|image|create|generate/i.test(prompt);
      const direction = this.selected || 'Soft signals';
      const reply = visuals
        ? 'Four prepared visual directions from our local artwork collection. Pick one to take it further.'
        : /name|collection/i.test(prompt)
          ? `Try "${direction}": a collection shaped by translucent glass, expressive color, and a fresh perspective.`
          : /caption|launch/i.test(prompt)
            ? `Meet ${direction}. A little light, a little color, a new way to see the everyday.`
            : 'This demo offers prepared visual directions, collection names, and launch captions. Choose a suggestion to explore one. References stay local and are not analyzed.';
      this.turns = this.turns.map((turn) =>
        turn.id === id
          ? { ...turn, text: reply, status: 'complete', visuals }
          : turn
      );
      this.generating = false;
      this.responseTimer = undefined;
      this.announcement = 'Simulated response ready.';
    }, 900);
  }

  private handleInput(event: CustomEvent<{ value: string }>): void {
    this.draft = event.detail.value;
  }
  private handleSubmit(event: CustomEvent<{ value: string }>): void {
    this.submit(event.detail.value);
  }
  private handleSuggestion(event: CustomEvent<{ label: string }>): void {
    this.submit(event.detail.label);
  }

  private stop(): void {
    clearTimeout(this.responseTimer);
    this.responseTimer = undefined;
    this.turns = this.turns.map((turn) =>
      turn.status === 'active'
        ? { ...turn, text: 'Response stopped.', status: 'stopped' }
        : turn
    );
    this.generating = false;
    this.announcement = 'Generation canceled.';
  }

  private reset(): void {
    clearTimeout(this.responseTimer);
    this.responseTimer = undefined;
    this.releaseAttachments();
    this.turns = [welcome()];
    this.attachments = [];
    this.draft = '';
    this.generating = false;
    this.selected = '';
    this.error = '';
    this.reference = undefined;
    this.failed = false;
    this.failNext = false;
    this.announcement = 'Conversation cleared.';
  }

  private selectDirection(event: Event): void {
    if (!(event.currentTarget instanceof HTMLElement)) {
      throw new TypeError('Expected a visual direction.');
    }
    const name = event.currentTarget.dataset.direction;
    if (!name || !artwork.some((item) => item.name === name)) {
      throw new Error('Unknown visual direction.');
    }
    this.selected = name;
    this.announcement = `${name} selected for follow-up prompts.`;
  }

  private generate(): void {
    this.submit('Explore visual directions');
  }

  private toggleFailure(event: Event): void {
    if (!(event.currentTarget instanceof HTMLInputElement)) {
      throw new TypeError('Expected the simulation control.');
    }
    this.failNext = event.currentTarget.checked;
  }

  private retry(): void {
    const response = this.turns.at(-1);
    if (!this.failed || response?.role !== 'system') {
      throw new Error('There is no failed response to retry.');
    }
    this.turns = this.turns.map((turn) =>
      turn === response ? { ...turn, text: '', status: 'active' } : turn
    );
    this.generateResponse(response.id, this.lastPrompt);
    this.focusReset();
  }

  private dismissFailure(): void {
    this.failed = false;
    this.focusReset();
  }

  private focusReset(): void {
    void this.updateComplete.then(() =>
      this.querySelector<HTMLElement>('#reset-assistant')?.focus()
    );
  }

  private dismissReference(): void {
    this.reference = undefined;
    this.announcement = 'Library reference removed.';
  }

  private renderLibraryReference(asset: LibraryAsset, sent = false) {
    return html`
      <swc-upload-attachment
        slot=${sent ? 'thumbnail' : 'attachment'}
        type="card"
        ?dismissible=${!sent}
        accessible-label=${asset.name}
        @swc-upload-attachment-dismiss=${this.dismissReference}
      >
        <span slot="title">${asset.name}</span>
        <span slot="subtitle">Library reference / Not analyzed</span>
        <img slot="thumbnail" src=${asset.src} alt="" />
      </swc-upload-attachment>
    `;
  }

  private openPicker(): void {
    const picker = this.querySelector<HTMLInputElement>('input[type="file"]');
    if (!picker) {
      throw new Error('The local reference picker is missing.');
    }
    picker.click();
  }

  private addFiles(files: Iterable<File>): void {
    this.attachments = [...this.attachments, ...filesToAttachments(files)];
    this.announcement =
      'References attached locally. Files are not uploaded or analyzed.';
  }

  private handleFiles(event: Event): void {
    if (!(event.currentTarget instanceof HTMLInputElement)) {
      throw new TypeError('Expected the reference picker.');
    }
    this.addFiles(event.currentTarget.files ?? []);
    event.currentTarget.value = '';
  }

  private handleDrop(event: CustomEvent<{ files: File[] }>): void {
    this.addFiles(event.detail.files);
  }

  private dismissAttachment(
    event: CustomEvent<{ attachment: HTMLElement }>
  ): void {
    const id = event.detail.attachment.dataset.attachmentId;
    const attachment = this.attachments.find((item) => item.id === id);
    if (!attachment) {
      throw new Error('The dismissed reference is missing.');
    }
    revokeAttachment(attachment);
    this.attachments = this.attachments.filter((item) => item.id !== id);
    this.announcement = 'Local reference removed.';
  }

  private previewError(event: Event): void {
    if (!(event.currentTarget instanceof HTMLImageElement)) {
      throw new TypeError('Expected a reference preview.');
    }
    const id = event.currentTarget.dataset.attachmentId;
    const attachment = [
      ...this.attachments,
      ...this.turns.flatMap((turn) => turn.attachments ?? []),
    ].find((item) => item.id === id);
    if (!attachment) {
      throw new Error('The reference preview is missing.');
    }
    revokeAttachment(attachment);
    const removePreview = (item: UploadAttachmentData) =>
      item.id === id ? { ...item, thumbnailUrl: undefined } : item;
    this.attachments = this.attachments.map(removePreview);
    this.turns = this.turns.map((turn) => ({
      ...turn,
      attachments: turn.attachments?.map(removePreview),
    }));
    this.error = `Cannot preview ${attachment.name}. It remains attached as a local file.`;
  }

  private feedback(
    event: CustomEvent<{ status?: 'positive' | 'negative' }>
  ): void {
    const latest = this.turns.at(-1);
    this.turns = this.turns.map((turn) =>
      turn === latest ? { ...turn, feedback: event.detail.status } : turn
    );
    this.announcement = 'Feedback updated for this visit.';
  }

  private renderAttachment(attachment: UploadAttachmentData, sent = false) {
    return html`
      <swc-upload-attachment
        slot=${sent ? 'thumbnail' : 'attachment'}
        type="card"
        ?dismissible=${!sent}
        accessible-label=${attachment.name}
        data-attachment-id=${attachment.id}
        @swc-upload-attachment-dismiss=${this.dismissAttachment}
      >
        <span slot="title">${attachment.name}</span>
        <span slot="subtitle">${attachment.sizeLabel} / Local reference</span>
        ${attachment.thumbnailUrl
          ? html`
              <img
                slot="thumbnail"
                src=${attachment.thumbnailUrl}
                alt=""
                data-attachment-id=${attachment.id}
                @error=${this.previewError}
              />
            `
          : html`
              <span slot="thumbnail">File</span>
            `}
      </swc-upload-attachment>
    `;
  }

  private renderTurn(turn: Turn) {
    return html`
      <swc-conversation-turn type=${turn.role}>
        ${turn.role === 'user'
          ? html`
              ${turn.attachments?.length || turn.libraryAsset
                ? html`
                    <swc-user-message type="media">
                      ${turn.attachments?.map((attachment) =>
                        this.renderAttachment(attachment, true)
                      )}
                      ${turn.libraryAsset
                        ? this.renderLibraryReference(turn.libraryAsset, true)
                        : nothing}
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
                        open
                        accessible-label="Generation steps"
                      >
                        <swc-response-status-step status="complete">
                          <span slot="label">Read the local brief</span>
                          <span slot="description">
                            No reference analysis or network request.
                          </span>
                        </swc-response-status-step>
                        <swc-response-status-step status=${turn.status}>
                          <span slot="label">Prepare a simulated response</span>
                        </swc-response-status-step>
                      </swc-response-status>
                    `
                  : nothing}
                <p>${turn.text}</p>
                ${turn.visuals
                  ? html`
                      <div
                        class="visual-directions"
                        role="group"
                        aria-label="Prepared visual directions"
                      >
                        ${artwork.map(
                          (item) => html`
                            <swc-card size="s">
                              <img
                                slot="preview"
                                src=${item.src}
                                alt=${item.description}
                              />
                              <span slot="title">${item.name}</span>
                              <swc-button
                                slot="footer"
                                size="s"
                                variant="secondary"
                                fill-style="outline"
                                data-direction=${item.name}
                                @click=${this.selectDirection}
                              >
                                Use ${item.name}
                              </swc-button>
                            </swc-card>
                          `
                        )}
                      </div>
                    `
                  : nothing}
                ${turn.status === 'complete' && turn === this.turns.at(-1)
                  ? html`
                      <swc-message-feedback
                        slot="feedback"
                        .status=${turn.feedback}
                        @swc-message-feedback-change=${this.feedback}
                      ></swc-message-feedback>
                    `
                  : nothing}
                ${turn.status === 'complete'
                  ? html`
                      <swc-message-sources slot="sources" label="Sources">
                        <a href="#library">Local asset library</a>
                        <a
                          href=${artwork[0].src}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          Prepared sample artwork
                        </a>
                      </swc-message-sources>
                    `
                  : nothing}
              </swc-system-message>
            `}
      </swc-conversation-turn>
    `;
  }

  protected override render() {
    return html`
      <div class="creative-title">
        <h1 tabindex="-1">AI assistant</h1>
        <swc-action-button id="reset-assistant" @click=${this.reset}>
          Start over
        </swc-action-button>
      </div>
      <p class="simulation-note">
        Simulated responses. No AI service is connected.
      </p>
      <div class="creative-chat">
        <div class="assistant-controls">
          <swc-ai-button ?disabled=${this.generating} @click=${this.generate}>
            Generate visual directions
          </swc-ai-button>
          <label class="checkbox">
            <input
              type="checkbox"
              .checked=${this.failNext}
              ?disabled=${this.generating}
              @change=${this.toggleFailure}
            />
            Fail next response
          </label>
        </div>
        ${this.generating
          ? html`
              <div class="generation-progress">
                <swc-pixel-loader
                  label="Preparing local directions"
                ></swc-pixel-loader>
                <span>Preparing a simulated response</span>
              </div>
            `
          : nothing}
        ${this.failed
          ? html`
              <swc-thread-alert variant="negative">
                <span>
                  Simulated generation failed. No service was contacted.
                </span>
                <swc-button slot="actions" @click=${this.retry}>
                  Try again
                </swc-button>
                <swc-close-button
                  slot="dismiss"
                  accessible-label="Dismiss generation error"
                  @click=${this.dismissFailure}
                ></swc-close-button>
              </swc-thread-alert>
            `
          : nothing}
        <div class="chat-history" role="region" aria-label="Conversation">
          <swc-conversation-thread>
            ${repeat(
              this.turns,
              (turn) => turn.id,
              (turn) => this.renderTurn(turn)
            )}
          </swc-conversation-thread>
        </div>
        ${this.selected
          ? html`
              <p class="selected-direction">
                Selected direction: ${this.selected}
              </p>
            `
          : nothing}
        <swc-suggestion-group>
          ${[
            'Explore visual directions',
            'Name this collection',
            'Write a launch caption',
          ].map(
            (prompt) => html`
              <swc-suggestion-item
                ?disabled=${this.generating}
                @swc-suggestion=${this.handleSuggestion}
              >
                ${prompt}
              </swc-suggestion-item>
            `
          )}
        </swc-suggestion-group>
        <swc-prompt-field
          .value=${this.draft}
          ?generating=${this.generating}
          animate-loader
          accessible-label="Creative prompt"
          upload-accessible-label="Attach references"
          placeholder="Describe what you imagine..."
          @swc-prompt-field-input=${this.handleInput}
          @swc-prompt-field-submit=${this.handleSubmit}
          @swc-prompt-field-stop=${this.stop}
          @swc-prompt-field-upload-click=${this.openPicker}
          @swc-prompt-field-drop=${this.handleDrop}
        >
          ${repeat(
            this.attachments,
            (attachment) => attachment.id,
            (attachment) => this.renderAttachment(attachment)
          )}
          ${this.reference
            ? this.renderLibraryReference(this.reference)
            : nothing}
          <p slot="legal" class="panel-note">
            Reference files stay on your device and are not analyzed. Images are
            prepared local artwork, not newly generated results.
          </p>
        </swc-prompt-field>
        <input type="file" multiple hidden @change=${this.handleFiles} />
        ${this.error
          ? html`
              <p role="alert" class="error">${this.error}</p>
            `
          : nothing}
      </div>
      <p class="announcement" role="status">${this.announcement}</p>
    `;
  }
}

customElements.define('lab-creative-assistant', LabCreativeAssistant);
