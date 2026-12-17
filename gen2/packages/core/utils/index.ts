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

export { physicalSide } from './actual-placement.js';
export { assertFinite, assertNever } from './assert.js';
export {
  assertHueDegrees,
  assertPercent,
  type Branded,
  clampNumber,
  type ClampedNumber,
  clampPercent,
  type HueDegrees,
  isHueDegrees,
  isPercent,
  type Percent,
  toHueDegrees,
  toPercent,
} from './branded-numbers.js';
export { capitalize } from './capitalize.js';
export {
  type Clock,
  type ClockTimerId,
  defaultClock,
  lazyClock,
} from './clock.js';
export { componentDocsHref, docsUrl } from './docs-href.js';
export { constructorOf } from './constructor-of.js';
export { deepContains } from './deep-contains.js';
export {
  type DevWarningOptions,
  isDebug,
  type SWCWarningCode,
  validateAllowedChildren,
  validateEnum,
  validateFinite,
  validateRequiredSlot,
  warnIf,
} from './dev-validation.js';
export {
  isTopDismissible,
  registerDismissible,
  unregisterDismissible,
} from './dismissible-stack.js';
export { getActiveElement } from './get-active-element.js';
export { focusableSelector, tabbableSelector } from './focusable-selectors.js';
export { getLabelFromSlot } from './get-label-from-slot.js';
export { isFocusVisibleInTree } from './is-focus-visible-in-tree.js';
export {
  numberAttribute,
  parseNumericText,
  stringAttribute,
} from './attribute-converters.js';
export {
  assertNormalizationRange,
  fromNormalized,
  type NormalizationRange,
  percentOfRange,
  toNormalized,
} from './range-normalization.js';
export {
  clampProgressValue,
  progressFraction,
  progressPercent,
  type ProgressRange,
  sanitizeProgressRange,
} from './progress-range.js';
export { resolveEnum } from './resolve-enum.js';
export { assertStepRange, snapToStep, type StepRange } from './snap-to-step.js';
export { uniqueId } from './unique-id.js';
export {
  resolveTrigger,
  type ResolvedTrigger,
  type ResolveTriggerOptions,
} from './resolve-trigger.js';
export {
  hasActiveTransition,
  maxTransitionDurationMs,
  runAfterTransition,
  TRANSITION_FALLBACK_BUFFER_MS,
} from './transition.js';
