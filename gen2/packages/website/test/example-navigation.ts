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
import { expect, type Page } from '@playwright/test';

export async function chooseExample(
  page: Page,
  name: 'Projects' | 'Photo studio' | 'Document review'
): Promise<void> {
  await page.evaluate(() => document.fonts.ready);
  const trigger = page.getByRole('button', {
    name: 'See components in action',
    exact: true,
  });
  await trigger.click();
  const current = page.getByRole('status', { name: 'Current example app' });
  for (let step = 0; step < 3; step += 1) {
    if ((await current.textContent())?.trim() === name) {
      break;
    }
    await page.getByRole('button', { name: 'Next app', exact: true }).click();
  }
  await expect(current).toHaveText(name);
  await page
    .getByRole('button', { name: 'Close expanded view', exact: true })
    .click();
  await expect(trigger).toBeFocused();
  await expect(
    page.getByRole('region', { name: `${name} example`, exact: true })
  ).toBeVisible();
}
