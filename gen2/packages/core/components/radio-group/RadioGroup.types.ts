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

import type { ElementSize } from '@adobe/spectrum-wc-core/mixins/index.js';
import {
  FIELD_LABEL_POSITIONS,
  FIELD_NECESSITY_INDICATORS,
  type FieldLabelPosition,
  type FieldNecessityIndicator,
  type FieldStatus,
} from '@adobe/spectrum-wc-core/types/index.js';

// ──────────────────
//     SHARED
// ──────────────────

export const RADIO_VALID_SIZES = [
  's',
  'm',
  'l',
  'xl',
] as const satisfies readonly ElementSize[];

export const RADIO_GROUP_LABEL_POSITIONS = FIELD_LABEL_POSITIONS;

export const RADIO_GROUP_ORIENTATIONS = ['horizontal', 'vertical'] as const;

export const RADIO_GROUP_NECESSITY_INDICATORS = FIELD_NECESSITY_INDICATORS;

/** The shared field statuses that apply to a radio group; it has no `valid`. */
export const RADIO_GROUP_STATUSES = [
  'disabled',
  'invalid',
  'readonly',
] as const satisfies readonly FieldStatus[];

// ──────────────────
//     TYPES
// ──────────────────

export type RadioSize = (typeof RADIO_VALID_SIZES)[number];
export type RadioGroupLabelPosition = FieldLabelPosition;
export type RadioGroupOrientation = (typeof RADIO_GROUP_ORIENTATIONS)[number];
export type RadioGroupNecessityIndicator = FieldNecessityIndicator;
export type RadioGroupStatus = (typeof RADIO_GROUP_STATUSES)[number];
