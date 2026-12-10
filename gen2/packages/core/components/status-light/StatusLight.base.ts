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
import { PropertyValues } from 'lit';
import { property } from 'lit/decorators.js';

import { SpectrumElement } from '@adobe/spectrum-wc-core/element/index.js';
import { SizedMixin } from '@adobe/spectrum-wc-core/mixins/index.js';
import {
  constructorOf,
  docsUrl,
  validateEnum,
  warnIf,
} from '@adobe/spectrum-wc-core/utils/index.js';

import {
  STATUS_LIGHT_VALID_SIZES,
  STATUS_LIGHT_VARIANTS,
  STATUS_LIGHT_VARIANTS_COLOR,
  STATUS_LIGHT_VARIANTS_SEMANTIC,
  type StatusLightColorVariant,
  type StatusLightSemanticVariant,
  type StatusLightSize,
  type StatusLightVariant,
} from './StatusLight.types.js';

/**
 * A status light is a great way to convey semantic meaning and the condition of an entity, such as statuses and categories. It provides visual indicators through colored dots accompanied by descriptive text.
 *
 * @slot - The text label of the status light.
 * @attribute {ElementSize} size - The size of the status light.
 */
export abstract class StatusLightBase extends SizedMixin(SpectrumElement, {
  validSizes: STATUS_LIGHT_VALID_SIZES,
  noDefaultSize: true,
}) {
  /**
   * The size of the status light.
   */
  declare public size: StatusLightSize;

  // ──────────────────
  //     SHARED API
  // ──────────────────

  /**
   * @internal
   *
   * All valid variants for the status light, for validation, stories, and
   * tests.
   */
  static readonly VARIANTS: readonly StatusLightVariant[] =
    STATUS_LIGHT_VARIANTS;

  /**
   * @internal
   *
   * The valid color (non-semantic) variants for the status light.
   */
  static readonly VARIANTS_COLOR: readonly StatusLightColorVariant[] =
    STATUS_LIGHT_VARIANTS_COLOR;

  /**
   * @internal
   *
   * The valid semantic variants for the status light.
   */
  static readonly VARIANTS_SEMANTIC: readonly StatusLightSemanticVariant[] =
    STATUS_LIGHT_VARIANTS_SEMANTIC;

  /**
   * Changes the color of the status dot. The variant list includes both semantic and non-semantic options.
   */
  @property({ type: String, reflect: true })
  public variant: StatusLightVariant = 'neutral';

  // ──────────────────────
  //     IMPLEMENTATION
  // ──────────────────────

  protected override update(changes: PropertyValues): void {
    // `accent` isn't a valid variant, so the type excludes it, but markup
    // carried over from gen1 may still set it. Name the replacement
    // instead of only listing the valid values.
    if ((this.variant as string) === 'accent') {
      if (process.env.NODE_ENV !== 'production') {
        warnIf(
          this,
          true,
          `<${this.localName}> does not support the "accent" variant in Spectrum 2. Use "neutral" or "info" depending on intent.`,
          docsUrl('components-status-light-migration-guide'),
          {
            level: 'deprecation',
            code: 'SWC-DEPRECATED',
            subject: 'variant=accent',
          }
        );
      }
    } else {
      if (process.env.NODE_ENV !== 'production') {
        validateEnum(this, {
          property: 'variant',
          valid: constructorOf(this, StatusLightBase).VARIANTS,
          url: docsUrl('components-status-light'),
        });
      }
    }
    if (process.env.NODE_ENV !== 'production') {
      warnIf(
        this,
        this.hasAttribute('disabled'),
        `<${this.localName}> does not support the "disabled" attribute. It was deprecated in Spectrum 1 and has been removed in Spectrum 2.`,
        docsUrl('components-status-light-migration-guide'),
        { level: 'deprecation', code: 'SWC-DEPRECATED', subject: 'disabled' }
      );
    }

    super.update(changes);
  }
}
