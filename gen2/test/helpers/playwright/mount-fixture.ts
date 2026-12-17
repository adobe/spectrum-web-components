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

import type { Locator, Page } from '@playwright/test';

import { gotoStory } from './goto-story.js';

export type Dir = 'ltr' | 'rtl';

export const FIXTURE_ID = 'swc-fixture';

export type MountFixtureOptions = {
  /** Text direction of the fixture wrapper. Defaults to `ltr`. */
  dir?: Dir;
  /** Storybook origin, for a test that visits a second Storybook. */
  baseURL?: string;

  /**
   * The element to replace the story's content in, inside `#storybook-root`,
   * so the fixture keeps the story's theme decorator. Defaults to
   * `#storybook-root` itself.
   */
  container?: string;
};

/**
 * Loads a story so its module registers the elements under test, then replaces
 * the story with `html` inside `<div id="swc-fixture" dir="…">`. Tests own the
 * markup, so a table can vary orientation, direction, and item states without a
 * story for each combination. Resolves once every custom element in the
 * fixture is defined and has rendered.
 *
 * @param page - Playwright page object
 * @param storyId - A story that imports every element used in `html`
 * @param readySelector - An element the story renders, used to detect that it loaded
 * @param html - Fixture markup. Give each element that a test checks an `id`.
 * @returns The fixture wrapper locator
 */
export async function mountFixture(
  page: Page,
  storyId: string,
  readySelector: string,
  html: string,
  { dir = 'ltr', baseURL, container }: MountFixtureOptions = {}
): Promise<Locator> {
  await gotoStory(page, storyId, readySelector, { baseURL });
  await page.evaluate(
    async ({ html, dir, id, container }) => {
      const storybookRoot = document.querySelector(
        '#storybook-root'
      ) as HTMLElement;
      const root = container
        ? (storybookRoot.querySelector(container) as HTMLElement)
        : storybookRoot;
      root.innerHTML = '';
      const wrapper = document.createElement('div');
      wrapper.id = id;
      wrapper.dir = dir;
      wrapper.innerHTML = html;
      root.append(wrapper);
      const elements = [...wrapper.querySelectorAll('*')].filter((element) =>
        element.localName.includes('-')
      );
      const undefinedTags = [
        ...new Set(
          elements
            .map((element) => element.localName)
            .filter((tag) => !customElements.get(tag))
        ),
      ];
      if (undefinedTags.length) {
        throw new Error(
          `The fixture uses elements that story "${location.search}" doesn't define: ${undefinedTags.join(', ')}`
        );
      }
      await Promise.all(
        elements.map(
          (element) =>
            (element as HTMLElement & { updateComplete?: Promise<unknown> })
              .updateComplete
        )
      );
    },
    { html, dir, id: FIXTURE_ID, container }
  );
  return page.locator(`#${FIXTURE_ID}`);
}

/**
 * Returns a short description of the focused element: its `id`, or its tag
 * name when it has none, or `null` when nothing in the document has focus.
 * Focus inside a shadow root is reported as the light-DOM host, like
 * `document.activeElement`.
 */
export function focusedId(page: Page): Promise<string | null> {
  return page.evaluate(() => {
    const active = document.activeElement;
    if (!active || active === document.body) {
      return null;
    }
    return active.id || active.localName;
  });
}

/**
 * Reads public properties of fixture elements by `id`, for example
 * `{ tabs: ['selected'] }` → `{ tabs: { selected: '2' } }`.
 */
export function readProperties(
  page: Page,
  properties: Record<string, string[]>
): Promise<Record<string, Record<string, unknown>>> {
  return page.evaluate((properties) => {
    const result: Record<string, Record<string, unknown>> = {};
    for (const [id, names] of Object.entries(properties)) {
      const element = document.getElementById(id) as
        | (HTMLElement & Record<string, unknown>)
        | null;
      result[id] = {};
      for (const name of names) {
        result[id][name] = element ? element[name] : '<missing element>';
      }
    }
    return result;
  }, properties);
}

/** Waits for every Lit element in the fixture to finish its pending update. */
export function settleFixture(page: Page): Promise<void> {
  return page.evaluate(async (id) => {
    const wrapper = document.getElementById(id);
    const elements = [...(wrapper?.querySelectorAll('*') ?? [])];
    await Promise.all(
      elements.map(
        (element) =>
          (element as HTMLElement & { updateComplete?: Promise<unknown> })
            .updateComplete
      )
    );
    // Let slotchange and mutation observer callbacks run.
    await new Promise((resolve) => requestAnimationFrame(resolve));
  }, FIXTURE_ID);
}
