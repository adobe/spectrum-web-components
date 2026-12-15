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
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

import { chooseExample } from './example-navigation.js';

test.afterEach(async ({ page }) => {
  expect(await page.pageErrors()).toEqual([]);
});

test('gives the expanded Page text editor more writing space without changing inline sizing', async ({
  page,
  isMobile,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await chooseExample(page, 'Document review');
  const body = page.getByRole('textbox', { name: 'Page text', exact: true });
  const inline = await body.boundingBox();
  if (!inline) {
    throw new Error('The Page text editor must be visible.');
  }
  await body.fill('An unfinished document draft');
  await page
    .getByRole('button', { name: 'Expand Document review', exact: true })
    .click();
  for (const height of isMobile ? [844] : [760, 1000]) {
    await page.setViewportSize({ width: isMobile ? 390 : 1440, height });
    const expanded = await body.boundingBox();
    if (!expanded) {
      throw new Error('The expanded Page text editor must be visible.');
    }
    expect(expanded.height).toBeGreaterThanOrEqual(280);
    expect(expanded.height - inline.height).toBeGreaterThanOrEqual(120);
  }
  await expect(body).toHaveValue('An unfinished document draft');
  await body.fill('Written in the larger editor');
  await page
    .getByRole('button', { name: 'Apply changes', exact: true })
    .click();
  await expect(page.locator('.document-paper')).toContainText(
    'Written in the larger editor'
  );
  await page
    .getByRole('button', { name: 'Close expanded view', exact: true })
    .click();
  expect((await body.boundingBox())?.height).toBe(inline.height);
});

test('switches apps inside expanded view and restores focus to the selected app on closing', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await chooseExample(page, 'Document review');
  const body = page.getByRole('textbox', { name: 'Page text', exact: true });
  await body.fill('Keep this document draft');
  const expand = page.getByRole('button', {
    name: 'Expand Document review',
    exact: true,
  });
  await expand.scrollIntoViewIfNeeded();
  const scroll = await page.evaluate(() => scrollY);
  await expand.click();
  const next = page.getByRole('button', {
    name: 'Next app',
    exact: true,
  });
  const previous = page.getByRole('button', {
    name: 'Previous app',
    exact: true,
  });
  const appName = page.getByRole('status', { name: 'Current example app' });
  await expect(appName).toHaveText('Document review');
  await expect(
    page.getByRole('button', { name: 'Choose example app', exact: true })
  ).toHaveCount(0);
  for (const [index, name] of [
    'Projects',
    'Photo studio',
    'Document review',
    'Projects',
  ].entries()) {
    await next.click();
    await expect(next).toBeFocused();
    await expect(appName).toHaveText(name);
    await expect(page.locator('website-app')).toHaveAttribute('expanded', '');
    await expect(
      page.getByRole('region', { name: `${name} example`, exact: true })
    ).toBeVisible();
    if (name === 'Projects') {
      const project = page.getByRole('textbox', {
        name: 'Project name',
        exact: true,
      });
      if (index === 0) {
        await page
          .getByRole('button', { name: 'New project', exact: true })
          .click();
        await project.fill('Keep this project draft');
      } else {
        await expect(project).toHaveValue('Keep this project draft');
      }
    } else if (name === 'Document review') {
      await expect(body).toHaveValue('Keep this document draft');
    }
  }
  await previous.press('Enter');
  await expect(previous).toBeFocused();
  await expect(appName).toHaveText('Document review');
  await expect(page.locator('website-app')).toHaveAttribute('expanded', '');
  await previous.press('Space');
  await expect(appName).toHaveText('Photo studio');
  await page.keyboard.press('Escape');
  await expect(
    page.getByRole('button', { name: 'Expand Photo studio', exact: true })
  ).toBeFocused();
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(scroll);
});

test('keeps expanded project artwork compact across window sizes', async ({
  page,
  isMobile,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const viewport = page.viewportSize();
  if (!viewport) {
    throw new Error('The project layout test requires a viewport.');
  }
  const grid = page.locator('.project-grid').first();
  const inlineColumns = await grid.evaluate(
    (element) => getComputedStyle(element).gridTemplateColumns
  );
  await page
    .getByRole('button', { name: 'Expand Projects', exact: true })
    .click();
  for (const width of isMobile ? [390, 320] : [1100, 1440, 1920, 2560]) {
    await page.setViewportSize({ width, height: 1000 });
    const cards = await grid.locator('.project-card').evaluateAll((elements) =>
      elements.map((element) => {
        const bounds = element.getBoundingClientRect();
        return { width: bounds.width, top: bounds.top };
      })
    );
    expect(cards).toHaveLength(6);
    for (const card of cards) {
      expect(card.width).toBeLessThanOrEqual(340);
      expect(card.width).toBeGreaterThanOrEqual(200);
    }
    if (width >= 1440) {
      expect(
        cards.filter((card) => card.top === cards[0].top).length
      ).toBeGreaterThanOrEqual(4);
    }
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth)
    ).toBeLessThanOrEqual(width);
  }
  await page
    .getByRole('button', { name: 'Close expanded view', exact: true })
    .click();
  await page.setViewportSize(viewport);
  await expect(grid).toHaveCSS('grid-template-columns', inlineColumns);
});

test('animates expansion and return for each app', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  for (const name of ['Projects', 'Photo studio', 'Document review'] as const) {
    await chooseExample(page, name);
    await page
      .getByRole('button', { name: `Expand ${name}`, exact: true })
      .click();
    const appTransition = () =>
      page.evaluate(() =>
        document
          .getAnimations()
          .some(
            (animation) =>
              animation.effect instanceof KeyframeEffect &&
              animation.effect.pseudoElement ===
                '::view-transition-group(example-app)' &&
              animation.playState === 'running'
          )
      );
    await expect.poll(appTransition, { timeout: 2000 }).toBe(true);
    const duration = await page.evaluate(
      () =>
        document
          .getAnimations()
          .find(
            (animation) =>
              animation.effect instanceof KeyframeEffect &&
              animation.effect.pseudoElement ===
                '::view-transition-group(example-app)'
          )
          ?.effect?.getTiming().duration
    );
    expect(duration).toBeGreaterThanOrEqual(450);
    expect(duration).toBeLessThanOrEqual(650);
    await expect.poll(appTransition).toBe(false);
    await expect(
      page.getByRole('button', { name: 'Close expanded view', exact: true })
    ).toBeFocused();
    await page.keyboard.press('Escape');
    await expect.poll(appTransition, { timeout: 2000 }).toBe(true);
    await expect.poll(appTransition).toBe(false);
    await expect(
      page.getByRole('button', { name: `Expand ${name}`, exact: true })
    ).toBeFocused();
  }
});

for (const mode of ['reduced motion', 'unsupported browser'] as const) {
  test(`changes view without animation for ${mode}`, async ({ page }) => {
    await page.emulateMedia({
      reducedMotion: mode === 'reduced motion' ? 'reduce' : 'no-preference',
    });
    if (mode === 'unsupported browser') {
      await page.addInitScript(() => {
        Object.defineProperty(document, 'startViewTransition', {
          value: undefined,
        });
      });
    }
    await page.goto('/');
    await page
      .getByRole('button', { name: 'Expand Projects', exact: true })
      .click();
    await expect(
      page.getByRole('button', { name: 'Close expanded view', exact: true })
    ).toBeFocused();
    expect(
      await page.evaluate(() =>
        document
          .getAnimations()
          .some(
            (animation) =>
              animation.effect instanceof KeyframeEffect &&
              animation.effect.pseudoElement?.startsWith('::view-transition')
          )
      )
    ).toBe(false);
    await page.keyboard.press('Escape');
    await expect(
      page.getByRole('button', { name: 'Expand Projects', exact: true })
    ).toBeFocused();
  });
}

test('expands each live app to the window and restores website position and focus', async ({
  page,
  isMobile,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  for (const width of isMobile ? [390, 320] : [1440, 1100, 1024]) {
    await page.setViewportSize({ width, height: 1000 });
    for (const name of [
      'Projects',
      'Photo studio',
      'Document review',
    ] as const) {
      await chooseExample(page, name);
      const panel = page.getByRole('region', {
        name: `${name} example`,
        exact: true,
      });
      const expand = panel.getByRole('button', {
        name: `Expand ${name}`,
        exact: true,
      });
      await expect(expand).toBeVisible();
      await expand.scrollIntoViewIfNeeded();
      const scroll = await page.evaluate(() => scrollY);
      const frame = panel.locator(
        '.dashboard, .studio-workspace, .document-workspace'
      );
      const original = await frame.boundingBox();
      await expand.click();
      const close = page.getByRole('button', {
        name: 'Close expanded view',
        exact: true,
      });
      await expect(close).toBeFocused();
      await expect(
        page.getByRole('button', { name: 'Back to website', exact: true })
      ).toHaveCount(0);
      await expect(
        page.getByText('Esc to return', { exact: true })
      ).toHaveCount(0);
      const closeBounds = await close.boundingBox();
      if (!closeBounds) {
        throw new Error('The expanded view must have a visible close control.');
      }
      expect(closeBounds.width).toBeGreaterThanOrEqual(44);
      expect(closeBounds.height).toBeGreaterThanOrEqual(44);
      const contentWidth = await page.evaluate(
        () => document.documentElement.clientWidth
      );
      expect(closeBounds.x + closeBounds.width).toBeCloseTo(
        contentWidth - 16,
        0
      );
      expect(closeBounds.y).toBeCloseTo(16, 0);
      const navigation = await page
        .getByRole('navigation', { name: 'Example apps', exact: true })
        .boundingBox();
      if (!navigation) {
        throw new Error('The expanded app navigation must be visible.');
      }
      expect(navigation.x + navigation.width / 2).toBeCloseTo(
        contentWidth / 2,
        0
      );
      expect(navigation.x + navigation.width).toBeLessThanOrEqual(
        closeBounds.x - 4
      );
      await expect(page.locator('.site-header')).toBeHidden();
      await expect(page.locator('.hero')).toBeHidden();
      await expect(page.locator('website-ai-demo')).toBeHidden();
      await expect(page.locator('website-responsive-demo')).toBeHidden();
      await expect(page.locator('.start-building')).toBeHidden();
      await expect(page.locator('.site-footer')).toBeHidden();
      await expect(expand).toBeHidden();
      await expect(
        panel.locator('.component-label').filter({ visible: true })
      ).toHaveCount(0);
      await expect(panel.locator('.component-guide')).toBeHidden();
      const expanded = await frame.boundingBox();
      if (!original || !expanded) {
        throw new Error('The live app must be visible in both view modes.');
      }
      expect(expanded.width).toBeGreaterThanOrEqual(width - 40);
      if (!isMobile) {
        if (width >= 1100) {
          expect(expanded.width - original.width).toBeGreaterThanOrEqual(180);
        }
        expect(expanded.height).toBeGreaterThanOrEqual(900);
      }
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth)
      ).toBeLessThanOrEqual(width);
      await close.click();
      await expect(expand).toBeFocused();
      await expect(page.locator('.hero')).toBeVisible();
      await expect.poll(() => page.evaluate(() => scrollY)).toBe(scroll);
    }
  }
});

test('keeps project drafts, photo edits, and document drafts when expanding and returning', async ({
  page,
}) => {
  await page.goto('/');
  await chooseExample(page, 'Projects');
  await page.getByRole('button', { name: 'New project', exact: true }).click();
  const project = page.getByRole('textbox', {
    name: 'Project name',
    exact: true,
  });
  await project.fill('A larger canvas');
  await page
    .getByRole('button', { name: 'Expand Projects', exact: true })
    .click();
  await expect(project).toHaveValue('A larger canvas');
  await project.fill('Made in expanded view');
  await page
    .getByRole('button', { name: 'Close expanded view', exact: true })
    .click();
  await expect(project).toHaveValue('Made in expanded view');

  await chooseExample(page, 'Photo studio');
  await page
    .getByRole('button', { name: 'Edit New wave', exact: true })
    .click();
  const exposure = page.getByRole('slider', { name: 'Exposure', exact: true });
  await exposure.fill('125');
  await page
    .getByRole('button', { name: 'Expand Photo studio', exact: true })
    .click();
  await expect(exposure).toHaveValue('125');
  await expect(
    page.getByRole('img', { name: 'New wave preview', exact: true })
  ).toBeVisible();
  await exposure.fill('135');
  await page
    .getByRole('button', { name: 'Close expanded view', exact: true })
    .click();
  await expect(exposure).toHaveValue('135');

  await chooseExample(page, 'Document review');
  const heading = page.getByRole('textbox', {
    name: 'Page heading',
    exact: true,
  });
  await heading.fill('An unfinished creative brief');
  await page
    .getByRole('button', { name: 'Expand Document review', exact: true })
    .click();
  await expect(heading).toHaveValue('An unfinished creative brief');
  await heading.fill('Still here after expanding');
  await page.keyboard.press('Escape');
  await expect(heading).toHaveValue('Still here after expanding');
  await expect(
    page.getByRole('button', { name: 'Expand Document review', exact: true })
  ).toBeFocused();
});

test('dismisses app menus, popovers, and inline editing before Escape leaves expanded view', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page
    .getByRole('button', { name: 'Expand Projects', exact: true })
    .click();
  const close = page.getByRole('button', {
    name: 'Close expanded view',
    exact: true,
  });
  const actions = page.getByRole('button', {
    name: 'Actions for Orbit',
    exact: true,
  });
  await actions.click();
  await expect(page.getByRole('menu')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('menu')).toHaveCount(0);
  await expect(close).toBeVisible();
  await expect(actions).toBeFocused();

  const about = page.getByRole('button', {
    name: 'About this workspace',
    exact: true,
  });
  await about.click();
  await expect(
    page.getByRole('dialog', { name: 'About this workspace', exact: true })
  ).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(close).toBeVisible();
  await expect(about).toBeFocused();

  await actions.click();
  await page.getByRole('menuitem', { name: 'Rename', exact: true }).click();
  const name = page.getByRole('textbox', { name: 'Project name', exact: true });
  await expect(name).toBeVisible();
  await name.press('Escape');
  await expect(name).toHaveCount(0);
  await expect(close).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(close).toHaveCount(0);
  await expect(
    page.getByRole('button', { name: 'Expand Projects', exact: true })
  ).toBeFocused();
});

test('keeps expanded apps accessible in both themes', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  for (const dark of [false, true]) {
    const theme = page.getByRole('button', { name: 'Dark theme', exact: true });
    if ((await theme.getAttribute('aria-pressed')) !== String(dark)) {
      await theme.click();
    }
    for (const name of [
      'Projects',
      'Photo studio',
      'Document review',
    ] as const) {
      await chooseExample(page, name);
      await page
        .getByRole('button', { name: `Expand ${name}`, exact: true })
        .click();
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
      await page
        .getByRole('button', { name: 'Close expanded view', exact: true })
        .click();
    }
  }
});
