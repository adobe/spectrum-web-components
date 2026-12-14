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

import type { Meta } from '@storybook/web-components';
import { render } from '@storybook/web-components/entry-preview';

type PropertyOptions = { attribute?: boolean | string };

// The reactive property a Lit element reads from `attribute`, if any.
const propertyForAttribute = (
  element: Element,
  attribute: string
): string | undefined => {
  const properties = (
    element.constructor as {
      elementProperties?: Map<PropertyKey, PropertyOptions>;
    }
  ).elementProperties;
  for (const [name, options] of properties ?? []) {
    if (typeof name !== 'string') {
      continue;
    }
    const declared = options.attribute ?? true;
    const reads =
      typeof declared === 'string'
        ? declared
        : declared
          ? name.toLowerCase()
          : undefined;
    if (reads === attribute) {
      return name;
    }
  }
  return undefined;
};

/**
 * Storybook's built-in web components render, which renders
 * `meta.component` from args, with three fixes for our Lit elements:
 *
 * - An arg set to `''` (a cleared control) is left out, as unset. The
 *   built-in render would set it on the element's property, where it fails
 *   value validation.
 * - `aria-*` and `data-*` args are set as attributes. The built-in render
 *   sets them as plain JavaScript properties, so an `aria-label` arg gave the
 *   element no accessible name. An `aria-*` boolean is written as the
 *   `"true"`/`"false"` token; a `data-*` boolean adds or leaves out the
 *   attribute.
 * - `false` for an attribute a Lit property reads sets that property. The
 *   built-in render can only add a boolean attribute, so it can't turn off a
 *   property that defaults to `true`, such as `should-flip`.
 *
 * `preview.ts` makes it the render of every story without its own. A story in
 * a file whose `meta` has a render uses it as `render: renderFromArgs`.
 */
export const renderFromArgs: NonNullable<Meta['render']> = (args, context) => {
  const setArgs = Object.fromEntries(
    Object.entries(args).filter(([, value]) => value !== '')
  );
  const result = render(setArgs, context);
  const element =
    result instanceof DocumentFragment ? result.lastElementChild : result;
  if (element instanceof HTMLElement) {
    for (const [key, value] of Object.entries(setArgs)) {
      if (/^(aria|data)-/.test(key)) {
        delete (element as unknown as Record<string, unknown>)[key];
        if (value == null || typeof value === 'object') {
          continue;
        }
        if (key.startsWith('aria-') || typeof value !== 'boolean') {
          element.setAttribute(key, String(value));
        } else if (value) {
          element.setAttribute(key, '');
        }
        continue;
      }
      if (value !== false || key in element) {
        continue;
      }
      const property = propertyForAttribute(element, key);
      if (property && !(property in setArgs)) {
        (element as unknown as Record<string, unknown>)[property] = false;
      }
    }
  }
  return result;
};
