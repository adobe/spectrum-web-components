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

export { createPermutations } from './create-permutations.js';
export type { ComponentPermutations } from './create-permutations.js';
export { formatTitle } from './format-title.js';
export { forcePseudoState } from './pseudo-state.js';
export { renderFromArgs } from './render-from-args.js';
export type { ForcedPseudoState } from './pseudo-state.js';
export {
  LAYOUT_CONTEXTS,
  layoutContexts,
  layoutContextsLegend,
} from './layout-contexts.js';
export type {
  LayoutContextId,
  LayoutContextOptions,
} from './layout-contexts.js';
export { SIZE_LABELS } from './size-labels.js';
export type { SizeLabelKey } from './size-labels.js';
export { sourceLocation } from './source-location.js';
export type { SourceLocation } from './source-location.js';
export { cssPropertyArgTypes } from './css-property-arg-types.js';
export {
  captioned,
  coveredCustomProperties,
  customPropertyRows,
  forcedColorsVrtParameters,
  forcePseudoStates,
  FORCED_STATES,
  groupPermutationsBy,
  row,
  staticColorBackground,
  theme,
  verifyCustomPropertyCoverage,
  verifyDocumentedCustomPropertyCoverage,
  vrtParameters,
} from './vrt.js';
export type { CustomPropertyCase } from './vrt.js';
