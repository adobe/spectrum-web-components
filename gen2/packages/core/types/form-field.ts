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

import type { NecessityIndicatorText } from '../directives/render-label/src/render-label.js';

/**
 * Where a form field renders its label (`label-position`): above the control,
 * or beside it.
 */
export const FIELD_LABEL_POSITIONS = ['top', 'side'] as const;

/**
 * How a form field marks necessity (`necessity-indicator`): an asterisk icon
 * when required, or text for both the required and the optional state.
 */
export const FIELD_NECESSITY_INDICATORS = ['icon', 'label'] as const;

/**
 * The default text for `necessity-indicator="label"`.
 */
export const DEFAULT_NECESSITY_INDICATOR_TEXT = {
  required: '(required)',
  optional: '(optional)',
} as const satisfies NecessityIndicatorText;

export type FieldLabelPosition = (typeof FIELD_LABEL_POSITIONS)[number];
export type FieldNecessityIndicator =
  (typeof FIELD_NECESSITY_INDICATORS)[number];
