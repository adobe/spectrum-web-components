/**
 * Copyright 2026 Adobe. All rights reserved.
 * Licensed under the Apache License, Version 2.0.
 */
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const image = {
  name: 'reference.png',
  mimeType: 'image/png',
  buffer: Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a0ioAAAAASUVORK5CYII=',
    'base64'
  ),
};

test.afterEach(async ({ page }) => {
  expect(await page.pageErrors()).toEqual([]);
});

test('shares imported assets with editors and exports an embedded image', async ({
  page,
}) => {
  await page.goto('/#library');
  await expect(
    page.getByRole('heading', { name: 'Asset library', exact: true })
  ).toBeVisible();
  const capacity = page.getByRole('meter', {
    name: 'Library capacity',
    exact: true,
  });
  await expect(capacity).toHaveAttribute('aria-valuemax', '32');
  await expect(capacity).toHaveAttribute('aria-valuenow', '4');
  const picker = page.waitForEvent('filechooser');
  await page
    .getByRole('button', { name: 'Import images', exact: true })
    .click();
  await (await picker).setFiles(image);
  await expect(
    page.getByRole('button', { name: 'Select reference.png', exact: true })
  ).toBeVisible();
  await expect(capacity).toHaveAttribute('aria-valuenow', '5');
  await page
    .getByRole('button', { name: 'Edit in Photo studio', exact: true })
    .click();
  await expect(
    page.getByRole('img', { name: 'reference.png preview' })
  ).toBeVisible();
  await page.getByRole('slider', { name: 'Exposure', exact: true }).fill('125');
  await page.getByRole('tab', { name: 'Metadata', exact: true }).click();
  await expect(
    page.getByText('reference.png', { exact: true }).last()
  ).toBeVisible();
  await page.getByRole('button', { name: 'Mini apps', exact: true }).click();
  await page
    .getByRole('menuitem', { name: 'Poster maker', exact: true })
    .click();
  await page
    .getByRole('button', { name: 'Add library image', exact: true })
    .click();
  await page
    .getByRole('spinbutton', { name: 'Headline size', exact: true })
    .fill('40');
  await page
    .getByRole('spinbutton', { name: 'Headline size', exact: true })
    .press('Tab');
  await page.getByRole('slider', { name: 'Accent hue', exact: true }).focus();
  await page
    .getByRole('slider', { name: 'Accent hue', exact: true })
    .press('ArrowRight');
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download SVG', exact: true }).click();
  const download = await downloadPromise;
  const stream = await download.createReadStream();
  const chunks: Buffer[] = [];
  for await (const chunk of stream) {
    chunks.push(Buffer.from(chunk));
  }
  const exported = Buffer.concat(chunks).toString('utf8');
  expect(exported).toContain('data:image/png;base64,');
  expect(exported).not.toContain('blob:');
  await page.getByRole('button', { name: 'Mini apps', exact: true }).click();
  await page
    .getByRole('menuitem', { name: 'Asset library', exact: true })
    .click();
  await page
    .getByRole('button', { name: 'Use as AI reference', exact: true })
    .click();
  await expect(
    page.getByRole('group', { name: 'reference.png', exact: true })
  ).toBeVisible();
  await page
    .getByRole('textbox', { name: 'Creative prompt' })
    .fill('Name this collection');
  await page.getByRole('textbox', { name: 'Creative prompt' }).press('Enter');
  await expect(
    page.getByRole('button', { name: 'Positive response' })
  ).toBeVisible();
  await page.locator('swc-message-sources').getByRole('button').click();
  await expect(
    page
      .locator('swc-message-sources')
      .getByRole('link', { name: 'Local asset library' })
  ).toBeVisible();
});

test('exercises every public element through reachable creative workflows', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const observed = new Set<string>();
  const capture = async () => {
    const tags = await page
      .locator('main')
      .evaluate((root) =>
        [...root.querySelectorAll('*')]
          .map((element) => element.localName)
          .filter((tag) => tag.startsWith('swc-'))
      );
    tags.forEach((tag) => observed.add(tag));
  };
  await page.addInitScript(() => {
    const decode = HTMLImageElement.prototype.decode;
    HTMLImageElement.prototype.decode = async function () {
      if (this.src.startsWith('data:')) {
        document.documentElement.dataset.importDecode = 'waiting';
        await new Promise<void>((resolve) =>
          window.addEventListener('release-lab-import', () => resolve(), {
            once: true,
          })
        );
      }
      return decode.call(this);
    };
  });
  await page.goto('/#library');
  await expect(
    page.getByRole('heading', { name: 'Asset library', exact: true })
  ).toBeVisible();
  await page.getByText('Import options', { exact: true }).click();
  await capture();
  await page
    .getByRole('button', { name: 'Collection details', exact: true })
    .click();
  await expect(
    page.getByRole('button', { name: 'Close collection details', exact: true })
  ).toBeVisible();
  await page
    .getByRole('button', { name: 'Close collection details', exact: true })
    .click();
  await page
    .getByRole('button', { name: 'Library actions', exact: true })
    .click();
  await page
    .getByRole('menuitem', { name: 'Remove selected asset', exact: true })
    .click();
  await expect(
    page.getByRole('button', { name: 'Select Orbit', exact: true })
  ).toHaveCount(0);
  await page
    .getByRole('button', { name: 'Library actions', exact: true })
    .click();
  await page
    .getByRole('menuitem', { name: 'Reset library', exact: true })
    .click();
  await page.locator('input[type="file"]').setInputFiles(image);
  await expect(
    page.getByRole('progressbar', { name: 'Decode image', exact: true })
  ).toBeVisible();
  await page.waitForFunction(
    () => document.documentElement.dataset.importDecode === 'waiting'
  );
  await capture();
  await page.evaluate(() =>
    window.dispatchEvent(new Event('release-lab-import'))
  );
  await expect(
    page.getByRole('button', { name: 'Select reference.png', exact: true })
  ).toBeVisible();
  await page.getByRole('button', { name: 'Mini apps', exact: true }).click();
  await page
    .getByRole('menuitem', { name: 'Photo studio', exact: true })
    .click();
  await expect(
    page.getByRole('tab', { name: 'Adjustments', exact: true })
  ).toBeVisible();
  await page
    .getByRole('button', { name: 'Black & white', exact: true })
    .click();
  await expect(
    page.getByRole('slider', { name: 'Saturation', exact: true })
  ).toHaveValue('0');
  await capture();
  await page.getByRole('button', { name: 'Mini apps', exact: true }).click();
  await page
    .getByRole('menuitem', { name: 'Poster maker', exact: true })
    .click();
  await page.getByRole('slider', { name: 'Accent hue', exact: true }).focus();
  await expect(
    page.locator('lab-poster-maker swc-color-loupe[open]')
  ).toBeVisible();
  await capture();
  await page.getByRole('button', { name: 'Mini apps', exact: true }).click();
  await page
    .getByRole('menuitem', { name: 'Asset library', exact: true })
    .click();
  await page
    .getByRole('button', { name: 'Use as AI reference', exact: true })
    .click();
  await capture();
  await page
    .getByRole('checkbox', { name: 'Fail next response', exact: true })
    .check();
  await page
    .getByRole('button', { name: 'Generate visual directions', exact: true })
    .click();
  await expect(
    page.locator('.generation-progress > swc-pixel-loader')
  ).toBeVisible();
  await capture();
  await expect(page.locator('swc-thread-alert')).toContainText(
    'Simulated generation failed'
  );
  await capture();
  await page.getByRole('button', { name: 'Try again', exact: true }).click();
  await expect(
    page.getByRole('button', { name: 'Use Soft signals', exact: true })
  ).toBeVisible();
  await capture();
  await page
    .getByRole('button', { name: 'Positive response', exact: true })
    .click();
  await page.getByRole('link', { name: 'S2 components', exact: true }).click();
  await expect(
    page.getByRole('heading', { name: 'S2 components', exact: true })
  ).toBeVisible();
  const inventory = await page
    .locator('[data-component] code')
    .allTextContents();
  expect([...observed].sort()).toEqual(inventory);
  await expect(
    page.locator('[data-component="swc-thread-alert"]')
  ).toContainText('AI assistant');
});

test('retries attachment-only submissions without duplicating conversation turns', async ({
  page,
}) => {
  await page.goto('/#assistant');
  await page.locator('input[type="file"]').setInputFiles(image);
  await expect(
    page.getByRole('group', { name: image.name, exact: true })
  ).toBeVisible();
  await page
    .getByRole('checkbox', { name: 'Fail next response', exact: true })
    .check();
  await page
    .getByRole('textbox', { name: 'Creative prompt', exact: true })
    .press('Enter');
  await expect(page.locator('swc-thread-alert')).toContainText(
    'Simulated generation failed'
  );
  await page.getByRole('button', { name: 'Try again', exact: true }).click();
  await expect(
    page.getByRole('button', { name: 'Positive response', exact: true })
  ).toBeVisible();
  await expect(page.locator('swc-thread-alert')).toHaveCount(0);
  await expect(page.locator('swc-user-message')).toHaveCount(1);
  await expect(
    page.getByRole('group', { name: image.name, exact: true })
  ).toHaveCount(1);
});

test('organizes favorites and shares renamed assets with Photo studio', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/#library');
  const navigation = page.getByRole('navigation', {
    name: 'Asset library',
    exact: true,
  });
  const inspector = page.getByRole('complementary', {
    name: 'Asset details',
    exact: true,
  });
  const name = inspector.getByRole('textbox', {
    name: 'Asset name',
    exact: true,
  });
  await name.fill(' ');
  await inspector
    .getByRole('button', { name: 'Save name', exact: true })
    .click();
  await expect(inspector.getByRole('alert')).toContainText(
    'Enter an asset name'
  );
  await name.fill('Orbit study');
  await name.press('Enter');
  await expect(
    page.getByRole('article', { name: 'Orbit study', exact: true })
  ).toBeVisible();
  await inspector
    .getByRole('button', { name: 'Add to favorites', exact: true })
    .click();
  await navigation.getByRole('link', { name: /^Favorites/ }).click();
  await expect(page).toHaveURL(/#library\/favorites$/);
  await expect(page.getByRole('article')).toHaveCount(1);
  await inspector
    .getByRole('button', { name: 'Remove from favorites', exact: true })
    .click();
  await expect(
    page.getByRole('heading', { name: 'Favorites', exact: true })
  ).toBeFocused();
  await expect(
    page.getByRole('heading', { name: 'No favorites yet', exact: true })
  ).toBeVisible();
  await navigation.getByRole('link', { name: /^All assets/ }).click();
  await page
    .getByRole('button', { name: 'Select Orbit study', exact: true })
    .click();
  await page
    .getByRole('button', { name: 'Edit in Photo studio', exact: true })
    .click();
  await expect(
    page.getByRole('img', { name: 'Orbit study preview', exact: true })
  ).toBeVisible();
  await page.getByRole('button', { name: 'Save photo', exact: true }).click();
  await page.getByRole('button', { name: 'Mini apps', exact: true }).click();
  await page
    .getByRole('menuitem', { name: 'Asset library', exact: true })
    .click();
  await navigation.getByRole('link', { name: /^Favorites/ }).click();
  await expect(
    page.getByRole('article', { name: 'Orbit study', exact: true })
  ).toBeVisible();
  await expect(
    inspector.getByRole('button', {
      name: 'Remove from favorites',
      exact: true,
    })
  ).toBeVisible();
});

test('creates collections and maintains membership through history and reset', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/#library/collections');
  const search = page.getByRole('textbox', {
    name: 'Search collections',
    exact: true,
  });
  await search.fill('missing collection');
  await expect(
    page.getByText(
      'No matching collections. Clear the search or create a collection.',
      { exact: true }
    )
  ).toBeVisible();
  await search.fill('');
  const navigation = page.getByRole('navigation', {
    name: 'Asset library',
    exact: true,
  });
  const name = page.getByRole('textbox', {
    name: 'Collection name',
    exact: true,
  });
  const create = page.getByRole('button', {
    name: 'Create collection',
    exact: true,
  });
  await name.fill(' ');
  await create.click();
  await expect(page.getByRole('alert')).toContainText(
    'Enter a collection name'
  );
  await name.fill('Campaign inspiration');
  await create.click();
  await expect(page.getByRole('alert')).toContainText('already exists');
  await name.fill('Launch board');
  await name.press('Enter');
  await expect(
    page.getByRole('heading', { name: 'Launch board', exact: true })
  ).toBeVisible();
  await expect(
    page.getByRole('heading', {
      name: 'No assets in this collection',
      exact: true,
    })
  ).toBeVisible();
  await navigation.getByRole('link', { name: /^All assets/ }).click();
  await page
    .getByRole('button', { name: 'Add to favorites', exact: true })
    .click();
  await page
    .getByRole('checkbox', { name: 'Launch board', exact: true })
    .check();
  await navigation.getByRole('link', { name: /^Launch board/ }).click();
  await expect(
    page.getByRole('article', { name: 'Orbit', exact: true })
  ).toBeVisible();
  const membership = page.getByRole('checkbox', {
    name: 'Launch board',
    exact: true,
  });
  await expect(membership).toBeChecked();
  await membership.click();
  await expect(page.getByRole('article')).toHaveCount(0);
  await expect(
    page.getByRole('heading', { name: 'Launch board', exact: true })
  ).toBeFocused();
  await page.goBack();
  await expect(
    navigation.getByRole('link', { name: /^All assets/ })
  ).toHaveAttribute('aria-current', 'page');
  await expect(
    page.getByRole('checkbox', { name: 'Campaign inspiration', exact: true })
  ).toBeChecked();
  await page.goForward();
  await expect(
    page.getByRole('heading', { name: 'Launch board', exact: true })
  ).toBeVisible();
  await page
    .getByRole('button', { name: 'Library actions', exact: true })
    .click();
  await page
    .getByRole('menuitem', { name: 'Reset library', exact: true })
    .click();
  await expect(
    page.getByRole('heading', { name: 'Collection unavailable', exact: true })
  ).toBeVisible();
  await page
    .getByRole('link', { name: 'View collections', exact: true })
    .click();
  await expect(
    page.getByRole('textbox', { name: 'Collection name', exact: true })
  ).toBeVisible();
  await expect(
    page.getByRole('link', { name: 'Open Launch board', exact: true })
  ).toHaveCount(0);
  await navigation.getByRole('link', { name: /^Favorites/ }).click();
  await expect(
    page.getByRole('heading', { name: 'No favorites yet', exact: true })
  ).toBeVisible();
});

test('sorts and navigates a responsive accessible library workspace', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/#library');
  await page.getByLabel('Sort by', { exact: true }).selectOption('name-asc');
  expect(
    await page
      .locator('.asset-card')
      .evaluateAll((cards) =>
        cards.map((card) => card.getAttribute('aria-label'))
      )
  ).toEqual(['Common ground', 'New wave', 'Orbit', 'Soft signals']);
  await page
    .getByRole('textbox', { name: 'Search assets', exact: true })
    .fill('soft');
  await expect(
    page.getByRole('article', { name: 'Soft signals', exact: true })
  ).toBeVisible();
  await expect(page.getByRole('article')).toHaveCount(1);
  await page
    .getByRole('textbox', { name: 'Search assets', exact: true })
    .fill('');
  await page.getByLabel('Sort by', { exact: true }).selectOption('name-desc');
  expect(
    await page
      .locator('.asset-card')
      .evaluateAll((cards) =>
        cards.map((card) => card.getAttribute('aria-label'))
      )
  ).toEqual(['Soft signals', 'Orbit', 'New wave', 'Common ground']);
  const [sidebar, content, inspector, term, value, navigationBox, storage] =
    await Promise.all([
      page.locator('.library-sidebar').boundingBox(),
      page.locator('.library-content').boundingBox(),
      page.locator('.library-inspector').boundingBox(),
      page.locator('.asset-metadata dt').first().boundingBox(),
      page.locator('.asset-metadata dd').first().boundingBox(),
      page.locator('.library-navigation').boundingBox(),
      page.locator('.library-storage').boundingBox(),
    ]);
  if (
    !sidebar ||
    !content ||
    !inspector ||
    !term ||
    !value ||
    !navigationBox ||
    !storage
  ) {
    throw new Error('All library workspace regions must be visible.');
  }
  expect(Math.abs(term.y - value.y)).toBeLessThanOrEqual(1);
  expect(value.height).toBeLessThanOrEqual(24);
  expect(navigationBox.y + navigationBox.height).toBeLessThanOrEqual(storage.y);
  if (await page.evaluate(() => matchMedia('(width <= 760px)').matches)) {
    expect(content.y).toBeGreaterThanOrEqual(sidebar.y + sidebar.height);
    expect(inspector.y).toBeGreaterThanOrEqual(content.y + content.height);
  } else {
    expect(content.x).toBeGreaterThanOrEqual(sidebar.x + sidebar.width);
    expect(inspector.x).toBeGreaterThanOrEqual(content.x + content.width);
  }
  const navigation = page.getByRole('navigation', {
    name: 'Asset library',
    exact: true,
  });
  for (const view of [/^Favorites/, /^Collections/, /^All assets/]) {
    await navigation.getByRole('link', { name: view }).click();
    await expect
      .poll(async () => (await new AxeBuilder({ page }).analyze()).violations)
      .toEqual([]);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth
      )
    ).toBe(true);
  }
});

test('gives the image import prompt comfortable vertical spacing', async ({
  page,
}) => {
  await page.goto('/#library');
  await page.getByText('Import options', { exact: true }).click();
  const [dropzone, heading, description, browse] = await Promise.all([
    page.locator('.library-import swc-dropzone').boundingBox(),
    page
      .getByRole('heading', { name: 'Import images', exact: true })
      .boundingBox(),
    page
      .getByText('Drop raster images here. Maximum 8 MB per image.', {
        exact: true,
      })
      .boundingBox(),
    page
      .getByRole('button', { name: 'Browse images', exact: true })
      .boundingBox(),
  ]);
  if (!dropzone || !heading || !description || !browse) {
    throw new Error('The image import prompt must be visible.');
  }
  expect(description.y - heading.y - heading.height).toBeGreaterThanOrEqual(12);
  expect(browse.y - description.y - description.height).toBeGreaterThanOrEqual(
    20
  );
  expect(heading.y - dropzone.y).toBeGreaterThanOrEqual(32);
  expect(
    dropzone.y + dropzone.height - browse.y - browse.height
  ).toBeGreaterThanOrEqual(32);
});

test('aligns library controls and gives selection actions consistent spacing', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/#library');
  const [search, details, actions] = await Promise.all([
    page.locator('.library-tools swc-text-field').boundingBox(),
    page
      .getByRole('button', { name: 'Collection details', exact: true })
      .boundingBox(),
    page
      .getByRole('button', { name: 'Library actions', exact: true })
      .boundingBox(),
  ]);
  if (!search || !details || !actions) {
    throw new Error('The library controls must be visible.');
  }
  expect(
    Math.abs(details.y + details.height - actions.y - actions.height)
  ).toBeLessThanOrEqual(1);
  if (await page.evaluate(() => matchMedia('(width <= 760px)').matches)) {
    expect(details.y - search.y - search.height).toBeGreaterThanOrEqual(12);
  } else {
    expect(
      Math.abs(search.y + search.height - actions.y - actions.height)
    ).toBeLessThanOrEqual(1);
  }
  const selection = page.getByRole('region', {
    name: 'Selected asset',
    exact: true,
  });
  await expect(selection).toContainText('Orbit');
  const select = page.getByRole('button', {
    name: 'Select Soft signals',
    exact: true,
  });
  await select.click();
  await expect(select).toBeFocused();
  await expect(selection).toContainText('Soft signals');
  await expect(
    page.getByRole('article', { name: 'Soft signals', exact: true })
  ).toHaveClass(/is-selected/);
  const [group, divider] = await Promise.all([
    selection
      .getByRole('group', { name: 'Open asset in another app', exact: true })
      .boundingBox(),
    page.getByRole('separator').boundingBox(),
  ]);
  if (!group || !divider) {
    throw new Error(
      'The selection actions and inspector separator must be visible.'
    );
  }
  expect(group.y - divider.y - divider.height).toBeGreaterThanOrEqual(20);
});

test('uses a compact trailing chevron that follows library menu state and motion preferences', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/#library');
  const trigger = page.getByRole('button', {
    name: 'Library actions',
    exact: true,
  });
  const icon = page.locator('#library-actions .library-actions-chevron');
  await expect(icon).toBeVisible();
  const [text, caret] = await Promise.all([
    page
      .locator('#library-actions')
      .getByText('Library actions', { exact: true })
      .boundingBox(),
    icon.boundingBox(),
  ]);
  if (!text || !caret) {
    throw new Error('The actions label and chevron must be visible.');
  }
  expect(caret.x).toBeGreaterThan(text.x + text.width);
  expect(caret.width).toBeLessThanOrEqual(12);
  expect(caret.height).toBeLessThanOrEqual(12);
  await expect(icon).toHaveCSS('rotate', '0deg');
  await expect(icon).toHaveCSS('transition-duration', '0s');
  await trigger.press('Enter');
  await expect(trigger).toHaveAttribute('aria-expanded', 'true');
  await expect(icon).toHaveCSS('rotate', '90deg');
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
  await expect(icon).toHaveCSS('rotate', '0deg');
  await trigger.click();
  await page
    .getByRole('menuitem', { name: 'Reset library', exact: true })
    .click();
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  await expect(icon).toHaveCSS('rotate', '0deg');
  await trigger.click();
  await page
    .getByRole('heading', { name: 'Asset library', exact: true })
    .click();
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  await expect(icon).toHaveCSS('rotate', '0deg');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect(icon).toHaveCSS('transition-property', 'rotate');
});

test('reports invalid imports and keeps the library usable and accessible', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/#library');
  await expect(
    page.getByRole('heading', { name: 'Asset library', exact: true })
  ).toBeVisible();
  const cardGap = await page
    .locator('.asset-card.is-selected')
    .evaluate((asset) => {
      const card = asset.querySelector('swc-card');
      if (!card) {
        throw new Error('The selected asset card is missing.');
      }
      return asset.clientWidth - card.getBoundingClientRect().width;
    });
  expect(Math.abs(cardGap)).toBeLessThanOrEqual(1);
  await page.locator('input[type="file"]').setInputFiles({
    name: 'broken.png',
    mimeType: 'image/png',
    buffer: Buffer.from('not an image'),
  });
  await expect(page.getByRole('alert')).toContainText(
    'Could not import broken.png'
  );
  await expect(
    page.getByRole('button', { name: 'Select broken.png', exact: true })
  ).toHaveCount(0);
  await page
    .getByRole('textbox', { name: 'Search assets', exact: true })
    .fill('no matching asset');
  await expect(
    page.getByRole('heading', { name: 'No matching assets', exact: true })
  ).toBeVisible();
  await page
    .getByRole('textbox', { name: 'Search assets', exact: true })
    .fill('');
  for (const dark of [false, true]) {
    if (dark) {
      await page
        .getByRole('button', { name: 'Dark theme', exact: true })
        .click();
    }
    await expect
      .poll(async () => (await new AxeBuilder({ page }).analyze()).violations)
      .toEqual([]);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth
      )
    ).toBe(true);
  }
});
