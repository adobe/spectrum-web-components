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

/**
 * The origin of the Spectrum Web Components docs site. Build docs links with
 * `docsUrl()` or `componentDocsHref()`, not by hand: `yarn validate:docs-urls`
 * fails on literal docs URLs anywhere else in gen2 source.
 */
const DOCS_ORIGIN = 'https://spectrum-web-components.adobe.com/';

/**
 * Builds the URL of a docs page from its Storybook docs id, without the
 * `--docs` suffix. The id is the page's title path in kebab case, such as
 * `components-drop-zone` for "Components/Drop zone" or
 * `guides-dev-mode-warnings` for "Guides/Dev mode warnings".
 * `yarn validate:docs-urls` checks that every literal slug passed here names a
 * docs page that exists.
 *
 * @param slug - Storybook docs id of the page, without `--docs`.
 */
export function docsUrl(slug: string): string {
  return `${DOCS_ORIGIN}?path=/docs/${slug}--docs`;
}

/**
 * Builds the docs URL of the component that `element` is an instance of. Used
 * to link dev-mode warnings to the component's documentation.
 *
 * The slug is the class's static `docsSlug` when it declares one. Otherwise it
 * is `components-<name>`, where `<name>` is the class's static `tagName` (or
 * the element's `localName`) without the `swc-` prefix. Declare `docsSlug` on
 * every class whose docs page doesn't follow that rule, such as a child
 * element documented on its parent's page, or a pattern.
 * `yarn validate:docs-urls` checks the slug of every gen2 element.
 *
 * @param element - The element whose component docs to link.
 */
export function componentDocsHref(element: Element): string {
  const { docsSlug, tagName } = element.constructor as {
    docsSlug?: string;
    tagName?: string;
  };
  if (docsSlug) {
    return docsUrl(docsSlug);
  }
  const name = (tagName ?? element.localName).replace(/^swc-/, '');
  return docsUrl(`components-${name}`);
}
