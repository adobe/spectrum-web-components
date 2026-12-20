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

import { expect, test } from '@playwright/test';
import { gotoStory } from '@swc-test-helpers/playwright';

import type { PromptField } from '../PromptField.js';

/**
 * Accessibility tests for PromptField pattern
 *
 * ARIA snapshot tests validate the accessibility tree structure.
 * aXe WCAG compliance and color contrast validation run on every story in
 * Vitest through addon-a11y (`yarn test`).
 */

test.describe('PromptField - ARIA Snapshots', () => {
  test('hide outer ring keeps names, keyboard focus, and actions when toggled', async ({
    page,
    browserName,
  }) => {
    const root = await gotoStory(
      page,
      'patterns-ai-toolkit-prompt-field--overview',
      'swc-prompt-field'
    );
    const field = root.locator('swc-prompt-field');
    const input = root.getByRole('textbox', { name: 'AI prompt' });
    const upload = root.getByRole('button', { name: 'Add attachment' });
    const send = root.getByRole('button', { name: 'Submit AI prompt' });
    await field.evaluate((element) => {
      for (const eventName of ['submit', 'stop', 'upload-click']) {
        element.addEventListener(`swc-prompt-field-${eventName}`, () => {
          const key = `data-${eventName}-count`;
          element.setAttribute(
            key,
            String(Number(element.getAttribute(key) ?? 0) + 1)
          );
        });
      }
    });
    for (const hideOuterRing of [true, false]) {
      await input.fill('Draft a launch plan.');
      await field.evaluate(async (element, hide) => {
        const prompt = element as PromptField;
        prompt.hideOuterRing = hide;
        await prompt.updateComplete;
      }, hideOuterRing);
      await expect(input).toBeFocused();
      await expect(input).toHaveAccessibleName('AI prompt');
      const nextControl = browserName === 'webkit' ? 'Alt+Tab' : 'Tab';
      await input.press(nextControl);
      await expect(upload).toBeFocused();
      await upload.press('Enter');
      await upload.press(nextControl);
      await expect(send).toBeFocused();
      await send.press('Enter');
      await field.evaluate(async (element) => {
        const prompt = element as PromptField;
        prompt.generating = true;
        prompt.hideOuterRing = !prompt.hideOuterRing;
        await prompt.updateComplete;
      });
      const stop = root.getByRole('button', { name: 'Stop generating' });
      await expect(stop).toBeFocused();
      await stop.press('Space');
      await field.evaluate(async (element) => {
        const prompt = element as PromptField;
        prompt.generating = false;
        await prompt.updateComplete;
      });
    }
    await expect(field).toHaveAttribute('data-submit-count', '2');
    await expect(field).toHaveAttribute('data-stop-count', '2');
    await expect(field).toHaveAttribute('data-upload-click-count', '2');
  });

  for (const media of [
    { contrast: 'more' as const },
    { forcedColors: 'active' as const },
  ]) {
    test(`hide outer ring retains boundary and focus with ${JSON.stringify(media)}`, async ({
      page,
    }) => {
      await page.emulateMedia(media);
      const root = await gotoStory(
        page,
        'patterns-ai-toolkit-prompt-field--overview',
        'swc-prompt-field'
      );
      const field = root.locator('swc-prompt-field');
      const outer = field.locator('.swc-PromptField-outer-border');
      const box = field.locator('.swc-PromptField-box');
      for (const hideOuterRing of [false, true]) {
        await field.evaluate(async (element, hide) => {
          const prompt = element as PromptField;
          prompt.hideOuterRing = hide;
          await prompt.updateComplete;
        }, hideOuterRing);
        await root.getByRole('textbox', { name: 'AI prompt' }).focus();
        await expect(outer).toHaveCSS('border-top-style', 'solid');
        await expect(outer).toHaveCSS('border-top-width', '2px');
        await expect(box).toHaveCSS('outline-style', 'solid');
        await expect(box).toHaveCSS('outline-width', '2px');
        await expect(root.getByRole('textbox')).toBeFocused();
      }
    });
  }

  test('should have correct accessibility tree for default (expanded) prompt field', async ({
    page,
  }) => {
    const root = await gotoStory(
      page,
      'patterns-ai-toolkit-prompt-field--overview',
      'swc-prompt-field'
    );
    await expect(root).toMatchAriaSnapshot(`
      - textbox "AI prompt"
      - button "Add attachment"
      - button "Submit AI prompt" [disabled]
    `);
  });

  test('should have correct accessibility tree while generating', async ({
    page,
  }) => {
    const root = await gotoStory(
      page,
      'patterns-ai-toolkit-prompt-field--states',
      'swc-prompt-field'
    );
    const generatingField = root.locator('swc-prompt-field[generating]');
    await expect(generatingField).toMatchAriaSnapshot(`
      - textbox "AI prompt"
      - button "Add attachment"
      - button "Stop generating"
    `);
  });

  test('should have correct accessibility tree for collapsed prompt field', async ({
    page,
  }) => {
    const root = await gotoStory(
      page,
      'patterns-ai-toolkit-prompt-field--layout',
      'swc-prompt-field'
    );
    const collapsedField = root.locator('swc-prompt-field').nth(1);
    await expect(collapsedField).toMatchAriaSnapshot(`
      - textbox "AI prompt"
      - button "Submit AI prompt" [disabled]
    `);
  });
});

test.describe('PromptField - Keyboard Navigation', () => {
  test('Tab enters the attachment strip on its first tile', async ({
    page,
  }) => {
    const root = await gotoStory(
      page,
      'patterns-ai-toolkit-prompt-field--attachment',
      'swc-prompt-field'
    );
    const attachments = root
      .locator('swc-prompt-field')
      .first()
      .locator('swc-upload-attachment');

    await expect(attachments.first()).toHaveAttribute('tabindex', '0');
    await expect(attachments.nth(1)).toHaveAttribute('tabindex', '-1');

    await root.evaluate((element) => {
      const precedingButton = document.createElement('button');
      precedingButton.type = 'button';
      precedingButton.textContent = 'Before attachments';
      element.prepend(precedingButton);
    });

    const precedingButton = root.getByRole('button', {
      name: 'Before attachments',
    });
    await page.keyboard.press('Tab');
    await expect(precedingButton).toBeFocused();

    await page.keyboard.press('Tab');
    await expect(attachments.first()).toBeFocused();
  });
});
