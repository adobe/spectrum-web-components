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

import { html, nothing, type TemplateResult } from 'lit';

import type { FieldNecessityIndicator } from '../../../types/form-field.js';

/** Return type of {@link renderFieldLabel}: the label template, or `nothing`. */
export type RenderFieldLabelResult = TemplateResult | typeof nothing;

/** Consumer-provided copy for the text necessity indicator. */
export interface NecessityIndicatorText {
  required: string;
  optional: string;
}

/** Options accepted by {@link renderFieldLabel}. */
export interface RenderFieldLabelOptions {
  /** Whether slotted `label` content is present in the host's light DOM. */
  hasLabelSlotContent: boolean;

  /**
   * The role element's `id` (e.g. the `<input>`), wired as the rendered
   * `<label for>` so the label gives native click-to-focus. Omit for a group
   * with no labelable control (e.g. a radio group); a `<span>` renders instead
   * and the host wires the name via `aria-labelledby`.
   */
  forId?: string | undefined;

  /**
   * Whether the field is required. The icon indicator is decorative; text
   * indicators contribute to the label. The role element retains its own
   * `required` state.
   */
  required?: boolean | undefined;

  /**
   * How necessity is marked. `'icon'` (default) shows `necessityIcon` only when
   * required; `'label'` appends consumer-provided text, marking both states.
   */
  necessityIndicator?: FieldNecessityIndicator | undefined;

  /** Copy for the required and optional text in `'label'` mode. */
  necessityIndicatorText?: NecessityIndicatorText | undefined;

  /**
   * The asterisk glyph for `'icon'` mode, supplied by the consumer because this
   * `core` directive can't import a `swc` icon.
   */
  necessityIcon?: TemplateResult | undefined;
}

/**
 * Renders the shared field-label markup for labelling-capable components.
 * Returns `nothing` when there is no slotted `label` content, so callers can
 * interpolate unconditionally.
 *
 * Most consumers use `LabellingMixin`'s `renderLabel()` instead, which calls
 * this with its resolved state. Render-only, no design tokens: pair it with a
 * style fragment theming the `swc-FormFieldLabel` class it emits.
 *
 * The `<slot>` and the necessity indicator `<span>` are rendered adjacent (no
 * whitespace text node between them), removing the wrap-break opportunity
 * that would otherwise orphan the indicator on its own line when the label
 * wraps. The gap from the label text is CSS `margin-inline-start` on the
 * indicator, not a literal space character.
 */
export function renderFieldLabel({
  hasLabelSlotContent,
  forId,
  required = false,
  necessityIndicator = 'icon',
  necessityIndicatorText,
  necessityIcon,
}: RenderFieldLabelOptions): RenderFieldLabelResult {
  if (!hasLabelSlotContent) {
    return nothing;
  }
  const necessity = renderNecessityIndicator({
    indicator: necessityIndicator,
    required,
    labels: necessityIndicatorText,
    icon: necessityIcon,
  });
  if (forId === undefined) {
    // prettier-ignore
    return html`<span class="swc-FormFieldLabel"><slot name="label"></slot>${necessity}</span>`;
  }
  // prettier-ignore
  return html`<label class="swc-FormFieldLabel" for=${forId}><slot name="label"></slot>${necessity}</label>`;
}

/**
 * The necessity indicator span. The icon wrapper is `aria-hidden`, so any
 * supplied icon stays decorative even if it doesn't hide itself; text
 * indicators contribute to the label. With no whitespace text node between the
 * slot and this span, the indicator stays on the same wrap line as the last
 * word; its gap from the label text is applied by CSS, not a literal space
 * character.
 */
function renderNecessityIndicator({
  indicator,
  required,
  labels,
  icon,
}: {
  indicator: 'icon' | 'label';
  required: boolean;
  labels: NecessityIndicatorText | undefined;
  icon: TemplateResult | undefined;
}): RenderFieldLabelResult {
  if (indicator === 'label' && labels) {
    // prettier-ignore
    return html`<span class="swc-FormFieldLabel-necessityLabel">${required ? labels.required : labels.optional}</span>`;
  }
  if (!required || !icon) {
    return nothing;
  }
  // prettier-ignore
  return html`<span class="swc-FormFieldLabel-requiredIndicator" aria-hidden="true">${icon}</span>`;
}
