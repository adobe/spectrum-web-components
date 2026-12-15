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

test('discovers component tags without counting core declarations twice', async ({
  page,
}) => {
  const manifest = JSON.parse(
    await readFile(
      new URL('../../swc/dist/custom-elements.json', import.meta.url),
      'utf8'
    )
  );
  const tags = [
    ...new Set<string>(
      manifest.modules
        .filter((module: { path: string }) =>
          /^(components|patterns)\//.test(module.path)
        )
        .flatMap((module: { declarations?: { tagName?: string }[] }) =>
          (module.declarations ?? []).flatMap((declaration) =>
            declaration.tagName ? [declaration.tagName] : []
          )
        )
    ),
  ].sort();
  await page.goto('/#components');
  await expect(
    page.getByRole('heading', { name: 'S2 components', exact: true })
  ).toBeVisible();
  expect(await page.locator('[data-component] code').allTextContents()).toEqual(
    tags
  );
  const button = page.locator('[data-component="swc-button"]');
  await expect(button).toContainText('Project tracker');
  await expect(
    page.locator('[data-component="swc-prompt-field"]')
  ).toContainText('AI assistant');
  await page
    .getByRole('textbox', { name: 'Find a component' })
    .fill('prompt-field');
  await expect(page.locator('[data-component]')).toHaveCount(1);
});

test('reports initial instance totals and lab breakdowns from the actual default screens', async ({
  page,
}) => {
  const labs = {
    library: 'Asset library',
    photos: 'Photo studio',
    posters: 'Poster maker',
    assistant: 'AI assistant',
    projects: 'Project tracker',
  };
  const measured: Record<string, Record<string, number>> = {};
  for (const route of Object.keys(labs)) {
    await page.goto(`/#${route}`);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    measured[route] = await page.locator('main').evaluate((root) => {
      const counts: Record<string, number> = {};
      for (const element of root.querySelectorAll('*')) {
        if (element.localName.startsWith('swc-')) {
          counts[element.localName] = (counts[element.localName] ?? 0) + 1;
        }
      }
      return counts;
    });
  }
  await page.goto('/#components');
  await expect(
    page.getByRole('heading', { name: 'S2 components', exact: true })
  ).toBeVisible();
  const tags = await page.locator('[data-component] code').allTextContents();
  await expect(
    page.locator('[data-component] [data-instance-count]')
  ).toHaveText(
    tags.map((tag) =>
      String(
        Object.values(measured).reduce(
          (total, counts) => total + (counts[tag] ?? 0),
          0
        )
      )
    )
  );
  for (const [route, name] of Object.entries(labs)) {
    for (const [tag, count] of Object.entries(measured[route])) {
      await expect(
        page.locator(`[data-component="${tag}"] [data-lab-usage="${route}"]`)
      ).toHaveText(`${name}: ${count}`);
    }
  }
  await expect(
    page.locator(
      '[data-component="swc-upload-attachment"] [data-instance-count]'
    )
  ).toHaveText('0');
  await expect(
    page.locator('[data-component="swc-upload-attachment"]')
  ).toContainText('AI assistant');
  await page.getByRole('checkbox', { name: 'Only without a workflow' }).check();
  await expect(page.locator('[data-component]')).toHaveCount(0);
  await expect(
    page.getByText('No matching components.', { exact: true })
  ).toBeVisible();
});

test('retains observed instance counts across navigation and clears removed instances', async ({
  page,
}) => {
  await page.goto('/#assistant');
  await page
    .getByRole('button', { name: 'Explore visual directions', exact: true })
    .click();
  await expect(
    page.getByRole('button', { name: 'Use Soft signals', exact: true })
  ).toBeVisible();
  await page.getByRole('link', { name: 'S2 components', exact: true }).click();
  const cards = page.locator('[data-component="swc-card"]');
  await expect(cards.locator('[data-instance-count]')).toHaveText('11');
  await expect(cards.locator('[data-lab-usage="assistant"]')).toHaveText(
    'AI assistant: 4'
  );
  await page.getByRole('button', { name: 'Mini apps', exact: true }).click();
  await page
    .getByRole('menuitem', { name: 'AI assistant', exact: true })
    .click();
  await expect(
    page.getByRole('button', { name: 'Start over', exact: true })
  ).toBeVisible();
  await page.getByRole('link', { name: 'S2 components', exact: true }).click();
  await expect(cards.locator('[data-instance-count]')).toHaveText('7');
  await expect(cards.locator('[data-lab-usage="assistant"]')).toHaveText(
    'AI assistant: 0 (conditional)'
  );
});

test('creates and completes a project through public component controls', async ({
  page,
}) => {
  await page.goto('/#projects');
  await page
    .getByRole('textbox', { name: 'Project name', exact: true })
    .fill('Keyboard audit');
  await page
    .getByRole('textbox', { name: 'Project name', exact: true })
    .press('Enter');
  const project = page.getByRole('article', { name: 'Keyboard audit' });
  await expect(project).toBeVisible();
  await project.getByRole('button', { name: 'Mark complete' }).click();
  await expect(project).toContainText('Completed');
  await page
    .getByRole('textbox', { name: 'Search projects' })
    .fill('not-a-project');
  await expect(page.getByText('No matching projects.')).toBeVisible();
  await page.getByRole('textbox', { name: 'Search projects' }).fill('Keyboard');
  await expect(project).toBeVisible();
});

test('saves findings across reload and exports their reproduction details', async ({
  page,
}) => {
  await page.goto('/#findings');
  await page
    .getByLabel('Component', { exact: true })
    .selectOption('swc-button');
  await page
    .getByRole('textbox', { name: 'Finding title' })
    .fill('Focus after completion');
  await page
    .getByRole('textbox', { name: 'Steps to reproduce' })
    .fill('Open projects. Complete a project using the keyboard.');
  await page
    .getByRole('textbox', { name: 'Expected behavior' })
    .fill('Focus stays on the action.');
  await page
    .getByRole('textbox', { name: 'Actual behavior' })
    .fill('Focus moves to the document.');
  await page.getByRole('button', { name: 'Save finding' }).click();
  await page.reload();
  await expect(
    page.getByRole('heading', { name: 'Focus after completion' })
  ).toBeVisible();
  await expect(page.getByText('Stored in this browser only.')).toBeVisible();
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export findings' }).click();
  const download = await downloadPromise;
  const path = await download.path();
  if (!path) {
    throw new Error('The findings export is missing.');
  }
  const exported = JSON.parse(await readFile(path, 'utf8'));
  expect(exported[0]).toMatchObject({
    component: 'swc-button',
    title: 'Focus after completion',
    expected: 'Focus stays on the action.',
    actual: 'Focus moves to the document.',
  });
  await page.getByRole('button', { name: 'Mark resolved' }).click();
  await page.reload();
  await expect(page.getByText('Resolved', { exact: true })).toBeVisible();
});

test('reports unavailable storage instead of claiming a finding was saved', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException('Storage blocked', 'QuotaExceededError');
    };
  });
  await page.goto('/#findings');
  await page
    .getByRole('textbox', { name: 'Finding title' })
    .fill('Cannot persist');
  await page
    .getByRole('textbox', { name: 'Steps to reproduce' })
    .fill('Block browser storage.');
  await page.getByRole('textbox', { name: 'Expected behavior' }).fill('Save');
  await page.getByRole('textbox', { name: 'Actual behavior' }).fill('Blocked');
  await page.getByRole('button', { name: 'Save finding' }).click();
  await expect(page.getByRole('alert')).toContainText('Could not save');
  await expect(
    page.getByRole('textbox', { name: 'Finding title' })
  ).toHaveValue('Cannot persist');
  await expect(
    page.getByRole('heading', { name: 'Cannot persist' })
  ).toHaveCount(0);
});

test('supports direct navigation, themes and accessible layouts', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const route of ['apps', 'projects', 'components', 'findings']) {
    await page.goto(`/#${route}`);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth
      )
    ).toBe(true);
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  }
  await page.getByRole('button', { name: 'Dark theme' }).click();
  await expect(page.locator('html')).toHaveClass('swc-theme--dark');
  await expect
    .poll(async () => (await new AxeBuilder({ page }).analyze()).violations)
    .toEqual([]);
});
