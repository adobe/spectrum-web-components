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

import type { ReactiveController, ReactiveControllerHost } from 'lit';
import {
  arrow,
  autoUpdate,
  computePosition,
  flip,
  offset,
  shift,
  size,
} from '@floating-ui/dom';

import { type Clock, defaultClock } from '../../../utils/clock.js';
import { validateFinite } from '../../../utils/dev-validation.js';
import { componentDocsHref } from '../../../utils/docs-href.js';
import { getFallbackPlacements } from './fallback-placements.js';
import {
  fromFloatingPlacement,
  toFloatingPlacement,
} from './placement-conversion.js';
import type { Placement, PlacementOptions, VirtualTrigger } from './types.js';

/** Minimum height the `size` middleware will allow the floating content to clamp to. */
const MIN_FLOATING_HEIGHT = 100;

const DEFAULT_PLACEMENT: Placement = 'bottom';
// Neutral default — controller does not impose a trigger gap. Consuming
// components set their own pattern-specific default.
const DEFAULT_OFFSET = 0;
const DEFAULT_CROSS_OFFSET = 0;
const DEFAULT_CONTAINER_PADDING = 8;
const DEFAULT_SHOULD_FLIP = true;
const DEFAULT_TIP_PADDING = 8;

// Inline styles `computePlacement` writes, removed by `clearStyles()`.
const FLOATING_STYLE_PROPERTIES = [
  'top',
  'left',
  'translate',
  '--swc-placement-available-width',
  '--swc-placement-available-height',
] as const;
const TIP_STYLE_PROPERTIES = ['top', 'left', 'translate'] as const;

/**
 * Round a pixel value to the nearest device-pixel boundary so translated
 * coordinates stay sharp on high-DPR displays.
 *
 * @param num - Coordinate in CSS pixels.
 * @returns The value rounded to the nearest physical pixel.
 */
function roundByDPR(num: number): number {
  const dpr = window.devicePixelRatio || 1;
  return Math.round(num * dpr) / dpr;
}

/**
 * Detect WebKit-based browsers (Safari, iOS) where `visualViewport` offset
 * correction is required after `computePosition`.
 *
 * @returns True when the runtime appears to be WebKit without Chrome.
 */
function isWebKit(): boolean {
  if (typeof navigator === 'undefined') {
    return false;
  }
  const ua = navigator.userAgent;
  return /AppleWebKit/.test(ua) && !/Chrome/.test(ua);
}

/**
 * @internal
 *
 * Sources of asynchrony in a placement compute. Tests replace them to control
 * the order in which concurrent computes settle.
 */
export interface PlacementControllerDependencies {
  /** Frame scheduler for the WebKit visual viewport path. */
  clock?: Clock;
  /** Floating UI's `computePosition`, or a replacement. */
  computePosition?: typeof computePosition;
  /** Floating UI's `autoUpdate`, or a replacement. */
  autoUpdate?: typeof autoUpdate;
  /** Resolves when web fonts are ready. Defaults to `document.fonts.ready`. */
  fontsReady?: () => Promise<unknown>;
}

const defaultFontsReady = (): Promise<unknown> =>
  document.fonts ? document.fonts.ready : Promise.resolve();

type ActiveSession = {
  trigger: HTMLElement | VirtualTrigger;
  floating: HTMLElement;
  options: PlacementOptions;

  /**
   * Cached `isWebKit()` result so `computePlacement` doesn't run a UA
   * regex per `autoUpdate` tick.
   */
  isWebKit: boolean;
};

/**
 * **PlacementController** — Lit reactive controller that positions a floating
 * element relative to a trigger using [Floating UI](https://floating-ui.com/)
 * (`computePosition` + `autoUpdate`).
 *
 * Hyphenated placements are accepted on the public API. Logical sides
 * (`start`, `end`) resolve to physical sides against the trigger's computed
 * writing direction (`start` is the left in LTR, the right in RTL), so the
 * panel lands on the correct side. Logical alignment suffixes (`bottom-start`)
 * are left for Floating UI's own RTL handling; the consumer's CSS still owns
 * direction-aware styling such as tip orientation. A `dir` change on the
 * document root or the trigger's nearest `[dir]` ancestor recomputes
 * placement, so runtime LTR/RTL flips re-resolve correctly.
 *
 * ### Available-space custom properties
 *
 * The `size` middleware does **not** write `max-width` / `max-height` on the
 * floating element — an inline max-size would override the consuming
 * component's intended CSS max-size. Instead it exposes the space available to
 * the trigger as two custom properties on the floating element, refreshed on
 * every compute. Call `clearStyles()` to remove them once any exit transition
 * completes (clearing them in `stop()` would snap the floating element's size
 * mid-animation):
 *
 * - `--swc-placement-available-width` — usable inline space, in px.
 * - `--swc-placement-available-height` — usable block space, in px (floored to
 *   a minimum so a cramped trigger still yields a usable panel).
 *
 * Only components positioned by this controller receive these properties.
 * Such a component opts into viewport-bounded sizing by combining them with
 * its own intended size via `min()`, with a fallback for when the controller
 * is not active:
 *
 * ```css
 * .floating {
 *   box-sizing: border-box;
 *   max-inline-size: min(var(--intended-width), var(--swc-placement-available-width, 100vi));
 *   max-block-size: min(var(--intended-height), var(--swc-placement-available-height, 90vb));
 *   overflow: auto;
 * }
 * ```
 *
 * The fallbacks use logical viewport units (`vi` / `vb`); `90vb` leaves a small
 * buffer so the trigger isn't scrolled out of view. `box-sizing: border-box` is
 * required so the available-space values account for the element's own padding
 * and border rather than overflowing past them. Pair `max-block-size` with
 * `overflow: auto` so the panel scrolls when the block space is constrained
 * (read `isConstrained` to detect that state).
 *
 * @example
 * ```typescript
 * this.placement.start(this.trigger, this.dialog, {
 *   placement: 'bottom-start',
 *   offset: 0,
 *   onPlacementChange: (p) => {
 *     this.actualPlacement = p;
 *   },
 * });
 * ```
 */
export class PlacementController implements ReactiveController {
  private cleanup?: (() => void) | undefined;
  private session: ActiveSession | null = null;

  /**
   * The computed placement after `flip` reorients (hyphenated). `null` when
   * `stop` has been called.
   *
   * Set synchronously to the requested `PlacementOptions.placement`
   * (or `DEFAULT_PLACEMENT`) when `start` is called, then refreshed on every
   * successful `computePlacement` pass. `PlacementOptions.onPlacementChange`
   * fires when this value changes (and once after the first compute), so
   * consumers can mirror it in a single callback without also reading it
   * synchronously after `start()`.
   */
  public actualPlacement: Placement | null = null;

  /**
   * Whether the floating content would overflow the available space
   * below/above the trigger on the last compute. `true` when the content is
   * taller than the available height, so a consumer applying
   * `max-block-size: min(…, var(--swc-placement-available-height))` will be
   * clamping (and should enable scrolling). Informational only — the
   * controller no longer writes `max-height` itself.
   */
  public isConstrained = false;

  /**
   * Natural floating-element height from the first un-constrained compute,
   * used as the baseline that determines whether subsequent computes are
   * clamping content. Cleared on `stop()`.
   */
  private initialHeight?: number | undefined;

  /**
   * Last placement handed to `onPlacementChange`. `actualPlacement` is refreshed
   * on every compute, but the callback fires only when the computed placement
   * actually changes — `autoUpdate` ticks that recompute the same placement do
   * not re-notify consumers. `undefined` until the first compute (and after
   * `stop`), so the first compute of a session always notifies.
   */
  private lastEmittedPlacement?: Placement | undefined;

  /** Last session's floating and tip elements, kept past `stop()`. */
  private styledElements: {
    floating: HTMLElement;
    tip?: HTMLElement | undefined;
  } | null = null;

  private readonly clock: Clock;
  private readonly computePositionImpl: typeof computePosition;
  private readonly autoUpdateImpl: typeof autoUpdate;
  private readonly fontsReady: () => Promise<unknown>;

  /**
   * Registers this controller on `host` via `addController`.
   *
   * @param host - Reactive element that owns the floating surface lifecycle.
   */
  constructor(
    host: ReactiveControllerHost,
    dependencies: PlacementControllerDependencies = {}
  ) {
    this.clock = dependencies.clock ?? defaultClock;
    this.computePositionImpl = dependencies.computePosition ?? computePosition;
    this.autoUpdateImpl = dependencies.autoUpdate ?? autoUpdate;
    this.fontsReady = dependencies.fontsReady ?? defaultFontsReady;
    host.addController(this);
  }

  /**
   * Begin positioning `floating` relative to `trigger`.
   *
   * Tears down any prior session, stores the new options, and subscribes to
   * Floating UI `autoUpdate` so placement stays correct on scroll and resize.
   *
   * @param trigger - Anchor element or `VirtualTrigger`.
   * @param floating - Element to position (`position: fixed` or top-layer).
   * @param options - `PlacementOptions`; omitted properties use defaults.
   */
  public start(
    trigger: HTMLElement | VirtualTrigger,
    floating: HTMLElement,
    options: PlacementOptions = {}
  ) {
    this.stop();
    const session: ActiveSession = {
      trigger,
      floating,
      options,
      isWebKit: isWebKit(),
    };
    this.session = session;
    this.styledElements = { floating, tip: options.tipElement };
    this.actualPlacement = options.placement ?? DEFAULT_PLACEMENT;

    // Single `autoUpdate` channel — receives `ancestorScroll`,
    // `ancestorResize`, `elementResize`, and `layoutShift` by default. The
    // controller owns geometry only and just repositions on every event;
    // the caller decides whether ancestor scroll should close the surface.
    const autoUpdateCleanup = this.autoUpdateImpl(trigger, floating, () => {
      void this.computePlacement();
    });

    // iOS WebKit `visualViewport` recompute channel. Floating UI's
    // `autoUpdate` doesn't observe `window.visualViewport`, so without this
    // an open floating element can drift away from its trigger on WebKit
    // (iOS Safari, WKWebView, desktop Safari while pinch-zoomed) when the
    // URL bar shows/hides, the virtual keyboard opens, etc. — until the
    // next event `autoUpdate` does observe. Listeners are passive and
    // rAF-coalesced so a burst of resize/scroll events compresses to one
    // compute per frame. The matching `visualViewport.offset*` correction
    // lives in `computePlacement`.
    let visualViewportCleanup: (() => void) | undefined;
    const visualViewport = window.visualViewport;
    if (session.isWebKit && visualViewport) {
      let rafId = 0;
      let cancelled = false;
      const onViewportChange = () => {
        if (cancelled || rafId) {
          return;
        }
        rafId = this.clock.requestAnimationFrame(() => {
          rafId = 0;
          if (cancelled) {
            return;
          }
          void this.computePlacement();
        });
      };
      visualViewport.addEventListener('resize', onViewportChange, {
        passive: true,
      });
      visualViewport.addEventListener('scroll', onViewportChange, {
        passive: true,
      });
      visualViewportCleanup = () => {
        cancelled = true;
        if (rafId) {
          this.clock.cancelAnimationFrame(rafId);
          rafId = 0;
        }
        visualViewport.removeEventListener('resize', onViewportChange);
        visualViewport.removeEventListener('scroll', onViewportChange);
      };
    }

    // Direction channel — `autoUpdate` watches layout, not the `dir` attribute,
    // so a runtime LTR/RTL flip (or a `dir` applied after the first compute)
    // wouldn't re-resolve logical `start` / `end` sides. Observe `dir` on the
    // document root and on the trigger's nearest `[dir]` ancestor, and
    // recompute when it changes.
    const directionSource = trigger instanceof HTMLElement ? trigger : floating;
    const directionObserver = new MutationObserver(() => {
      void this.computePlacement();
    });
    const observeDir = (node: Element | null | undefined) => {
      if (node) {
        directionObserver.observe(node, {
          attributes: true,
          attributeFilter: ['dir'],
        });
      }
    };
    observeDir(directionSource.ownerDocument.documentElement);
    observeDir(directionSource.closest('[dir]'));

    this.cleanup = () => {
      directionObserver.disconnect();
      visualViewportCleanup?.();
      autoUpdateCleanup();
    };
  }

  /**
   * Stop positioning: tear down `autoUpdate`, clear `actualPlacement` and
   * `isConstrained`. Inline styles stay so an exit transition can finish in
   * place; remove them with `clearStyles()`. Safe to call multiple times.
   */
  public stop() {
    this.cleanup?.();
    this.cleanup = undefined;
    this.session = null;
    this.actualPlacement = null;
    this.isConstrained = false;
    this.initialHeight = undefined;
    this.lastEmittedPlacement = undefined;
  }

  /**
   * Remove the inline styles the last session wrote on the floating and tip
   * elements, leaving other inline styles alone. Call after `stop()` once any
   * exit transition ends. No-op while positioning is active, so a late call
   * can't move a reopened surface. Safe to call multiple times.
   */
  public clearStyles() {
    if (this.session || !this.styledElements) {
      return;
    }
    const { floating, tip } = this.styledElements;
    this.styledElements = null;
    for (const property of FLOATING_STYLE_PROPERTIES) {
      floating.style.removeProperty(property);
    }
    if (tip) {
      for (const property of TIP_STYLE_PROPERTIES) {
        tip.style.removeProperty(property);
      }
    }
  }

  /**
   * Force one recomputation outside the `autoUpdate` callback.
   *
   * Use when floating content reflows internally or when a
   * `VirtualTrigger` moves without a DOM mutation. No-op if
   * `start` has not been called.
   */
  public recompute() {
    void this.computePlacement();
  }

  /**
   * Lit lifecycle hook — tears down positioning when the host disconnects.
   *
   * @internal
   */
  public hostDisconnected() {
    this.stop();
  }

  /**
   * Run Floating UI `computePosition`, apply the result to the floating element,
   * and update `actualPlacement` when `flip` reorients.
   *
   * Waits for web fonts and a WebKit animation frame before measuring. Skips
   * when the floating element has zero dimensions. Aborts if `stop` or a
   * new `start` call replaces the active session while awaiting async work.
   */
  private async computePlacement(): Promise<void> {
    const session = this.session;
    if (!session) {
      return;
    }

    const { trigger, floating, options } = session;
    const isCurrent = (): boolean => this.session === session;

    await this.fontsReady();
    if (!isCurrent()) {
      return;
    }

    if (session.isWebKit) {
      await new Promise<void>((resolve) =>
        this.clock.requestAnimationFrame(() => resolve())
      );
      if (!isCurrent()) {
        return;
      }
    }

    const floatingRect = floating.getBoundingClientRect();
    if (floatingRect.width === 0 && floatingRect.height === 0) {
      return;
    }

    const requestedPlacement = options.placement ?? DEFAULT_PLACEMENT;
    // Resolve logical sides (`start` / `end`) against the trigger's writing
    // direction so RTL positions the panel on the correct physical side. Read
    // from the trigger (it lives in the consumer's possibly scoped-RTL subtree);
    // fall back to the floating element for a `VirtualTrigger`.
    const directionSource = trigger instanceof HTMLElement ? trigger : floating;
    const direction =
      getComputedStyle(directionSource).direction === 'rtl' ? 'rtl' : 'ltr';
    const floatingPlacement = toFloatingPlacement(
      requestedPlacement,
      direction
    );
    const containerPadding =
      options.containerPadding ?? DEFAULT_CONTAINER_PADDING;
    const shouldFlip = options.shouldFlip ?? DEFAULT_SHOULD_FLIP;
    const mainAxis = options.offset ?? DEFAULT_OFFSET;
    const crossAxis = options.crossOffset ?? DEFAULT_CROSS_OFFSET;

    const flipMiddleware =
      shouldFlip &&
      (!(trigger instanceof HTMLElement)
        ? flip({
            padding: containerPadding,
            fallbackPlacements: getFallbackPlacements(floatingPlacement),
            fallbackStrategy: 'bestFit',
          })
        : flip({
            padding: containerPadding,
            fallbackStrategy: 'bestFit',
          }));

    // Middleware order matches Gen1: offset → shift → flip → size → arrow.
    // `shift` runs before `flip` so the panel slides along the current
    // side before any decision to flip; `size` runs after the final
    // placement is known so it measures the available space accurately;
    // `arrow` (when a tip element is provided) runs last so it positions
    // the tip relative to the trigger after every other middleware has
    // settled.
    const tipElement = options.tipElement;
    const tipPadding = options.tipPadding ?? DEFAULT_TIP_PADDING;
    const middleware = [
      offset({ mainAxis, crossAxis }),
      shift({ padding: containerPadding }),
      flipMiddleware,
      size({
        padding: containerPadding,
        apply: ({ availableHeight, availableWidth, rects }) => {
          // Ignore a superseded compute: a new `start()` (or `stop()`) may
          // have replaced the session while this `computePosition` was in
          // flight, and writing baseline state here would bleed into it.
          if (!isCurrent()) {
            return;
          }
          const maxHeight = Math.max(
            MIN_FLOATING_HEIGHT,
            Math.floor(availableHeight)
          );
          const actualHeight = rects.floating.height;
          // Track the natural (un-constrained) height on the first compute
          // so subsequent computes can detect whether content is currently
          // being clamped.
          this.initialHeight = !this.isConstrained
            ? actualHeight
            : (this.initialHeight ?? actualHeight);
          this.isConstrained =
            actualHeight < this.initialHeight || maxHeight <= actualHeight;
          // Expose the available space as custom properties rather than writing
          // `max-width` / `max-height` directly: an inline max-size would
          // override a component's intended CSS max-size, so instead each
          // component opts in by combining these with its own value, e.g.
          // `max-inline-size: min(<intended>, var(--swc-placement-available-width))`.
          floating.style.setProperty(
            '--swc-placement-available-width',
            `${Math.floor(availableWidth)}px`
          );
          floating.style.setProperty(
            '--swc-placement-available-height',
            `${maxHeight}px`
          );
        },
      }),
      tipElement ? arrow({ element: tipElement, padding: tipPadding }) : null,
    ];

    const { x, y, placement, middlewareData } = await this.computePositionImpl(
      trigger,
      floating,
      {
        placement: floatingPlacement,
        middleware,
        strategy: 'absolute', // Required for correct top-layer element placement
      }
    );
    if (!isCurrent()) {
      return;
    }

    let translateX = x;
    let translateY = y;
    const visualViewport = window.visualViewport;
    if (visualViewport && session.isWebKit) {
      translateX -= visualViewport.offsetLeft;
      translateY -= visualViewport.offsetTop;
    }
    if (process.env.NODE_ENV !== 'production') {
      const root = floating.getRootNode();
      const owner =
        root instanceof ShadowRoot ? (root.host as HTMLElement) : floating;
      validateFinite(
        owner,
        'placement x',
        translateX,
        componentDocsHref(owner)
      );
      validateFinite(
        owner,
        'placement y',
        translateY,
        componentDocsHref(owner)
      );
    }

    Object.assign(floating.style, {
      top: '0px',
      left: '0px',
      translate: `${roundByDPR(translateX)}px ${roundByDPR(translateY)}px`,
    });

    // Position the tip element (Gen1 pattern). Floating UI exposes
    // either `arrow.x` (top/bottom placements — arrow on a horizontal
    // edge) or `arrow.y` (left/right placements — arrow on a vertical
    // edge). Reset whichever inline offset would conflict with the
    // edge we're on, then write the computed translate.
    if (tipElement && middlewareData.arrow) {
      const { x: arrowX, y: arrowY } = middlewareData.arrow;
      Object.assign(tipElement.style, {
        top:
          placement.startsWith('right') || placement.startsWith('left')
            ? '0px'
            : '',
        left:
          placement.startsWith('bottom') || placement.startsWith('top')
            ? '0px'
            : '',
        translate: `${roundByDPR(arrowX ?? 0)}px ${roundByDPR(arrowY ?? 0)}px`,
      });
    }

    const nextPlacement = fromFloatingPlacement(placement);
    this.actualPlacement = nextPlacement;
    // Notify on change only: `autoUpdate` recomputes on every scroll/resize
    // tick, but a consumer wiring `onPlacementChange` to reactive state should
    // not re-render when the placement is unchanged. The first compute always
    // fires (`lastEmittedPlacement` starts `undefined`).
    if (nextPlacement !== this.lastEmittedPlacement) {
      this.lastEmittedPlacement = nextPlacement;
      options.onPlacementChange?.(nextPlacement);
    }
  }
}

export type { Placement, PlacementOptions, VirtualTrigger } from './types.js';
export { ALL_PLACEMENTS } from './types.js';
export {
  fromFloatingPlacement,
  toFloatingPlacement,
} from './placement-conversion.js';
