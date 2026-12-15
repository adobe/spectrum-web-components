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

test('navigates, searches, and zooms the sample document', async ({ page }) => {
  await page.goto('/');
  await chooseExample(page, 'Document review');
  const app = page.getByRole('region', {
    name: 'Document review',
    exact: true,
  });
  const paper = app.getByRole('article');
  await expect(paper).toHaveAccessibleName('Page 1: Overview');
  await expect(
    app.getByRole('button', { name: 'Previous page', exact: true })
  ).toBeDisabled();
  await app.getByRole('button', { name: 'Next page', exact: true }).click();
  await expect(paper).toHaveAccessibleName('Page 2: Direction');
  await app.getByRole('button', { name: /^Page thumbnails/ }).click();
  await app
    .getByRole('button', { name: 'Go to page 3: Delivery', exact: true })
    .click();
  await expect(paper).toHaveAccessibleName('Page 3: Delivery');
  await expect(
    app.getByRole('button', { name: 'Next page', exact: true })
  ).toBeDisabled();
  const search = app.getByRole('textbox', {
    name: 'Find in document',
    exact: true,
  });
  await search.fill('Small details');
  await expect(paper).toHaveAccessibleName('Page 2: Direction');
  await expect(paper.locator('mark')).toHaveText(['Small details']);
  await expect(
    app.getByRole('status', { name: 'Search results' })
  ).toContainText('1 of 1');
  await search.fill('[no such phrase]');
  await expect(app.getByRole('status', { name: 'Search results' })).toHaveText(
    'No matching pages'
  );
  await expect(paper.locator('mark')).toHaveCount(0);
  await search.fill('');
  await app
    .getByRole('button', { name: 'Actual size (100%)', exact: true })
    .click();
  const original = await paper.boundingBox();
  await app.getByRole('button', { name: 'Zoom in', exact: true }).click();
  await expect(app.locator('.document-zoom-label')).toHaveText('125%');
  const enlarged = await paper.boundingBox();
  if (!original || !enlarged) {
    throw new Error('The paper must remain visible when zooming.');
  }
  expect(Math.abs(enlarged.width / original.width - 1.25)).toBeLessThan(0.01);
  await app.getByRole('button', { name: 'Zoom in', exact: true }).click();
  await app.getByRole('button', { name: 'Zoom in', exact: true }).click();
  const viewport = app.getByRole('region', {
    name: 'Document canvas',
    exact: true,
  });
  await viewport.evaluate((element) => {
    element.scrollLeft = 30;
  });
  await expect
    .poll(() => viewport.evaluate((element) => element.scrollLeft))
    .toBe(30);
  await app.getByRole('button', { name: 'Fit page', exact: true }).click();
  await expect(app.locator('.document-zoom-label')).toHaveText('Fit');
});

test('retains edits and page comments and exports their actual contents', async ({
  page,
}) => {
  await page.goto('/');
  await chooseExample(page, 'Document review');
  const app = page.getByRole('region', {
    name: 'Document review',
    exact: true,
  });
  await app
    .getByRole('textbox', { name: 'Page heading', exact: true })
    .fill('Colour in motion');
  await app
    .getByRole('textbox', { name: 'Page text', exact: true })
    .fill('A clear creative direction for the next collection.');
  await app.getByRole('button', { name: 'Apply changes', exact: true }).click();
  await expect(
    app
      .getByRole('article')
      .getByRole('heading', { name: 'Colour in motion', exact: true })
  ).toBeVisible();
  await app.getByRole('button', { name: /^Review comments/ }).click();
  await app
    .getByRole('textbox', { name: 'Comment on page 1', exact: true })
    .fill('Use the warmer artwork in this section.');
  await app.getByRole('button', { name: 'Post comment', exact: true }).click();
  await expect(
    app.getByText('Use the warmer artwork in this section.', { exact: true })
  ).toBeVisible();
  await app
    .getByRole('button', { name: 'Resolve comment 3', exact: true })
    .click();
  await expect(
    app.getByRole('button', { name: 'Reopen comment 3', exact: true })
  ).toBeVisible();
  await app
    .getByRole('button', { name: 'Reopen comment 3', exact: true })
    .click();
  await expect(
    app.getByRole('button', { name: 'Resolve comment 3', exact: true })
  ).toBeVisible();
  await app
    .getByRole('button', { name: 'Resolve comment 3', exact: true })
    .click();
  await app.getByRole('button', { name: 'Next page', exact: true }).click();
  await expect(
    app.getByText('Use the warmer artwork in this section.', { exact: true })
  ).toHaveCount(0);
  await app
    .getByRole('button', { name: 'Actual size (100%)', exact: true })
    .click();
  await chooseExample(page, 'Projects');
  await chooseExample(page, 'Photo studio');
  await chooseExample(page, 'Document review');
  await expect(app.getByRole('article')).toHaveAccessibleName(
    'Page 2: Direction'
  );
  await expect(app.locator('.document-zoom-label')).toHaveText('100%');
  await app.getByRole('button', { name: 'Previous page', exact: true }).click();
  await expect(
    app
      .getByRole('article')
      .getByRole('heading', { name: 'Colour in motion', exact: true })
  ).toBeVisible();
  await expect(
    app.getByRole('button', { name: 'Reopen comment 3', exact: true })
  ).toBeVisible();
  const pending = page.waitForEvent('download');
  await app.getByRole('button', { name: 'Export review', exact: true }).click();
  const download = await pending;
  expect(download.suggestedFilename()).toBe('creative-brief-review.json');
  const file = await download.path();
  if (!file) {
    throw new Error('Review export must create a downloadable file.');
  }
  const review = JSON.parse(await readFile(file, 'utf8'));
  expect(review.pages).toHaveLength(3);
  expect(review.pages[0]).toMatchObject({
    number: 1,
    heading: 'Colour in motion',
    body: 'A clear creative direction for the next collection.',
  });
  expect(review.comments).toContainEqual({
    id: 3,
    page: 1,
    text: 'Use the warmer artwork in this section.',
    resolved: true,
  });
  await app.getByRole('button', { name: /^Edit document/ }).click();
  await app
    .getByRole('button', { name: 'Reset this page', exact: true })
    .click();
  await expect(
    app
      .getByRole('article')
      .getByRole('heading', { name: 'Made for the moment.', exact: true })
  ).toBeVisible();
});

test('preserves per-page drafts and can reset an applied edit after reverting its draft', async ({
  page,
}) => {
  await page.goto('/');
  await chooseExample(page, 'Document review');
  const app = page.getByRole('region', {
    name: 'Document review',
    exact: true,
  });
  const heading = app.getByRole('textbox', {
    name: 'Page heading',
    exact: true,
  });
  const original = await heading.inputValue();
  await heading.fill('An applied change');
  await app.getByRole('button', { name: 'Apply changes', exact: true }).click();
  await heading.fill(original);
  const reset = app.getByRole('button', {
    name: 'Reset this page',
    exact: true,
  });
  await expect(reset).toBeEnabled();
  await reset.click();
  await expect(
    app
      .getByRole('article')
      .getByRole('heading', { name: original, exact: true })
  ).toBeVisible();
  await heading.fill('Unapplied page one');
  await app.getByRole('button', { name: 'Next page', exact: true }).click();
  await heading.fill('Unapplied page two');
  await app.getByRole('button', { name: 'Previous page', exact: true }).click();
  await expect(heading).toHaveValue('Unapplied page one');
  await expect(
    app
      .getByRole('article')
      .getByRole('heading', { name: original, exact: true })
  ).toBeVisible();
  await heading.fill('   ');
  await app.getByRole('button', { name: 'Apply changes', exact: true }).click();
  await expect(app.getByRole('alert')).toContainText(
    'Enter a heading and document text'
  );
  await expect(
    app
      .getByRole('article')
      .getByRole('heading', { name: original, exact: true })
  ).toBeVisible();
});

test('keeps the document workspace compact, keyboard-operable, and accessible in both themes', async ({
  page,
  isMobile,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const trigger = page.getByRole('button', {
    name: 'See components in action',
    exact: true,
  });
  await trigger.focus();
  await page.keyboard.press('Enter');
  await page
    .getByRole('button', { name: 'Previous app', exact: true })
    .press('Enter');
  await page
    .getByRole('button', { name: 'Close expanded view', exact: true })
    .press('Enter');
  await expect(trigger).toBeFocused();
  await expect(
    page.getByRole('region', {
      name: 'Document review example',
      exact: true,
    })
  ).toBeVisible();
  const app = page.getByRole('region', {
    name: 'Document review',
    exact: true,
  });
  const chromeHeight = await app.evaluate((element) => {
    const editor = element.querySelector('.document-editor');
    if (!editor) {
      throw new Error('The document editor must be rendered.');
    }
    return (
      editor.getBoundingClientRect().top - element.getBoundingClientRect().top
    );
  });
  expect(chromeHeight).toBeLessThanOrEqual(isMobile ? 160 : 84);
  const header = app.locator('.document-header');
  await expect(
    header.getByRole('heading', { name: 'Creative brief', exact: true })
  ).toBeVisible();
  await expect(
    header.getByRole('textbox', { name: 'Find in document', exact: true })
  ).toBeVisible();
  await expect(
    header.getByRole('button', { name: 'Export review', exact: true })
  ).toBeVisible();
  if (!isMobile) {
    const bounds = await app.boundingBox();
    expect(bounds).not.toBeNull();
    expect(bounds!.height).toBeLessThanOrEqual(760);
  }
  for (const dark of [false, true]) {
    const toggle = page.getByRole('button', {
      name: 'Dark theme',
      exact: true,
    });
    if ((await toggle.getAttribute('aria-pressed')) !== String(dark)) {
      await toggle.click();
    }
    await expect(app.getByRole('article')).toHaveCSS(
      'background-color',
      'rgb(255, 255, 255)'
    );
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await trigger.click();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await page.keyboard.press('Escape');
  }
  await app.getByRole('button', { name: /^Review comments/ }).click();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth)
  ).toBeLessThanOrEqual(page.viewportSize()!.width);
});
