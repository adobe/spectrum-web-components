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
 * Scoped custom element registries: every gen2 element, defined with its
 * static `define(registry)` in a new registry and created in a shadow root
 * that uses that registry, must upgrade and render, and every custom element
 * it renders internally must come from the same registry. Covers
 * `ScopedRenderMixin` and each component's `dependencies` list.
 *
 * Scoped registries are a Chromium feature today, so the spec skips other
 * browsers.
 */

import { expect, test } from '@swc-test-helpers/playwright';
import { gotoStory } from '@swc-test-helpers/playwright';

// Each element is created bare, without labels, content, or a parent, so the
// required-name and required-content warnings are expected.
test.use({
  expectedWarnings: [
    'SWC-ACCESSIBLE-NAME-MISSING',
    'SWC-PARENT-REQUIRED',
    'SWC-SLOT-REQUIRED',
  ],
});

type Result = {
  tag: string;
  problems: string[];
};

test('every element renders in a scoped registry', async ({ page }) => {
  await gotoStory(
    page,
    'integration-scoped-registry--all-elements',
    '#scoped-registry-host'
  );
  const supported = await page.evaluate(() => {
    try {
      return (
        typeof (
          new CustomElementRegistry() as CustomElementRegistry & {
            initialize?: unknown;
          }
        ).initialize === 'function'
      );
    } catch {
      return false;
    }
  });
  test.skip(
    !supported,
    'This browser does not support scoped custom element registries.'
  );

  const results = await page.evaluate(async (): Promise<Result[]> => {
    type Definable = CustomElementConstructor & {
      define?: (registry?: CustomElementRegistry) => void;
    };
    type Scoped = { customElementRegistry: CustomElementRegistry | null };
    const names = (
      document.getElementById('scoped-registry-host')?.dataset.tags ?? ''
    )
      .split(' ')
      .filter(Boolean);
    const results: Result[] = [];
    for (const name of names) {
      const constructor = customElements.get(name) as Definable | undefined;
      if (!constructor || typeof constructor.define !== 'function') {
        results.push({ tag: name, problems: ['has no static define()'] });
        continue;
      }
      const problems: string[] = [];
      const registry = new CustomElementRegistry();
      try {
        constructor.define(registry);
      } catch (error) {
        results.push({ tag: name, problems: [`define(): ${error}`] });
        continue;
      }
      const host = document.createElement('div');
      document.body.append(host);
      const root = host.attachShadow({
        mode: 'open',
        customElementRegistry: registry,
      } as ShadowRootInit);
      root.innerHTML = `<${name}></${name}>`;
      const element = root.firstElementChild as HTMLElement & {
        updateComplete?: Promise<unknown>;
      } & Scoped;
      await element.updateComplete;
      if (!(element instanceof constructor)) {
        problems.push('did not upgrade');
      }
      if (element.customElementRegistry !== registry) {
        problems.push('was not created in the scoped registry');
      }
      for (const inner of element.shadowRoot?.querySelectorAll('*') ?? []) {
        if (!inner.localName.includes('-')) {
          continue;
        }
        if (!inner.matches(':defined')) {
          problems.push(`<${inner.localName}> inside it is not defined`);
        } else if (
          (inner as unknown as Scoped).customElementRegistry !== registry
        ) {
          problems.push(
            `<${inner.localName}> inside it is not from the scoped registry`
          );
        }
      }
      host.remove();
      results.push({ tag: name, problems });
    }
    return results;
  });

  expect(results.length, 'elements checked').toBeGreaterThan(30);
  const failures = results.filter((result) => result.problems.length);
  expect(failures).toEqual([]);
});
