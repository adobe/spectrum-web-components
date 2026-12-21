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

import type { StoryContext } from '@storybook/web-components';

type A11yRule = { id: string; enabled?: boolean; selector?: string };

type A11yParameters = {
  config?: { rules?: readonly A11yRule[] };
  context?: { exclude?: unknown };
  reasons?: Record<string, string>;
};

/**
 * Lists the axe exceptions in a story's `parameters.a11y` that have no
 * reason. A rule in `config.rules` that is turned off or limited to a
 * selector needs `reasons['<rule-id>']`, and `context.exclude` needs
 * `reasons.exclude`. An exception without a reason can't be reviewed or
 * removed later.
 */
export function a11yExceptionsWithoutReason(
  a11y: A11yParameters | undefined
): string[] {
  if (!a11y) {
    return [];
  }
  const exceptions = (a11y.config?.rules ?? [])
    .filter((rule) => rule.enabled === false || rule.selector !== undefined)
    .map((rule) => rule.id);
  if (a11y.context?.exclude) {
    exceptions.push('exclude');
  }
  return [...new Set(exceptions)].filter((key) => !a11y.reasons?.[key]?.trim());
}

/** Storybook `beforeEach`: fails a story that skips axe checks without a reason. */
export function a11yReasonsBeforeEach(context: StoryContext): void {
  const missing = a11yExceptionsWithoutReason(
    (context.parameters as { a11y?: A11yParameters }).a11y
  );
  if (missing.length) {
    throw new Error(
      `${context.id} skips axe checks without a reason: ${missing.join(', ')}. Add parameters.a11y.reasons['<rule-id>'], or reasons.exclude for context.exclude, that says why the check doesn't apply.`
    );
  }
}
