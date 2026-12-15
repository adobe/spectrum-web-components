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
import { fileURLToPath } from 'node:url';

test.afterEach(async ({ page }) => {
  expect(await page.pageErrors()).toEqual([]);
});

test('introduces Spectrum Web Components with a working example and a getting-started link', async ({
  page,
}) => {
  await page.goto('/');
  const brand = page.getByRole('link', {
    name: 'Spectrum Web Components home',
    exact: true,
  });
  await expect
    .poll(() => brand.innerText())
    .toMatch(/Spectrum\s+Web Components/);
  await expect(
    page.getByRole('heading', {
      name: 'Build apps with Spectrum Web Components.',
      exact: true,
    })
  ).toBeVisible();
  await expect(page.locator('.hero-composition')).toHaveCount(0);
  await expect(page.locator('.hero + section')).toHaveAttribute(
    'id',
    'dashboard'
  );
  await expect(
    page.getByRole('region', { name: 'Project dashboard' }).locator('swc-card')
  ).toHaveCount(6);
  await expect(page.locator('swc-card [slot="footer"]')).toHaveCount(0);
  await expect(page.getByText('Demo project', { exact: true })).toHaveCount(0);
  await expect(
    page
      .getByRole('region', { name: 'Project dashboard' })
      .getByRole('button', {
        name: /^Save /,
      })
  ).toHaveCount(0);
  await expect(
    page.getByText('Built with Spectrum Web Components', { exact: true })
  ).toHaveCount(0);
  await expect(
    page.getByRole('link', { name: 'Explore the Button API', exact: true })
  ).toHaveCount(0);
  await expect(page.getByText(/^Demo only\./)).toHaveCount(0);
  await expect(page.getByText(/of \d+ projects complete/)).toHaveCount(0);
  await expect(
    page.locator('swc-card .annotated-status > .component-label')
  ).toHaveCount(1);
  await expect(
    page
      .locator('.hero')
      .getByRole('link', { name: 'Get started', exact: true })
  ).toHaveAttribute(
    'href',
    'https://spectrum-web-components.adobe.com/?path=/docs/learn-about-swc-overview--docs'
  );
  await expect(
    page
      .getByRole('navigation', { name: 'Main' })
      .getByRole('link', { name: 'Docs', exact: true })
  ).toBeVisible();
  await expect(
    page
      .getByRole('navigation', { name: 'Main' })
      .getByRole('link', { name: 'Playground', exact: true })
  ).toHaveAttribute(
    'href',
    'https://spectrum-web-components.adobe.com/?path=/story/components-button--playground'
  );
  await expect
    .poll(() => brand.innerText())
    .toMatch(/Spectrum\s+Web Components/);
});

test('keeps the homepage code teaser and playground link without a button preview', async ({
  page,
}) => {
  await page.goto('/');
  const section = page.getByRole('region', {
    name: 'From code to interface',
    exact: true,
  });
  await expect(section.locator('.start-code-preview')).toHaveCount(0);
  await expect(section.getByRole('button')).toHaveCount(0);
  await expect(section.locator('pre code')).toHaveText(
    '<swc-button variant="accent">\n  Create project\n</swc-button>'
  );
  await expect(
    page.getByRole('region', {
      name: 'Why Spectrum Web Components',
      exact: true,
    })
  ).toHaveCount(0);
  const assistantBounds = await page
    .locator('.assistant-section')
    .boundingBox();
  const closingBounds = await section.boundingBox();
  if (!assistantBounds || !closingBounds) {
    throw new Error('The assistant and closing sections must be rendered.');
  }
  expect(closingBounds.x).toBeCloseTo(assistantBounds.x, 0);
  expect(closingBounds.width).toBeCloseTo(assistantBounds.width, 0);
  await expect(section).toContainText('properties, slots, and events');
  await expect(
    section.getByRole('link', {
      name: 'Explore the Button playground',
      exact: true,
    })
  ).toHaveAttribute(
    'href',
    'https://spectrum-web-components.adobe.com/?path=/story/components-button--playground'
  );
});

test('opens the Storybook playground from all entry points without losing the homepage state', async ({
  page,
  context,
}) => {
  const destination =
    'https://spectrum-web-components.adobe.com/?path=/story/components-button--playground';
  await context.route('https://spectrum-web-components.adobe.com/**', (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: '<!doctype html><title>Button playground</title><h1>Button playground</h1>',
    })
  );
  await page.goto('/');
  const search = page.getByRole('textbox', { name: 'Search projects' });
  await search.fill('Orbit');
  const dashboard = page.getByRole('region', { name: 'Project dashboard' });
  const links = [
    page
      .getByRole('navigation', { name: 'Main' })
      .getByRole('link', { name: 'Playground', exact: true }),
    page.locator('.start-building').getByRole('link', {
      name: 'Explore the Button playground',
      exact: true,
    }),
    dashboard.locator('swc-popover[for="workspace-about"]').getByRole('link', {
      name: 'Explore the Button playground',
      exact: true,
    }),
  ];
  for (const [index, link] of links.entries()) {
    if (index === 2) {
      await dashboard
        .getByRole('button', { name: 'About this workspace', exact: true })
        .click();
    }
    await expect(link).toHaveAttribute('href', destination);
    await expect(link).toHaveAttribute('target', '_blank');
    await expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    await expect(link).toHaveAccessibleDescription(/new tab/);
    await link.focus();
    const [playground] = await Promise.all([
      page.waitForEvent('popup'),
      page.keyboard.press('Enter'),
    ]);
    await expect(playground).toHaveURL(destination);
    await playground.close();
    await expect(search).toHaveValue('Orbit');
    await expect(dashboard.locator('swc-card')).toHaveCount(1);
    await expect(page).toHaveTitle('Spectrum Web Components');
  }
});

test('keeps the homepage available at the removed local playground URL', async ({
  page,
}) => {
  await page.goto('/#/components/button');
  await expect(
    page.getByRole('heading', {
      name: 'Build apps with Spectrum Web Components.',
      exact: true,
    })
  ).toBeVisible();
  await expect(page.locator('website-button-page')).toHaveCount(0);
  await expect(page.locator('a[href="#/components/button"]')).toHaveCount(0);
  await expect(page).toHaveTitle('Spectrum Web Components');
});

test('connects the workspace directly to the AI toolkit, responsive demo, and code without a component shelf', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.locator('.component-discovery')).toHaveCount(0);
  await expect(
    page.getByRole('region', {
      name: 'Find your building blocks.',
      exact: true,
    })
  ).toHaveCount(0);
  const sequence = [
    '.home-showcase',
    'website-ai-demo',
    'website-responsive-demo',
    '.start-building',
  ];
  expect(
    await page
      .locator(sequence.join(','))
      .evaluateAll((elements) =>
        elements
          .filter((element) => element.getClientRects().length > 0)
          .map((element) => element.className || element.localName)
      )
  ).toEqual([
    'home-showcase',
    'website-ai-demo',
    'website-responsive-demo',
    'start-building',
  ]);
});

test('scrolls through the title endings without changing its accessible name or layout', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  const heading = page.getByRole('heading', {
    name: 'Build apps with Spectrum Web Components.',
    exact: true,
  });
  const words = page.locator('.hero-title-word');
  await expect(words).toHaveText([
    'accessibility.',
    'ease.',
    'consistency.',
    'polish.',
    'speed.',
    'any framework.',
    'Spectrum Web Components.',
  ]);
  expect(
    await page.locator('.hero-title-prefix').evaluate((element) => {
      const lineHeight = Number.parseFloat(
        getComputedStyle(element).lineHeight
      );
      return element.getBoundingClientRect().height / lineHeight;
    })
  ).toBeLessThan(1.1);
  const height = await heading.evaluate(
    (element) => element.getBoundingClientRect().height
  );
  for (const [time, active] of [
    [0, 0],
    [3000, 1],
    [6000, 2],
    [9000, 3],
    [12000, 4],
    [15000, 5],
    [18000, 6],
    [22500, 6],
    [24000, 0],
  ]) {
    await words.evaluateAll((elements, currentTime) => {
      for (const element of elements) {
        for (const animation of element.getAnimations()) {
          animation.pause();
          animation.currentTime = currentTime;
        }
      }
    }, time);
    for (let index = 0; index < 7; index++) {
      expect(
        await words
          .nth(index)
          .evaluate((element) => Number(getComputedStyle(element).opacity))
      ).toBeCloseTo(index === active ? 1 : 0, 3);
    }
    await expect(heading).toHaveAccessibleName(
      'Build apps with Spectrum Web Components.'
    );
    expect(
      await heading.evaluate(
        (element) => element.getBoundingClientRect().height
      )
    ).toBeCloseTo(height, 1);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth)
    ).toBeLessThanOrEqual(await page.evaluate(() => window.innerWidth));
  }
  await words.evaluateAll((elements) => {
    for (const element of elements) {
      for (const animation of element.getAnimations()) {
        animation.currentTime = 2700;
      }
    }
  });
  const transition = await words.nth(1).evaluate((element) => {
    const style = getComputedStyle(element);
    return {
      opacity: Number(style.opacity),
      offset: new DOMMatrixReadOnly(style.transform).m42,
    };
  });
  expect(transition.opacity).toBeGreaterThan(0);
  expect(transition.opacity).toBeLessThan(1);
  expect(transition.offset).toBeGreaterThan(0);
});

test('pauses and resumes the title animation with the keyboard', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  const pause = page.getByRole('button', { name: 'Pause title animation' });
  await pause.focus();
  await page.keyboard.press('Space');
  const resume = page.getByRole('button', { name: 'Resume title animation' });
  await expect(resume).toBeFocused();
  const words = page.locator('.hero-title-word');
  await expect(words.first()).toHaveCSS('animation-play-state', 'paused');
  expect(
    await words.evaluateAll((elements) =>
      elements.flatMap((element) =>
        element.getAnimations().map((animation) => animation.playState)
      )
    )
  ).toEqual(Array(7).fill('paused'));
  await page.keyboard.press('Enter');
  await expect(pause).toBeFocused();
  await expect(words.first()).toHaveCSS('animation-play-state', 'running');
});

test('shows a static product title when reduced motion is requested or changed', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const product = page.locator('.hero-title-word').last();
  const words = page.locator('.hero-title-words');
  await expect(product).toHaveText('Spectrum Web Components.');
  await expect(product).toHaveCSS('opacity', '1');
  await expect(product).toHaveCSS('transform', 'none');
  expect(
    await words.evaluate(
      (element) => element.getAnimations({ subtree: true }).length
    )
  ).toBe(0);
  await expect(
    page.getByRole('button', { name: 'Pause title animation' })
  ).toBeHidden();
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect(
    page.getByRole('button', { name: 'Pause title animation' })
  ).toBeVisible();
  await expect(product).not.toHaveCSS('animation-name', 'none');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(product).toHaveCSS('opacity', '1');
  await expect(product).toHaveCSS('transform', 'none');
  expect(
    await words.evaluate(
      (element) => element.getAnimations({ subtree: true }).length
    )
  ).toBe(0);
});

test('keeps component guidance available between tablet and desktop layouts', async ({
  page,
}) => {
  await page.goto('/');
  const guide = page.getByRole('complementary', {
    name: 'Components in this example',
    exact: true,
  });
  const label = page.locator('.annotated-search > .component-label');
  for (const width of [1001, 1100, 1231]) {
    await page.setViewportSize({ width, height: 900 });
    if (width < 1100) {
      await expect(guide).toBeVisible();
      const bounds = await guide.boundingBox();
      if (!bounds) {
        throw new Error(
          'The component guide must be readable on tablet screens.'
        );
      }
      expect(bounds.width).toBeGreaterThan(200);
      await expect(label).toBeHidden();
    } else {
      await expect(label).toBeVisible();
    }
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth)
    ).toBeLessThanOrEqual(width);
  }
});

test('brings collection artwork higher without hiding its controls', async ({
  page,
}) => {
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  const dashboard = page.getByRole('region', { name: 'Project dashboard' });
  for (const width of [390, 820, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    const offset = await dashboard.evaluate((element) => {
      const image = element.querySelector('.project-art');
      if (!image) {
        throw new Error('The collection must show project artwork.');
      }
      return (
        image.getBoundingClientRect().top - element.getBoundingClientRect().top
      );
    });
    expect(offset).toBeLessThanOrEqual(width > 900 ? 200 : 270);
    await expect(dashboard.locator('swc-card')).toHaveCount(6);
    await expect(
      dashboard.getByRole('textbox', { name: 'Search projects' })
    ).toBeVisible();
    for (const name of [
      'New project',
      'About this workspace',
      'Grid view',
      'List view',
    ]) {
      await expect(dashboard.getByRole('button', { name })).toBeVisible();
    }
    for (const name of ['All projects', 'In progress', 'Completed', 'Saved']) {
      await expect(
        dashboard.getByRole('tab', { name, exact: true })
      ).toBeVisible();
    }
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth)
    ).toBeLessThanOrEqual(width);
  }
});

test('switches compact view controls with the keyboard and identifies the current view', async ({
  page,
}) => {
  await page.goto('/');
  const dashboard = page.getByRole('region', { name: 'Project dashboard' });
  const views = dashboard.getByRole('group', { name: 'Project view' });
  const grid = views.getByRole('button', { name: 'Grid view' });
  const list = views.getByRole('button', { name: 'List view' });
  await expect(grid).toHaveAccessibleName('Grid view (current)');
  await dashboard.getByRole('tab', { name: 'Completed', exact: true }).click();
  await dashboard
    .getByRole('textbox', { name: 'Search projects' })
    .fill('Soft');
  await list.focus();
  await page.keyboard.press('Space');
  await expect(list).toHaveAccessibleName('List view (current)');
  await expect(list).toBeFocused();
  await expect(grid).toHaveAccessibleName('Grid view');
  await expect(dashboard.locator('.project-row')).toHaveCount(1);
  await grid.focus();
  await page.keyboard.press('Enter');
  await expect(grid).toHaveAccessibleName('Grid view (current)');
  await expect(grid).toBeFocused();
  await expect(dashboard.locator('swc-card')).toHaveCount(1);
  await expect(
    dashboard.getByRole('textbox', { name: 'Search projects' })
  ).toHaveValue('Soft');
  await expect(
    dashboard.getByRole('tab', { name: 'Completed', exact: true })
  ).toHaveAttribute('aria-selected', 'true');
  await page.keyboard.press('Space');
  await expect(grid).toHaveAccessibleName('Grid view (current)');
  await expect(dashboard.locator('swc-card')).toHaveCount(1);
});

test('aligns card actions with titles while keeping owner and status centered', async ({
  page,
}) => {
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  const cards = page
    .getByRole('region', { name: 'Project dashboard' })
    .locator('swc-card');
  for (const card of await cards.all()) {
    const title = await card.locator('[slot="title"]').boundingBox();
    const action = await card
      .getByRole('button', { name: /^Actions for / })
      .boundingBox();
    const owner = await card.locator('.project-owner').boundingBox();
    const status = await card.locator('swc-status-light').boundingBox();
    const bounds = await card.boundingBox();
    if (!title || !action || !owner || !status || !bounds) {
      throw new Error(
        'Card title, action, owner and status must have layout bounds.'
      );
    }
    expect(
      Math.abs(title.y + title.height / 2 - action.y - action.height / 2)
    ).toBeLessThanOrEqual(1);
    expect(
      Math.abs(owner.y + owner.height / 2 - status.y - status.height / 2)
    ).toBeLessThanOrEqual(1);
    expect(action.height).toBeGreaterThanOrEqual(44);
    expect(owner.x - bounds.x).toBeCloseTo(20, 0);
    expect(bounds.x + bounds.width - status.x - status.width).toBeCloseTo(
      20,
      0
    );
    expect(owner.y - title.y - title.height).toBeGreaterThanOrEqual(4);
    expect(owner.y - title.y - title.height).toBeLessThanOrEqual(8);
  }
});

test('keeps card heights and details stable while renaming at responsive widths', async ({
  page,
}) => {
  for (const width of [320, 390, 421, 600, 820, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    await page.evaluate(() => document.fonts.ready);
    const dashboard = page.getByRole('region', { name: 'Project dashboard' });
    const cards = dashboard.locator('swc-card');
    await expect(cards.first().locator('img[slot="preview"]')).toHaveJSProperty(
      'complete',
      true
    );
    const gaps = await cards.first().evaluate((element) => {
      const title = element.querySelector('[slot="title"]');
      const artwork = element.querySelector('[slot="preview"]');
      const owner = element.querySelector('.project-owner');
      const status = element.querySelector('swc-status-light');
      if (!title || !artwork || !owner || !status) {
        throw new Error('Project card content must be present.');
      }
      const text = document.createRange();
      text.selectNodeContents(title);
      return {
        top:
          text.getBoundingClientRect().top -
          artwork.getBoundingClientRect().bottom,
        bottom:
          element.getBoundingClientRect().bottom -
          Math.max(
            owner.getBoundingClientRect().bottom,
            status.getBoundingClientRect().bottom
          ),
      };
    });
    expect(
      Math.abs(gaps.top - gaps.bottom),
      `Visible card content insets at ${width}px`
    ).toBeLessThanOrEqual(1);
    const measure = () =>
      cards.evaluateAll((elements) =>
        elements.map((card) => {
          const details = card.querySelector('.project-card-details');
          if (!details) {
            throw new Error(
              'Each project card must have team and status details.'
            );
          }
          return {
            height: card.getBoundingClientRect().height,
            details:
              details.getBoundingClientRect().top -
              card.getBoundingClientRect().top,
          };
        })
      );
    const before = await measure();
    await dashboard
      .getByRole('button', { name: 'Actions for Orbit', exact: true })
      .click();
    await page.getByRole('menuitem', { name: 'Rename', exact: true }).click();
    await expect(
      dashboard.getByRole('textbox', { name: 'Project name', exact: true })
    ).toBeFocused();
    const editing = await measure();
    for (let index = 0; index < before.length; index++) {
      expect(
        Math.abs(editing[index].height - before[index].height),
        `Card ${index} height at ${width}px`
      ).toBeLessThanOrEqual(1);
      expect(
        Math.abs(editing[index].details - before[index].details),
        `Card ${index} details at ${width}px`
      ).toBeLessThanOrEqual(1);
    }
    await page.keyboard.press('Escape');
    expect(await measure()).toEqual(before);
  }
});

test('shows six distinct supplied artworks in cards and list thumbnails', async ({
  page,
}) => {
  await page.goto('/');
  const dashboard = page.getByRole('region', { name: 'Project dashboard' });
  const previews = dashboard.locator('swc-card img[slot="preview"]');
  await expect(previews).toHaveCount(6);
  for (let index = 0; index < 6; index++) {
    await expect(previews.nth(index)).toHaveJSProperty('naturalHeight', 384);
    await expect(previews.nth(index)).toHaveJSProperty(
      'naturalWidth',
      index % 3 === 0 ? 458 : 459
    );
    await expect(previews.nth(index)).toHaveAttribute('alt', '');
  }
  const sources = await previews.evaluateAll((images) =>
    images.map((image) => image.getAttribute('src'))
  );
  expect(new Set(sources).size).toBe(6);
  const bounds = await previews.first().boundingBox();
  if (!bounds) {
    throw new Error('The project artwork must be visible.');
  }
  expect(bounds.width / bounds.height).toBeCloseTo(6 / 5, 1);
  await expect(
    dashboard.locator('swc-card').first().getByText('Orbit', { exact: true })
  ).toHaveCount(1);
  await expect(
    dashboard.getByText('Digital experience', { exact: true })
  ).toHaveCount(0);
  await dashboard.getByRole('button', { name: 'List view' }).click();
  await expect(
    dashboard.getByText('Digital experience', { exact: true })
  ).toHaveCount(0);
  const thumbnails = dashboard.locator('.project-row .list-art img');
  await expect(thumbnails).toHaveCount(6);
  await expect
    .poll(() =>
      thumbnails.evaluateAll((images) =>
        images.map((image) => image.getAttribute('src'))
      )
    )
    .toEqual(sources);
});

test('filters real project cards by text and selected tab', async ({
  page,
}) => {
  await page.goto('/');
  const dashboard = page.getByRole('region', { name: 'Project dashboard' });
  await expect(dashboard.locator('swc-card')).toHaveCount(6);
  await dashboard
    .getByRole('textbox', { name: 'Search projects' })
    .fill('  orbit  ');
  await expect(dashboard.locator('swc-card')).toHaveCount(1);
  await expect(dashboard.locator('swc-card')).toContainText('Orbit');
  await dashboard.getByRole('tab', { name: 'Completed', exact: true }).click();
  await expect(dashboard.locator('swc-card')).toHaveCount(0);
  await expect(dashboard.getByText('No projects found')).toBeVisible();
  await dashboard.getByRole('textbox', { name: 'Search projects' }).fill('');
  await expect(dashboard.locator('swc-card')).toHaveCount(3);
});

test('creates and saves projects with visible feedback', async ({ page }) => {
  await page.goto('/');
  const dashboard = page.getByRole('region', { name: 'Project dashboard' });
  await dashboard
    .getByRole('button', { name: 'New project', exact: true })
    .click();
  await dashboard
    .getByRole('textbox', { name: 'Project name', exact: true })
    .fill('Team library');
  await dashboard
    .getByRole('button', { name: 'Create project', exact: true })
    .click();
  const card = dashboard
    .locator('swc-card')
    .filter({ hasText: 'Team library' });
  await expect(card).toBeVisible();
  await expect(card.locator('img[slot="preview"]')).toHaveJSProperty(
    'naturalHeight',
    384
  );
  await dashboard.getByRole('button', { name: 'List view' }).click();
  const row = dashboard
    .getByRole('listitem')
    .filter({ hasText: 'Team library' });
  await row
    .getByRole('button', { name: 'Save Team library', exact: true })
    .click();
  await expect(
    row.getByRole('button', { name: 'Unsave Team library', exact: true })
  ).toBeVisible();
  await expect(dashboard.getByRole('status')).toContainText(
    'Team library saved'
  );
  await row
    .getByRole('button', { name: 'Unsave Team library', exact: true })
    .click();
  await expect(dashboard.getByRole('status')).toContainText(
    'Team library removed from saved projects'
  );
});

test('creates projects in a draft card without adding one until submission', async ({
  page,
}) => {
  await page.goto('/');
  const dashboard = page.getByRole('region', { name: 'Project dashboard' });
  const trigger = dashboard.getByRole('button', {
    name: 'New project',
    exact: true,
  });
  await trigger.scrollIntoViewIfNeeded();
  await trigger.click();
  const draft = dashboard.locator('swc-card').filter({
    has: page.getByRole('form', { name: 'Create a project' }),
  });
  await expect(draft).toBeVisible();
  await expect(
    dashboard
      .locator('.annotated-card')
      .filter({
        has: page.getByRole('form', { name: 'Create a project' }),
      })
      .getByRole('link', { name: 'Card', exact: true, includeHidden: true })
  ).toHaveCount(1);
  await expect(dashboard.getByRole('dialog')).toHaveCount(0);
  await expect(dashboard.locator('.dashboard-title swc-badge')).toContainText(
    '6'
  );
  const field = dashboard.getByRole('textbox', {
    name: 'Project name',
    exact: true,
  });
  const team = dashboard.getByRole('textbox', { name: /^Team name/ });
  await expect(field).toBeFocused();
  await expect(team).not.toHaveAttribute('required', '');
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await team.fill('Discard this team');
  await field.fill('Discard this');
  await field.press('Escape');
  await expect(draft).toHaveCount(0);
  await expect(trigger).toBeFocused();
  await trigger.click();
  await expect(field).toHaveValue('');
  await expect(team).toHaveValue('');
  await field.fill('Inline project');
  await field.press('Enter');
  await expect(draft).toHaveCount(0);
  await expect(
    dashboard.locator('swc-card').filter({ hasText: 'Inline project' })
  ).toBeVisible();
  await expect(
    dashboard
      .locator('swc-card')
      .filter({ hasText: 'Inline project' })
      .locator('.project-owner')
  ).toContainText('Your team');
  await expect(dashboard.locator('.dashboard-title swc-badge')).toContainText(
    '7'
  );
  await expect(trigger).toBeFocused();
});

test('picks and replaces a local project image, preserving it across views and submission', async ({
  page,
}) => {
  await page.goto('/');
  const dashboard = page.getByRole('region', { name: 'Project dashboard' });
  await dashboard
    .getByRole('button', { name: 'New project', exact: true })
    .click();
  await dashboard
    .getByRole('textbox', { name: 'Project name', exact: true })
    .fill('Image project');
  await dashboard
    .getByRole('textbox', { name: /^Team name/ })
    .fill('Creative team');
  const picker = page.waitForEvent('filechooser');
  const add = dashboard.getByRole('button', {
    name: 'Add project image',
    exact: true,
  });
  await add.focus();
  await page.keyboard.press('Enter');
  await (
    await picker
  ).setFiles(
    fileURLToPath(new URL('../src/artwork/orbit.jpg', import.meta.url))
  );
  const preview = dashboard.locator('.project-image-preview');
  await expect(preview).toHaveJSProperty('naturalWidth', 458);
  const firstUrl = await preview.getAttribute('src');
  expect(firstUrl).toMatch(/^blob:/);
  for (const width of [320, 421, 600, 820, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    const imageBounds = await preview.boundingBox();
    const controlBounds = await dashboard
      .getByRole('button', { name: 'Replace image: orbit.jpg', exact: true })
      .boundingBox();
    if (!imageBounds || !controlBounds) {
      throw new Error(
        'The image preview and replacement control must be visible.'
      );
    }
    expect(imageBounds.width / imageBounds.height).toBeCloseTo(6 / 5, 1);
    expect(Number(controlBounds.width.toFixed(3))).toBeGreaterThanOrEqual(44);
    expect(Number(controlBounds.height.toFixed(3))).toBeGreaterThanOrEqual(44);
    expect(controlBounds.x).toBeGreaterThanOrEqual(imageBounds.x);
    expect(controlBounds.x + controlBounds.width).toBeLessThanOrEqual(
      imageBounds.x + imageBounds.width
    );
    expect(controlBounds.y + controlBounds.height).toBeLessThanOrEqual(
      imageBounds.y + imageBounds.height
    );
  }
  const replace = dashboard.getByRole('button', {
    name: 'Replace image: orbit.jpg',
    exact: true,
  });
  await expect(replace).toBeFocused();
  const replacement = page.waitForEvent('filechooser');
  await replace.click();
  await (
    await replacement
  ).setFiles(
    fileURLToPath(new URL('../src/artwork/soft-signals.jpg', import.meta.url))
  );
  await expect(
    dashboard.getByRole('button', {
      name: 'Replace image: soft-signals.jpg',
      exact: true,
    })
  ).toBeFocused();
  const selectedUrl = await preview.getAttribute('src');
  if (!selectedUrl) {
    throw new Error('The selected project image must have a preview URL.');
  }
  expect(selectedUrl).not.toBe(firstUrl);
  await dashboard
    .getByRole('button', { name: 'List view', exact: true })
    .click();
  await expect(preview).toHaveAttribute('src', selectedUrl);
  await expect(
    dashboard.getByRole('textbox', { name: /^Team name/ })
  ).toHaveValue('Creative team');
  await expect(
    dashboard.getByRole('textbox', { name: 'Project name', exact: true })
  ).toHaveValue('Image project');
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await dashboard
    .getByRole('button', { name: 'Grid view', exact: true })
    .click();
  await dashboard
    .getByRole('button', { name: 'Create project', exact: true })
    .click();
  const created = dashboard
    .locator('swc-card')
    .filter({ hasText: 'Image project' });
  await expect(created.locator('img[slot="preview"]')).toHaveAttribute(
    'src',
    selectedUrl
  );
  await expect(created.locator('img[slot="preview"]')).toHaveJSProperty(
    'naturalHeight',
    384
  );
  await dashboard
    .getByRole('button', { name: 'New project', exact: true })
    .click();
  await expect(
    dashboard.getByRole('button', { name: 'Add project image', exact: true })
  ).toBeVisible();
  await dashboard.getByRole('button', { name: 'Cancel', exact: true }).click();
  await expect(created.locator('img[slot="preview"]')).toHaveJSProperty(
    'naturalHeight',
    384
  );
});

test('accepts dropped images and reports invalid selections without losing the draft', async ({
  page,
}) => {
  await page.goto('/');
  const dashboard = page.getByRole('region', { name: 'Project dashboard' });
  await dashboard
    .getByRole('button', { name: 'New project', exact: true })
    .click();
  const input = dashboard.locator('input[type="file"]');
  await input.setInputFiles({
    name: 'notes.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('not an image'),
  });
  await expect(dashboard.getByRole('alert')).toHaveText(
    'Choose one image file.'
  );
  await input.setInputFiles({
    name: 'broken.jpg',
    mimeType: 'image/jpeg',
    buffer: Buffer.from('not an image'),
  });
  await expect(dashboard.getByRole('alert')).toHaveText(
    'This image could not be opened. Choose another image.'
  );
  const bytes = Array.from(
    await readFile(new URL('../src/artwork/orbit.jpg', import.meta.url))
  );
  const transfer = await page.evaluateHandle((data) => {
    const files = new DataTransfer();
    files.items.add(
      new File([new Uint8Array(data)], 'dropped.jpg', { type: 'image/jpeg' })
    );
    return files;
  }, bytes);
  const dropzone = dashboard.locator('swc-dropzone');
  await dropzone.dispatchEvent('dragover', { dataTransfer: transfer });
  await expect(dropzone).toHaveAttribute('dragged', '');
  await dropzone.dispatchEvent('drop', { dataTransfer: transfer });
  await expect(dashboard.locator('.project-image-preview')).toHaveJSProperty(
    'naturalWidth',
    458
  );
  await expect(dashboard.getByRole('alert')).toHaveCount(0);
  const selected = await dashboard
    .locator('.project-image-preview')
    .getAttribute('src');
  if (!selected) {
    throw new Error('The dropped project image must have a preview URL.');
  }
  await input.setInputFiles({
    name: 'still-not-an-image.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('invalid'),
  });
  await expect(dashboard.getByRole('alert')).toHaveText(
    'Choose one image file.'
  );
  await expect(dashboard.locator('.project-image-preview')).toHaveAttribute(
    'src',
    selected
  );
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await dashboard.getByRole('button', { name: 'Cancel', exact: true }).click();
  await dashboard
    .getByRole('button', { name: 'New project', exact: true })
    .click();
  await expect(dashboard.locator('.project-image-preview')).toHaveCount(0);
  await expect(dashboard.getByRole('alert')).toHaveCount(0);
});

test('rejects whitespace project names and recovers after editing', async ({
  page,
}) => {
  await page.goto('/');
  const dashboard = page.getByRole('region', { name: 'Project dashboard' });
  await dashboard
    .getByRole('button', { name: 'New project', exact: true })
    .click();
  await dashboard
    .getByRole('textbox', { name: 'Project name', exact: true })
    .fill('   ');
  await dashboard
    .getByRole('button', { name: 'Create project', exact: true })
    .click();
  await expect(
    dashboard.getByText('Enter a project name.', { exact: true })
  ).toBeVisible();
  await dashboard
    .getByRole('textbox', { name: 'Project name', exact: true })
    .fill('A fresh start');
  await dashboard
    .getByRole('button', { name: 'Create project', exact: true })
    .click();
  await expect(
    dashboard.locator('swc-card').filter({ hasText: 'A fresh start' })
  ).toBeVisible();
});

test('preserves search and status when switching project views', async ({
  page,
}) => {
  await page.goto('/');
  const dashboard = page.getByRole('region', { name: 'Project dashboard' });
  await dashboard.getByRole('button', { name: 'List view' }).click();
  const list = dashboard.getByRole('list', { name: 'Projects' });
  await expect(list.getByRole('listitem')).toHaveCount(6);
  await dashboard.getByRole('tab', { name: 'Completed', exact: true }).click();
  await dashboard
    .getByRole('textbox', { name: 'Search projects' })
    .fill('Soft');
  await expect(list.getByRole('listitem')).toHaveCount(1);
  await dashboard.getByRole('button', { name: 'Grid view' }).click();
  await expect(dashboard.locator('swc-card')).toHaveCount(1);
  await expect(dashboard.locator('swc-card')).toContainText('Soft signals');
  await expect(
    dashboard.getByRole('tab', { name: 'Completed', exact: true })
  ).toHaveAttribute('aria-selected', 'true');
});

test('renames a project through its keyboard-accessible action menu', async ({
  page,
}) => {
  await page.goto('/');
  const dashboard = page.getByRole('region', { name: 'Project dashboard' });
  const trigger = dashboard.getByRole('button', {
    name: 'Actions for Orbit',
    exact: true,
  });
  await trigger.focus();
  await page.keyboard.press('Enter');
  await expect(
    page.getByRole('menuitem', { name: 'Rename', exact: true })
  ).toBeFocused();
  await page.keyboard.press('Enter');
  const name = dashboard.getByRole('textbox', {
    name: 'Project name',
    exact: true,
  });
  await expect(name).toBeFocused();
  await expect(name).toHaveValue('Orbit');
  const card = dashboard.locator('swc-card').filter({
    has: page.getByRole('form', { name: 'Rename a project' }),
  });
  await expect(card).toBeVisible();
  await expect(
    card.getByRole('textbox', { name: 'Project name' })
  ).toBeVisible();
  await expect(card.locator('.save-project-name svg')).toHaveCSS(
    'fill',
    'none'
  );
  await expect(dashboard.getByRole('dialog')).toHaveCount(0);
  await name.fill('   ');
  await dashboard
    .getByRole('button', { name: 'Save name', exact: true })
    .click();
  await expect(
    dashboard.getByText('Enter a project name.', { exact: true })
  ).toBeVisible();
  await name.fill('Orbit studio');
  await dashboard
    .getByRole('button', { name: 'Save name', exact: true })
    .click();
  await expect(
    dashboard.getByRole('button', {
      name: 'Actions for Orbit studio',
      exact: true,
    })
  ).toBeFocused();
  await expect(dashboard.getByRole('status')).toContainText(
    'renamed to Orbit studio'
  );
  await dashboard
    .getByRole('button', { name: 'Actions for Orbit studio', exact: true })
    .click();
  await page.keyboard.press('Escape');
  await expect(
    dashboard.getByRole('button', {
      name: 'Actions for Orbit studio',
      exact: true,
    })
  ).toBeFocused();
});

test('duplicates, completes, and reversibly archives a project', async ({
  page,
}) => {
  await page.goto('/');
  const dashboard = page.getByRole('region', { name: 'Project dashboard' });
  await dashboard
    .getByRole('button', { name: 'Actions for Orbit', exact: true })
    .click();
  await page.getByRole('menuitem', { name: 'Duplicate', exact: true }).click();
  const copy = dashboard.locator('swc-card').filter({ hasText: 'Orbit copy' });
  await expect(copy).toBeVisible();
  await expect(dashboard.locator('.dashboard-title swc-badge')).toContainText(
    '7'
  );
  await expect(
    dashboard.getByRole('button', {
      name: 'Actions for Orbit copy',
      exact: true,
    })
  ).toBeFocused();
  await dashboard
    .getByRole('button', { name: 'Actions for Orbit copy', exact: true })
    .click();
  await copy
    .getByRole('menuitem', { name: 'Mark completed', exact: true })
    .click();
  await expect(copy).toContainText('Completed');
  await expect(copy.locator('swc-status-light')).toHaveAttribute(
    'variant',
    'positive'
  );
  await dashboard.getByRole('tab', { name: 'Completed', exact: true }).click();
  await expect(dashboard.locator('swc-card')).toHaveCount(4);
  await dashboard
    .getByRole('button', { name: 'Actions for Orbit copy', exact: true })
    .click();
  await copy.getByRole('menuitem', { name: 'Archive', exact: true }).click();
  await expect(copy).toHaveCount(0);
  await expect(dashboard.locator('swc-card')).toHaveCount(3);
  await expect(dashboard.locator('.dashboard-title swc-badge')).toContainText(
    '6'
  );
  await expect(
    dashboard.getByRole('button', { name: 'New project', exact: true })
  ).toBeFocused();
  await dashboard
    .getByRole('button', { name: 'Undo archive', exact: true })
    .click();
  await expect(copy).toBeVisible();
  await expect(dashboard.locator('.dashboard-title swc-badge')).toContainText(
    '7'
  );
  await expect(copy.locator('swc-status-light')).toHaveText('Completed');
  await expect(
    dashboard.getByRole('button', {
      name: 'Actions for Orbit copy',
      exact: true,
    })
  ).toBeFocused();
});

test('shows temporary action toasts without expiring archive undo', async ({
  page,
}) => {
  await page.clock.install();
  await page.goto('/');
  const dashboard = page.getByRole('region', { name: 'Project dashboard' });
  const toast = dashboard.getByRole('status');
  await dashboard
    .getByRole('button', { name: 'Actions for Orbit', exact: true })
    .click();
  await page.getByRole('menuitem', { name: 'Duplicate', exact: true }).click();
  await expect(toast).toContainText('Orbit duplicated');
  await expect(toast).toHaveCSS('position', 'fixed');
  const copy = dashboard.locator('swc-card').filter({ hasText: 'Orbit copy' });
  await page.clock.runFor(4000);
  await dashboard
    .getByRole('button', { name: 'Actions for Orbit copy', exact: true })
    .click();
  await copy
    .getByRole('menuitem', { name: 'Mark completed', exact: true })
    .click();
  await page.clock.runFor(2000);
  await expect(toast).toContainText('Orbit copy marked completed');
  await page.clock.runFor(3000);
  await expect(toast).toBeEmpty();
  await dashboard
    .getByRole('button', { name: 'Actions for Orbit copy', exact: true })
    .click();
  await copy.getByRole('menuitem', { name: 'Archive', exact: true }).click();
  await page.clock.runFor(5000);
  await expect(toast).toBeEmpty();
  await dashboard
    .getByRole('button', { name: 'Undo archive', exact: true })
    .click();
  await expect(
    dashboard.locator('swc-card').filter({ hasText: 'Orbit copy' })
  ).toBeVisible();
  await expect(toast).toContainText('Orbit copy restored');
  await page.clock.runFor(5000);
  await expect(toast).toBeEmpty();
});

test('keeps focus reachable when unsaving the last saved project', async ({
  page,
}) => {
  await page.goto('/');
  const dashboard = page.getByRole('region', { name: 'Project dashboard' });
  await dashboard.getByRole('button', { name: 'List view' }).click();
  await dashboard
    .getByRole('button', { name: 'Save Orbit', exact: true })
    .click();
  const saved = dashboard.getByRole('tab', { name: 'Saved', exact: true });
  await saved.click();
  await expect(dashboard.locator('.project-row')).toHaveCount(1);
  await dashboard
    .getByRole('button', { name: 'Unsave Orbit', exact: true })
    .click();
  await expect(dashboard.locator('.project-row')).toHaveCount(0);
  await expect(
    dashboard.getByRole('heading', { name: 'No saved projects yet' })
  ).toBeVisible();
  await expect(saved).toBeFocused();
  await dashboard
    .getByRole('button', { name: 'Show all projects', exact: true })
    .click();
  await expect(dashboard.locator('.project-row')).toHaveCount(6);
  await expect(
    dashboard.getByRole('textbox', { name: 'Search projects' })
  ).toBeFocused();
});

test('keeps empty-state illustrations outlined in both themes', async ({
  page,
}) => {
  for (const colorScheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme });
    await page.goto('/');
    const dashboard = page.getByRole('region', { name: 'Project dashboard' });
    await dashboard.getByRole('tab', { name: 'Saved', exact: true }).click();
    const illustration = dashboard.locator('.empty-state > svg');
    await expect(illustration).toBeVisible();
    for (const shape of await illustration
      .locator('rect, path, circle')
      .all()) {
      await expect(shape).toHaveCSS('fill', 'none');
      await expect(shape).not.toHaveCSS('stroke', 'none');
    }
    await dashboard
      .getByRole('textbox', { name: 'Search projects' })
      .fill('missing project');
    await expect(
      dashboard.getByRole('heading', { name: 'No projects found' })
    ).toBeVisible();
    await expect(illustration).toHaveCSS('fill', 'none');
  }
});

test('explains the live workspace without navigating away', async ({
  page,
}) => {
  await page.goto('/');
  const dashboard = page.getByRole('region', { name: 'Project dashboard' });
  const about = dashboard.getByRole('button', {
    name: 'About this workspace',
    exact: true,
  });
  await about.click();
  await expect(
    page.getByRole('heading', { name: 'About this example', exact: true })
  ).toBeVisible();
  await expect(
    page.getByText(
      'This demo runs in your browser. Work stays when you switch examples and resets when you leave or reload this page.',
      {
        exact: true,
      }
    )
  ).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(
    page.getByRole('heading', { name: 'About this example', exact: true })
  ).not.toBeVisible();
  await expect(about).toBeFocused();
});

test('cancels inline renaming without changing the project name', async ({
  page,
}) => {
  await page.goto('/');
  const dashboard = page.getByRole('region', { name: 'Project dashboard' });
  const card = dashboard.locator('swc-card').first();
  await card
    .getByRole('button', { name: 'Actions for Orbit', exact: true })
    .click();
  await card.getByRole('menuitem', { name: 'Rename', exact: true }).click();
  const form = dashboard.getByRole('form', { name: 'Rename a project' });
  await expect(form).toBeVisible();
  await expect(
    card.getByRole('form', { name: 'Rename a project' })
  ).toBeVisible();
  await form.getByRole('textbox', { name: 'Project name' }).fill('Not saved');
  await dashboard.getByRole('button', { name: 'Cancel', exact: true }).click();
  await expect(form).toHaveCount(0);
  await expect(
    card.getByRole('button', { name: 'Actions for Orbit', exact: true })
  ).toBeFocused();
  await expect(card.locator('[slot="title"]')).toHaveText('Orbit');
  await card
    .getByRole('button', { name: 'Actions for Orbit', exact: true })
    .click();
  await card.getByRole('menuitem', { name: 'Archive', exact: true }).click();
  await expect(form).toHaveCount(0);
  await expect(
    dashboard.getByRole('button', { name: 'New project', exact: true })
  ).toBeFocused();
});

test('preserves the inline draft when changing views and supports an empty collection', async ({
  page,
}) => {
  await page.goto('/');
  const dashboard = page.getByRole('region', { name: 'Project dashboard' });
  await dashboard.getByRole('tab', { name: 'Saved', exact: true }).click();
  await dashboard
    .getByRole('button', { name: 'New project', exact: true })
    .click();
  const field = dashboard.getByRole('textbox', {
    name: 'Project name',
    exact: true,
  });
  const team = dashboard.getByRole('textbox', { name: /^Team name/ });
  await field.fill('A new draft');
  await team.fill('  Research team  ');
  await dashboard
    .getByRole('button', { name: 'New project', exact: true })
    .click();
  await expect(field).toHaveValue('A new draft');
  await expect(team).toHaveValue('  Research team  ');
  await dashboard.getByRole('button', { name: 'List view' }).click();
  await expect(
    dashboard
      .getByRole('listitem')
      .filter({ has: page.getByRole('form', { name: 'Create a project' }) })
  ).toBeVisible();
  await expect(field).toHaveValue('A new draft');
  await expect(team).toHaveValue('  Research team  ');
  await team.press('Enter');
  await expect(
    dashboard.getByRole('listitem').filter({ hasText: 'A new draft' })
  ).toBeVisible();
  await expect(
    dashboard
      .getByRole('listitem')
      .filter({ hasText: 'A new draft' })
      .locator('.project-owner')
  ).toContainText('Research team');
  await dashboard
    .getByRole('button', { name: 'Actions for A new draft', exact: true })
    .click();
  await dashboard
    .getByRole('menuitem', { name: 'Rename', exact: true })
    .click();
  await field.fill('Changed draft');
  await dashboard.getByRole('button', { name: 'Grid view' }).click();
  await expect(
    dashboard
      .locator('swc-card')
      .filter({ has: page.getByRole('form', { name: 'Rename a project' }) })
  ).toBeVisible();
  await expect(field).toHaveValue('Changed draft');
  await expect(team).toHaveCount(0);
  await field.press('Escape');
  await expect(
    dashboard.getByRole('button', {
      name: 'Actions for A new draft',
      exact: true,
    })
  ).toBeFocused();
});

test('keeps list view and open workspace overlays accessible', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const dashboard = page.getByRole('region', { name: 'Project dashboard' });
  await dashboard.getByRole('button', { name: 'List view' }).click();
  await expect(dashboard.getByRole('listitem')).toHaveCount(6);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await dashboard
    .getByRole('button', { name: 'Actions for Orbit', exact: true })
    .click();
  const menu = page.getByRole('menu');
  await expect(
    dashboard
      .locator('#project-menu-1')
      .getByRole('menuitem', { name: 'Rename', exact: true })
  ).toBeVisible();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  const bounds = await menu.boundingBox();
  const viewport = page.viewportSize();
  if (!bounds || !viewport) {
    throw new Error(
      'The action menu must be visible within a configured viewport.'
    );
  }
  expect(bounds.x).toBeGreaterThanOrEqual(0);
  expect(bounds.x + bounds.width).toBeLessThanOrEqual(viewport.width + 1);
  await page.keyboard.press('Escape');
  await dashboard
    .getByRole('button', { name: 'About this workspace', exact: true })
    .click();
  await expect(
    page.getByRole('heading', { name: 'About this example', exact: true })
  ).toBeVisible();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth)
  ).toBeLessThanOrEqual(viewport.width);
});

test('shows component guidance without an annotation toolbar', async ({
  page,
}) => {
  await page.goto('/');
  await expect(
    page.getByText('Interactive example', { exact: true })
  ).toHaveCount(0);
  await expect(
    page.getByRole('button', {
      name: 'Show components',
      exact: true,
    })
  ).toHaveCount(0);
  const guide = page.getByRole('complementary', {
    name: 'Components in this example',
    exact: true,
  });
  await expect(guide.getByText('Text field', { exact: true })).toBeAttached();
  const dashboard = page.getByRole('region', { name: 'Project dashboard' });
  await dashboard
    .getByRole('textbox', { name: 'Search projects' })
    .fill('Orbit');
  await expect(dashboard.locator('swc-card')).toHaveCount(1);
  await expect(guide.getByText('Card', { exact: true })).toBeAttached();
  await expect(dashboard.locator('swc-card')).toHaveCount(1);
});

test('keeps the component guide accurate as the demo changes', async ({
  page,
}, testInfo) => {
  await page.goto('/');
  const guide = page.getByRole('complementary', {
    name: 'Components in this example',
    exact: true,
  });
  const dashboard = page.getByRole('region', { name: 'Project dashboard' });
  if (testInfo.project.name === 'mobile') {
    await expect(guide).toBeVisible();
    await expect(page.locator('.annotated-avatar')).toBeHidden();
    await expect(dashboard.locator('.component-label:visible')).toHaveCount(0);
  } else {
    await expect(
      page.locator('.annotated-search > .component-label')
    ).toBeVisible();
  }
  await dashboard.getByRole('button', { name: 'List view' }).click();
  await expect(guide.getByText('Card', { exact: true })).toHaveCount(0);
  await expect(guide.getByText('Text field', { exact: true })).toBeAttached();
  await expect(guide.getByText('Radio group', { exact: true })).toHaveCount(0);
  await dashboard.getByRole('button', { name: 'Grid view' }).click();
  await expect(guide.getByText('Card', { exact: true })).toBeAttached();
  await dashboard
    .getByRole('textbox', { name: 'Search projects' })
    .fill('no matching project');
  await expect(guide.getByText('Card', { exact: true })).toHaveCount(0);
  await expect(guide.getByText('Status light', { exact: true })).toHaveCount(0);
});

test('links every component label to its published documentation without losing workspace state', async ({
  page,
  context,
}, testInfo) => {
  await context.route('https://spectrum-web-components.adobe.com/**', (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: '<!doctype html><title>SWC documentation</title><h1>Component documentation</h1>',
    })
  );
  await page.goto('/');
  await page.getByRole('textbox', { name: 'Search projects' }).fill('Orbit');
  const links =
    testInfo.project.name === 'mobile'
      ? page.getByRole('complementary', {
          name: 'Components in this example',
          exact: true,
        })
      : page.locator('.component-stage');
  for (const [label, slug] of [
    ['Badge', 'badge'],
    ['Button', 'button'],
    ['Popover', 'popover'],
    ['Avatar', 'avatar'],
    ['Status light', 'status-light'],
    ['Text field', 'text-field'],
    ['Tabs', 'tabs'],
    ['Card', 'card'],
  ]) {
    const link = links.getByRole('link', { name: label, exact: true });
    await expect(link).toHaveAttribute(
      'href',
      `https://spectrum-web-components.adobe.com/?path=/docs/components-${slug}--docs`
    );
    await expect(link).toHaveAttribute('target', '_blank');
    await expect(link).toHaveAttribute('rel', /noopener/);
    await expect(link).toHaveAccessibleDescription(/new tab/);
  }
  const link = links.getByRole('link', { name: 'Button', exact: true });
  await link.focus();
  const [docs] = await Promise.all([
    page.waitForEvent('popup'),
    page.keyboard.press('Enter'),
  ]);
  await expect(docs).toHaveURL(
    'https://spectrum-web-components.adobe.com/?path=/docs/components-button--docs'
  );
  await docs.close();
  await expect(
    page.getByRole('textbox', { name: 'Search projects' })
  ).toHaveValue('Orbit');
  await expect(
    page.getByRole('region', { name: 'Project dashboard' }).locator('swc-card')
  ).toHaveCount(1);
  if (testInfo.project.name === 'chromium') {
    const guide = page.getByRole('complementary', {
      name: 'Components in this example',
      exact: true,
    });
    await guide.getByRole('link', { name: 'Text field', exact: true }).focus();
    const bounds = await guide.boundingBox();
    if (!bounds) {
      throw new Error('Keyboard focus must reveal the component guide.');
    }
    expect(bounds.width).toBeGreaterThan(200);
  }
});

test('loads the Spectrum typeface with compact branding on a soft gray page', async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/');
  const loaded = await page.evaluate(async () => {
    const faces = await document.fonts.load(
      '400 16px "adobe-clean-spectrum-vf"'
    );
    return faces.length > 0 && faces.every((face) => face.status === 'loaded');
  });
  expect(loaded).toBe(true);
  expect(
    await page
      .locator('.wordmark')
      .evaluate((el) => parseFloat(getComputedStyle(el).fontSize))
  ).toBeLessThanOrEqual(22);
  await expect(page.locator('html')).toHaveCSS(
    'background-color',
    'rgb(247, 247, 247)'
  );
  await expect(page.locator('.home-showcase')).toHaveCSS(
    'background-color',
    'rgba(0, 0, 0, 0)'
  );
  await expect(page.locator('.dashboard')).toHaveCSS(
    'background-color',
    'rgb(255, 255, 255)'
  );
  await expect(page.locator('.home-showcase')).toHaveCSS(
    'background-image',
    'none'
  );
});

test('renders filled callout endpoints with consistent typography', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/');
  const labels = page
    .getByRole('region', { name: 'Project dashboard' })
    .locator('.component-label');
  await expect(labels).toHaveCount(8);
  const callouts = await labels.evaluateAll((elements) => {
    const heading = document.querySelector('.dashboard-heading h3');
    if (!heading) {
      throw new Error('The workspace heading must be rendered.');
    }
    const textFont = getComputedStyle(document.body).fontFamily;
    const textColor = getComputedStyle(heading).color;
    return elements.map((element) => {
      const label = getComputedStyle(element);
      const dot = getComputedStyle(element, '::before');
      const line = getComputedStyle(element, '::after');
      return {
        dotContent: dot.content,
        dotWidth: dot.width,
        dotHeight: dot.height,
        dotRadius: dot.borderRadius,
        dotColor: dot.backgroundColor,
        color: label.color,
        fontSize: label.fontSize,
        fontWeight: label.fontWeight,
        fontFamily: label.fontFamily,
        lineWidth: Math.max(
          parseFloat(line.borderTopWidth),
          parseFloat(line.borderLeftWidth)
        ),
        textFont,
        textColor,
      };
    });
  });
  for (const callout of callouts) {
    expect(callout.dotContent).toBe('""');
    expect(callout.dotWidth).toBe('6px');
    expect(callout.dotHeight).toBe('6px');
    expect(callout.dotRadius).toBe('50%');
    expect(callout.dotColor).toBe(callout.color);
    expect(callout.lineWidth).toBe(1);
    expect(callout.fontSize).toBe('14px');
    expect(callout.fontWeight).toBe('500');
    expect(callout.fontFamily).toBe(callout.textFont);
    expect(callout.color).toBe(callout.textColor);
  }
  const avatar = await page
    .locator('.annotated-avatar swc-avatar')
    .boundingBox();
  const label = await page
    .locator('.annotated-avatar > .component-label')
    .boundingBox();
  if (!avatar || !label) {
    throw new Error('The workspace avatar and its callout must be visible.');
  }
  expect(label.x - avatar.x - avatar.width).toBeGreaterThanOrEqual(16);
  expect(
    Math.abs(label.y + label.height / 2 - avatar.y - avatar.height / 2)
  ).toBeLessThanOrEqual(1);
  expect(label.x + label.width).toBeLessThanOrEqual(1280);
});

test('labels the colored status dot from below without crossing the status text', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 1000 });
  await page.goto('/');
  const label = page.locator('.annotated-status > .component-label');
  await expect(label).toBeVisible();
  const geometry = await label.evaluate((element) => {
    const status = element.parentElement?.querySelector('swc-status-light');
    const content = status?.shadowRoot?.querySelector('.swc-StatusLight');
    if (!content) {
      throw new Error('The annotated status light must be rendered.');
    }
    const marker = getComputedStyle(content, '::before');
    const statusBounds = content.getBoundingClientRect();
    const bounds = element.getBoundingClientRect();
    const endpoint = getComputedStyle(element, '::before');
    const line = getComputedStyle(element, '::after');
    return {
      labelTop: bounds.top,
      labelCenter: bounds.left + bounds.width / 2,
      statusBottom: statusBounds.bottom,
      markerCenter: statusBounds.left + parseFloat(marker.width) / 2,
      markerBottom:
        statusBounds.top +
        parseFloat(marker.marginTop) +
        parseFloat(marker.height),
      endpointX: bounds.left + parseFloat(endpoint.left),
      endpointY: bounds.top + parseFloat(endpoint.top),
      lineBottom: bounds.top + parseFloat(line.top) + parseFloat(line.height),
      lineWidth: parseFloat(line.width),
      lineX: bounds.left + parseFloat(line.left),
      verticalBorder: parseFloat(line.borderLeftWidth),
      horizontalBorder: parseFloat(line.borderBottomWidth),
    };
  });
  expect(geometry.labelTop).toBeGreaterThan(geometry.statusBottom);
  expect(Math.abs(geometry.endpointX - geometry.markerCenter)).toBeLessThan(1);
  expect(geometry.endpointY).toBeGreaterThanOrEqual(geometry.markerBottom);
  expect(geometry.endpointY - geometry.markerBottom).toBeLessThan(8);
  expect(geometry.lineBottom).toBeLessThan(geometry.labelTop);
  expect(Math.abs(geometry.labelCenter - geometry.markerCenter)).toBeLessThan(
    1
  );
  expect(Math.abs(geometry.lineX - geometry.markerCenter)).toBeLessThan(1);
  expect(geometry.lineWidth).toBeLessThanOrEqual(1);
  expect(geometry.verticalBorder).toBe(1);
  expect(geometry.horizontalBorder).toBe(0);
});

test('supports keyboard tabs, theme switching, and skipping to the homepage content', async ({
  page,
}) => {
  await page.goto('/');
  const dashboard = page.getByRole('region', { name: 'Project dashboard' });
  await dashboard
    .getByRole('tab', { name: 'All projects', exact: true })
    .focus();
  await page.keyboard.press('ArrowRight');
  await expect(
    dashboard.getByRole('tab', { name: 'In progress', exact: true })
  ).toHaveAttribute('aria-selected', 'true');
  await expect(dashboard.locator('swc-card')).toHaveCount(3);
  const theme = page.getByRole('button', { name: 'Dark theme', exact: true });
  const previous = await theme.getAttribute('aria-pressed');
  await theme.click();
  await expect(theme).toHaveAttribute(
    'aria-pressed',
    previous === 'true' ? 'false' : 'true'
  );
  await page
    .getByRole('link', { name: 'Skip to content', exact: true })
    .focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('main')).toBeFocused();
  await expect(dashboard).toBeVisible();
});

test('keeps the homepage accessible and within the viewport', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  const card = page.locator('swc-card').first();
  const bounds = await card.boundingBox();
  const preview = await card.locator('[slot="preview"]').boundingBox();
  if (!bounds || !preview) {
    throw new Error('The rendered card and preview must be visible.');
  }
  const trackWidth = await card.evaluate((element) => {
    const grid = element.closest('.project-grid');
    if (!grid) {
      throw new Error('The project card must belong to a grid.');
    }
    return parseFloat(getComputedStyle(grid).gridTemplateColumns.split(' ')[0]);
  });
  expect(Math.abs(trackWidth - preview.width)).toBeLessThan(3);
  for (const dark of [false, true]) {
    const theme = page.getByRole('button', {
      name: 'Dark theme',
      exact: true,
    });
    if ((await theme.getAttribute('aria-pressed')) !== String(dark)) {
      await theme.click();
    }
    const results = await new AxeBuilder({ page }).analyze();
    expect(results.violations).toEqual([]);
  }
  const viewport = page.viewportSize();
  if (!viewport) {
    throw new Error('Responsive checks require a configured viewport.');
  }
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth)
  ).toBeLessThanOrEqual(viewport.width);
});
