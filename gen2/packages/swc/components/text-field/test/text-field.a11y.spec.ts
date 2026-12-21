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

import type { Page } from '@playwright/test';
import { expect, gotoStory, test } from '@swc-test-helpers/playwright';

import type { TextField } from '@adobe/spectrum-wc/components/text-field.js';

/**
 * Accessibility tests for the gen2 Text Field component.
 *
 * ARIA snapshot tests validate the accessibility tree (the `textbox` role,
 * its accessible name, and its description) across every labelling source,
 * size, label position, necessity indicator, prefix, and state the stories
 * cover. aXe WCAG compliance and color-contrast checks run in
 * Vitest through addon-a11y.
 *
 * The native input is the field's tab stop. Keyboard-interaction tests
 * exercise delegated focus and first keyboard return from supporting text
 * with trusted browser input.
 */

async function openTextFieldForm(page: Page) {
  const root = await gotoStory(
    page,
    'components-text-field--overview',
    'swc-text-field'
  );
  const field = root.locator('swc-text-field');
  await field.evaluate(async (field: TextField) => {
    const form = document.createElement('form');
    field.before(form);
    form.append(field);
    field.name = 'username';
    await field.updateComplete;
  });
  return {
    field,
    input: field.locator('input'),
    form: root.locator('form'),
  };
}

test.describe('Text field - ARIA Snapshots', () => {
  for (const story of ['overview', 'playground']) {
    test(`shows the Name example in ${story}`, async ({ page }) => {
      const root = await gotoStory(
        page,
        `components-text-field--${story}`,
        'swc-text-field'
      );
      await expect(root).toMatchAriaSnapshot(`
        - textbox "Name"
      `);
      await expect(root.locator('input')).toHaveAttribute(
        'placeholder',
        'Enter your full name'
      );
    });
  }

  test('shows named anatomy variations side by side', async ({ page }) => {
    await page.setViewportSize({ width: 1000, height: 800 });
    const root = await gotoStory(
      page,
      'components-text-field--anatomy',
      'swc-text-field'
    );
    await expect(root).toMatchAriaSnapshot(`
      - textbox "Email address"
      - textbox "Email address"
    `);
    const fields = root.locator('swc-text-field');
    await expect(fields).toHaveCount(2);
    const [description, error] = await fields.evaluateAll((fields) =>
      fields.map((field) => {
        const { left, right, top } = field.getBoundingClientRect();
        return { left, right, top };
      })
    );
    expect(error.top).toBeCloseTo(description.top, 1);
    expect(error.left).toBeGreaterThanOrEqual(description.right);
  });

  test('stacks label-overflow examples vertically', async ({ page }) => {
    await page.setViewportSize({ width: 1000, height: 800 });
    const root = await gotoStory(
      page,
      'components-text-field--label-overflow',
      'swc-text-field'
    );
    const fields = root.locator('swc-text-field');
    await expect(fields).toHaveCount(3);
    const bounds = await fields.evaluateAll((fields) =>
      fields.map((field) => {
        const { left, top, bottom } = field.getBoundingClientRect();
        return { left, top, bottom };
      })
    );
    bounds.slice(1).forEach((field, index) => {
      expect(field.left).toBeCloseTo(bounds[0].left, 1);
      expect(field.top).toBeGreaterThanOrEqual(bounds[index].bottom);
    });
  });

  test('resolves each accessible name source in precedence order', async ({
    page,
  }) => {
    const root = await gotoStory(
      page,
      'components-text-field--labelling',
      'swc-text-field'
    );
    const fields = root.locator('swc-text-field');
    await expect(fields).toHaveCount(6);
    await expect(fields.nth(4)).toMatchAriaSnapshot(`
      - textbox "Email address"
    `);
    await expect(fields.nth(5)).toMatchAriaSnapshot(`
      - textbox "Email address"
    `);
    // Assert the mapping directly: Playwright's name matchers do not
    // consistently represent cross-shadow element-reference relationships.
    const labelledbyNames = await root
      .locator('swc-text-field[accessible-labelledby]')
      .evaluateAll((fields) =>
        fields.map((field) =>
          field.shadowRoot
            ?.querySelector('input')
            ?.ariaLabelledByElements?.map(
              (element) => element.textContent?.trim() ?? ''
            )
            .join(' ')
        )
      );
    expect(labelledbyNames).toEqual([
      'Billing Street address',
      'Billing City',
      'Shipping Street address',
      'Shipping City',
    ]);
    await expect(
      root.getByRole('table', { name: 'Delivery addresses' })
    ).toBeVisible();
    await expect(
      root.getByRole('rowheader', { name: 'Billing' })
    ).toBeVisible();
    await expect(
      root.getByRole('columnheader', { name: 'Street address' })
    ).toBeVisible();
    await expect(
      root.getByRole('rowheader', { name: 'Shipping' })
    ).toBeVisible();
    await expect(
      root.getByRole('columnheader', { name: 'City' })
    ).toBeVisible();
  });

  test('keeps the required icon inline across sizes and label positions', async ({
    page,
  }) => {
    const root = await gotoStory(
      page,
      'components-text-field--required',
      'swc-text-field'
    );
    const field = root.locator('swc-text-field');
    await page.evaluate(() => document.fonts.ready);
    for (const size of ['s', 'm', 'l', 'xl']) {
      for (const position of ['top', 'side']) {
        for (const text of [
          'Full name',
          'A longer field label that wraps across several lines in this example',
        ]) {
          await field.evaluate(
            (field, { size, position, text }) => {
              field.setAttribute('size', size);
              field.setAttribute('label-position', position);
              field.setAttribute('style', 'inline-size: 260px;');
              const label = field.querySelector('[slot="label"]');
              if (!label) {
                throw new Error('Field label not found');
              }
              label.textContent = text;
            },
            { size, position, text }
          );
          await expect
            .poll(
              () =>
                field.evaluate((field) => {
                  const label = field.querySelector('[slot="label"]');
                  const icon = field.shadowRoot?.querySelector(
                    '.swc-FormFieldLabel-requiredIndicator swc-ui-icon'
                  );
                  if (!label || !icon || !icon.parentElement) {
                    throw new Error('Field label or required icon not found');
                  }
                  const range = document.createRange();
                  range.selectNodeContents(label);
                  const lines = Array.from(range.getClientRects());
                  const lastLine = lines[lines.length - 1];
                  const bounds = icon.getBoundingClientRect();
                  if (label.textContent?.startsWith('A longer')) {
                    const labelBounds = field.shadowRoot
                      ?.querySelector('label')
                      ?.getBoundingClientRect();
                    if (!labelBounds) {
                      throw new Error('Rendered field label not found');
                    }
                    return (
                      lines.length > 1 &&
                      bounds.left >= labelBounds.left &&
                      bounds.right <= labelBounds.right &&
                      bounds.bottom <= labelBounds.bottom
                    );
                  }
                  return (
                    bounds.top < lastLine.bottom &&
                    bounds.bottom > lastLine.top &&
                    bounds.left - lastLine.right <=
                      parseFloat(
                        getComputedStyle(icon.parentElement).marginInlineStart
                      ) +
                        0.5
                  );
                }),
              { message: `${size}/${position}: ${text}` }
            )
            .toBe(true);
        }
      }
    }
  });

  test('names each textbox across sizes', async ({ page }) => {
    const root = await gotoStory(
      page,
      'components-text-field--sizes',
      'swc-text-field'
    );
    await expect(root).toMatchAriaSnapshot(`
      - textbox "Small"
      - textbox "Medium"
      - textbox "Large"
      - textbox "Extra-large"
    `);
  });

  test('names each textbox across label positions (identical semantics)', async ({
    page,
  }) => {
    const root = await gotoStory(
      page,
      'components-text-field--label-positions',
      'swc-text-field'
    );
    await expect(root).toMatchAriaSnapshot(`
      - textbox "Label on top"
      - textbox "Label on side"
    `);
  });

  test('includes textual necessity indicators in accessible names', async ({
    page,
  }) => {
    const root = await gotoStory(
      page,
      'components-text-field--necessity-indicator',
      'swc-text-field'
    );
    await expect(root).toMatchAriaSnapshot(`
      - textbox "Email address"
      - textbox "Email address (required)"
      - textbox "Email address (optional)"
    `);
    const fields = root.locator('swc-text-field');
    await expect(fields.nth(0).locator('input')).toHaveAttribute(
      'required',
      ''
    );
    await expect(fields.nth(1).locator('input')).toHaveAttribute(
      'required',
      ''
    );
    await expect(fields.nth(2).locator('input')).not.toHaveAttribute(
      'required'
    );
  });

  test('names each textbox with a leading prefix affix', async ({ page }) => {
    const root = await gotoStory(
      page,
      'components-text-field--prefix',
      'swc-text-field'
    );
    // Prefix content is non-interactive and not part of the accessible name.
    await expect(root).toMatchAriaSnapshot(`
      - textbox "URL"
      - textbox "Mention"
      - textbox "User Email"
    `);
  });

  for (const { story, snapshot } of [
    { story: 'default', snapshot: '- textbox "Full name"' },
    { story: 'required', snapshot: '- textbox "Full name"' },
    { story: 'read-only', snapshot: '- textbox "Username": sam.rivera' },
    {
      story: 'valid',
      snapshot: '- textbox "Email address": person@example.com',
    },
  ]) {
    test(`exposes the ${story} state as a standalone story`, async ({
      page,
    }) => {
      const root = await gotoStory(
        page,
        `components-text-field--${story}`,
        'swc-text-field'
      );
      const input = root.locator('input');
      await expect(input).toMatchAriaSnapshot(snapshot);
      if (story === 'required') {
        await expect(input).toHaveAttribute('required', '');
      } else if (story === 'read-only') {
        await expect(input).toHaveAttribute('readonly', '');
      }
    });
  }

  test('exposes invalid fields with error text or a description', async ({
    page,
  }) => {
    const root = await gotoStory(
      page,
      'components-text-field--invalid',
      'swc-text-field'
    );
    const fields = root.locator('swc-text-field');
    await expect(fields).toHaveCount(2);
    await expect(fields.nth(0).locator('input')).toMatchAriaSnapshot(`
      - textbox "Email address"
    `);
    await expect(fields.nth(1).locator('input')).toMatchAriaSnapshot(`
      - textbox "Username"
    `);
    for (const [index, slot, text] of [
      [0, 'error-text', 'Enter a valid email address.'],
      [1, 'description', 'Choose a username.'],
    ] as const) {
      const field = fields.nth(index);
      await expect(field.locator('input')).toHaveAttribute(
        'aria-invalid',
        'true'
      );
      await expect(field.locator(`[slot="${slot}"]`)).toBeVisible();
      await expect(field.locator(`[slot="${slot}"]`)).toHaveText(text);
      const describedSlots = await field
        .locator('input')
        .evaluate((input) =>
          input.ariaDescribedByElements?.map(
            (element) => element.querySelector('slot')?.name
          )
        );
      expect(describedSlots).toEqual([slot]);
    }
    const errorColor = await fields
      .nth(0)
      .locator('.swc-FormFieldErrorText')
      .evaluate((element) => getComputedStyle(element).color);
    await expect(fields.nth(1).locator('.swc-FormFieldDescription')).toHaveCSS(
      'color',
      errorColor
    );
  });

  for (const forcedColors of ['none', 'active'] as const) {
    test(`preserves disabled message styling with forced colors ${forcedColors}`, async ({
      page,
    }) => {
      await page.emulateMedia({ forcedColors });
      const root = await gotoStory(
        page,
        'components-text-field--invalid',
        'swc-text-field'
      );
      const fields = root.locator('swc-text-field');
      await expect(fields).toHaveCount(2);
      await fields.evaluateAll((fields) => {
        const fieldset = document.createElement('fieldset');
        fields[0].before(fieldset);
        fieldset.append(...fields);
        fieldset.disabled = true;
      });
      for (let index = 0; index < 2; index++) {
        const field = fields.nth(index);
        await expect(field.locator('input')).toBeDisabled();
        const message = field.locator(
          '.swc-FormFieldErrorText, .swc-FormFieldDescription'
        );
        const labelColor = await field
          .locator('.swc-FormFieldLabel')
          .evaluate((label) => getComputedStyle(label).color);
        await expect(message).toBeVisible();
        await expect(message).toHaveCSS('color', labelColor);
      }
      await expect(root.locator('[slot="error-text"]')).toBeVisible();
      await expect(root.locator('[slot="error-text"]')).toHaveText(
        'Enter a valid email address.'
      );
      await expect(root.locator('[slot="description"]').last()).toBeVisible();
      await expect(root.locator('.swc-TextField-invalidIcon')).toHaveCount(0);
    });
  }

  test('shows one disabled field with an existing value', async ({ page }) => {
    const root = await gotoStory(
      page,
      'components-text-field--disabled',
      'swc-text-field'
    );
    const fields = root.locator('swc-text-field');
    await expect(fields).toHaveCount(1);
    await expect(fields.nth(0).locator('input')).toMatchAriaSnapshot(`
      - textbox "Email address" [disabled]: person@example.com
    `);
  });

  test('associates description text via aria-describedby', async ({ page }) => {
    const root = await gotoStory(
      page,
      'components-text-field--accessibility',
      'swc-text-field'
    );
    await expect(root).toMatchAriaSnapshot(`
      - text: Slotted
      - code: description
      - textbox "Comments"
      - text: Optional; visible to your team only.
      - code: accessible-describedby
      - text: ": described by another element"
      - paragraph: Describe the issue in as much detail as possible.
      - textbox "Issue details"
    `);
    const describedByIds = await root
      .locator('swc-text-field')
      .nth(1)
      .locator('input')
      .evaluate((input) =>
        (input as HTMLInputElement).ariaDescribedByElements?.map(
          (element) => element.id
        )
      );
    expect(describedByIds).toEqual(['accessibility-external-description']);
  });
});

test.describe('Text field - Events', () => {
  test('exposes input, change, and invalid with their documented behavior', async ({
    page,
  }) => {
    const root = await gotoStory(
      page,
      'components-text-field--overview',
      'swc-text-field'
    );
    const field = root.locator('swc-text-field');
    const input = field.locator('input');
    await field.evaluate((field: TextField) => {
      const events: {
        type: string;
        targetIsHost: boolean;
        bubbles: boolean;
        composed: boolean;
        cancelable: boolean;
        value: string;
      }[] = [];
      field.dataset.events = JSON.stringify(events);
      for (const type of ['input', 'change', 'invalid']) {
        field.addEventListener(type, (event) => {
          events.push({
            type: event.type,
            targetIsHost: event.target === field,
            bubbles: event.bubbles,
            composed: event.composed,
            cancelable: event.cancelable,
            value: field.value,
          });
          field.dataset.events = JSON.stringify(events);
        });
      }
    });

    const expected = [
      {
        type: 'input',
        targetIsHost: true,
        bubbles: true,
        composed: true,
        cancelable: false,
        value: 'Sam',
      },
      {
        type: 'change',
        targetIsHost: true,
        bubbles: true,
        composed: true,
        cancelable: false,
        value: 'Sam',
      },
      {
        type: 'invalid',
        targetIsHost: true,
        bubbles: false,
        composed: false,
        cancelable: true,
        value: '',
      },
    ];
    await input.fill('Sam');
    await expect(field).toHaveAttribute(
      'data-events',
      JSON.stringify(expected.slice(0, 1))
    );
    await input.blur();
    await expect(field).toHaveAttribute(
      'data-events',
      JSON.stringify(expected.slice(0, 2))
    );
    await field.evaluate(async (field: TextField) => {
      field.value = '';
      field.required = true;
      await field.updateComplete;
    });
    await expect(field).toHaveAttribute(
      'data-events',
      JSON.stringify(expected.slice(0, 2))
    );
    expect(
      await field.evaluate((field: TextField) => field.checkValidity())
    ).toBe(false);
    await expect(field).toHaveAttribute(
      'data-events',
      JSON.stringify(expected)
    );
  });
});

test.describe('Text field - Border color customization', () => {
  for (const status of [undefined, 'invalid', 'readonly'] as const) {
    test(`supports independent border colors when ${status ?? 'default'}`, async ({
      page,
    }) => {
      const root = await gotoStory(
        page,
        'components-text-field--overview',
        'swc-text-field'
      );
      const field = root.locator('swc-text-field');
      const input = field.locator('input');
      const control = field.locator('.swc-TextField-control');
      await field.evaluate(async (field: TextField, status) => {
        field.fieldStatus = status;
        field.style.setProperty(
          '--swc-text-field-border-color-default',
          'rgb(1, 2, 3)'
        );
        field.style.setProperty(
          '--swc-text-field-border-color-hover',
          'rgb(4, 5, 6)'
        );
        field.style.setProperty(
          '--swc-text-field-border-color-focus',
          'rgb(7, 8, 9)'
        );
        field.style.setProperty(
          '--swc-text-field-border-color-focus-hover',
          'rgb(10, 11, 12)'
        );
        await field.updateComplete;
      }, status);
      await control.evaluate((control: HTMLElement) => {
        control.style.transition = 'none';
      });

      for (const { focus, hover, color } of [
        { focus: false, hover: false, color: 'rgb(1, 2, 3)' },
        { focus: false, hover: true, color: 'rgb(4, 5, 6)' },
        { focus: true, hover: false, color: 'rgb(7, 8, 9)' },
        { focus: true, hover: true, color: 'rgb(10, 11, 12)' },
      ]) {
        if (focus) {
          await input.focus();
        } else {
          await input.evaluate((input: HTMLInputElement) => input.blur());
        }
        if (hover) {
          await control.hover();
        } else {
          await page.mouse.move(1000, 700);
        }
        await expect(control).toHaveCSS('border-top-color', color);
      }
    });
  }

  test('disabled border color wins over hover after invalid', async ({
    page,
  }) => {
    const root = await gotoStory(
      page,
      'components-text-field--overview',
      'swc-text-field'
    );
    const field = root.locator('swc-text-field');
    const control = field.locator('.swc-TextField-control');
    await field.evaluate(async (field: TextField) => {
      field.fieldStatus = 'disabled';
      await field.updateComplete;
    });
    await control.evaluate((control: HTMLElement) => {
      control.style.transition = 'none';
    });
    const disabledColor = await control.evaluate(
      (control) => getComputedStyle(control).borderTopColor
    );
    await field.evaluate(async (field: TextField) => {
      field.fieldStatus = 'invalid';
      await field.updateComplete;
      field.fieldStatus = 'disabled';
      await field.updateComplete;
    });
    await control.hover();
    await expect(control).toHaveCSS('border-top-color', disabledColor);
  });
});

test.describe('Text field - Keyboard interactions', () => {
  for (const { slot, index } of [
    { slot: 'description', index: 0 },
    { slot: 'error-text', index: 1 },
  ]) {
    for (const focused of [false, true]) {
      test(`restores keyboard focus after clicking ${slot} with input ${focused ? 'focused' : 'unfocused'}`, async ({
        page,
      }) => {
        const root = await gotoStory(
          page,
          'components-text-field--anatomy',
          'swc-text-field'
        );
        const field = root.locator('swc-text-field').nth(index);
        const input = field.locator('input');
        const control = field.locator('.swc-TextField-control');
        await field.evaluate((field) => {
          const before = document.createElement('button');
          before.textContent = 'Before field';
          const after = document.createElement('button');
          after.textContent = 'After field';
          field.before(before);
          field.after(after);
        });
        await expect(input).not.toBeFocused();
        if (focused) {
          await root.getByRole('button', { name: 'Before field' }).click();
          await page.keyboard.press('Tab');
          await expect(input).toBeFocused();
          await expect(control).toHaveCSS('outline-style', 'solid');
        }
        await field.locator(`[slot="${slot}"]`).click();
        await expect(input).not.toBeFocused();
        await expect(control).toHaveCSS('outline-style', 'none');

        await page.keyboard.press('Shift+Tab');
        await expect(input).toBeFocused();
        await expect(control).toHaveCSS('outline-style', 'solid');
        await expect
          .poll(() =>
            control.evaluate((control) =>
              parseFloat(getComputedStyle(control).outlineWidth)
            )
          )
          .toBeGreaterThan(0);

        await page.keyboard.press('Tab');
        await expect(
          root.getByRole('button', { name: 'After field' })
        ).toBeFocused();
        await expect(control).toHaveCSS('outline-style', 'none');
        await page.keyboard.press('Shift+Tab');
        await expect(input).toBeFocused();
        await expect(control).toHaveCSS('outline-style', 'solid');
      });
    }

    for (const forcedColors of ['none', 'active'] as const) {
      test(`${slot} keeps wrapper focus without an outline and preserves link indicators with forced colors ${forcedColors}`, async ({
        page,
      }) => {
        await page.emulateMedia({ forcedColors });
        const root = await gotoStory(
          page,
          'components-text-field--anatomy',
          'swc-text-field'
        );
        const field = root.locator('swc-text-field').nth(index);
        const input = field.locator('input');
        const control = field.locator('.swc-TextField-control');
        const message = field.locator(
          slot === 'description'
            ? '.swc-FormFieldDescription'
            : '.swc-FormFieldErrorText'
        );
        const content = field.locator(`[slot="${slot}"]`);
        await content.evaluate((content) => {
          const link = document.createElement('a');
          link.href = '#supporting-help';
          link.tabIndex = 0;
          link.textContent = 'Supporting link';
          content.append(' ', link);
        });

        await content.click({ position: { x: 3, y: 3 } });
        await expect(message).toBeFocused();
        await expect(message).toHaveCSS('outline-style', 'none');
        await expect(input).not.toBeFocused();
        await page.keyboard.press('Shift');
        await expect(message).toHaveCSS('outline-style', 'none');
        await expect(control).toHaveCSS('outline-style', 'none');
        await expect(input).not.toBeFocused();

        const link = content.getByRole('link', { name: 'Supporting link' });
        await page.keyboard.press('Tab');
        await expect(link).toBeFocused();
        await expect(link).not.toHaveCSS('outline-style', 'none');
        await expect(control).toHaveCSS('outline-style', 'none');
        await page.keyboard.press('Shift+Tab');
        await expect(input).toBeFocused();
        await expect(control).toHaveCSS('outline-style', 'solid');
      });
    }
  }

  test('messages do not add keyboard tab stops', async ({ page }) => {
    const root = await gotoStory(
      page,
      'components-text-field--anatomy',
      'swc-text-field'
    );
    const inputs = root.locator('swc-text-field input');
    await root.evaluate((root) => {
      const after = document.createElement('input');
      after.setAttribute('aria-label', 'After fields');
      root.append(after);
    });
    await inputs.nth(0).focus();
    await page.keyboard.press('Tab');
    await expect(inputs.nth(1)).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(
      root.getByRole('textbox', { name: 'After fields' })
    ).toBeFocused();
  });

  test('input, label, control padding, and prefix clicks preserve pointer-focus styling', async ({
    page,
  }) => {
    const root = await gotoStory(
      page,
      'components-text-field--prefix',
      'swc-text-field'
    );
    const field = root.locator('swc-text-field').first();
    const input = field.locator('input');
    const control = field.locator('.swc-TextField-control');
    await field.evaluate((field) => {
      const before = document.createElement('button');
      before.textContent = 'Before field';
      field.before(before);
    });
    for (const focused of [false, true]) {
      for (const target of [
        input,
        field.locator('[slot="label"]'),
        control,
        field.locator('[slot="prefix"]'),
      ]) {
        await root.getByRole('button', { name: 'Before field' }).click();
        await expect(input).not.toBeFocused();
        if (focused) {
          await page.keyboard.press('Tab');
          await expect(input).toBeFocused();
          await expect(control).toHaveCSS('outline-style', 'solid');
        }
        const bounds = await target.boundingBox();
        if (!bounds) {
          throw new Error('Pointer-focus test requires a visible click target');
        }
        await page.mouse.click(
          bounds.x + (target === control ? 1 : bounds.width / 2),
          bounds.y + bounds.height / 2
        );
        await expect(input).toBeFocused();
        await expect(control).toHaveCSS('outline-style', 'none');
      }
    }
  });

  for (const { interaction, keys } of [
    {
      interaction: 'text editing',
      keys: ['a', 'ArrowLeft', 'Backspace', 'ControlOrMeta+A'],
    },
    {
      interaction: 'modifier keys',
      keys: ['Shift', 'Control', 'Alt', 'Meta'],
    },
  ]) {
    test(`pointer focus keeps the ring hidden during ${interaction}`, async ({
      page,
    }) => {
      const root = await gotoStory(
        page,
        'components-text-field--overview',
        'swc-text-field'
      );
      const field = root.locator('swc-text-field');
      const input = field.locator('input');
      const control = field.locator('.swc-TextField-control');

      await input.click();
      await expect(input).toBeFocused();
      await expect(control).toHaveCSS('outline-style', 'none');
      for (const key of keys) {
        await page.keyboard.press(key);
        await expect(input).toBeFocused();
        await expect(control).toHaveCSS('outline-style', 'none');
      }

      await page.keyboard.press('Escape');
      await expect(input).toBeFocused();
      await expect(control).toHaveCSS('outline-style', 'solid');
    });
  }

  test('native external label activation focuses the internal input', async ({
    page,
  }) => {
    const root = await gotoStory(
      page,
      'components-text-field--overview',
      'swc-text-field'
    );
    const field = root.locator('swc-text-field');
    await field.evaluate((field) => {
      field.id = 'external-label-field';
      const label = document.createElement('label');
      label.htmlFor = field.id;
      label.textContent = 'External label';
      field.before(label);
    });

    await expect(field.locator('input')).not.toBeFocused();
    await root.getByText('External label', { exact: true }).click();
    await expect(field.locator('input')).toBeFocused();
  });

  for (const wrapping of [false, true]) {
    test(`external ${wrapping ? 'wrapping' : 'explicit'} label preserves pointer styling and message wrapper focus`, async ({
      page,
    }) => {
      const root = await gotoStory(
        page,
        'components-text-field--anatomy',
        'swc-text-field'
      );
      const field = root.locator('swc-text-field').first();
      const input = field.locator('input');
      const control = field.locator('.swc-TextField-control');
      await field.evaluate((field, wrapping) => {
        field.id = 'external-label-field';
        const label = document.createElement('label');
        label.id = 'external-activation-label';
        label.textContent = 'External activation label';
        field.before(label);
        if (wrapping) {
          label.append(field);
        } else {
          label.htmlFor = field.id;
        }
      }, wrapping);

      await root.locator('#external-activation-label').click({
        position: { x: 5, y: 5 },
      });
      await expect(input).toBeFocused();
      await expect(control).toHaveCSS('outline-style', 'none');
      await field.locator('[slot="description"]').click();
      await expect(input).not.toBeFocused();
      await expect(field.locator('.swc-FormFieldDescription')).toBeFocused();
      await expect(control).toHaveCSS('outline-style', 'none');
    });
  }

  for (const scope of ['dialog', 'popover'] as const) {
    test(`native ${scope} autofocus preserves an application's immediate focus choice`, async ({
      page,
    }) => {
      const root = await gotoStory(
        page,
        'components-text-field--overview',
        'swc-text-field'
      );
      const field = root.locator('swc-text-field');
      await field.evaluate(async (field, scope) => {
        const owner = document.createElement(
          scope === 'dialog' ? 'dialog' : 'div'
        );
        if (scope === 'popover') {
          owner.popover = 'auto';
        }
        const other = document.createElement('button');
        other.textContent = 'Chosen focus';
        field.before(owner);
        field.remove();
        field.autofocus = true;
        owner.append(field, other);
        const opened = new Promise<void>((resolve) => {
          owner.addEventListener('toggle', () => resolve(), { once: true });
        });
        if (owner instanceof HTMLDialogElement) {
          owner.showModal();
        } else {
          owner.showPopover();
        }
        other.focus();
        await opened;
        await new Promise<void>((resolve) =>
          requestAnimationFrame(() => resolve())
        );
      }, scope);
      await expect(
        root.getByRole('button', { name: 'Chosen focus' })
      ).toBeFocused();
    });
  }

  test('public focus forwards scroll options and blur releases the input', async ({
    page,
  }) => {
    const root = await gotoStory(
      page,
      'components-text-field--overview',
      'swc-text-field'
    );
    const field = root.locator('swc-text-field');
    const input = field.locator('input');
    const control = field.locator('.swc-TextField-control');
    await field.evaluate((field) => {
      const scroller = document.createElement('div');
      scroller.setAttribute('role', 'region');
      scroller.setAttribute('aria-label', 'Scrollable field');
      scroller.style.cssText =
        'block-size: 100px; inline-size: 280px; overflow: auto;';
      const spacer = document.createElement('div');
      spacer.style.blockSize = '400px';
      field.before(scroller);
      scroller.append(spacer, field);
      const before = document.createElement('button');
      before.textContent = 'Before focus target';
      scroller.before(before);
    });
    const scroller = root.getByRole('region', { name: 'Scrollable field' });
    const scrollTop = () => scroller.evaluate((scroller) => scroller.scrollTop);

    await root.getByRole('button', { name: 'Before focus target' }).click();
    await expect.poll(scrollTop).toBe(0);
    await field.evaluate((field) => field.focus({ preventScroll: true }));
    await expect(input).toBeFocused();
    await expect(control).toHaveCSS('outline-style', 'solid');
    await expect.poll(scrollTop).toBe(0);

    await field.evaluate((field) => field.blur());
    await expect(input).not.toBeFocused();
    await expect(control).toHaveCSS('outline-style', 'none');

    await field.evaluate((field) => field.focus());
    await expect(input).toBeFocused();
    await expect.poll(scrollTop).toBeGreaterThan(0);

    await input.click();
    await expect(control).toHaveCSS('outline-style', 'none');
    await field.evaluate((field) => field.focus());
    await expect(control).toHaveCSS('outline-style', 'solid');
  });

  test('host autofocus reaches the internal input', async ({ page }) => {
    const root = await gotoStory(
      page,
      'components-text-field--overview',
      'swc-text-field'
    );
    const field = root.locator('swc-text-field');
    await field.evaluate((field) => {
      const parent = field.parentElement;
      if (!parent) {
        throw new Error('Autofocus test requires a connected field');
      }
      field.remove();
      field.autofocus = true;
      parent.append(field);
    });

    await expect(field.locator('input')).toBeFocused();
  });

  for (const target of ['field', 'form'] as const) {
    test(`${target} reportValidity focuses the invalid input anchor`, async ({
      page,
    }) => {
      const { field, input, form } = await openTextFieldForm(page);
      await field.evaluate(async (field: TextField) => {
        field.required = true;
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = 'Before validation target';
        field.before(button);
        await field.updateComplete;
      });

      await page
        .getByRole('button', { name: 'Before validation target' })
        .click();
      await expect(input).not.toBeFocused();
      const valid =
        target === 'field'
          ? await field.evaluate((field: TextField) => field.reportValidity())
          : await form.evaluate((form: HTMLFormElement) =>
              form.reportValidity()
            );
      expect(valid).toBe(false);
      await expect(input).toBeFocused();
      await expect(field.locator('.swc-TextField-control')).toHaveCSS(
        'outline-style',
        'solid'
      );
    });
  }

  test('readonly input remains keyboard reachable and selectable without editing', async ({
    page,
  }) => {
    const root = await gotoStory(
      page,
      'components-text-field--read-only',
      'swc-text-field'
    );
    const input = root.locator('swc-text-field input');
    const value = await input.inputValue();
    await root.evaluate((root) => {
      const before = document.createElement('button');
      before.textContent = 'Before readonly field';
      const after = document.createElement('button');
      after.textContent = 'After readonly field';
      root.prepend(before);
      root.append(after);
    });

    await root.getByRole('button', { name: 'Before readonly field' }).click();
    await page.keyboard.press('Tab');
    await expect(input).toBeFocused();
    await page.keyboard.press('ControlOrMeta+A');
    await expect
      .poll(() =>
        input.evaluate((input: HTMLInputElement) => [
          input.selectionStart,
          input.selectionEnd,
        ])
      )
      .toEqual([0, value.length]);
    await page.keyboard.type('replacement');
    await expect(input).toHaveValue(value);
    await page.keyboard.press('Tab');
    await expect(
      root.getByRole('button', { name: 'After readonly field' })
    ).toBeFocused();
  });

  test('pointer clicks place the caret and dragging selects input text', async ({
    page,
  }) => {
    const root = await gotoStory(
      page,
      'components-text-field--overview',
      'swc-text-field'
    );
    const input = root.locator('swc-text-field input');
    const value = 'Select this text';
    await input.fill(value);
    const bounds = await input.boundingBox();
    if (!bounds) {
      throw new Error('Selection test requires a visible input');
    }
    const start = bounds.x + 1;
    const end = bounds.x + bounds.width - 1;
    const middle = bounds.y + bounds.height / 2;
    const selection = () =>
      input.evaluate((input: HTMLInputElement) => [
        input.selectionStart,
        input.selectionEnd,
      ]);

    await page.mouse.click(start, middle);
    await expect.poll(selection).toEqual([0, 0]);
    await page.mouse.click(end, middle);
    await expect.poll(selection).toEqual([value.length, value.length]);
    await page.mouse.move(start, middle);
    await page.mouse.down();
    await page.mouse.move(end, middle, { steps: 5 });
    await page.mouse.up();
    await expect.poll(selection).toEqual([0, value.length]);
  });

  test('description text remains selectable and links remain usable', async ({
    page,
  }) => {
    const root = await gotoStory(
      page,
      'components-text-field--anatomy',
      'swc-text-field'
    );
    const field = root.locator('swc-text-field').first();
    const description = field.locator('[slot="description"]');
    const box = await description.boundingBox();
    if (!box) {
      throw new Error('Description must have a layout box for selection');
    }
    await page.mouse.move(box.x + 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width - 1, box.y + box.height / 2, {
      steps: 10,
    });
    await page.mouse.up();
    await expect
      .poll(() => page.evaluate(() => window.getSelection()?.toString().trim()))
      .toContain('Used');
    await description.evaluate((description) => {
      const link = document.createElement('a');
      link.href = '#field-help';
      link.textContent = 'More help';
      description.append(link);
    });
    const link = description.getByRole('link', { name: 'More help' });
    await link.click();
    await expect(page).toHaveURL(/#field-help$/);
    await expect(field.locator('input')).not.toBeFocused();
    // Avoid a selection crossing the slot boundary at the first word in Firefox.
    const wordPosition = await description.evaluate((description) => {
      const text = description.firstChild;
      if (!text?.textContent?.includes('order')) {
        throw new Error('Description must contain the word "order"');
      }
      const start = text.textContent.indexOf('order');
      const range = document.createRange();
      range.setStart(text, start);
      range.setEnd(text, start + 'order'.length);
      const { x, y, width, height } = range.getBoundingClientRect();
      return { x: x + width / 2, y: y + height / 2 };
    });
    await page.mouse.dblclick(wordPosition.x, wordPosition.y);
    await expect
      .poll(() => page.evaluate(() => window.getSelection()?.toString().trim()))
      .toBe('order');
  });

  test('trusted Enter submits once with and without a button', async ({
    page,
  }) => {
    const { field, input, form } = await openTextFieldForm(page);
    await field.evaluate(async (field: TextField) => {
      const form = field.form;
      if (!form) {
        throw new Error('Keyboard submission test requires a form');
      }
      field.value = 'River';
      field.required = true;
      const submit = document.createElement('button');
      submit.type = 'submit';
      submit.id = 'keyboard-submit';
      submit.textContent = 'Save';
      form.append(submit);
      const submitters: (string | null)[] = [];
      form.dataset.submitters = JSON.stringify(submitters);
      form.addEventListener('submit', (event) => {
        event.preventDefault();
        submitters.push(event.submitter?.id ?? null);
        form.dataset.submitters = JSON.stringify(submitters);
      });
      field.addEventListener('keydown', (event) => {
        if (event.key === 'Enter') {
          field.dataset.trustedEnter = String(event.isTrusted);
        }
      });
      await field.updateComplete;
    });
    await input.focus();

    await test.step('Enter activates the native submit button once', async () => {
      await page.keyboard.press('Enter');
      await expect(field).toHaveAttribute('data-trusted-enter', 'true');
      await expect(form).toHaveAttribute(
        'data-submitters',
        JSON.stringify(['keyboard-submit'])
      );
    });

    await test.step('one field submits without a button', async () => {
      await form.locator('button').evaluate((button) => button.remove());
      await page.keyboard.press('Enter');
      await expect(form).toHaveAttribute(
        'data-submitters',
        JSON.stringify(['keyboard-submit', null])
      );
    });
  });

  test('synchronizes form state before trusted input listeners run', async ({
    page,
  }) => {
    const { field, input } = await openTextFieldForm(page);
    await field.evaluate(async (field: TextField) => {
      const form = field.form;
      if (!form) {
        throw new Error('Trusted input event test requires a form');
      }
      field.required = true;
      await field.updateComplete;
      const states: {
        listener: string;
        trusted: boolean;
        value: string;
        formValue: FormDataEntryValue | null;
        valid: boolean;
        formValid: boolean;
      }[] = [];
      for (const [listener, target] of [
        ['field', field],
        ['form', form],
      ] as const) {
        target.addEventListener('input', (event) => {
          states.push({
            listener,
            trusted: event.isTrusted,
            value: field.value,
            formValue: new FormData(form).get('username'),
            valid: field.checkValidity(),
            formValid: form.checkValidity(),
          });
          field.dataset.inputStates = JSON.stringify(states);
        });
      }
    });
    await input.focus();
    await page.keyboard.type('ab');
    await page.keyboard.press('Backspace');
    await page.keyboard.press('Backspace');
    const expected = ['a', 'ab', 'a', ''].flatMap((value) =>
      ['field', 'form'].map((listener) => ({
        listener,
        trusted: true,
        value,
        formValue: value,
        valid: value !== '',
        formValid: value !== '',
      }))
    );
    await expect(field).toHaveAttribute(
      'data-input-states',
      JSON.stringify(expected)
    );
  });

  test('preserves native minimum-length validation with trusted input', async ({
    page,
  }) => {
    const { field, input, form } = await openTextFieldForm(page);
    await field.evaluate(async (field: TextField) => {
      field.minlength = 5;
      await field.updateComplete;
    });
    await form.evaluate((form) => {
      form.dataset.submissions = '0';
      form.addEventListener('submit', (event) => {
        event.preventDefault();
        form.dataset.submissions = String(Number(form.dataset.submissions) + 1);
      });
    });
    await input.evaluate((input) => {
      input.addEventListener('input', (event) => {
        input.dataset.trustedInput = String(event.isTrusted);
      });
    });
    const readValidity = () =>
      field.evaluate((field: TextField) => {
        const input = field.roleElement;
        const form = field.form;
        if (!input || !form) {
          throw new Error('Minimum-length test requires a form and input');
        }
        return {
          value: field.value,
          inputValue: input.value,
          nativeTooShort: input.validity.tooShort,
          tooShort: field.validity.tooShort,
          messageMatchesNative:
            field.validationMessage === input.validationMessage,
          validationMessage: field.validationMessage,
          valid: field.checkValidity(),
          formValid: form.checkValidity(),
          formValue: new FormData(form).get('username'),
          submissions: Number(form.dataset.submissions),
          trustedInput: input.dataset.trustedInput,
        };
      });

    await input.focus();
    await test.step('trusted typing below minlength blocks submission', async () => {
      await page.keyboard.type('abc');
      await expect.poll(readValidity).toMatchObject({
        value: 'abc',
        nativeTooShort: true,
        tooShort: true,
        messageMatchesNative: true,
        valid: false,
        formValid: false,
        trustedInput: 'true',
      });
      await form.evaluate((form: HTMLFormElement) => form.requestSubmit());
      expect((await readValidity()).submissions).toBe(0);
    });

    await test.step('unrelated renders preserve user-edit validity', async () => {
      await field.evaluate(async (field: TextField) => {
        field.placeholder = 'Enter a username';
        await field.updateComplete;
      });
      expect(await readValidity()).toMatchObject({
        nativeTooShort: true,
        tooShort: true,
      });
    });

    await test.step('exactly minlength characters permit submission', async () => {
      await page.keyboard.type('de');
      await expect.poll(readValidity).toMatchObject({
        value: 'abcde',
        nativeTooShort: false,
        tooShort: false,
        validationMessage: '',
        valid: true,
        formValid: true,
        formValue: 'abcde',
      });
      await form.evaluate((form: HTMLFormElement) => form.requestSubmit());
      expect((await readValidity()).submissions).toBe(1);
    });

    await test.step('deleting below minlength blocks submission again', async () => {
      await page.keyboard.press('Backspace');
      await page.keyboard.press('Backspace');
      await expect.poll(readValidity).toMatchObject({
        value: 'abc',
        nativeTooShort: true,
        tooShort: true,
      });
      await form.evaluate((form: HTMLFormElement) => form.requestSubmit());
      expect((await readValidity()).submissions).toBe(1);
    });

    await test.step('an empty optional field remains valid', async () => {
      await input.evaluate((input: HTMLInputElement) => input.select());
      await page.keyboard.press('Backspace');
      await expect.poll(readValidity).toMatchObject({
        value: '',
        tooShort: false,
        formValid: true,
      });
    });

    await test.step('programmatic values retain native validation semantics', async () => {
      await field.evaluate(async (field: TextField) => {
        field.value = 'abc';
        await field.updateComplete;
      });
      expect(await readValidity()).toMatchObject({
        inputValue: 'abc',
        nativeTooShort: false,
        tooShort: false,
        formValid: true,
        formValue: 'abc',
      });
    });
  });

  test('preserves native maximum-length limits with trusted input', async ({
    page,
  }) => {
    const { field, input } = await openTextFieldForm(page);
    await field.evaluate(async (field: TextField) => {
      field.maxlength = 5;
      await field.updateComplete;
    });
    await input.evaluate((input) => {
      input.addEventListener('input', (event) => {
        input.dataset.trustedInput = String(event.isTrusted);
      });
    });
    const readValues = () =>
      field.evaluate((field: TextField) => {
        const input = field.roleElement;
        const form = field.form;
        if (!input || !form) {
          throw new Error('Maximum-length test requires a form and input');
        }
        return {
          value: field.value,
          inputValue: input.value,
          formValue: new FormData(form).get('username'),
          trustedInput: input.dataset.trustedInput,
        };
      });

    await input.focus();
    await test.step('typing stops at the authored maximum length', async () => {
      await page.keyboard.type('abcdef');
      await expect.poll(readValues).toEqual({
        value: 'abcde',
        inputValue: 'abcde',
        formValue: 'abcde',
        trustedInput: 'true',
      });
    });

    await test.step('changing the maximum length updates the limit', async () => {
      await field.evaluate(async (field: TextField) => {
        field.maxlength = 7;
        await field.updateComplete;
      });
      await page.keyboard.type('fghi');
      await expect.poll(readValues).toEqual({
        value: 'abcdefg',
        inputValue: 'abcdefg',
        formValue: 'abcdefg',
        trustedInput: 'true',
      });
    });

    await test.step('clearing the maximum length permits more typing', async () => {
      await field.evaluate(async (field: TextField) => {
        field.maxlength = undefined;
        await field.updateComplete;
      });
      await expect(input).not.toHaveAttribute('maxlength');
      await page.keyboard.type('hi');
      await expect.poll(readValues).toEqual({
        value: 'abcdefghi',
        inputValue: 'abcdefghi',
        formValue: 'abcdefghi',
        trustedInput: 'true',
      });
    });
  });

  test('fits the address matrix at 390px without horizontal scrolling', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const root = await gotoStory(
      page,
      'components-text-field--labelling',
      'swc-text-field'
    );
    const dimensions = await root
      .getByRole('region', { name: 'Scrollable delivery address table' })
      .evaluate((element) => ({
        available: element.clientWidth,
        content: element.scrollWidth,
        page: element.ownerDocument.documentElement.scrollWidth,
        viewport: element.ownerDocument.documentElement.clientWidth,
      }));
    expect(dimensions.content).toBeLessThanOrEqual(dimensions.available);
    expect(dimensions.page).toBeLessThanOrEqual(dimensions.viewport);
  });

  test('keeps the address matrix keyboard-scrollable on narrow screens', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 844 });
    const root = await gotoStory(
      page,
      'components-text-field--labelling',
      'swc-text-field'
    );
    const region = root.getByRole('region', {
      name: 'Scrollable delivery address table',
    });
    const dimensions = await region.evaluate((element) => ({
      available: element.clientWidth,
      content: element.scrollWidth,
      page: element.ownerDocument.documentElement.scrollWidth,
      viewport: element.ownerDocument.documentElement.clientWidth,
    }));
    expect(dimensions.content).toBeGreaterThan(dimensions.available);
    expect(dimensions.page).toBeLessThanOrEqual(dimensions.viewport);
    await expect(region).toHaveAttribute('tabindex', '0');
    await region.focus();
    await expect(region).toBeFocused();
    await page.keyboard.down('ArrowRight');
    try {
      await expect
        .poll(() => region.evaluate((element) => element.scrollLeft))
        .toBeGreaterThan(0);
    } finally {
      await page.keyboard.up('ArrowRight');
    }
  });

  test('tab focus lands on the internal input', async ({ page }) => {
    await gotoStory(page, 'components-text-field--overview', 'swc-text-field');

    await page.keyboard.press('Tab');

    // The host reports as active; shadow-active is the delegated `<input>`.
    const focus = await page.evaluate(() => {
      const host = document.querySelector('swc-text-field');
      const shadowActive = host?.shadowRoot?.activeElement;
      return {
        activeTag: document.activeElement?.tagName.toLowerCase() ?? '',
        shadowActiveTag: shadowActive?.tagName.toLowerCase() ?? '',
      };
    });
    expect(focus.activeTag).toBe('swc-text-field');
    expect(focus.shadowActiveTag).toBe('input');
  });

  test('typing into the focused field updates the host value', async ({
    page,
  }) => {
    await gotoStory(page, 'components-text-field--overview', 'swc-text-field');

    // Trusted keyboard input exercises the platform's own input dispatch,
    // catching regressions in the `@input` bridge that play functions
    // (synthetic events) can miss.
    await page.keyboard.press('Tab');
    await page.keyboard.type('hello');

    const value = await page.evaluate(() => {
      const host = document.querySelector('swc-text-field') as HTMLElement & {
        value: string;
      };
      return host.value;
    });
    expect(value).toBe('hello');
  });

  test('a disabled field rejects public focus and is not reachable via Tab', async ({
    page,
  }) => {
    const root = await gotoStory(
      page,
      'components-text-field--overview',
      'swc-text-field'
    );
    await root.evaluate((root) => {
      const before = document.createElement('button');
      before.textContent = 'Before disabled field';
      const after = document.createElement('button');
      after.textContent = 'After disabled field';
      root.prepend(before);
      root.append(after);
    });
    const field = root.locator('swc-text-field');
    const input = field.locator('input');
    await root.getByRole('button', { name: 'Before disabled field' }).focus();
    const focusedBeforeUpdate = await field.evaluate((field: TextField) => {
      field.fieldStatus = 'disabled';
      field.focus();
      return field.matches(':focus');
    });
    expect(focusedBeforeUpdate).toBe(false);
    await field.evaluate(async (field: TextField) => {
      await field.updateComplete;
      field.focus();
    });
    await expect(input).not.toBeFocused();
    await expect(
      root.getByRole('button', { name: 'Before disabled field' })
    ).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(
      page.getByRole('button', { name: 'After disabled field' })
    ).toBeFocused();
  });
});
