/**
 * Copyright 2026 Adobe. All rights reserved.
 * Licensed under the Apache License, Version 2.0.
 */
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { readFile } from 'node:fs/promises';

test.afterEach(async ({ page }) => {
  expect(await page.pageErrors()).toEqual([]);
});

test('opens each app from a preview card without embedding the inventory on home', async ({
  page,
}) => {
  await page.goto('/');
  await expect(
    page.getByRole('heading', { name: 'Mini apps', exact: true })
  ).toBeVisible();
  await expect(
    page.getByRole('heading', { name: 'S2 components', exact: true })
  ).toHaveCount(0);
  await expect(
    page.getByText('Small apps. Real creative workflows.', { exact: true })
  ).toHaveCount(0);
  for (const app of [
    'Asset library',
    'Photo studio',
    'Poster maker',
    'AI assistant',
  ]) {
    const card = page.getByRole('link', { name: `Open ${app}`, exact: true });
    await expect(card.locator('swc-card')).toBeVisible();
    await expect(card.locator('[slot="preview"]')).toBeVisible();
    await card.click();
    await expect(
      page.getByRole('heading', { name: app, exact: true })
    ).toBeFocused();
    await page
      .getByRole('link', { name: 'Consumer labs', exact: true })
      .click();
    await expect(
      page.getByRole('heading', { name: 'Mini apps', exact: true })
    ).toBeVisible();
  }
  await expect(page.getByText('Not built yet', { exact: true })).toHaveCount(0);
  await expect(
    page.getByRole('link', { name: 'Projects', exact: true })
  ).toHaveCount(0);
});

test('groups apps in a keyboard-accessible menu beside components and findings', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/#photos');
  const nav = page.getByRole('navigation', { name: 'Main', exact: true });
  const trigger = nav.getByRole('button', { name: 'Mini apps', exact: true });
  await expect(nav.getByRole('link')).toHaveText(['S2 components', 'Findings']);
  await expect(nav.getByRole('button')).toHaveCount(1);
  await trigger.focus();
  await trigger.press('Enter');
  await expect(trigger).toHaveAttribute('aria-expanded', 'true');
  await expect(page.getByRole('menuitem')).toHaveText([
    'All mini apps',
    'Asset library',
    'Photo studio',
    'Poster maker',
    'AI assistant',
  ]);
  await expect(
    page.getByRole('menuitem', { name: 'All mini apps', exact: true })
  ).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(
    page.getByRole('heading', { name: 'Asset library', exact: true })
  ).toBeFocused();
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  await trigger.press('Enter');
  await expect(
    page.getByRole('menuitem', { name: 'Asset library', exact: true })
  ).toHaveAttribute('aria-current', 'page');
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  for (const changeTheme of [false, true]) {
    if (changeTheme) {
      await page
        .getByRole('button', { name: 'Dark theme', exact: true })
        .click();
    }
    await trigger.click();
    await expect(page.getByRole('menu')).toBeVisible();
    await expect
      .poll(async () => (await new AxeBuilder({ page }).analyze()).violations)
      .toEqual([]);
    await page.keyboard.press('Escape');
  }
});

test('photo studio selects artwork and keeps adjustments independent per image', async ({
  page,
}) => {
  await page.goto('/#photos');
  await expect(
    page.getByRole('heading', { name: 'Photo studio', exact: true })
  ).toBeVisible();
  await page
    .getByRole('button', { name: 'Edit Soft signals', exact: true })
    .click();
  const preview = page.getByRole('img', {
    name: 'Soft signals preview',
    exact: true,
  });
  const exposure = page.getByRole('slider', { name: 'Exposure', exact: true });
  await exposure.focus();
  await exposure.press('ArrowRight');
  await expect(exposure).toHaveValue('105');
  await expect(preview).toHaveCSS('filter', /brightness\(1\.05\)/);
  await page.getByRole('button', { name: 'Edit Orbit', exact: true }).click();
  await expect(exposure).toHaveValue('100');
  await page
    .getByRole('button', { name: 'Edit Soft signals', exact: true })
    .click();
  await expect(exposure).toHaveValue('105');
  await page.getByRole('button', { name: 'Save photo', exact: true }).click();
  await expect(
    page.getByRole('button', { name: 'Unsave photo' })
  ).toBeVisible();
  await page.getByRole('button', { name: 'Reset adjustments' }).click();
  await expect(exposure).toHaveValue('100');
  await expect(preview).toHaveCSS(
    'filter',
    'brightness(1) contrast(1) saturate(1)'
  );
});

test('photo studio retains per-photo history across apps and branches after undo', async ({
  page,
}) => {
  await page.goto('/#photos');
  const exposure = page.getByRole('slider', { name: 'Exposure', exact: true });
  const undo = page.getByRole('button', { name: 'Undo', exact: true });
  const redo = page.getByRole('button', { name: 'Redo', exact: true });
  await expect(undo).toBeDisabled();
  await exposure.evaluate((slider: HTMLInputElement) => {
    for (const value of ['110', '120', '125']) {
      slider.value = value;
      slider.dispatchEvent(new Event('input', { bubbles: true }));
    }
  });
  await expect(exposure).toHaveValue('125');
  await expect(undo).toBeDisabled();
  await exposure.dispatchEvent('change');
  await page.getByRole('button', { name: 'Auto light', exact: true }).click();
  await expect(exposure).toHaveValue('110');
  await undo.click();
  await expect(exposure).toHaveValue('125');
  await redo.click();
  await expect(exposure).toHaveValue('110');
  await undo.click();
  await page.getByRole('button', { name: 'Vivid', exact: true }).click();
  await expect(redo).toBeDisabled();
  await page.getByRole('tab', { name: 'History', exact: true }).click();
  const history = page.getByRole('list', { name: 'Edit history' });
  await expect(history.getByRole('listitem')).toHaveCount(3);
  await expect(history).not.toContainText('Auto light');
  await history.getByRole('button', { name: 'Original', exact: true }).click();
  await redo.click();
  await page.getByRole('tab', { name: 'Adjustments', exact: true }).click();
  await expect(exposure).toHaveValue('125');
  const preview = page.getByRole('img', { name: 'Orbit preview', exact: true });
  await page
    .getByRole('button', { name: 'Show original', exact: true })
    .click();
  await expect(preview).toHaveCSS(
    'filter',
    'brightness(1) contrast(1) saturate(1)'
  );
  await expect(exposure).toHaveValue('125');
  await page.getByRole('button', { name: 'Show edited', exact: true }).click();
  await expect(preview).toHaveCSS('filter', /brightness\(1\.25\)/);
  await page.evaluate(() => {
    location.hash = 'library';
  });
  await expect(
    page.getByRole('heading', { name: 'Asset library', exact: true })
  ).toBeVisible();
  await page.evaluate(() => {
    location.hash = 'photos';
  });
  await expect(exposure).toHaveValue('125');
  await page
    .getByRole('button', { name: 'Edit Soft signals', exact: true })
    .click();
  await expect(exposure).toHaveValue('100');
  await page.getByRole('button', { name: 'Auto light', exact: true }).click();
  await page.getByRole('button', { name: 'Edit Orbit', exact: true }).click();
  await expect(exposure).toHaveValue('125');
  await page
    .getByRole('button', { name: 'Reset adjustments', exact: true })
    .click();
  await expect(exposure).toHaveValue('100');
  await undo.click();
  await expect(exposure).toHaveValue('125');
  await page.evaluate(() => {
    location.hash = 'library';
  });
  await page
    .getByRole('button', { name: 'Library actions', exact: true })
    .click();
  await page
    .getByRole('menuitem', { name: 'Reset library', exact: true })
    .click();
  await page.evaluate(() => {
    location.hash = 'photos';
  });
  await expect(exposure).toHaveValue('100');
  await expect(undo).toBeDisabled();
});

test('photo studio filters shared photos and contains keyboard-scrollable zoom', async ({
  page,
}) => {
  await page.goto('/#photos');
  const photos = page.getByRole('group', {
    name: 'Photo library',
    exact: true,
  });
  const search = page.getByRole('textbox', {
    name: 'Find a photo',
    exact: true,
  });
  const browse = page.getByLabel('Browse photos', { exact: true });
  await expect(photos.getByRole('button')).toHaveCount(4);
  const geometry = await photos.locator('.photo-item').evaluateAll((items) =>
    items.map((item) => {
      const button = item.querySelector('swc-action-button');
      const image = item.querySelector('img');
      const label = item.querySelector('span');
      if (!button || !image || !label) {
        throw new Error('Missing photo browser content.');
      }
      const b = button.getBoundingClientRect();
      const i = image.getBoundingClientRect();
      return {
        centerError: Math.max(
          Math.abs(i.x + i.width / 2 - b.x - b.width / 2),
          Math.abs(i.y + i.height / 2 - b.y - b.height / 2)
        ),
        labelGap: label.getBoundingClientRect().top - b.bottom,
      };
    })
  );
  for (const item of geometry) {
    expect(item.centerError).toBeLessThan(2);
    expect(item.labelGap).toBeGreaterThanOrEqual(7);
    expect(item.labelGap).toBeLessThanOrEqual(12);
  }
  await search.fill('Soft');
  await expect(photos.getByRole('button')).toHaveCount(1);
  await search.fill('missing');
  await expect(
    page.getByText('No photos match these filters.', { exact: true })
  ).toBeVisible();
  await search.fill('');
  await browse.selectOption('campaign');
  await expect(photos.getByRole('button')).toHaveCount(2);
  await browse.selectOption('textures');
  await expect(photos.getByRole('button')).toHaveCount(2);
  await browse.selectOption('all');
  await page.getByRole('button', { name: 'Save photo', exact: true }).click();
  await browse.selectOption('favorites');
  await expect(photos.getByRole('button')).toHaveCount(1);
  await page.getByRole('button', { name: 'Unsave photo', exact: true }).click();
  await expect(photos.getByRole('button')).toHaveCount(0);
  await browse.selectOption('all');
  await page.getByLabel('Zoom', { exact: true }).selectOption('200');
  const viewport = page.getByRole('region', {
    name: 'Zoomable photo',
    exact: true,
  });
  const preview = page.getByRole('img', { name: 'Orbit preview', exact: true });
  expect(
    await preview.evaluate((image: HTMLImageElement) =>
      Math.abs(image.getBoundingClientRect().width - image.naturalWidth * 2)
    )
  ).toBeLessThan(2);
  await viewport.focus();
  await viewport.press('ArrowRight');
  await expect
    .poll(() => viewport.evaluate((element) => element.scrollLeft))
    .toBeGreaterThan(0);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth
    )
  ).toBe(true);
  await page.getByLabel('Zoom', { exact: true }).selectOption('fit');
  await expect
    .poll(() => viewport.evaluate((element) => element.scrollLeft))
    .toBe(0);
});

test('photo studio dropdown carets follow native open state and reduced motion', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/#photos');
  for (const [label, next] of [
    ['Browse photos', 'favorites'],
    ['Zoom', '100'],
  ]) {
    const field = page.getByLabel(label, { exact: true });
    const caret = field.locator('..').locator('.photo-select-chevron');
    await expect(caret).toBeVisible();
    await expect(caret).toHaveAttribute('size', 'xs');
    await expect(caret).toHaveCSS('rotate', '0deg');
    await expect(caret).toHaveCSS('transition-duration', '0s');
    const bounds = await caret.boundingBox();
    if (!bounds) {
      throw new Error('The dropdown caret is missing.');
    }
    expect(bounds.width).toBeLessThanOrEqual(14);
    expect(bounds.height).toBeLessThanOrEqual(14);
    await field.focus();
    await expect(caret).toHaveCSS('rotate', '0deg');
    await field.press('Space');
    await expect
      .poll(() => field.evaluate((select) => select.matches(':open')))
      .toBe(true);
    await expect(caret).toHaveCSS('rotate', '90deg');
    await page.keyboard.press('Tab');
    await expect
      .poll(() => field.evaluate((select) => select.matches(':open')))
      .toBe(false);
    await expect(caret).toHaveCSS('rotate', '0deg');
    await page.keyboard.press('Shift+Tab');
    await expect(field).toBeFocused();
    await field.selectOption(next);
    await expect(field).toHaveValue(next);
    await expect(caret).toHaveCSS('rotate', '0deg');
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await expect(caret).toHaveCSS('transition-duration', '0.16s');
    await page.emulateMedia({ reducedMotion: 'reduce' });
  }
});

test('photo studio exports edited pixels at original dimensions while comparing the original', async ({
  page,
}) => {
  await page.goto('/#library');
  const source = await page.evaluate(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 32;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Missing test canvas.');
    }
    context.fillStyle = 'rgb(100, 80, 40)';
    context.fillRect(0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/png').split(',')[1];
  });
  const chooser = page.waitForEvent('filechooser');
  await page
    .getByRole('button', { name: 'Import images', exact: true })
    .click();
  await (
    await chooser
  ).setFiles({
    name: 'color-test.png',
    mimeType: 'image/png',
    buffer: Buffer.from(source, 'base64'),
  });
  await expect(
    page.getByRole('button', { name: 'Select color-test.png', exact: true })
  ).toBeVisible();
  await page
    .getByRole('button', { name: 'Edit in Photo studio', exact: true })
    .click();
  await page.getByRole('slider', { name: 'Exposure', exact: true }).fill('125');
  await page
    .getByRole('button', { name: 'Show original', exact: true })
    .click();
  const downloading = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download PNG', exact: true }).click();
  const download = await downloading;
  expect(download.suggestedFilename()).toBe('color-test-edited.png');
  const path = await download.path();
  if (!path) {
    throw new Error('Missing exported photo.');
  }
  const encoded = (await readFile(path)).toString('base64');
  const result = await page.evaluate(async (data) => {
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
  }, encoded);
  expect(result.width).toBe(64);
  expect(result.height).toBe(32);
  for (const [index, expected] of [125, 100, 50, 255].entries()) {
    expect(Math.abs(result.pixel[index] - expected)).toBeLessThanOrEqual(1);
  }
  const original = await page
    .getByRole('img', { name: 'color-test.png preview', exact: true })
    .evaluate((image: HTMLImageElement) => {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 1;
      const context = canvas.getContext('2d');
      if (!context) {
        throw new Error('Missing test canvas.');
      }
      context.drawImage(image, 0, 0);
      return [...context.getImageData(0, 0, 1, 1).data];
    });
  expect(original).toEqual([100, 80, 40, 255]);
});

test('photo studio reports encoding failure without downloading or losing edits', async ({
  page,
}) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.toBlob = function (callback) {
      callback(null);
    };
  });
  await page.goto('/#photos');
  const exposure = page.getByRole('slider', { name: 'Exposure', exact: true });
  await exposure.fill('125');
  let downloads = 0;
  page.on('download', () => {
    downloads += 1;
  });
  await page.getByRole('button', { name: 'Download PNG', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('PNG encoding failed');
  await expect(exposure).toHaveValue('125');
  await expect(
    page.getByRole('button', { name: 'Download PNG', exact: true })
  ).toBeEnabled();
  expect(downloads).toBe(0);
});

test('photo studio refuses PNG export above its pixel limit', async ({
  page,
}) => {
  await page.goto('/#library');
  const source = await page.evaluate(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 4001;
    canvas.height = 4000;
    return canvas.toDataURL('image/png').split(',')[1];
  });
  const chooser = page.waitForEvent('filechooser');
  await page
    .getByRole('button', { name: 'Import images', exact: true })
    .click();
  await (
    await chooser
  ).setFiles({
    name: 'oversized.png',
    mimeType: 'image/png',
    buffer: Buffer.from(source, 'base64'),
  });
  await expect(
    page.getByRole('button', { name: 'Select oversized.png', exact: true })
  ).toBeVisible();
  await page
    .getByRole('button', { name: 'Edit in Photo studio', exact: true })
    .click();
  let downloads = 0;
  page.on('download', () => {
    downloads += 1;
  });
  await page.getByRole('button', { name: 'Download PNG', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('up to 16 megapixels');
  expect(downloads).toBe(0);
});

test('photo studio cancels an unfinished export when leaving the app', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const encode = HTMLCanvasElement.prototype.toBlob;
    HTMLCanvasElement.prototype.toBlob = function (callback, type, quality) {
      document.documentElement.dataset.encoding = 'pending';
      encode.call(
        this,
        (blob) => {
          const complete = () => {
            if (location.hash === '#library') {
              callback(blob);
              document.documentElement.dataset.encoding = 'complete';
            } else {
              requestAnimationFrame(complete);
            }
          };
          complete();
        },
        type,
        quality
      );
    };
  });
  await page.goto('/#photos');
  let downloads = 0;
  page.on('download', () => {
    downloads += 1;
  });
  await page.getByRole('button', { name: 'Download PNG', exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute(
    'data-encoding',
    'pending'
  );
  await page.evaluate(() => {
    location.hash = 'library';
  });
  await expect(
    page.getByRole('heading', { name: 'Asset library', exact: true })
  ).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute(
    'data-encoding',
    'complete'
  );
  expect(downloads).toBe(0);
});

test('poster maker updates a real preview and exports the edited SVG', async ({
  page,
}) => {
  await page.goto('/#posters');
  await expect(
    page.getByRole('heading', { name: 'Poster maker', exact: true })
  ).toBeVisible();
  await page
    .getByRole('textbox', { name: 'Headline', exact: true })
    .fill('Create something bright');
  await page
    .getByRole('textbox', { name: 'Supporting text', exact: true })
    .fill('Friday at the studio');
  await page.getByRole('radio', { name: 'Midnight', exact: true }).click();
  const preview = page.getByRole('img', {
    name: 'Poster preview',
    exact: true,
  });
  await expect(preview).toContainText('Create something bright');
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download SVG' }).click();
  const download = await downloadPromise;
  const path = await download.path();
  if (!path) {
    throw new Error('The poster export is missing.');
  }
  const svg = await readFile(path, 'utf8');
  expect(svg).toContain('Create something bright');
  expect(svg).toContain('Friday at the studio');
  expect(svg).toContain('#1e1847');
  await page.getByRole('button', { name: 'Reset poster' }).click();
  await expect(
    page.getByRole('textbox', { name: 'Headline', exact: true })
  ).toHaveValue('Make room for ideas');
});

test('creative assistant handles prompts, local references and prepared visual results', async ({
  page,
}) => {
  await page.goto('/#assistant');
  await expect(
    page.getByRole('heading', { name: 'AI assistant', exact: true })
  ).toBeVisible();
  await expect(
    page.getByText('Simulated responses. No AI service is connected.', {
      exact: true,
    })
  ).toBeVisible();
  await expect(
    page
      .locator('swc-prompt-field')
      .getByText(/Reference files stay on your device and are not analyzed/)
  ).toBeVisible();
  await page.locator('input[type="file"]').setInputFiles({
    name: 'reference.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('A local reference'),
  });
  await expect(
    page.getByRole('group', { name: 'reference.txt', exact: true })
  ).toBeVisible();
  await page
    .getByRole('textbox', { name: 'Creative prompt' })
    .fill('Explore visual directions');
  await page.getByRole('textbox', { name: 'Creative prompt' }).press('Enter');
  await expect(
    page.getByRole('button', { name: 'Use Soft signals', exact: true })
  ).toBeVisible();
  await page
    .getByRole('button', { name: 'Use Soft signals', exact: true })
    .click();
  await expect(
    page.getByText('Selected direction: Soft signals', { exact: true })
  ).toBeVisible();
  await page.getByRole('button', { name: 'Start over', exact: true }).click();
  await expect(
    page.getByRole('group', { name: 'reference.txt', exact: true })
  ).toHaveCount(0);
  await expect(
    page.getByRole('button', { name: 'Start over', exact: true })
  ).toBeFocused();
});

test('stops simulated generation and cancels pending work when leaving the assistant', async ({
  page,
}) => {
  await page.goto('/#assistant');
  await expect(
    page.getByRole('heading', { name: 'AI assistant', exact: true })
  ).toBeVisible();
  const prompt = page.getByRole('textbox', { name: 'Creative prompt' });
  await prompt.fill('Explore visual directions');
  await prompt.press('Enter');
  await page
    .getByRole('button', { name: 'Stop generating', exact: true })
    .click();
  await expect(
    page.getByText('Response stopped.', { exact: true })
  ).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Use Soft signals', exact: true })
  ).toHaveCount(0);
  await prompt.fill('Try again');
  await prompt.press('Enter');
  await page.getByRole('link', { name: 'Consumer labs', exact: true }).click();
  await page
    .getByRole('link', { name: 'Open AI assistant', exact: true })
    .click();
  await expect(
    page.getByRole('button', { name: 'Stop generating', exact: true })
  ).toHaveCount(0);
  await expect(prompt).toHaveValue('');
});

test('creative apps reflow and pass automated accessibility checks in both themes', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const route of ['apps', 'photos', 'posters', 'assistant']) {
    await page.goto(`/#${route}`);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth
      )
    ).toBe(true);
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await page.getByRole('button', { name: 'Dark theme', exact: true }).click();
    await expect
      .poll(async () => (await new AxeBuilder({ page }).analyze()).violations)
      .toEqual([]);
    if (route === 'photos') {
      await page.getByRole('tab', { name: 'History', exact: true }).click();
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    }
  }
});
