/**
 * Copyright 2026 Adobe. All rights reserved.
 * Licensed under the Apache License, Version 2.0.
 */
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test.afterEach(async ({ page }) => {
  expect(await page.pageErrors()).toEqual([]);
});

test('explores four visual directions and uses a keyboard-selected direction in follow-up replies', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  const demo = page.locator('website-ai-demo');
  await demo
    .getByRole('button', { name: 'Explore visual directions', exact: true })
    .click();
  const loader = demo.locator('swc-prompt-field swc-pixel-loader');
  await expect
    .poll(() =>
      loader.evaluate(
        (element) =>
          element.shadowRoot
            ?.getAnimations({ subtree: true })
            .some((animation) => animation.playState === 'running') ?? false
      )
    )
    .toBe(true);
  const grid = demo.getByRole('group', { name: 'Visual directions' });
  await expect(grid.locator('swc-card')).toHaveCount(4);
  await expect(loader).toHaveAttribute('paused', '');
  await expect
    .poll(async () => {
      const gallery = await grid.boundingBox();
      const messages = await demo.locator('.assistant-messages').boundingBox();
      return (
        !!gallery &&
        !!messages &&
        gallery.y >= messages.y &&
        gallery.y + gallery.height <= messages.y + messages.height
      );
    })
    .toBe(true);
  expect(
    await grid.evaluate(
      (element) =>
        getComputedStyle(element).gridTemplateColumns.split(' ').length
    )
  ).toBe(2);
  await expect
    .poll(() =>
      grid
        .locator('img')
        .evaluateAll((images) =>
          images.every(
            (image) =>
              image instanceof HTMLImageElement &&
              image.complete &&
              image.naturalWidth > 0
          )
        )
    )
    .toBe(true);
  const choice = grid.getByRole('button', {
    name: 'Use Light play',
    exact: true,
  });
  const firstChoice = grid.getByRole('button', {
    name: 'Use Soft signals',
    exact: true,
  });
  await firstChoice.focus();
  await firstChoice.press('Space');
  await expect(firstChoice).toHaveAttribute('aria-pressed', 'true');
  await choice.focus();
  await choice.press('Enter');
  await expect(choice).toHaveAttribute('aria-pressed', 'true');
  await expect(firstChoice).toHaveAttribute('aria-pressed', 'false');
  await expect(demo.getByRole('status')).toContainText('Light play selected');
  await demo
    .getByRole('button', { name: 'Name this direction', exact: true })
    .click();
  await expect(demo.locator('.assistant-response').last()).toContainText(
    'A name for this direction: Light play.'
  );
  await demo
    .getByRole('button', { name: 'Write a launch description', exact: true })
    .click();
  await expect(demo.locator('.assistant-response').last()).toContainText(
    'Meet Light play:'
  );
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 844 });
    for (const dark of [false, true]) {
      const theme = page.getByRole('button', {
        name: 'Dark theme',
        exact: true,
      });
      if ((await theme.getAttribute('aria-pressed')) !== String(dark)) {
        await theme.click();
      }
      await choice.focus();
      const results = await new AxeBuilder({ page })
        .include('website-ai-demo')
        .analyze();
      expect(results.violations).toEqual([]);
    }
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth
      )
    ).toBe(true);
  }
  await demo.getByRole('button', { name: 'Start over' }).click();
  await expect(grid).toHaveCount(0);
  await expect(
    demo.getByRole('button', { name: 'Name this collection', exact: true })
  ).toBeVisible();
});

test('points to visible feedback and attachments without leaving stale pointers after scrolling or reset', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/');
  const demo = page.locator('website-ai-demo');
  const feedbackPointer = demo
    .locator('.component-label')
    .filter({ hasText: 'Message feedback' });
  const attachmentPointer = demo
    .locator('.component-label')
    .filter({ hasText: 'Upload attachment' });
  await expect(feedbackPointer).toHaveCount(0);
  await expect(attachmentPointer).toHaveCount(0);
  await demo.locator('input[type="file"]').setInputFiles({
    name: 'reference.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('Reference material'),
  });
  await expect(attachmentPointer).toBeVisible();
  await expect(attachmentPointer).toHaveAttribute(
    'href',
    /patterns-ai-toolkit-upload-attachment--docs/
  );
  await expect(
    demo.locator('.assistant-component-guide').getByRole('link', {
      name: 'Upload attachment',
      exact: true,
    })
  ).toHaveCount(1);
  const attachment = demo.locator('swc-prompt-field swc-upload-attachment');
  await expect
    .poll(async () => {
      const pointer = await attachmentPointer.boundingBox();
      const tile = await attachment.boundingBox();
      return pointer && tile
        ? Math.abs(pointer.y + pointer.height / 2 - tile.y - tile.height / 2)
        : Infinity;
    })
    .toBeLessThan(3);
  await demo.getByRole('button', { name: 'Remove reference.txt' }).click();
  await expect(attachmentPointer).toHaveCount(0);
  await expect(
    demo.locator('.assistant-component-guide').getByRole('link', {
      name: 'Upload attachment',
      exact: true,
    })
  ).toHaveCount(0);
  await demo
    .getByRole('button', { name: 'Explore visual directions', exact: true })
    .click();
  await expect(demo.locator('.assistant-response').last()).toContainText(
    'Four visual directions'
  );
  await expect(feedbackPointer).toBeVisible();
  await expect(feedbackPointer).toHaveAttribute(
    'href',
    /patterns-ai-toolkit-message-feedback--docs/
  );
  await expect
    .poll(async () => {
      const pointer = await feedbackPointer.boundingBox();
      const feedback = await demo
        .locator('swc-message-feedback')
        .last()
        .boundingBox();
      return pointer && feedback
        ? Math.abs(
            pointer.y + pointer.height / 2 - feedback.y - feedback.height / 2
          )
        : Infinity;
    })
    .toBeLessThan(3);
  await demo.locator('.assistant-messages').evaluate((element) => {
    element.scrollTop = 0;
  });
  await expect(feedbackPointer).toHaveCount(0);
  await demo.getByRole('button', { name: 'Start over' }).click();
  await expect(feedbackPointer).toHaveCount(0);
  await expect(
    demo
      .locator('.assistant-component-guide')
      .getByRole('link', { name: 'Message feedback', exact: true })
  ).toHaveCount(0);
});

test('features the AI toolkit before responsiveness with linked component pointers and a mobile guide', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/');
  const demo = page.locator('website-ai-demo');
  expect(
    await demo.evaluate((element) => {
      const responsive = document.querySelector('website-responsive-demo');
      return (
        !!responsive &&
        !!(
          element.compareDocumentPosition(responsive) &
          Node.DOCUMENT_POSITION_FOLLOWING
        )
      );
    })
  ).toBe(true);
  await expect(demo.getByText('AI toolkit', { exact: true })).toBeVisible();
  await expect(
    demo.getByRole('link', { name: /Explore the AI toolkit/ })
  ).toHaveAttribute('target', '_blank');
  const guide = demo.getByRole('complementary', {
    name: 'AI toolkit components in this example',
  });
  const sectionBounds = await demo.locator('.assistant-section').boundingBox();
  const responsiveBounds = await page
    .locator('.responsive-demo-section')
    .boundingBox();
  const introBounds = await demo.locator('.assistant-intro').boundingBox();
  const stageBounds = await demo.locator('.assistant-stage').boundingBox();
  const shellBounds = await demo.locator('.assistant-shell').boundingBox();
  if (
    !sectionBounds ||
    !responsiveBounds ||
    !introBounds ||
    !stageBounds ||
    !shellBounds
  ) {
    throw new Error('Both showcase sections must have measurable layouts.');
  }
  expect(sectionBounds.x).toBe(responsiveBounds.x);
  expect(sectionBounds.width).toBe(responsiveBounds.width);
  expect(stageBounds.y).toBeGreaterThanOrEqual(
    introBounds.y + introBounds.height
  );
  expect(
    Math.abs(
      introBounds.x +
        introBounds.width / 2 -
        (shellBounds.x + shellBounds.width / 2)
    )
  ).toBeLessThan(1);
  expect(
    Math.abs(
      shellBounds.x -
        sectionBounds.x -
        (sectionBounds.width - shellBounds.width) / 2
    )
  ).toBeLessThan(1);
  const eyebrowStyle = await demo.locator('.eyebrow').evaluate((element) => {
    const style = getComputedStyle(element);
    return {
      background: style.backgroundColor,
      padding: style.padding,
      border: style.borderWidth,
    };
  });
  expect(eyebrowStyle).toEqual({
    background: 'rgba(0, 0, 0, 0)',
    padding: '0px',
    border: '0px',
  });
  for (const [label, slug] of [
    ['Conversation thread', 'conversation-thread'],
    ['Suggestion group', 'suggestion-group'],
    ['Prompt field', 'prompt-field'],
  ]) {
    const pointer = demo.locator('.component-label').filter({ hasText: label });
    await expect(pointer).toBeVisible();
    await expect(pointer).toHaveAttribute(
      'href',
      new RegExp(`patterns-ai-toolkit-${slug}--docs`)
    );
    await expect(pointer).toHaveAttribute('target', '_blank');
    await expect(pointer).toHaveAttribute('rel', 'noopener noreferrer');
    const bounds = await pointer.boundingBox();
    expect(bounds?.x).toBeGreaterThan(0);
    expect((bounds?.x ?? 0) + (bounds?.width ?? 0)).toBeLessThanOrEqual(
      sectionBounds.x + sectionBounds.width - 40
    );
    if (label === 'Conversation thread') {
      expect((bounds?.x ?? 0) + (bounds?.width ?? 0)).toBeLessThan(
        shellBounds.x
      );
    } else {
      expect(bounds?.x).toBeGreaterThan(shellBounds.x + shellBounds.width);
    }
    await expect(
      guide.getByRole('link', { name: label, exact: true })
    ).toHaveAttribute('href', new RegExp(slug));
  }
  await guide.getByRole('link', { name: 'Prompt field', exact: true }).focus();
  expect(
    await guide.evaluate((element) => getComputedStyle(element).clipPath)
  ).toBe('none');
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(demo.locator('.component-label').first()).toBeHidden();
  await expect(
    guide.getByRole('heading', { name: 'AI toolkit components' })
  ).toBeVisible();
});

test('starts compact, grows with replies, and returns to its initial height on reset', async ({
  page,
}) => {
  await page.goto('/');
  const demo = page.locator('website-ai-demo');
  const messages = demo.locator('.assistant-messages');
  await expect(demo.locator('#assistant-reference')).toHaveCount(0);
  await expect(demo.locator('.assistant-disclaimer')).toHaveCount(0);
  await expect(demo.getByText(/demo brief|scripted demo/i)).toHaveCount(0);
  await expect(
    demo.getByRole('button', { name: 'Write a creative brief', exact: true })
  ).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  const initialHeight = await messages.evaluate(
    (element) => element.clientHeight
  );
  const trailingSpace = await messages.evaluate((element) => {
    const thread = element.querySelector('swc-conversation-thread');
    if (!thread) {
      throw new Error('The assistant must render a conversation thread.');
    }
    return (
      element.getBoundingClientRect().bottom -
      thread.getBoundingClientRect().bottom
    );
  });
  expect(trailingSpace).toBeLessThanOrEqual(25);
  await demo
    .getByRole('button', { name: 'Write a creative brief', exact: true })
    .click();
  await expect(demo.locator('.assistant-response').last()).toContainText(
    'Objective:'
  );
  expect(
    await messages.evaluate((element) => element.clientHeight)
  ).toBeGreaterThan(initialHeight);
  expect(
    await messages.evaluate((element) => element.clientHeight)
  ).toBeLessThanOrEqual(340);
  expect(
    await messages.evaluate(
      (element) => element.scrollHeight > element.clientHeight
    )
  ).toBe(true);
  await demo.getByRole('button', { name: 'Start over' }).click();
  await expect
    .poll(() => messages.evaluate((element) => element.clientHeight))
    .toBe(initialHeight);
});

test('runs a local creative conversation with feedback and follow-ups without demo context', async ({
  page,
}) => {
  await page.goto('/');
  const demo = page.locator('website-ai-demo');
  await expect(demo).toBeVisible();
  await expect(demo.getByText(/demo brief|scripted demo/i)).toHaveCount(0);
  await demo
    .getByRole('button', { name: 'Name this collection', exact: true })
    .click();
  await expect(demo.locator('swc-prompt-field')).toHaveAttribute(
    'generating',
    ''
  );
  await expect(demo.locator('.assistant-response').last()).toContainText(
    'Soft signals'
  );
  await expect(
    demo.getByText('Response complete', { exact: true })
  ).toBeVisible();
  await expect(demo.locator('swc-prompt-field')).not.toHaveAttribute(
    'generating'
  );
  await demo.getByRole('button', { name: 'Positive response' }).click();
  await expect(
    demo.getByRole('button', { name: 'Positive response' })
  ).toHaveAttribute('aria-pressed', 'true');
  await expect(demo.locator('swc-message-sources')).toHaveCount(0);
  await expect(demo.getByText(/demo collection|demo response/i)).toHaveCount(0);
  await demo
    .getByRole('button', { name: 'Write a creative brief', exact: true })
    .click();
  await expect(demo.locator('swc-message-feedback')).toHaveCount(0);
  await expect(
    demo.locator('.assistant-component-guide').getByRole('link', {
      name: 'Message feedback',
      exact: true,
    })
  ).toHaveCount(0);
  await expect(demo.locator('.assistant-response').last()).toContainText(
    'Objective:'
  );
  await expect(demo.locator('swc-message-feedback')).toHaveCount(1);
  await expect(
    demo.locator('swc-conversation-turn').last().locator('swc-message-feedback')
  ).toHaveCount(1);
  await expect(
    demo.getByRole('button', { name: 'Positive response' })
  ).not.toHaveAttribute('aria-pressed', 'true');
  await expect(demo.locator('swc-conversation-turn[type="user"]')).toHaveCount(
    2
  );
  await demo
    .getByRole('button', { name: 'Name this collection', exact: true })
    .click();
  await demo.getByRole('button', { name: 'Stop generating' }).click();
  await expect(demo.locator('swc-message-feedback')).toHaveCount(0);
  await expect(
    demo.locator('.assistant-component-guide').getByRole('link', {
      name: 'Message feedback',
      exact: true,
    })
  ).toHaveCount(0);
});

test('stops and resets generation without leaving stale replies or losing keyboard access', async ({
  page,
}) => {
  await page.goto('/');
  const demo = page.locator('website-ai-demo');
  const input = demo.getByRole('textbox', { name: 'Creative prompt' });
  await input.fill('Suggest a launch description');
  await input.press('Enter');
  await demo.getByRole('button', { name: 'Stop generating' }).click();
  await expect(input).toBeFocused();
  await expect(
    demo.getByText('Response stopped. Try another prompt.')
  ).toBeVisible();
  await input.fill('Write a creative brief');
  await input.press('Enter');
  await demo.getByRole('button', { name: 'Start over' }).click();
  await expect(input).toBeFocused();
  await input.fill('Name this collection');
  await input.press('Enter');
  await expect(demo.locator('.assistant-response').last()).toContainText(
    'Soft signals'
  );
  await expect(demo.locator('swc-conversation-turn')).toHaveCount(3);
  await expect(demo.getByText('Objective:')).toHaveCount(0);
});

test('keeps attachments local, supports removal, and stays accessible on narrow screens', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const demo = page.locator('website-ai-demo');
  const chooser = page.waitForEvent('filechooser');
  await demo.getByRole('button', { name: 'Attach files' }).click();
  await (
    await chooser
  ).setFiles({
    name: 'creative-brief.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('A collection of glass sculptures.'),
  });
  await expect(
    demo.locator('swc-prompt-field swc-upload-attachment')
  ).toHaveCount(1);
  await demo.getByRole('button', { name: 'Remove creative-brief.txt' }).click();
  await expect(
    demo.locator('swc-prompt-field swc-upload-attachment')
  ).toHaveCount(0);
  await demo.locator('input[type="file"]').setInputFiles({
    name: 'reference.png',
    mimeType: 'image/png',
    buffer: Buffer.from('not an image'),
  });
  await expect(demo.getByRole('alert')).toContainText(
    'Cannot preview reference.png'
  );
  await demo
    .getByRole('textbox', { name: 'Creative prompt' })
    .fill('Name this collection');
  await demo.getByRole('textbox', { name: 'Creative prompt' }).press('Enter');
  await expect(demo.locator('.assistant-response').last()).toContainText(
    'Soft signals'
  );
  await expect(
    demo.locator('swc-user-message[type="media"] swc-upload-attachment')
  ).toHaveCount(1);
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 844 });
    const results = await new AxeBuilder({ page })
      .include('website-ai-demo')
      .analyze();
    expect(results.violations).toEqual([]);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth
      )
    ).toBe(true);
  }
});
