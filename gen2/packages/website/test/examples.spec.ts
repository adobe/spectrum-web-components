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
import { readFile } from 'node:fs/promises';

import { chooseExample } from './example-navigation.js';

test.afterEach(async ({ page }) => {
  expect(await page.pageErrors()).toEqual([]);
});

test('opens the app viewer directly and keeps inline examples sized without overflow', async ({
  page,
  isMobile,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  const trigger = page.getByRole('button', {
    name: 'See components in action',
    exact: true,
  });
  await expect(trigger).toBeVisible();
  await expect(page.locator('.hero')).toContainText('See components in action');
  await expect(page.locator('.demo-app-picker')).toHaveCount(0);
  await expect(
    page.getByRole('tablist', { name: 'Example apps', exact: true })
  ).toHaveCount(0);
  await expect(page.locator('.demo-app-panel')).toHaveCount(3);
  for (const width of isMobile ? [390, 320] : [1440, 1100, 1024]) {
    await page.setViewportSize({ width, height: 1000 });
    for (const name of [
      'Projects',
      'Photo studio',
      'Document review',
      'Document review',
    ] as const) {
      await chooseExample(page, name);
      const panel = page.getByRole('region', {
        name: `${name} example`,
        exact: true,
      });
      await expect(panel).toBeVisible();
      await expect(trigger).toBeFocused();
      await expect(page.locator('#example-app-menu')).toHaveCount(0);
      const panelBounds = await panel.boundingBox();
      const frame = await panel
        .locator('.dashboard, .studio-workspace, .document-workspace')
        .boundingBox();
      if (!panelBounds || !frame) {
        throw new Error('The active example and its frame must be visible.');
      }
      expect(frame.y - panelBounds.y).toBeCloseTo(width >= 1100 ? 48 : 0, 0);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth)
      ).toBeLessThanOrEqual(width);
    }
  }
});

test('opens the viewer from the hero by keyboard and restores the hero on closing', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const trigger = page.getByRole('button', {
    name: 'See components in action',
    exact: true,
  });
  await expect(trigger).toBeVisible();
  await trigger.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('website-app')).toHaveAttribute('expanded', '');
  await expect(
    page.getByRole('button', { name: 'Close expanded view', exact: true })
  ).toBeFocused();
  await page
    .getByRole('button', { name: 'Next app', exact: true })
    .press('Enter');
  await expect(
    page.getByRole('status', { name: 'Current example app' })
  ).toHaveText('Photo studio');
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
  await expect(
    page.getByRole('region', { name: 'Photo studio', exact: true })
  ).toBeVisible();
  await trigger.click();
  await expect(
    page.getByRole('status', { name: 'Current example app' })
  ).toHaveText('Photo studio');
  await page
    .getByRole('button', { name: 'Close expanded view', exact: true })
    .click();
  await expect(trigger).toBeFocused();
});

test('keeps the filmstrip compact and gives every rail button breathing room', async ({
  page,
  isMobile,
}) => {
  await page.goto('/');
  await chooseExample(page, 'Photo studio');
  const studio = page.getByRole('region', {
    name: 'Photo studio',
    exact: true,
  });
  const filmstrip = studio.getByRole('group', { name: 'Choose a photo' });
  const buttons = filmstrip.getByRole('button');
  const bounds = await buttons.evaluateAll((elements) =>
    elements.map((element) => element.getBoundingClientRect().toJSON())
  );
  expect(bounds).toHaveLength(6);
  for (let index = 1; index < bounds.length; index += 1) {
    expect(Math.abs(bounds[index].y - bounds[0].y)).toBeLessThan(2);
    const gap = bounds[index].x - bounds[index - 1].right;
    expect(gap).toBeGreaterThanOrEqual(2);
    expect(gap).toBeLessThanOrEqual(8);
  }
  const rail = studio.getByRole('group', { name: 'Studio tools' });
  const railBounds = await rail.boundingBox();
  if (!railBounds) {
    throw new Error('The studio tool rail must be visible.');
  }
  for (const button of await rail.getByRole('button').all()) {
    const box = await button.boundingBox();
    if (!box) {
      throw new Error('Each rail control must be visible.');
    }
    expect(box.x - railBounds.x).toBeGreaterThanOrEqual(8);
    expect(
      railBounds.x + railBounds.width - box.x - box.width
    ).toBeGreaterThanOrEqual(8);
    expect(box.width).toBeGreaterThanOrEqual(44);
    expect(box.height).toBeGreaterThanOrEqual(44);
  }
  if (isMobile) {
    await buttons.last().focus();
    await expect
      .poll(() => filmstrip.evaluate((element) => element.scrollLeft))
      .toBeGreaterThan(0);
    const clip = await filmstrip.boundingBox();
    const last = await buttons.last().boundingBox();
    if (!clip || !last) {
      throw new Error('Keyboard focus must reveal the last thumbnail.');
    }
    expect(last.x).toBeGreaterThanOrEqual(clip.x);
    expect(last.x + last.width).toBeLessThanOrEqual(clip.x + clip.width);
  }
});

test('compares before and after side by side with live edits and synchronized zoom', async ({
  page,
}) => {
  await page.goto('/');
  await chooseExample(page, 'Photo studio');
  const studio = page.getByRole('region', {
    name: 'Photo studio',
    exact: true,
  });
  await studio
    .getByRole('button', { name: 'Compare original', exact: true })
    .click();
  const before = studio.getByRole('region', {
    name: 'Original photo',
    exact: true,
  });
  const after = studio.getByRole('region', {
    name: 'Edited photo',
    exact: true,
  });
  await expect(before).toBeVisible();
  await expect(after).toBeVisible();
  const left = await before.boundingBox();
  const right = await after.boundingBox();
  if (!left || !right) {
    throw new Error('Both comparison panes must be visible.');
  }
  expect(left.x + left.width).toBeLessThanOrEqual(right.x);
  expect(Math.abs(left.y - right.y)).toBeLessThan(2);
  expect(Math.abs(left.width - right.width)).toBeLessThan(2);
  await studio
    .getByRole('slider', { name: 'Exposure', exact: true })
    .fill('125');
  await expect(before.getByRole('img')).toHaveCSS(
    'filter',
    'brightness(1) contrast(1) saturate(1)'
  );
  await expect(after.getByRole('img')).toHaveCSS(
    'filter',
    'brightness(1.25) contrast(1) saturate(1)'
  );
  const tools = studio.getByRole('group', { name: 'Studio tools' });
  await tools
    .getByRole('button', { name: 'Actual size (100%)', exact: true })
    .click();
  for (const pane of [before, after]) {
    const size = await pane
      .getByRole('img')
      .evaluate((image: HTMLImageElement) => ({
        rendered: image.getBoundingClientRect().width,
        natural: image.naturalWidth,
      }));
    expect(Math.abs(size.rendered - size.natural)).toBeLessThan(1);
    await expect(pane).toHaveAttribute('tabindex', '0');
  }
  await before.evaluate((element) => {
    element.scrollLeft = 40;
  });
  await expect
    .poll(() => after.evaluate((element) => element.scrollLeft))
    .toBe(40);
  await after.evaluate((element) => {
    element.scrollLeft = 70;
  });
  await expect
    .poll(() => before.evaluate((element) => element.scrollLeft))
    .toBe(70);
  await tools.getByRole('button', { name: 'Zoom in', exact: true }).click();
  await expect(studio.locator('.studio-zoom-label')).toHaveText('150%');
  await tools.getByRole('button', { name: 'Zoom out', exact: true }).click();
  await expect(studio.locator('.studio-zoom-label')).toHaveText('100%');
  await tools.getByRole('button', { name: 'Fit photo', exact: true }).click();
  await expect(studio.locator('.studio-zoom-label')).toHaveText('Fit');
  await studio
    .getByRole('button', { name: 'Edit New wave', exact: true })
    .click();
  await expect(
    before.getByRole('img', { name: 'New wave original', exact: true })
  ).toBeVisible();
  await expect(
    after.getByRole('img', { name: 'New wave preview', exact: true })
  ).toBeVisible();
  await chooseExample(page, 'Projects');
  await chooseExample(page, 'Photo studio');
  await expect(before).toBeVisible();
  await expect(after).toBeVisible();
  await studio
    .getByRole('button', { name: 'Show edited only', exact: true })
    .click();
  await expect(before).toHaveCount(0);
  await expect(after).toBeVisible();
  await expect(
    tools.getByRole('button', { name: 'Actual size (100%)', exact: true })
  ).toBeEnabled();
  await tools
    .getByRole('button', { name: 'Actual size (100%)', exact: true })
    .click();
  await tools.getByRole('button', { name: 'Zoom in', exact: true }).click();
  await tools.getByRole('button', { name: 'Zoom in', exact: true }).click();
  await expect(studio.locator('.studio-zoom-label')).toHaveText('200%');
  await expect(
    tools.getByRole('button', { name: 'Zoom in', exact: true })
  ).toBeDisabled();
  for (let step = 0; step < 5; step += 1) {
    await tools.getByRole('button', { name: 'Zoom out', exact: true }).click();
  }
  await expect(studio.locator('.studio-zoom-label')).toHaveText('10%');
  await expect(
    tools.getByRole('button', { name: 'Zoom out', exact: true })
  ).toBeDisabled();
  await studio
    .getByRole('button', { name: 'Edit New wave (current)', exact: true })
    .click();
  await expect(
    tools.getByRole('button', { name: 'Actual size (100%)', exact: true })
  ).toBeEnabled();
});

test('composes a Lightroom-style workspace with functional photo and edit rails', async ({
  page,
  isMobile,
}) => {
  await page.goto('/');
  await chooseExample(page, 'Photo studio');
  const studio = page.getByRole('region', {
    name: 'Photo studio',
    exact: true,
  });
  const tools = studio.getByRole('group', { name: 'Studio tools' });
  const filmstrip = studio.getByRole('group', { name: 'Choose a photo' });
  const inspector = studio.getByRole('complementary', {
    name: 'Photo adjustments',
  });
  await expect(tools).toBeVisible();
  await expect(inspector).toBeVisible();
  await expect(
    studio
      .getByRole('group', { name: 'Photo presets' })
      .locator('swc-thumbnail')
  ).toHaveCount(3);
  const image = studio.getByRole('img', { name: 'Orbit preview', exact: true });
  const canvas = await studio.locator('.studio-image-area').boundingBox();
  const strip = await filmstrip.boundingBox();
  const edits = await inspector.boundingBox();
  if (!canvas || !strip || !edits) {
    throw new Error(
      'The editing canvas, filmstrip, and inspector must be visible.'
    );
  }
  expect(strip.y).toBeGreaterThan(canvas.y + canvas.height);
  if (!isMobile) {
    expect(edits.x).toBeGreaterThanOrEqual(canvas.x + canvas.width);
    expect(canvas.height).toBeGreaterThanOrEqual(400);
    const stage = await page.locator('.demo-app-panels').boundingBox();
    const workspace = await studio.boundingBox();
    if (!stage || !workspace) {
      throw new Error(
        'The active workspace must fill the shared example stage.'
      );
    }
    expect(workspace.height).toBeLessThanOrEqual(760);
    expect(canvas.height).toBeLessThanOrEqual(580);
    expect(
      Math.abs(stage.y + stage.height - workspace.y - workspace.height)
    ).toBeLessThan(2);
  } else {
    expect(edits.y).toBeGreaterThan(strip.y + strip.height);
  }
  await studio
    .getByRole('slider', { name: 'Exposure', exact: true })
    .fill('125');
  await tools
    .getByRole('button', { name: 'Hide adjustments', exact: true })
    .click();
  await expect(inspector).toBeHidden();
  await expect(image).toBeVisible();
  const expanded = await studio.locator('.studio-image-area').boundingBox();
  if (!expanded) {
    throw new Error('The image canvas must remain visible.');
  }
  if (!isMobile) {
    expect(expanded.width).toBeGreaterThan(canvas.width + 150);
  }
  await tools
    .getByRole('button', { name: 'Show adjustments', exact: true })
    .click();
  await expect(
    studio.getByRole('slider', { name: 'Exposure', exact: true })
  ).toHaveValue('125');
  await tools.getByRole('button', { name: 'Hide photos', exact: true }).click();
  await expect(filmstrip).toBeHidden();
  await expect(image).toBeVisible();
  await tools.getByRole('button', { name: 'Show photos', exact: true }).click();
  await expect(filmstrip).toBeVisible();
  await filmstrip
    .getByRole('button', { name: 'Edit New wave', exact: true })
    .click();
  await expect(
    studio.getByRole('img', { name: 'New wave preview', exact: true })
  ).toBeVisible();
  const exposure = studio.getByRole('slider', {
    name: 'Exposure',
    exact: true,
  });
  await exposure.focus();
  await page.keyboard.press('ArrowRight');
  await expect(exposure).toHaveValue('101');
  await expect(exposure).toBeFocused();
  await expect(studio).toBeVisible();
});

test('switches homepage examples in place without losing either workspace', async ({
  page,
}) => {
  await page.goto('/');
  const url = page.url();
  const dashboard = page.getByRole('region', { name: 'Project dashboard' });
  await dashboard
    .getByRole('textbox', { name: 'Search projects' })
    .fill('Orbit');
  await expect(dashboard.locator('swc-card')).toHaveCount(1);
  await chooseExample(page, 'Photo studio');
  const studio = page.getByRole('region', {
    name: 'Photo studio',
    exact: true,
  });
  await expect(dashboard).toBeHidden();
  await studio
    .getByRole('button', { name: 'Edit New wave', exact: true })
    .click();
  await studio
    .getByRole('slider', { name: 'Exposure', exact: true })
    .fill('125');
  await chooseExample(page, 'Projects');
  await expect(
    dashboard.getByRole('textbox', { name: 'Search projects' })
  ).toHaveValue('Orbit');
  await expect(dashboard.locator('swc-card')).toHaveCount(1);
  await dashboard
    .getByRole('button', { name: 'New project', exact: true })
    .click();
  await dashboard
    .getByRole('textbox', { name: 'Project name', exact: true })
    .fill('Keep this draft');
  await chooseExample(page, 'Photo studio');
  await page.getByRole('button', { name: 'Dark theme', exact: true }).click();
  await expect(
    studio.getByRole('img', { name: 'New wave preview', exact: true })
  ).toBeVisible();
  await expect(
    studio.getByRole('slider', { name: 'Exposure', exact: true })
  ).toHaveValue('125');
  await chooseExample(page, 'Projects');
  await expect(
    dashboard.getByRole('textbox', { name: 'Project name', exact: true })
  ).toHaveValue('Keep this draft');
  expect(page.url()).toBe(url);
  await expect(page.locator('.home-showcase + website-ai-demo')).toBeVisible();
  await expect(page.locator('website-responsive-demo')).toBeVisible();
});

test('switches examples by keyboard with active-only callouts and a content-sized desktop frame', async ({
  page,
  isMobile,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  const trigger = page.getByRole('button', {
    name: 'See components in action',
    exact: true,
  });
  const before = await page
    .locator('website-ai-demo')
    .evaluate((element) => element.getBoundingClientRect().top + scrollY);
  await trigger.focus();
  await page.keyboard.press('Enter');
  await page
    .getByRole('button', { name: 'Next app', exact: true })
    .press('Enter');
  await page
    .getByRole('button', { name: 'Close expanded view', exact: true })
    .press('Enter');
  const panel = page.getByRole('region', {
    name: 'Photo studio example',
    exact: true,
  });
  await expect(panel).toBeVisible();
  await expect(page.locator('#homepage-projects')).toHaveAttribute('inert', '');
  await expect(
    page.getByRole('textbox', { name: 'Search projects' })
  ).toHaveCount(0);
  const studio = page.getByRole('region', {
    name: 'Photo studio',
    exact: true,
  });
  const labels = studio.locator('.component-label');
  if (!isMobile) {
    for (const label of await labels.all()) {
      await expect(label).toBeVisible();
      await expect(label).toHaveAttribute('target', '_blank');
      await expect(label).toHaveAttribute(
        'href',
        /^https:\/\/spectrum-web-components\.adobe\.com\/\?path=\/docs\/components-/
      );
      const bounds = await label.boundingBox();
      expect(bounds).not.toBeNull();
      expect(bounds!.x).toBeGreaterThanOrEqual(0);
      expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(
        page.viewportSize()!.width
      );
    }
    const after = await page
      .locator('website-ai-demo')
      .evaluate((element) => element.getBoundingClientRect().top + scrollY);
    expect(before - after).toBeGreaterThan(100);
  } else {
    await expect(labels.filter({ visible: true })).toHaveCount(0);
    await expect(
      page.getByRole('complementary', {
        name: 'Components in this example',
        exact: true,
      })
    ).toContainText('Thumbnail');
  }
  await expect(trigger).toBeFocused();
  await page
    .locator('website-dashboard .project-search')
    .evaluate((element: HTMLElement) => element.focus());
  await expect(trigger).toBeFocused();
  await trigger.focus();
  await page.keyboard.press('Enter');
  await page
    .getByRole('button', { name: 'Previous app', exact: true })
    .press('Enter');
  await page
    .getByRole('button', { name: 'Close expanded view', exact: true })
    .press('Enter');
  await expect(
    page.getByRole('region', { name: 'Project dashboard' })
  ).toBeVisible();
});

test('edits each photo independently with working presets, comparison, and reset', async ({
  page,
}) => {
  await page.goto('/');
  await chooseExample(page, 'Photo studio');
  const studio = page.getByRole('region', {
    name: 'Photo studio',
    exact: true,
  });
  const exposure = studio.getByRole('slider', {
    name: 'Exposure',
    exact: true,
  });
  const contrast = studio.getByRole('slider', {
    name: 'Contrast',
    exact: true,
  });
  const saturation = studio.getByRole('slider', {
    name: 'Saturation',
    exact: true,
  });
  await expect(
    studio.getByRole('button', { name: 'Reset edits', exact: true })
  ).toBeDisabled();
  await studio.getByRole('button', { name: 'Auto light', exact: true }).click();
  await expect(exposure).toHaveValue('110');
  await expect(contrast).toHaveValue('105');
  await studio
    .getByRole('button', { name: 'Black & white', exact: true })
    .click();
  await expect(saturation).toHaveValue('0');
  const preview = studio.getByRole('img', {
    name: 'Orbit preview',
    exact: true,
  });
  await expect(preview).toHaveCSS(
    'filter',
    'brightness(1.1) contrast(1.05) saturate(0)'
  );
  const compare = studio.getByRole('button', {
    name: 'Compare original',
    exact: true,
  });
  await compare.click();
  await expect(
    studio.getByRole('button', { name: 'Show edited only', exact: true })
  ).toBeVisible();
  await expect(preview).toHaveCSS(
    'filter',
    'brightness(1.1) contrast(1.05) saturate(0)'
  );
  await studio
    .getByRole('button', { name: 'Edit Soft signals', exact: true })
    .click();
  await expect(exposure).toHaveValue('100');
  await studio.getByRole('button', { name: 'Vivid', exact: true }).click();
  await expect(contrast).toHaveValue('110');
  await expect(saturation).toHaveValue('125');
  await studio.getByRole('button', { name: 'Edit Orbit', exact: true }).click();
  await expect(exposure).toHaveValue('110');
  await expect(saturation).toHaveValue('0');
  await expect(
    studio.getByRole('button', { name: 'Show edited only', exact: true })
  ).toBeVisible();
  await studio
    .getByRole('button', { name: 'Reset edits', exact: true })
    .click();
  await expect(exposure).toHaveValue('100');
  await expect(contrast).toHaveValue('100');
  await expect(saturation).toHaveValue('100');
});

test('exports edited PNG pixels at original dimensions even when comparing the original', async ({
  page,
}) => {
  await page.route('**/orbit*.jpg', (route) =>
    route.fulfill({
      contentType: 'image/svg+xml',
      body: '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="32"><path fill="rgb(100,80,40)" d="M0 0h64v32H0z"/></svg>',
    })
  );
  await page.goto('/');
  await chooseExample(page, 'Photo studio');
  const studio = page.getByRole('region', {
    name: 'Photo studio',
    exact: true,
  });
  await studio
    .getByRole('slider', { name: 'Exposure', exact: true })
    .fill('125');
  await studio
    .getByRole('button', { name: 'Compare original', exact: true })
    .click();
  const downloading = page.waitForEvent('download');
  await studio
    .getByRole('button', { name: 'Download PNG', exact: true })
    .click();
  const download = await downloading;
  expect(download.suggestedFilename()).toBe('orbit-edited.png');
  const path = await download.path();
  if (!path) {
    throw new Error('Missing exported photo.');
  }
  const result = await page.evaluate(
    async (data) => {
      const image = new Image();
      image.src = `data:image/png;base64,${data}`;
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = image.naturalWidth;
      canvas.height = image.naturalHeight;
      const context = canvas.getContext('2d');
      if (!context) {
        throw new Error('Missing test canvas.');
      }
      context.drawImage(image, 0, 0);
      return {
        width: canvas.width,
        height: canvas.height,
        pixel: [...context.getImageData(0, 0, 1, 1).data],
      };
    },
    (await readFile(path)).toString('base64')
  );
  expect(result.width).toBe(64);
  expect(result.height).toBe(32);
  for (const [index, expected] of [125, 100, 50, 255].entries()) {
    expect(Math.abs(result.pixel[index] - expected)).toBeLessThanOrEqual(1);
  }
  await expect(
    studio.getByRole('status', { name: 'Photo export' })
  ).toContainText('Downloaded orbit-edited.png');
});

test('reports PNG encoding errors without discarding edits', async ({
  page,
}) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.toBlob = function (callback) {
      callback(null);
    };
  });
  await page.goto('/');
  await chooseExample(page, 'Photo studio');
  const studio = page.getByRole('region', {
    name: 'Photo studio',
    exact: true,
  });
  await studio
    .getByRole('slider', { name: 'Exposure', exact: true })
    .fill('125');
  let downloads = 0;
  page.on('download', () => {
    downloads += 1;
  });
  await studio
    .getByRole('button', { name: 'Download PNG', exact: true })
    .click();
  await expect(studio.getByRole('alert')).toContainText('PNG encoding failed');
  await expect(
    studio.getByRole('slider', { name: 'Exposure', exact: true })
  ).toHaveValue('125');
  await expect(
    studio.getByRole('button', { name: 'Download PNG', exact: true })
  ).toBeEnabled();
  expect(downloads).toBe(0);
});

test('cancels a pending export when switching away from Photo studio', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const encode = HTMLCanvasElement.prototype.toBlob;
    HTMLCanvasElement.prototype.toBlob = function (callback, type, quality) {
      encode.call(
        this,
        (blob) => {
          document.documentElement.dataset.encoding = 'pending';
          document.addEventListener(
            'finish-photo-export',
            () => {
              callback(blob);
              document.documentElement.dataset.encoding = 'complete';
            },
            { once: true }
          );
        },
        type,
        quality
      );
    };
  });
  await page.goto('/');
  await chooseExample(page, 'Photo studio');
  let downloads = 0;
  page.on('download', () => {
    downloads += 1;
  });
  await page.getByRole('button', { name: 'Download PNG', exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute(
    'data-encoding',
    'pending'
  );
  await chooseExample(page, 'Projects');
  await expect(
    page.getByRole('region', { name: 'Project dashboard' })
  ).toBeVisible();
  await page.evaluate(() =>
    document.dispatchEvent(new Event('finish-photo-export'))
  );
  await expect(page.locator('html')).toHaveAttribute(
    'data-encoding',
    'complete'
  );
  await chooseExample(page, 'Photo studio');
  await expect(
    page
      .getByRole('region', { name: 'Photo studio', exact: true })
      .getByRole('status', { name: 'Photo export' })
  ).toContainText('Export canceled');
  expect(downloads).toBe(0);
});

test('keeps Photo studio accessible and contained in both themes', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await chooseExample(page, 'Photo studio');
  const studio = page.getByRole('region', {
    name: 'Photo studio',
    exact: true,
  });
  await studio
    .getByRole('button', { name: 'Compare original', exact: true })
    .click();
  await studio
    .getByRole('button', { name: 'Actual size (100%)', exact: true })
    .click();
  for (const dark of [false, true]) {
    const theme = page.getByRole('button', { name: 'Dark theme', exact: true });
    if ((await theme.getAttribute('aria-pressed')) !== String(dark)) {
      await theme.click();
    }
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  }
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth)
  ).toBeLessThanOrEqual(page.viewportSize()!.width);
});
