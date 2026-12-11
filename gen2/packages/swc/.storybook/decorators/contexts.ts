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

import { html } from 'lit';
import type { DecoratorFunction } from 'storybook/internal/types';

import { applyThemeClass } from '../utils/color-scheme.js';

/**
 * Decorator that applies selected theme context.
 */
export const withContext: DecoratorFunction = (Story, context) => {
  applyThemeClass(document.documentElement, context.globals.theme);

  return html`
    ${Story(context)}
  `;
};
