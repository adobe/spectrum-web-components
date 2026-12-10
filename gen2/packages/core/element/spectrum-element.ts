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

import { LitElement } from 'lit';

import { scheduleInvariantCheck } from '../utils/dev-invariants.js';
import { docsUrl } from '../utils/docs-href.js';
import { warningCodeHref } from '../utils/warning-codes.js';
import { defineElement } from './define-element.js';
import { ScopedRenderMixin } from './scoped-registry.js';
import { coreVersion, version } from './version.js';

/**
 * A class that can define itself in a custom element registry.
 */
export interface DefinableElement {
  define(registry?: CustomElementRegistry): void;
}

export class SpectrumElement extends ScopedRenderMixin(LitElement) {
  /**
   * @internal
   */
  static VERSION = version;

  /**
   * @internal
   */
  static CORE_VERSION = coreVersion;

  /**
   * The custom element name that `define()` uses. Each concrete component
   * declares its own.
   *
   * @internal
   */
  declare static readonly tagName?: string;

  /**
   * The Storybook docs id of the component's docs page, without `--docs`, for
   * example `components-drop-zone`. Declare it only when the page isn't
   * `components-<tagName without swc->`, such as for a child element that is
   * documented on its parent's page, or a pattern. Dev-mode warnings link to
   * this page through `componentDocsHref()`.
   *
   * @internal
   */
  declare static readonly docsSlug?: string;

  /**
   * Elements this component renders in its shadow root, and child elements it
   * needs to work, such as `swc-tab` for `swc-tabs`. `define()` defines them in
   * the same registry first.
   *
   * @internal
   */
  static readonly dependencies: readonly DefinableElement[] = [];

  constructor() {
    super();
    // Opt-in app monitor: check the dev-mode invariants after updates. See
    // `window.__swc.monitor` in the dev mode warnings guide.
    if (process.env.NODE_ENV !== 'production' && window.__swc?.monitor) {
      this.addController({ hostUpdated: scheduleInvariantCheck });
    }
  }

  /**
   * Defines this component and its `dependencies` in `registry`. The global
   * registry is the default. Pass a scoped registry to use more than one
   * version of Spectrum Web Components on a page.
   *
   * @param registry - The registry to define the elements in.
   */
  static define(registry: CustomElementRegistry = customElements): void {
    if (
      !Object.prototype.hasOwnProperty.call(this, 'tagName') ||
      !this.tagName
    ) {
      throw new Error(
        `${this.name} must declare its own static tagName before it can be defined.`
      );
    }
    for (const dependency of this.dependencies) {
      dependency.define(registry);
    }
    defineElement(this.tagName, this, registry);
  }
}

/**
 * Builds the deduplication key for a dev-mode warning. A warning with a `code`
 * is identified by the element's tag name, the code, and the optional
 * `subject`, so editing a message never changes its identity, and two
 * problems with different codes or subjects don't suppress each other. A
 * warning without a code (gen1, or a caller outside gen2) falls back to
 * the type, level, and message. Exported so the dedup key can be unit tested
 * without relying on the `NODE_ENV`-gated `window.__swc` setup below.
 */
export function warningId(
  localName: string,
  type: WarningType,
  level: WarningLevel,
  message: string,
  code?: string,
  subject?: string
): BrandedSWCWarningID {
  if (code) {
    return (
      subject ? `${localName}:${code}:${subject}` : `${localName}:${code}`
    ) as BrandedSWCWarningID;
  }
  return `${localName}:${type}:${level}:${message}` as BrandedSWCWarningID;
}

/**
 * A group of dev-mode warnings that share a `warningId`, collected within a
 * single microtask so they can be emitted as one console line with a count.
 */
type BatchedWarning = {
  message: string;
  url: string;
  code?: string | undefined;
  subject?: string | undefined;
  localName: string;
  type: WarningType;
  level: WarningLevel;
  issues?: string[] | undefined;
  listedIssues: string;
  elements: HTMLElement[];
  count: number;

  /**
   * Elements already counted in this batch, keyed by identity. A repeated
   * `warn()` for an element already here does not bump `count` again.
   */
  countedElements?: Set<HTMLElement>;

  /**
   * Whether the dev-mode warning (the only warning with no element) has been
   * counted, so repeats of it collapse to one.
   */
  countedDevModeWarning?: boolean;
};

/**
 * Builds the `console.warn` arguments for a grouped dev warning: the code and
 * message and a count line, then the element ref(s) to inspect, then the
 * component docs URL and the URL of the code's section in the dev mode
 * warnings guide. By default one representative element is shown; `verbose`
 * shows every collected element (already capped at collection time). Exported
 * so the grouped output can be unit tested without the `NODE_ENV`-gated
 * `window.__swc` setup below.
 *
 * @internal
 */
export function buildGroupedWarningArgs(
  batch: BatchedWarning,
  verbose: boolean
): unknown[] {
  const {
    message,
    url,
    code,
    localName,
    type,
    level,
    listedIssues,
    elements,
    count,
  } = batch;
  const intro =
    (code ? `[${code}] ` : '') +
    (level === 'deprecation' ? 'DEPRECATION NOTICE: ' : '');
  const shown = verbose ? elements : elements.slice(0, 1);
  let countLine = '';
  if (count === 1) {
    countLine = shown.length ? '\nAffected element:' : '';
  } else {
    countLine = `\n${count} <${localName}> elements affected:`;
  }
  const args: unknown[] = [intro + message + '\n' + listedIssues + countLine];
  for (const el of shown) {
    args.push(el);
  }
  const codeLine = code ? `About ${code}: ${warningCodeHref(code)}\n` : '';
  args.push((shown.length ? '\n\n' : '\n') + url + '\n' + codeLine, {
    data: { code, localName, type, level, count },
  });
  return args;
}

/**
 * Records one warning occurrence into its batch, counting by element identity:
 * `count` becomes the number of distinct elements with this warning, not the
 * number of `warn()` calls. A host that warns once per child (same message,
 * same element) still counts as one affected element. `count` is uncapped;
 * `maxDisplayed` only limits how many element refs are kept for display.
 *
 * @param batch - Grouped-warning batch to record into.
 * @param element - Element the warning is about, or `undefined` for the
 *   dev-mode warning, which is not about a specific element.
 * @param maxDisplayed - Cap on element refs kept for display; does not affect
 *   `count`.
 * @internal
 */
export function recordAffectedElement(
  batch: BatchedWarning,
  element: HTMLElement | undefined,
  maxDisplayed: number
): void {
  if (!element) {
    // The dev-mode warning is the only warning with no element; count it once
    // however often it fires.
    if (batch.countedDevModeWarning) {
      return;
    }
    batch.countedDevModeWarning = true;
    batch.count += 1;
    return;
  }
  const countedElements = (batch.countedElements ??= new Set<HTMLElement>());
  if (countedElements.has(element)) {
    return; // this element is already counted for the batch
  }
  countedElements.add(element);
  batch.count += 1;
  if (batch.elements.length < maxDisplayed) {
    batch.elements.push(element);
  }
}

/**
 * Creates the dev-mode `window.__swc` API. Keeps the settings that the page
 * put on `window.__swc` before the first component loaded, including
 * `DEBUG: false`, which also turns off the dev-mode notice, and the handlers
 * registered with `onWarning()`. Runs once when this module loads outside
 * production; exported so tests can run it again.
 *
 * @internal
 */
export function installDevMode(): void {
  // Lets the production build drop the body, which is exported for tests and
  // so isn't tree-shaken.
  if (process.env.NODE_ENV === 'production') {
    return;
  }
  const ignoreWarningTypes = {
    default: false,
    accessibility: false,
    api: false,
  };
  const ignoreWarningLevels = {
    default: false,
    low: false,
    medium: false,
    high: false,
    deprecation: false,
  };

  // Grouped warnings: collect same-`warningId` warnings fired within one
  // microtask and emit a single console line with the total count. By default
  // one representative element is shown for inspection; `verbose` lists all
  // collected elements (capped at WARNING_ELEMENT_CAP).
  const WARNING_ELEMENT_CAP = 10;
  const batchedWarnings = new Map<BrandedSWCWarningID, BatchedWarning>();
  let flushScheduled = false;
  const warningHandlers: Set<(warning: SWCWarning) => void> =
    window.__swc?.warningHandlers ?? new Set();

  const notifyHandlers = (batch: BatchedWarning): void => {
    if (!warningHandlers.size) {
      return;
    }
    const warning: SWCWarning = {
      code: batch.code,
      subject: batch.subject,
      message: batch.message,
      url: batch.url,
      localName: batch.localName,
      type: batch.type,
      level: batch.level,
      issues: batch.issues ?? [],
      elements: [...batch.elements],
      count: batch.count,
    };
    for (const handler of warningHandlers) {
      try {
        handler(warning);
      } catch (error) {
        // One failing handler must not stop the others or the console output.
        console.error(error);
      }
    }
  };

  const flushWarnings = (): void => {
    flushScheduled = false;
    batchedWarnings.forEach((batch, id) => {
      console.warn(
        ...buildGroupedWarningArgs(batch, Boolean(window.__swc.verbose))
      );
      window.__swc.issuedWarnings.add(id);
      notifyHandlers(batch);
    });
    batchedWarnings.clear();
  };

  window.__swc = {
    ...window.__swc,
    DEBUG: window.__swc?.DEBUG ?? true,
    ignoreWarningLocalNames: {
      ...(window.__swc?.ignoreWarningLocalNames || {}),
    },
    ignoreWarningTypes: {
      ...ignoreWarningTypes,
      ...(window.__swc?.ignoreWarningTypes || {}),
    },
    ignoreWarningLevels: {
      ...ignoreWarningLevels,
      ...(window.__swc?.ignoreWarningLevels || {}),
    },
    // A second copy of core keeps the first copy's dedup, so warnings and the
    // dev-mode notice that already showed don't show again.
    issuedWarnings: window.__swc?.issuedWarnings ?? new Set(),
    warningHandlers,
    onWarning: (handler) => {
      warningHandlers.add(handler);
      return () => {
        warningHandlers.delete(handler);
      };
    },
    warn: (
      element,
      message,
      url,
      { type = 'api', level = 'default', issues, code, subject } = {}
    ): void => {
      const { localName = 'base' } = element || {};
      const id = warningId(localName, type, level, message, code, subject);
      // Ignore filters short-circuit before any batching.
      if (window.__swc.ignoreWarningLocalNames[localName]) {
        return;
      }
      if (window.__swc.ignoreWarningTypes[type]) {
        return;
      }
      if (window.__swc.ignoreWarningLevels[level]) {
        return;
      }
      // Session dedup: each id emits one grouped line per session. `verbose`
      // bypasses it so every microtask flush re-emits.
      if (!window.__swc.verbose && window.__swc.issuedWarnings.has(id)) {
        return;
      }
      // Collect into the per-id batch; `flushWarnings` builds the grouped
      // message on the next microtask.
      let batch = batchedWarnings.get(id);
      if (!batch) {
        let listedIssues = '';
        if (issues && issues.length) {
          listedIssues = ['', ...issues].join('\n    - ') + '\n';
        }
        batch = {
          message,
          url,
          code,
          subject,
          localName,
          type,
          level,
          issues: issues ? [...issues] : undefined,
          listedIssues,
          elements: [],
          count: 0,
        };
        batchedWarnings.set(id, batch);
      }
      recordAffectedElement(batch, element, WARNING_ELEMENT_CAP);
      if (!flushScheduled) {
        flushScheduled = true;
        queueMicrotask(flushWarnings);
      }
    },
  };

  if (window.__swc.DEBUG) {
    window.__swc.warn(
      undefined,
      'Spectrum Web Components is in dev mode. Not recommended for production!',
      docsUrl('guides-dev-mode-warnings'),
      { type: 'default', code: 'SWC-DEV-MODE' }
    );
  }
}

const CORE_VERSIONS = Symbol.for('swc.core.versions');
const CORE_COPIES = Symbol.for('swc.core.copies');

/** Identifies this copy of the module, so two copies of one version count. */
const THIS_COPY = {};

/**
 * Records `version` in a realm-wide list with one entry per copy of
 * `@adobe/spectrum-wc-core` that loaded on the page, and warns in development
 * when it holds more than one, even when the copies have the same version.
 * Each copy of core has its own module state (see the dev mode warnings
 * guide), so two copies on one page can disagree about shared page state
 * such as the scroll lock. The list is only for detection; it changes no
 * behavior. Runs once when this module loads; exported for tests.
 *
 * @param version - The core version that is loading.
 * @param copy - The copy that is loading. This module by default.
 * @returns The versions recorded so far, one per copy, in load order.
 * @internal
 */
export function registerCoreVersion(
  version: string,
  copy: object = THIS_COPY
): readonly string[] {
  const realm = globalThis as {
    [CORE_VERSIONS]?: string[];
    [CORE_COPIES]?: object[];
  };
  const versions = (realm[CORE_VERSIONS] ??= []);
  const copies = (realm[CORE_COPIES] ??= []);
  if (copies.includes(copy)) {
    return versions;
  }
  copies.push(copy);
  versions.push(version);
  if (
    process.env.NODE_ENV !== 'production' &&
    versions.length > 1 &&
    typeof window !== 'undefined' &&
    window.__swc?.DEBUG
  ) {
    window.__swc.warn(
      undefined,
      `More than one copy of @adobe/spectrum-wc-core loaded on this page: ${versions.join(', ')}. Each copy keeps its own page state, such as the scroll lock and the Escape key order, so overlays from different copies can conflict. Load one version per page, or isolate each version in an iframe.`,
      docsUrl('guides-dev-mode-warnings'),
      {
        type: 'default',
        level: 'high',
        code: 'SWC-MULTIPLE-CORE-VERSIONS',
        subject: versions.join(','),
        issues: versions.map((loaded) => `@adobe/spectrum-wc-core@${loaded}`),
      }
    );
  }
  return versions;
}

// Enabled in every environment except production (the ecosystem convention);
// a production build strips this call via dead-code elimination.
if (process.env.NODE_ENV !== 'production') {
  installDevMode();
}

registerCoreVersion(coreVersion);
