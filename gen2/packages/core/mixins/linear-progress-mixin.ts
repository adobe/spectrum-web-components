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
import { PropertyValues, ReactiveElement } from 'lit';
import { property } from 'lit/decorators.js';

import { LanguageResolutionController } from '../controllers/language-resolution.js';
import { SlotPresenceController } from '../controllers/slot-presence-controller/index.js';
import {
  componentDocsHref,
  isDebug,
  numberAttribute,
  parseNumericText,
  stringAttribute,
  validateEnum,
  warnIf,
} from '../utils/index.js';
import type { ElementSize } from './sized-mixin.js';

type Constructor<T = Record<string, unknown>> = {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- TypeScript requires `any[]` constructor arguments for a mixin base class (TS2545)
  new (...args: any[]): T;
  prototype: T;
};

export const LINEAR_PROGRESS_VALID_SIZES = [
  's',
  'm',
  'l',
  'xl',
] as const satisfies readonly ElementSize[];
export type LinearProgressSize = (typeof LINEAR_PROGRESS_VALID_SIZES)[number];

export const LINEAR_PROGRESS_STATIC_COLORS = ['white', 'black'] as const;
export type LinearProgressStaticColor =
  (typeof LINEAR_PROGRESS_STATIC_COLORS)[number];

export const LINEAR_PROGRESS_LABEL_POSITIONS = ['top', 'side'] as const;
export type LinearProgressLabelPosition =
  (typeof LINEAR_PROGRESS_LABEL_POSITIONS)[number];

const DEFAULT_FORMAT_OPTIONS: Intl.NumberFormatOptions = { style: 'percent' };

const LABEL_SLOT_SELECTOR = '[slot="label"]';
const DESCRIPTION_SLOT_SELECTOR = '[slot="description"]';

export interface LinearProgressInterface {
  value: number;
  minValue: number;
  maxValue: number;
  accessibleLabel: string;
  valueLabel?: string | undefined;
  formatOptions?: Intl.NumberFormatOptions | undefined;
  labelPosition: LinearProgressLabelPosition;
  staticColor?: LinearProgressStaticColor | undefined;
  readonly sanitizedMin: number;
  readonly sanitizedMax: number;
  readonly clampedValue: number;
  readonly fillPercent: number;
  readonly formattedValue: string;
  readonly hasLabelSlotContent: boolean;
  readonly hasDescriptionSlotContent: boolean;
  readonly labelContainerId: string;
  readonly descriptionContainerId: string;
}

let nextLinearProgressId = 0;

/**
 * Mixin for linear progress components. Owns the typed property
 * declarations, sanitized range + value, locale formatting, light-DOM
 * slot presence tracking (so the shadow-DOM containers and slots can
 * be fully conditional), and the DEBUG accessible-name warning.
 *
 * Intentionally silent on `role` and animation — those stay in each
 * component's own base class.
 */
export function LinearProgressMixin<T extends Constructor<ReactiveElement>>(
  constructor: T
): T & Constructor<LinearProgressInterface> {
  class LinearProgressElement
    extends constructor
    implements LinearProgressInterface
  {
    /**
     * Observes the light-DOM `label` and `description` slots so the shadow-DOM
     * containers and slots can be fully conditional.
     */
    private readonly slotPresence = new SlotPresenceController(this, [
      LABEL_SLOT_SELECTOR,
      DESCRIPTION_SLOT_SELECTOR,
    ]);

    /**
     * Current value. Sanitized via `clampedValue` for rendering and
     * `aria-valuenow`. Non-numeric text is kept as set, warns in dev mode,
     * and renders as the minimum; a removed attribute resets to `0`.
     */
    @property({ type: Number, reflect: true, converter: numberAttribute(0) })
    public value = 0;

    /**
     * Bottom of the value range. Non-numeric text is kept as set, warns in
     * dev mode, and renders as `0`; a removed attribute resets to `0`.
     */
    @property({
      type: Number,
      reflect: true,
      attribute: 'min-value',
      converter: numberAttribute(0),
    })
    public minValue = 0;

    /**
     * Top of the value range. Non-numeric text is kept as set, warns in dev
     * mode, and renders as `100`; a removed attribute resets to `100`.
     */
    @property({
      type: Number,
      reflect: true,
      attribute: 'max-value',
      converter: numberAttribute(100),
    })
    public maxValue = 100;

    /**
     * Rare-case accessible-name fallback used when there is no visible
     * `label` slot content (for example, a data grid of meters).
     * Renders into `aria-label` on the role element when set.
     */
    @property({ type: String, attribute: 'accessible-label' })
    public accessibleLabel = '';

    /**
     * Custom value text (e.g. `"1 of 4"`). Overrides the auto-formatted
     * value in both rendered text and `aria-valuetext`.
     */
    @property({ type: String, attribute: 'value-label' })
    public valueLabel?: string | undefined;

    /**
     * `Intl.NumberFormatOptions` used to format the visible value and
     * `aria-valuetext` when `valueLabel` is unset. JS property only —
     * no attribute (full `Intl.NumberFormat` pass-through).
     */
    @property({ attribute: false })
    public formatOptions?: Intl.NumberFormatOptions | undefined;

    /**
     * Position of the label relative to the bar.
     */
    @property({
      type: String,
      reflect: true,
      attribute: 'label-position',
      // A removed attribute resets to the default rather than `null`.
      converter: stringAttribute('top'),
    })
    public labelPosition: LinearProgressLabelPosition = 'top';

    /**
     * Static color override for use on images or colored backgrounds.
     */
    @property({ type: String, reflect: true, attribute: 'static-color' })
    public staticColor?: LinearProgressStaticColor | undefined;

    private readonly languageResolver = new LanguageResolutionController(this);

    private readonly _instanceId = ++nextLinearProgressId;

    /**
     * @internal
     *
     * Documentation URL used in DEBUG warnings. Derived from the custom
     * element tag name so each concrete component gets an accurate link
     * with no per-subclass override needed (e.g. `swc-meter` →
     * `components-meter--docs`, `swc-progress-bar` →
     * `components-progress-bar--docs`).
     */
    protected get docsHref(): string {
      return componentDocsHref(this);
    }

    /**
     * @internal
     */
    public get labelContainerId(): string {
      return `swc-linear-progress-label-${this._instanceId}`;
    }

    /**
     * @internal
     */
    public get descriptionContainerId(): string {
      return `swc-linear-progress-description-${this._instanceId}`;
    }

    /**
     * @internal
     */
    public get hasLabelSlotContent(): boolean {
      return this.slotPresence.getPresence(LABEL_SLOT_SELECTOR);
    }

    /**
     * @internal
     */
    public get hasDescriptionSlotContent(): boolean {
      return this.slotPresence.getPresence(DESCRIPTION_SLOT_SELECTOR);
    }

    /**
     * @internal
     *
     * Sanitized lower bound: falls back to 0 when `minValue` is non-finite,
     * and to the smaller of (min, max) when the two are reversed. ARIA
     * `aria-valuemin`, `aria-valuenow`, `aria-valuetext`, and the rendered
     * fill all read from the same sanitized range so screen-reader output
     * stays internally consistent.
     */
    public get sanitizedMin(): number {
      const minValue = parseNumericText(this.minValue);
      const maxValue = parseNumericText(this.maxValue);
      const min = Number.isFinite(minValue) ? minValue : 0;
      const max = Number.isFinite(maxValue) ? maxValue : 100;
      return Math.min(min, max);
    }

    /**
     * @internal
     *
     * Sanitized upper bound. See `sanitizedMin`.
     */
    public get sanitizedMax(): number {
      const minValue = parseNumericText(this.minValue);
      const maxValue = parseNumericText(this.maxValue);
      const min = Number.isFinite(minValue) ? minValue : 0;
      const max = Number.isFinite(maxValue) ? maxValue : 100;
      return Math.max(min, max);
    }

    /**
     * @internal
     */
    public get clampedValue(): number {
      const parsed = parseNumericText(this.value);
      const value = Number.isFinite(parsed) ? parsed : 0;
      return Math.min(this.sanitizedMax, Math.max(this.sanitizedMin, value));
    }

    /**
     * @internal
     */
    public get fillPercent(): number {
      const min = this.sanitizedMin;
      const max = this.sanitizedMax;
      if (max === min) {
        return 0;
      }
      const fraction = (this.clampedValue - min) / (max - min);
      return Math.min(100, Math.max(0, fraction * 100));
    }

    /**
     * @internal
     */
    public get formattedValue(): string {
      if (this.valueLabel) {
        return this.valueLabel;
      }
      const min = this.sanitizedMin;
      const max = this.sanitizedMax;
      // Treat anything that is not a plain options object (null, undefined,
      // empty string from Storybook helpers, etc.) as "no override" and
      // fall back to the percent default.
      const providedOptions =
        this.formatOptions &&
        typeof this.formatOptions === 'object' &&
        Object.keys(this.formatOptions).length > 0
          ? this.formatOptions
          : DEFAULT_FORMAT_OPTIONS;
      const formatter = new Intl.NumberFormat(
        this.languageResolver.language,
        providedOptions
      );
      // Percent style consumes a fraction; every other style consumes the
      // raw value.
      if (providedOptions.style === 'percent') {
        const fraction =
          max === min ? 0 : (this.clampedValue - min) / (max - min);
        return formatter.format(fraction);
      }
      return formatter.format(this.clampedValue);
    }

    protected override update(changes: PropertyValues): void {
      // Range checks compare properties only, so they run before render.
      // Both the range and the value are kept as set; rendering and ARIA use
      // the sanitized range and clamped value instead.
      if (process.env.NODE_ENV !== 'production') {
        if (isDebug()) {
          this.warnInvalidRange();
          this.warnValueOutOfRange();
        }

        validateEnum(this, {
          property: 'labelPosition',
          valid: LINEAR_PROGRESS_LABEL_POSITIONS,
          url: this.docsHref,
        });

        // `static-color` is optional; unset means the default colors.
        if (this.staticColor != null) {
          validateEnum(this, {
            property: 'staticColor',
            valid: LINEAR_PROGRESS_STATIC_COLORS,
            url: this.docsHref,
          });
        }
      }

      super.update(changes);
    }

    protected override updated(changes: PropertyValues): void {
      super.updated(changes);

      // Locale changes are picked up automatically: the
      // `LanguageResolutionController` requests an update with
      // `languageResolverUpdatedSymbol`, which re-runs `render()`. The
      // render template reads `formattedValue` (which reads
      // `languageResolver.language` lazily), so the new locale is already
      // reflected in this render cycle. No second `requestUpdate()`
      // needed here.

      // The accessible name can come from the `accessibleLabel` property or the
      // label slot (tracked by a slot controller that requests an update without
      // surfacing a changed property), so re-check on every dev render and let
      // the warning dedup handle repeats rather than gating on one property.
      if (process.env.NODE_ENV !== 'production' && isDebug()) {
        this.warnMissingAccessibleName();
      }
    }

    private warnInvalidRange(): void {
      if (process.env.NODE_ENV === 'production') {
        return;
      }
      const minValue = parseNumericText(this.minValue);
      const maxValue = parseNumericText(this.maxValue);
      const isFiniteRange =
        Number.isFinite(minValue) && Number.isFinite(maxValue);
      // Early return when the range is valid so the message is not built on
      // every render.
      if (isFiniteRange && minValue <= maxValue) {
        return;
      }
      const received = `min-value="${minValue}", max-value="${maxValue}"`;
      warnIf(
        this,
        true,
        `<${this.localName}> expects "min-value" and "max-value" to be finite numbers with "min-value" no greater than "max-value". Received ${received}; rendering the range [${this.sanitizedMin}, ${this.sanitizedMax}].`,
        this.docsHref,
        { issues: [received], code: 'SWC-VALUE-INVALID', subject: 'range' }
      );
    }

    private warnValueOutOfRange(): void {
      if (process.env.NODE_ENV === 'production') {
        return;
      }
      const value = parseNumericText(this.value);
      const min = this.sanitizedMin;
      const max = this.sanitizedMax;
      // Early return when the value is unset or valid so the message is not
      // built on every in-range render.
      if (
        value === null ||
        value === undefined ||
        (Number.isFinite(value) && value >= min && value <= max)
      ) {
        return;
      }
      warnIf(
        this,
        true,
        `<${this.localName}> expects "value" to be a number in the range [${min}, ${max}]. Received "${value}"; rendering ${this.clampedValue}.`,
        this.docsHref,
        {
          issues: [
            'set "value" to a number within the "min-value" and "max-value" range, or',
            'adjust "min-value"/"max-value" so the range includes the value.',
          ],
          code: 'SWC-VALUE-OUT-OF-RANGE',
          subject: 'value',
        }
      );
    }

    private warnMissingAccessibleName(): void {
      if (process.env.NODE_ENV === 'production') {
        return;
      }
      // Early return when a name is present so the message is not built on
      // every render (this runs unconditionally in dev).
      if (this.hasLabelSlotContent || this.accessibleLabel) {
        return;
      }
      warnIf(
        this,
        true,
        `<${this.localName}> requires an accessible name.`,
        this.docsHref,
        {
          type: 'accessibility',
          issues: [
            'add visible label content via the "label" named slot, or',
            'set the "accessible-label" attribute (or "accessibleLabel" property) when there is no visible label.',
          ],
          code: 'SWC-ACCESSIBLE-NAME-MISSING',
        }
      );
    }
  }
  return LinearProgressElement as unknown as T &
    Constructor<LinearProgressInterface>;
}
