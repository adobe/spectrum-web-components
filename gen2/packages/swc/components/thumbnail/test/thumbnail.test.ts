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
import { html } from 'lit';
import {
  fixture,
  getComponent,
  getComponents,
  withWarningSpy,
} from '@swc-test-helpers/dom';
import { computeAccessibleName } from 'dom-accessibility-api';
import { expect } from 'storybook/test';

import { Thumbnail } from '@adobe/spectrum-wc/components/thumbnail.js';
import {
  THUMBNAIL_DEFAULT_FIT,
  THUMBNAIL_DEFAULT_SIZE,
  THUMBNAIL_VALID_FITS,
} from '@adobe/spectrum-wc-core/components/thumbnail/Thumbnail.types.js';

import '@adobe/spectrum-wc/components/thumbnail/swc-thumbnail.js';

import preview from '../../../.storybook/preview';
import { meta as storyMeta } from '../stories/thumbnail.stories.js';
import {
  Fit,
  Overview,
  Playground,
  Sizes,
} from '../stories/thumbnail.stories.js';

const meta = preview.meta({
  ...storyMeta.input,
  title: 'Thumbnail/Tests',
  parameters: {
    ...storyMeta.input.parameters,
    docs: { disable: true, page: null },
  },
  tags: ['!autodocs', 'dev'],
});

// ──────────────────────────────────────────────────────────────
// TEST: Defaults
// ──────────────────────────────────────────────────────────────

export const PlaygroundTest = meta.story({
  ...Playground.input,
  play: async ({ canvasElement, step }) => {
    const thumbnail = await getComponent<Thumbnail>(
      canvasElement,
      'swc-thumbnail'
    );

    await step('renders and registers as a swc-thumbnail element', async () => {
      expect(thumbnail, 'swc-thumbnail element').toBeTruthy();
      expect(thumbnail, 'swc-thumbnail class instance').toBeInstanceOf(
        Thumbnail
      );
    });

    await step('renders the slotted image', async () => {
      const image = thumbnail.querySelector('img');
      expect(image, 'slotted image').toBeTruthy();
    });
  },
});

export const SizeAttributeSetByFirstUpdatedTest = meta.story({
  ...Overview.input,
  play: async ({ canvasElement, step }) => {
    const thumbnail = await getComponent<Thumbnail>(
      canvasElement,
      'swc-thumbnail'
    );

    await step(
      'sets size attribute to default when not passed as attribute',
      async () => {
        expect(thumbnail.hasAttribute('size'), 'size attribute present').toBe(
          true
        );
        expect(thumbnail.getAttribute('size'), 'size attribute value').toBe(
          String(THUMBNAIL_DEFAULT_SIZE)
        );
        expect(thumbnail.size, 'size property value').toBe(
          THUMBNAIL_DEFAULT_SIZE
        );
      }
    );
  },
});

export const FitAttributeSetByFirstUpdatedTest = meta.story({
  ...Overview.input,
  play: async ({ canvasElement, step }) => {
    const thumbnail = await getComponent<Thumbnail>(
      canvasElement,
      'swc-thumbnail'
    );

    await step(
      'sets fit attribute to default when not passed as attribute',
      async () => {
        expect(thumbnail.hasAttribute('fit'), 'fit attribute present').toBe(
          true
        );
        expect(thumbnail.getAttribute('fit'), 'fit attribute value').toBe(
          THUMBNAIL_DEFAULT_FIT
        );
        expect(thumbnail.fit, 'fit property value').toBe(THUMBNAIL_DEFAULT_FIT);
      }
    );
  },
});

export const DefaultAttributesReflectTest = meta.story({
  render: () => '',
  play: async ({ canvasElement, step }) => {
    await step(
      'reflects default size and fit on an element created without attributes',
      async () => {
        const thumbnail = document.createElement('swc-thumbnail') as Thumbnail;
        canvasElement.appendChild(thumbnail);
        await thumbnail.updateComplete;

        expect(thumbnail.getAttribute('size'), 'size attribute').toBe(
          String(THUMBNAIL_DEFAULT_SIZE)
        );
        expect(thumbnail.getAttribute('fit'), 'fit attribute').toBe(
          THUMBNAIL_DEFAULT_FIT
        );
      }
    );
  },
});

// ──────────────────────────────────────────────────────────────
// TEST: Properties / Attributes
// ──────────────────────────────────────────────────────────────

export const SizeReflectionTest = meta.story({
  ...Overview.input,
  play: async ({ canvasElement, step }) => {
    const thumbnail = await getComponent<Thumbnail>(
      canvasElement,
      'swc-thumbnail'
    );

    await step('reflects size to attribute after mutation', async () => {
      thumbnail.size = 300;
      await thumbnail.updateComplete;
      expect(
        thumbnail.getAttribute('size'),
        'size attribute after mutation'
      ).toBe('300');
      expect(thumbnail.size, 'size property after mutation').toBe(300);
    });
  },
});

export const InvalidSizeTest = meta.story({
  ...Overview.input,
  play: async ({ canvasElement, step }) => {
    const thumbnail = await getComponent<Thumbnail>(
      canvasElement,
      'swc-thumbnail'
    );
    const renderedWidth = (): number =>
      thumbnail
        .shadowRoot!.querySelector('.swc-Thumbnail')!
        .getBoundingClientRect().width;

    thumbnail.size = THUMBNAIL_DEFAULT_SIZE;
    await thumbnail.updateComplete;
    const defaultWidth = renderedWidth();
    // Start from a non-default size so the fallback is a visible change.
    thumbnail.size = 300;
    await thumbnail.updateComplete;
    expect(renderedWidth(), 'starting width differs from default').not.toBe(
      defaultWidth
    );

    await step(
      'keeps an invalid value, warns, and renders the default size',
      () =>
        withWarningSpy(async (warnCalls) => {
          thumbnail.size = 999 as Thumbnail['size'];
          await thumbnail.updateComplete;

          expect(thumbnail.size, 'size property keeps the value set').toBe(999);
          expect(
            thumbnail.getAttribute('size'),
            'size attribute keeps the value set'
          ).toBe('999');
          expect(renderedWidth(), 'renders at the default size').toBe(
            defaultWidth
          );
          expect(
            warnCalls.length,
            'warning count for invalid size'
          ).toBeGreaterThan(0);
          expect(
            String(warnCalls[0]?.[1] ?? ''),
            'warning names the property and received value'
          ).toMatch(/"size".*"999"/);
        })
    );
  },
});

export const InvalidSizeInMarkupTest = meta.story({
  render: () => html`
    <span></span>
  `,
  play: async ({ step }) => {
    await step(
      'keeps an invalid size from the initial markup and renders at the default size',
      () =>
        withWarningSpy(async (warnCalls) => {
          const thumbnail = await fixture<Thumbnail>(html`
            <swc-thumbnail size="banana">
              <img src="a.png" alt="" />
            </swc-thumbnail>
          `);
          const reference = await fixture<Thumbnail>(html`
            <swc-thumbnail><img src="a.png" alt="" /></swc-thumbnail>
          `);
          const width = (el: Thumbnail): number =>
            el
              .shadowRoot!.querySelector('.swc-Thumbnail')!
              .getBoundingClientRect().width;

          expect(
            thumbnail.getAttribute('size'),
            'attribute is not rewritten'
          ).toBe('banana');
          expect(thumbnail.size, 'property keeps the text').toBe('banana');
          expect(width(thumbnail), 'renders at the default size').toBe(
            width(reference)
          );
          expect(
            warnCalls.map((call) => String(call[1])).join('\n'),
            'warning names the received value'
          ).toContain('Received "banana"');
          thumbnail.parentElement?.remove();
          reference.parentElement?.remove();
        })
    );
  },
});

export const FitReflectionTest = meta.story({
  ...Overview.input,
  play: async ({ canvasElement, step }) => {
    const thumbnail = await getComponent<Thumbnail>(
      canvasElement,
      'swc-thumbnail'
    );

    await step(
      'reflects fit to attribute and applies object-fit to the slotted image',
      async () => {
        thumbnail.fit = 'cover';
        await thumbnail.updateComplete;
        expect(
          thumbnail.getAttribute('fit'),
          'fit attribute after mutation'
        ).toBe('cover');
        expect(thumbnail.fit, 'fit property after mutation').toBe('cover');

        const image = thumbnail.querySelector('img') as HTMLImageElement;
        expect(
          getComputedStyle(image).objectFit,
          'computed object-fit for fit="cover"'
        ).toBe('cover');
      }
    );
  },
});

export const InvalidFitTest = meta.story({
  ...Overview.input,
  play: async ({ canvasElement, step }) => {
    const thumbnail = await getComponent<Thumbnail>(
      canvasElement,
      'swc-thumbnail'
    );
    // Start from a non-default fit so the fallback is a visible change.
    thumbnail.fit = 'cover';
    await thumbnail.updateComplete;
    expect(thumbnail.getAttribute('fit'), 'starting fit attribute').toBe(
      'cover'
    );

    await step(
      'keeps an invalid value, warns, and renders the default fit',
      () =>
        withWarningSpy(async (warnCalls) => {
          thumbnail.fit = 'invalid' as Thumbnail['fit'];
          await thumbnail.updateComplete;

          expect(thumbnail.fit, 'fit property keeps the value set').toBe(
            'invalid'
          );
          expect(
            thumbnail.getAttribute('fit'),
            'fit attribute keeps the value set'
          ).toBe('invalid');
          const image = thumbnail.querySelector('img') as HTMLImageElement;
          expect(
            getComputedStyle(image).objectFit,
            'renders the default object-fit'
          ).toBe(THUMBNAIL_DEFAULT_FIT);
          expect(
            warnCalls.length,
            'warning count for invalid fit'
          ).toBeGreaterThan(0);
          expect(
            String(warnCalls[0]?.[1] ?? ''),
            'warning names the property and received value'
          ).toMatch(/"fit".*"invalid"/);
        })
    );
  },
});

export const AuthoredAttributesArePreservedTest = meta.story({
  render: () => html`
    <swc-thumbnail size="100" fit="cover">
      <img src="a.png" alt="Preview" />
    </swc-thumbnail>
  `,
  play: async ({ canvasElement, step }) => {
    const thumbnail = await getComponent<Thumbnail>(
      canvasElement,
      'swc-thumbnail'
    );

    // Reflection must not overwrite authored values.
    await step('leaves authored size and fit untouched', async () => {
      expect(thumbnail.getAttribute('size'), 'authored size survives').toBe(
        '100'
      );
      expect(thumbnail.getAttribute('fit'), 'authored fit survives').toBe(
        'cover'
      );
    });
  },
});

export const DroppedLegacyPropertiesTest = meta.story({
  ...Overview.input,
  play: async ({ canvasElement, step }) => {
    const thumbnail = await getComponent<Thumbnail>(
      canvasElement,
      'swc-thumbnail'
    );

    await step(
      'does not declare background, layer, disabled, focused, or selected as reactive properties',
      async () => {
        for (const legacyProp of [
          'background',
          'layer',
          'disabled',
          'focused',
          'selected',
        ]) {
          expect(
            legacyProp in thumbnail,
            `"${legacyProp}" is not a property on swc-thumbnail`
          ).toBe(false);
        }
      }
    );
  },
});

// ──────────────────────────────────────────────────────────────
// TEST: Slots
// ──────────────────────────────────────────────────────────────

export const NonImageContentHiddenTest = meta.story({
  render: () => html`
    <swc-thumbnail>
      <img src="a.png" alt="Preview" />
      <span>Caption</span>
    </swc-thumbnail>
  `,
  play: async ({ canvasElement, step }) => {
    const thumbnail = await getComponent<Thumbnail>(
      canvasElement,
      'swc-thumbnail'
    );

    await step('hides slotted elements other than an image', async () => {
      const image = thumbnail.querySelector('img') as HTMLImageElement;
      const caption = thumbnail.querySelector('span') as HTMLSpanElement;
      expect(getComputedStyle(image).display, 'slotted image display').not.toBe(
        'none'
      );
      expect(
        getComputedStyle(caption).display,
        'slotted non-image display'
      ).toBe('none');
    });
  },
});

// ──────────────────────────────────────────────────────────────
// TEST: Variants / States
// ──────────────────────────────────────────────────────────────

export const SizesTest = meta.story({
  ...Sizes.input,
  play: async ({ canvasElement, step }) => {
    const thumbnails = await getComponents<Thumbnail>(
      canvasElement,
      'swc-thumbnail'
    );

    await step('renders all valid sizes', async () => {
      expect(
        thumbnails.length,
        'number of thumbnails matching Thumbnail.VALID_SIZES'
      ).toBe(Thumbnail.VALID_SIZES.length);

      for (const size of Thumbnail.VALID_SIZES) {
        const thumbnail = canvasElement.querySelector(
          `swc-thumbnail[size="${size}"]`
        ) as Thumbnail | null;
        expect(thumbnail, `thumbnail with size=${size} exists`).toBeTruthy();
        await thumbnail?.updateComplete;
        expect(thumbnail?.size, `size property for size=${size}`).toBe(size);
      }
    });

    await step('renders the checkerboard slot wrapper', async () => {
      for (const thumbnail of thumbnails) {
        const wrapper = thumbnail.shadowRoot?.querySelector(
          '.swc-Thumbnail.swc-OpacityCheckerboard'
        );
        expect(wrapper, 'checkerboard wrapper present').toBeTruthy();
        expect(
          wrapper?.querySelector('slot'),
          'slot present in checkerboard wrapper'
        ).toBeTruthy();
      }
    });
  },
});

export const FitOptionsTest = meta.story({
  ...Fit.input,
  play: async ({ canvasElement, step }) => {
    const thumbnails = await getComponents<Thumbnail>(
      canvasElement,
      'swc-thumbnail'
    );

    await step('renders all valid fit values', async () => {
      expect(
        thumbnails.length,
        'number of thumbnails matching THUMBNAIL_VALID_FITS'
      ).toBe(THUMBNAIL_VALID_FITS.length);
    });

    await step(
      'applies the matching computed object-fit for each fit value',
      async () => {
        for (const fit of THUMBNAIL_VALID_FITS) {
          const thumbnail = canvasElement.querySelector(
            `swc-thumbnail[fit="${fit}"]`
          ) as Thumbnail | null;
          expect(thumbnail, `thumbnail with fit=${fit} exists`).toBeTruthy();
          await thumbnail?.updateComplete;

          const image = thumbnail?.querySelector('img') as HTMLImageElement;
          expect(
            getComputedStyle(image).objectFit,
            `computed object-fit for fit=${fit}`
          ).toBe(fit);
        }
      }
    );
  },
});

// ──────────────────────────────────────────────────────────────
// TEST: Accessibility
// ──────────────────────────────────────────────────────────────

export const DecorativeToggleTest = meta.story({
  render: () => html`
    <swc-thumbnail decorative><img src="a.png" alt="" /></swc-thumbnail>
  `,
  play: async ({ canvasElement, step }) => {
    const thumbnail = await getComponent<Thumbnail>(
      canvasElement,
      'swc-thumbnail'
    );

    await step('applies aria-hidden when decorative', async () => {
      expect(
        thumbnail.getAttribute('aria-hidden'),
        'aria-hidden while decorative'
      ).toBe('true');
    });

    await step('removes aria-hidden once decorative is unset', async () => {
      thumbnail.decorative = false;
      await thumbnail.updateComplete;
      expect(
        thumbnail.hasAttribute('aria-hidden'),
        'aria-hidden after decorative is unset'
      ).toBe(false);
    });
  },
});

export const DecorativeRetoggleTest = meta.story({
  render: () => html`
    <swc-thumbnail decorative><img src="a.png" alt="" /></swc-thumbnail>
  `,
  play: async ({ canvasElement, step }) => {
    const thumbnail = await getComponent<Thumbnail>(
      canvasElement,
      'swc-thumbnail'
    );

    await step(
      'still removes its aria-hidden after decorative is toggled within one update',
      async () => {
        thumbnail.decorative = false;
        thumbnail.decorative = true;
        await thumbnail.updateComplete;
        expect(
          thumbnail.getAttribute('aria-hidden'),
          'aria-hidden while decorative'
        ).toBe('true');

        thumbnail.decorative = false;
        await thumbnail.updateComplete;
        expect(
          thumbnail.hasAttribute('aria-hidden'),
          'aria-hidden after decorative is unset'
        ).toBe(false);
      }
    );
  },
});

export const DecorativeAltFallbackTest = meta.story({
  render: () => html`
    <swc-thumbnail decorative><img src="a.png" /></swc-thumbnail>
  `,
  play: async ({ canvasElement, step }) => {
    const thumbnail = await getComponent<Thumbnail>(
      canvasElement,
      'swc-thumbnail'
    );

    await step(
      'sets alt="" on a slotted image with no alt when decorative',
      async () => {
        const image = thumbnail.querySelector('img') as HTMLImageElement;
        expect(
          image.getAttribute('alt'),
          'alt attribute defaults to empty string'
        ).toBe('');
      }
    );
  },
});

export const DecorativeToggleRemovesAppliedAltTest = meta.story({
  render: () => html`
    <swc-thumbnail decorative><img src="a.png" /></swc-thumbnail>
  `,
  parameters: {
    // reason: the play unsets decorative, leaving the img with no alt, so axe's `image-alt` fails by design.
    a11y: { test: 'todo' },
  },
  play: async ({ canvasElement, step }) => {
    const thumbnail = await getComponent<Thumbnail>(
      canvasElement,
      'swc-thumbnail'
    );
    const img = thumbnail.querySelector('img');

    await step(
      'removes the alt="" it added once decorative is unset',
      async () => {
        expect(img?.getAttribute('alt'), 'alt applied').toBe('');
        thumbnail.decorative = false;
        await thumbnail.updateComplete;
        expect(img?.hasAttribute('alt'), 'alt removed').toBe(false);
      }
    );
  },
});

export const DecorativeToggleKeepsConsumerAltTest = meta.story({
  render: () => html`
    <swc-thumbnail decorative><img src="a.png" /></swc-thumbnail>
  `,
  play: async ({ canvasElement, step }) => {
    const thumbnail = await getComponent<Thumbnail>(
      canvasElement,
      'swc-thumbnail'
    );
    const img = thumbnail.querySelector('img') as HTMLImageElement;

    await step(
      'keeps an alt the consumer set over the fallback once decorative is unset',
      () =>
        withWarningSpy(async (warnCalls) => {
          expect(img.getAttribute('alt'), 'fallback alt applied').toBe('');

          // A template that names the image and unsets `decorative` in the
          // same render writes both before the thumbnail updates.
          img.setAttribute('alt', 'Layer 1 preview');
          thumbnail.decorative = false;
          await thumbnail.updateComplete;

          expect(img.getAttribute('alt'), 'consumer alt kept').toBe(
            'Layer 1 preview'
          );
          expect(warnCalls.length, 'no missing-name warning').toBe(0);
        })
    );
  },
});

export const DecorativeImageSwapKeepsConsumerAltTest = meta.story({
  render: () => html`
    <swc-thumbnail decorative><img src="a.png" /></swc-thumbnail>
  `,
  play: async ({ canvasElement, step }) => {
    const thumbnail = await getComponent<Thumbnail>(
      canvasElement,
      'swc-thumbnail'
    );

    await step(
      'does not strip a consumer alt from a swapped-in image when decorative is unset',
      async () => {
        const next = document.createElement('img');
        next.src = 'b.png';
        next.alt = '';
        thumbnail.replaceChildren(next);
        await new Promise((resolve) => requestAnimationFrame(resolve));

        thumbnail.decorative = false;
        await thumbnail.updateComplete;

        expect(next.getAttribute('alt'), 'consumer alt kept').toBe('');
      }
    );
  },
});

export const NotFocusableTest = meta.story({
  ...Overview.input,
  play: async ({ canvasElement, step }) => {
    const thumbnail = await getComponent<Thumbnail>(
      canvasElement,
      'swc-thumbnail'
    );

    await step('has no ARIA role on the host', async () => {
      expect(thumbnail.getAttribute('role'), 'host role attribute').toBeNull();
    });

    await step('is not in the tab order', async () => {
      // `tabIndex === -1` is the custom-element default. Check the attribute
      // too.
      expect(
        thumbnail.hasAttribute('tabindex'),
        'no tabindex attribute is set on the host'
      ).toBe(false);
      expect(thumbnail.tabIndex, 'tabIndex is -1').toBe(-1);
    });

    await step('exposes no focusable elements in its shadow root', async () => {
      const focusable = thumbnail.shadowRoot?.querySelectorAll(
        'a[href], button, input, select, textarea, [tabindex]:not([tabindex="-1"])'
      );
      expect(
        focusable?.length ?? 0,
        'shadow root contains no focusable nodes'
      ).toBe(0);
    });

    await step(
      'does not receive focus when focused programmatically',
      async () => {
        thumbnail.focus();
        expect(
          document.activeElement,
          'activeElement is not the thumbnail'
        ).not.toBe(thumbnail);
      }
    );
  },
});

// ──────────────────────────────────────────────────────────────
// TEST: Dev mode warnings
// ──────────────────────────────────────────────────────────────

export const MissingAltWarningTest = meta.story({
  render: () => '',
  parameters: {
    // reason: an img with no alt and no decorative, so axe's `image-alt` fails by design.
    a11y: { test: 'todo' },
  },
  play: async ({ canvasElement, step }) => {
    await step('warns exactly once for a missing accessible name', () =>
      withWarningSpy(async (warnCalls) => {
        const thumbnail = document.createElement('swc-thumbnail') as Thumbnail;
        thumbnail.innerHTML = '<img src="a.png" />';
        canvasElement.appendChild(thumbnail);
        const slotChanged = new Promise((resolve) =>
          thumbnail.shadowRoot!.addEventListener('slotchange', resolve, {
            once: true,
          })
        );
        await thumbnail.updateComplete;
        await slotChanged;

        expect(warnCalls.length, 'warns exactly once').toBe(1);
      })
    );
  },
});

export const DecorativeNoWarningTest = meta.story({
  render: () => '',
  play: async ({ canvasElement, step }) => {
    await step(
      'does not warn for a decorative thumbnail whose image has no alt',
      () =>
        withWarningSpy(async (warnCalls) => {
          const thumbnail = document.createElement(
            'swc-thumbnail'
          ) as Thumbnail;
          thumbnail.decorative = true;
          thumbnail.innerHTML = '<img src="a.png" />';
          canvasElement.appendChild(thumbnail);
          const slotChanged = new Promise((resolve) =>
            thumbnail.shadowRoot!.addEventListener('slotchange', resolve, {
              once: true,
            })
          );
          await thumbnail.updateComplete;
          await slotChanged;

          expect(warnCalls.length, 'no missing-name warning').toBe(0);
        })
    );
  },
});

export const SizeRemovedNoWarningTest = meta.story({
  render: () => html`
    <swc-thumbnail size="100"><img src="a.png" alt="Preview" /></swc-thumbnail>
  `,
  play: async ({ canvasElement, step }) => {
    const thumbnail = await getComponent<Thumbnail>(
      canvasElement,
      'swc-thumbnail'
    );

    await step('falls back to the default size without warning', () =>
      withWarningSpy(async (warnCalls) => {
        thumbnail.removeAttribute('size');
        await thumbnail.updateComplete;
        expect(thumbnail.size, 'size after the attribute is removed').toBe(
          THUMBNAIL_DEFAULT_SIZE
        );
        expect(
          warnCalls.length,
          'no warning for a removed size attribute'
        ).toBe(0);
      })
    );
  },
});

export const FitRemovedNoWarningTest = meta.story({
  render: () => html`
    <swc-thumbnail fit="cover"><img src="a.png" alt="Preview" /></swc-thumbnail>
  `,
  play: async ({ canvasElement, step }) => {
    const thumbnail = await getComponent<Thumbnail>(
      canvasElement,
      'swc-thumbnail'
    );

    await step('falls back to the default fit without warning', () =>
      withWarningSpy(async (warnCalls) => {
        thumbnail.removeAttribute('fit');
        await thumbnail.updateComplete;
        expect(thumbnail.fit, 'fit after the attribute is removed').toBe(
          THUMBNAIL_DEFAULT_FIT
        );
        expect(warnCalls.length, 'no warning for a removed fit attribute').toBe(
          0
        );
      })
    );
  },
});

export const NoSlottedImageWarningTest = meta.story({
  render: () => html`
    <swc-thumbnail></swc-thumbnail>
  `,
  play: async ({ canvasElement, step }) => {
    await step('does not warn or throw when no image is slotted', async () => {
      await withWarningSpy(async (warnCalls) => {
        const thumbnail = await getComponent<Thumbnail>(
          canvasElement,
          'swc-thumbnail'
        );
        thumbnail.decorative = true;
        await thumbnail.updateComplete;
        thumbnail.decorative = false;
        await thumbnail.updateComplete;

        expect(
          warnCalls.length,
          'no warning is emitted without a slotted image'
        ).toBe(0);
      });
    });
  },
});

export const EmptyAltNoWarningTest = meta.story({
  render: () => '',
  play: async ({ canvasElement, step }) => {
    await step(
      'does not warn when a non-decorative image has an explicit empty alt',
      () =>
        withWarningSpy(async (warnCalls) => {
          const thumbnail = document.createElement(
            'swc-thumbnail'
          ) as Thumbnail;
          thumbnail.innerHTML = '<img src="a.png" alt="" />';
          canvasElement.appendChild(thumbnail);
          await thumbnail.updateComplete;

          expect(
            warnCalls.length,
            'no warning is emitted for an explicit empty alt'
          ).toBe(0);
        })
    );
  },
});

export const AccessibleNameNoWarningTest = meta.story({
  render: () => '',
  play: async ({ canvasElement, step }) => {
    const expectedName = 'Layer 1 preview';
    const cases = [
      { label: 'alt', markup: `<img src="a.png" alt="${expectedName}" />` },
      {
        label: 'aria-label',
        markup: `<img src="a.png" aria-label="${expectedName}" />`,
      },
      {
        label: 'aria-labelledby',
        markup: '<img src="a.png" aria-labelledby="ext-label" />',
        // `aria-labelledby` resolves an IDREF, so the referenced element must
        // actually exist in the document for the image to have a computed
        // accessible name; an absent ID would leave the image unnamed.
        externalLabel: `<span id="ext-label">${expectedName}</span>`,
      },
    ];

    for (const { label, markup, externalLabel } of cases) {
      await step(
        `does not warn when the slotted image has an accessible name via ${label}`,
        () =>
          withWarningSpy(async (warnCalls) => {
            const thumbnail = document.createElement(
              'swc-thumbnail'
            ) as Thumbnail;
            thumbnail.innerHTML = markup;
            canvasElement.appendChild(thumbnail);
            if (externalLabel) {
              canvasElement.insertAdjacentHTML('beforeend', externalLabel);
            }
            await thumbnail.updateComplete;

            const img = thumbnail.querySelector('img') as HTMLImageElement;
            expect(
              computeAccessibleName(img),
              `the slotted image has a computed accessible name via ${label}`
            ).toBe(expectedName);

            expect(
              warnCalls.length,
              `no warnings are emitted for an image labeled via ${label}`
            ).toBe(0);
          })
      );
    }
  },
});
