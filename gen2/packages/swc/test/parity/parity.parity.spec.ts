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
 * gen1 ↔ gen2 behavioral parity. Each case mounts equivalent markup in the
 * gen1 and the gen2 Storybook and compares what users get:
 *
 * - `aria`: the ARIA snapshot (roles, names, states, values) of the fixture.
 * - `properties`: the Chromium accessibility tree of the fixture with the
 *   properties an ARIA snapshot leaves out, such as value ranges, orientation,
 *   and focusability.
 * - `keyboard`: the trace of `keys` from a button before the fixture: the
 *   focused element and the `click` events after each key.
 *
 * Any difference must be listed in `parity.allowlist.json` with the exact
 * gen1 and gen2 output, a reason, and the migration plan (or migration
 * guide) and change ID that records it. An entry that no longer matches, or
 * whose source doesn't mention its ID, fails, so the list can't go stale.
 *
 * To cover another migrated component, add it to `PARITY` in
 * `parity-cases.ts`. Run `yarn test:a11y:parity` (see the accessibility testing
 * guide); the failure message prints the allowlist entry to add when a
 * difference is intentional.
 */

import type { Page } from '@playwright/test';
import {
  expect,
  FIXTURE_ID,
  mountFixture,
  test as base,
} from '@swc-test-helpers/playwright';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { type Aspect, PARITY, type Side } from './parity-cases.js';

type AllowlistEntry = {
  case: string;
  aspect: Aspect;
  gen1: string;
  gen2: string;
  reason: string;
  /** A repository path to the migration plan or migration guide. */
  source: string;
  /** The change ID in `source`, such as `B10`. */
  ref: string;
};

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, '../../../../..');
const allowlist = JSON.parse(
  readFileSync(path.join(here, 'parity.allowlist.json'), 'utf8')
) as AllowlistEntry[];

const test = base.extend<{ gen1StorybookURL: string }>({
  // Set by the `parity` project in `playwright.a11y.shared.config.ts`.
  gen1StorybookURL: ['', { option: true }],
});

const mount = (
  page: Page,
  side: Side,
  generation: 'gen1' | 'gen2',
  gen1StorybookURL: string
) => {
  if (!gen1StorybookURL) {
    throw new Error(
      'The gen1 Storybook URL is not set. Run the parity specs with playwright.a11y.parity.config.ts (yarn test:a11y:parity).'
    );
  }
  return mountFixture(
    page,
    side.storyId,
    generation === 'gen1' ? 'sp-story-decorator' : side.readySelector,
    `<button id="before">Before</button>${side.html}<button id="after">After</button>`,
    generation === 'gen1'
      ? { baseURL: gen1StorybookURL, container: 'sp-story-decorator' }
      : {}
  );
};

const ariaOf = async (page: Page): Promise<string> =>
  (await page.locator(`#${FIXTURE_ID}`).ariaSnapshot()).trim();

// Roles that carry no meaning of their own.
const IGNORED_ROLES = new Set([
  'generic',
  'none',
  'StaticText',
  'InlineTextBox',
  'LineBreak',
]);

const PROPERTIES = [
  'valuemin',
  'valuemax',
  'valuetext',
  'orientation',
  'disabled',
  'pressed',
  'checked',
  'expanded',
  'level',
  'focusable',
];

type AXValue = { value?: unknown };
type AXNode = {
  ignored?: boolean;
  role?: AXValue;
  name?: AXValue;
  value?: AXValue;
  properties?: { name: string; value: AXValue }[];
};

const propertiesOf = async (page: Page): Promise<string> => {
  const client = await page.context().newCDPSession(page);
  try {
    const { result } = await client.send('Runtime.evaluate', {
      expression: `document.getElementById(${JSON.stringify(FIXTURE_ID)})`,
    });
    if (result.objectId === undefined) {
      throw new Error(`#${FIXTURE_ID} is not on the page.`);
    }
    const { nodes } = (await client.send('Accessibility.queryAXTree', {
      objectId: result.objectId,
    })) as unknown as { nodes: AXNode[] };
    return nodes
      .filter((node) => !node.ignored)
      .filter((node) => !IGNORED_ROLES.has(String(node.role?.value)))
      .filter((node) => !['Before', 'After'].includes(String(node.name?.value)))
      .map((node) => {
        const properties = (node.properties ?? [])
          .filter((property) => PROPERTIES.includes(property.name))
          .map((property) => `${property.name}=${property.value.value}`)
          .sort();
        if (node.value?.value !== undefined && node.value.value !== '') {
          properties.unshift(`value=${node.value.value}`);
        }
        return `${node.role?.value} "${node.name?.value ?? ''}" ${properties.join(' ')}`.trim();
      })
      .join('\n');
  } finally {
    await client.detach();
  }
};

const keyboardTrace = async (page: Page, keys: string[]): Promise<string> => {
  await page.evaluate((id) => {
    const clicks: string[] = [];
    (window as unknown as { parityClicks: string[] }).parityClicks = clicks;
    document.getElementById(id)!.addEventListener('click', (event) => {
      const target = event.composedPath()[0] as HTMLElement;
      const host = (event.target as HTMLElement).id || target.localName;
      clicks.push(host);
    });
  }, FIXTURE_ID);
  await page.locator('#before').focus();
  const lines: string[] = [];
  for (const key of keys) {
    await page.keyboard.press(key);
    // Let focus and click handlers settle before reading the result.
    await page.evaluate(
      () => new Promise((resolve) => requestAnimationFrame(resolve))
    );
    const step = await page.evaluate(() => {
      const active = document.activeElement as HTMLElement | null;
      const focus =
        !active || active === document.body
          ? 'none'
          : active.id || active.localName;
      const clicks = (window as unknown as { parityClicks: string[] })
        .parityClicks;
      const result = `focus=${focus} clicks=[${clicks.join(',')}]`;
      clicks.length = 0;
      return result;
    });
    lines.push(`${key} -> ${step}`);
  }
  return lines.join('\n');
};

const entryFor = (name: string, aspect: Aspect, gen1: string, gen2: string) =>
  JSON.stringify(
    {
      case: name,
      aspect,
      gen1,
      gen2,
      reason: '<why the difference is intended>',
      source:
        'CONTRIBUTOR-DOCS/03_project-planning/03_components/<component>/migration-plan.md',
      ref: '<change ID, such as B10>',
    },
    null,
    2
  );

test('every allowlist entry names an existing source that mentions its change ID', () => {
  for (const entry of allowlist) {
    const file = path.join(repoRoot, entry.source);
    expect(existsSync(file), `${entry.case}: ${entry.source} exists`).toBe(
      true
    );
    expect(
      readFileSync(file, 'utf8').includes(entry.ref),
      `${entry.case}: ${entry.source} mentions ${entry.ref}`
    ).toBe(true);
    expect(entry.reason.trim(), `${entry.case}: reason`).not.toBe('');
  }
});

for (const component of PARITY) {
  test.describe(`${component.component} parity`, () => {
    for (const parityCase of component.cases) {
      const name = `${component.component}: ${parityCase.name}`;
      test(parityCase.name, async ({ page, gen1StorybookURL }) => {
        await page.emulateMedia({ reducedMotion: 'reduce' });
        const results: Record<Aspect, { gen1?: string; gen2?: string }> = {
          aria: {},
          properties: {},
          keyboard: {},
        };
        for (const generation of ['gen1', 'gen2'] as const) {
          await mount(
            page,
            parityCase[generation],
            generation,
            gen1StorybookURL
          );
          results.aria[generation] = await ariaOf(page);
          results.properties[generation] = await propertiesOf(page);
          if (parityCase.keys) {
            results.keyboard[generation] = await keyboardTrace(
              page,
              parityCase.keys
            );
          }
        }

        for (const aspect of ['aria', 'properties', 'keyboard'] as const) {
          const { gen1, gen2 } = results[aspect];
          if (gen1 === undefined || gen2 === undefined) {
            continue;
          }
          const entry = allowlist.find(
            (candidate) =>
              candidate.case === name && candidate.aspect === aspect
          );
          if (gen1 === gen2) {
            expect(
              entry,
              `${name} (${aspect}) matches now; remove its allowlist entry`
            ).toBeUndefined();
            continue;
          }
          expect(
            entry,
            `${name} (${aspect}) differs between gen1 and gen2. If the difference is intended, add this entry to parity.allowlist.json:\n${entryFor(name, aspect, gen1, gen2)}`
          ).toBeDefined();
          expect(gen1, `${name} (${aspect}) gen1 output`).toBe(entry!.gen1);
          expect(gen2, `${name} (${aspect}) gen2 output`).toBe(entry!.gen2);
        }
      });
    }
  });
}
