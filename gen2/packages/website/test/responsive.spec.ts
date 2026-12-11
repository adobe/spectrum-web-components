/**
 * Copyright 2026 Adobe. All rights reserved.
 * This file is licensed to you under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License. You may obtain a copy
 * of the License at http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software distributed
 * under the License is distributed on an "AS IS" BASIS, WITHOUT WARRANTIES OR
 * REPRESENTATIONS OF ANY KIND, either express or implied. See the License for the
 * specific language governing permissions and limitations under the License.
 */
import AxeBuilder from '@axe-core/playwright';
import { expect, type Locator, test } from '@playwright/test';

async function setPreviewWidth(demo: Locator, width: number): Promise<void> {
  const handle = demo.getByRole('separator', { name: 'Preview width' });
  await handle.scrollIntoViewIfNeeded();
  const bounds = await handle.boundingBox();
  if (!bounds) {
    throw new Error('The preview resize handle must be visible.');
  }
  const currentWidth = Number(await handle.getAttribute('aria-valuenow'));
  const page = demo.page();
  const x = bounds.x + bounds.width / 2;
  const y = bounds.y + bounds.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + width - currentWidth, y, { steps: 5 });
  await page.mouse.up();
  await page.mouse.move(x, y - 44);
  await handle.blur();
}

test.afterEach(async ({ page }) => {
  expect(await page.pageErrors()).toEqual([]);
});

test('reflows the asset library without a width toolbar or resizing the browser', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/');
  const demo = page.getByRole('region', {
    name: 'Designed for every screen',
    exact: true,
  });
  await expect(demo).toBeVisible();
  const frame = demo.locator('.responsive-demo-frame');
  await expect(demo.getByRole('spinbutton')).toHaveCount(0);
  await expect(demo.locator('.responsive-demo-toolbar')).toHaveCount(0);
  expect((await demo.locator('.responsive-library').boundingBox())?.y).toBe(
    (await frame.boundingBox())?.y
  );
  const grid = demo.locator('.responsive-library-grid');
  const dashboard = page.getByRole('region', { name: 'Project dashboard' });
  const dashboardWidth = (await dashboard.boundingBox())?.width;
  await expect(
    demo.getByRole('button', { name: /^(Phone|Tablet|Desktop) preview$/ })
  ).toHaveCount(0);
  for (const [width, columns, size] of [
    [1040, 3, 'xl'],
    [900, 3, 'lg'],
    [680, 2, 'md'],
    [480, 1, 'sm'],
    [390, 1, 'xs'],
  ] as const) {
    await setPreviewWidth(demo, width);
    await expect
      .poll(async () => Math.round((await frame.boundingBox())?.width ?? 0))
      .toBe(width);
    await expect
      .poll(() =>
        grid.evaluate(
          (el) => getComputedStyle(el).gridTemplateColumns.split(' ').length
        )
      )
      .toBe(columns);
    await expect(
      demo.getByRole('separator', { name: 'Preview width' })
    ).toHaveAttribute('aria-valuenow', String(width));
    expect((await dashboard.boundingBox())?.width).toBe(dashboardWidth);
    await expect(demo.locator('swc-card')).toHaveCount(6);
    const ruler = demo.locator('.responsive-demo-ruler');
    await expect(ruler).toBeVisible();
    await expect(ruler.locator('.responsive-demo-ruler-label')).toHaveText([
      'xs',
      'sm',
      'md',
      'lg',
      'xl',
    ]);
    await expect(ruler.locator('.is-active')).toHaveText(size);
    await expect(
      demo.getByRole('separator', { name: 'Preview width' })
    ).toHaveAttribute('aria-valuetext', `${width} pixels, ${size} preview`);
    await expect
      .poll(() =>
        ruler.evaluate((el) =>
          parseFloat(getComputedStyle(el, '::after').width)
        )
      )
      .toBe(width);
    const edge = await frame.boundingBox();
    const marker = await ruler
      .locator('.responsive-demo-ruler-position')
      .boundingBox();
    expect(marker?.x ?? 0).toBeCloseTo((edge?.x ?? 0) + width, 0);
    const columnWidth = await grid.evaluate((el) =>
      parseFloat(getComputedStyle(el).gridTemplateColumns)
    );
    const imageWidth =
      (await demo.locator('swc-card img').first().boundingBox())?.width ?? 0;
    expect(imageWidth).toBeGreaterThan(columnWidth - 4);
  }
  await expect(demo.locator('.responsive-library-sidebar')).toBeHidden();
  const search = demo.getByRole('textbox', {
    name: 'Search assets',
    exact: true,
  });
  const searchHost = demo.locator('.responsive-library-search');
  const searchBounds = await search.boundingBox();
  const searchHostBounds = await searchHost.boundingBox();
  expect(searchBounds?.height ?? 0).toBeGreaterThanOrEqual(44);
  expect(searchBounds?.width ?? 0).toBeGreaterThan(
    (searchHostBounds?.width ?? 0) - 40
  );
  await expect(
    demo.getByRole('button', { name: 'Show saved assets', exact: true })
  ).toBeVisible();
  await demo
    .getByRole('textbox', { name: 'Search assets', exact: true })
    .fill('Orbit');
  await expect(demo.locator('swc-card')).toHaveCount(1);
  await demo.getByRole('button', { name: 'Save Orbit', exact: true }).click();
  await demo
    .getByRole('button', { name: 'Show saved assets', exact: true })
    .click();
  await expect(demo.locator('swc-card')).toHaveCount(1);
  await expect(demo.getByRole('status')).toHaveText('1 asset shown.');
  await setPreviewWidth(demo, 1040);
  await expect(
    demo.getByRole('textbox', { name: 'Search assets', exact: true })
  ).toHaveValue('Orbit');
  await expect(
    demo.getByRole('button', { name: 'Unsave Orbit', exact: true })
  ).toBeVisible();
  await expect(demo.locator('.responsive-library-sidebar')).toBeVisible();
  await demo.getByRole('button', { name: 'Unsave Orbit', exact: true }).click();
  await expect(demo.locator('swc-card')).toHaveCount(0);
  await expect(
    demo.getByRole('region', { name: 'Saved assets', exact: true })
  ).toBeFocused();
  await expect(
    demo.getByText('No assets match. Try another search or collection.')
  ).toBeVisible();
  await demo
    .getByRole('textbox', { name: 'Search assets', exact: true })
    .fill('');
  await demo.getByRole('button', { name: 'All assets', exact: true }).click();
  await expect(demo.locator('swc-card')).toHaveCount(6);
  const allAssets = demo.getByRole('button', {
    name: 'All assets',
    exact: true,
  });
  await allAssets.focus();
  await page.setViewportSize({ width: 390, height: 1000 });
  await expect(
    demo.getByRole('button', { name: 'Show saved assets', exact: true })
  ).toBeFocused();
  await page.setViewportSize({ width: 1440, height: 1000 });
  await expect(allAssets).toBeFocused();
});

test('resizes the preview with the keyboard and a draggable edge', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/');
  const demo = page.getByRole('region', {
    name: 'Designed for every screen',
    exact: true,
  });
  const handle = demo.getByRole('separator', { name: 'Preview width' });
  const frame = demo.locator('.responsive-demo-frame');
  await setPreviewWidth(demo, 680);
  expect(
    await handle.evaluate((el) => {
      const circle = getComputedStyle(el, '::before');
      return { width: circle.width, height: circle.height };
    })
  ).toEqual({ width: '24px', height: '24px' });
  const restingShadow = await handle.evaluate(
    (el) => getComputedStyle(el, '::before').boxShadow
  );
  await handle.focus();
  await expect(handle.locator('svg')).toBeVisible();
  await page.keyboard.press('ArrowLeft');
  await expect(handle).toHaveAttribute('aria-valuenow', '664');
  await expect
    .poll(() => frame.evaluate((el) => getComputedStyle(el, '::after').content))
    .toBe('none');
  await expect
    .poll(() =>
      handle.evaluate((el) => getComputedStyle(el, '::before').boxShadow)
    )
    .not.toBe(restingShadow);
  await page.keyboard.press('Shift+ArrowRight');
  await expect(handle).toHaveAttribute('aria-valuenow', '728');
  await page.keyboard.press('Home');
  await expect(handle).toHaveAttribute('aria-valuenow', '320');
  await page.keyboard.press('ArrowLeft');
  await expect(handle).toHaveAttribute('aria-valuenow', '320');
  await page.keyboard.press('End');
  await expect(handle).toHaveAttribute('aria-valuenow', '1040');
  await setPreviewWidth(demo, 680);
  await handle.scrollIntoViewIfNeeded();
  const bounds = await handle.boundingBox();
  if (!bounds) {
    throw new Error('The preview resize handle must be visible.');
  }
  expect(bounds.width).toBe(44);
  expect(bounds.height).toBe(44);
  await page.mouse.move(
    bounds.x + bounds.width / 2,
    bounds.y + bounds.height / 2
  );
  await expect
    .poll(() =>
      handle.evaluate((el) => getComputedStyle(el, '::before').boxShadow)
    )
    .not.toBe(restingShadow);
  await page.mouse.down();
  await expect(frame).toHaveClass(/is-resizing/);
  await page.mouse.move(
    bounds.x + bounds.width / 2 - 100,
    bounds.y + bounds.height / 2,
    { steps: 5 }
  );
  await page.mouse.up();
  await expect(frame).not.toHaveClass(/is-resizing/);
  await expect(handle).toHaveAttribute('aria-valuenow', '580');
  await expect(demo.locator('.responsive-demo-ruler .is-active')).toHaveText(
    'md'
  );
  await expect(handle).toBeFocused();
});

for (const dark of [false, true]) {
  test(`keeps responsive preview controls accessible and contained in the ${dark ? 'dark' : 'light'} theme`, async ({
    page,
  }) => {
    await page.goto('/');
    const demo = page.getByRole('region', {
      name: 'Designed for every screen',
      exact: true,
    });
    const theme = page.getByRole('button', { name: 'Dark theme', exact: true });
    if ((await theme.getAttribute('aria-pressed')) !== String(dark)) {
      await theme.click();
    }
    for (const width of [320, 390, 600, 820, 1280]) {
      await page.setViewportSize({ width, height: 1000 });
      await expect
        .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
        .toBeLessThanOrEqual(width);
      const frame = demo.locator('.responsive-demo-frame');
      const overflow = await frame
        .locator('.responsive-library')
        .evaluate((el) => el.scrollWidth - el.clientWidth);
      expect(overflow).toBeLessThanOrEqual(1);
      const actualWidth = Math.round((await frame.boundingBox())?.width ?? 0);
      await expect(
        demo.getByRole('separator', { name: 'Preview width' })
      ).toHaveAttribute('aria-valuenow', String(actualWidth));
      const ruler = demo.locator('.responsive-demo-ruler');
      const rulerBounds = await ruler.boundingBox();
      const valueBounds = await ruler.locator('.is-active').boundingBox();
      expect(valueBounds?.x ?? 0).toBeGreaterThanOrEqual(
        (rulerBounds?.x ?? 0) - 1
      );
      expect(
        (valueBounds?.x ?? 0) + (valueBounds?.width ?? 0)
      ).toBeLessThanOrEqual(
        (rulerBounds?.x ?? 0) + (rulerBounds?.width ?? 0) + 1
      );
      if (width === 320) {
        await expect(
          demo.getByRole('separator', { name: 'Preview width' })
        ).toHaveAttribute('aria-disabled', 'true');
        await expect(
          demo.getByRole('separator', { name: 'Preview width' })
        ).toHaveAttribute('tabindex', '-1');
        expect(
          (
            await new AxeBuilder({ page })
              .include('website-responsive-demo')
              .analyze()
          ).violations
        ).toEqual([]);
      }
    }
    for (const previewWidth of [390, 680, 1040]) {
      await setPreviewWidth(demo, previewWidth);
      expect(
        (
          await new AxeBuilder({ page })
            .include('website-responsive-demo')
            .analyze()
        ).violations
      ).toEqual([]);
    }
  });
}
