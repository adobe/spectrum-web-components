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

type ElementLocalName = string;
type WarningType = 'default' | 'accessibility' | 'api';
type WarningLevel = 'default' | 'low' | 'medium' | 'high' | 'deprecation';
type SWCWarningOptions = {
  type?: WarningType;
  level?: WarningLevel;
  issues?: string[];
  /**
   * The stable code of the warning, such as `SWC-ENUM-INVALID`. gen2 sets it
   * on every warning; gen1 doesn't. With a code, the warning's identity is
   * the element's tag name, the code, and `subject`, not the message text.
   */
  code?: string;
  /**
   * What the warning is about, such as the attribute name, when one element
   * can have the same code for more than one reason. Part of the identity.
   */
  subject?: string;
};

/**
 * A dev-mode warning as `window.__swc.onWarning()` handlers receive it: one
 * call per grouped console warning.
 */
type SWCWarning = {
  /** The stable warning code, or `undefined` for a warning without one. */
  code: string | undefined;
  /** What the warning is about, when the code alone is ambiguous. */
  subject: string | undefined;
  message: string;
  /** The docs URL of the component the warning is about. */
  url: string;
  /** The tag name of the element, or `base` for a page-level warning. */
  localName: string;
  type: WarningType;
  level: WarningLevel;
  issues: string[];
  /** Up to 10 of the affected elements. */
  elements: HTMLElement[];
  /** How many distinct elements have the problem. */
  count: number;
};

/**
 * The deduplication key of a dev-mode warning. gen1 installs its own
 * `window.__swc` and keys by element, type, and level. gen2 keys by element,
 * warning code, and subject, and falls back to type, level, and message for a
 * warning without a code. A page that loads both keeps whichever installed
 * last.
 */
type BrandedSWCWarningID =
  | `${ElementLocalName}:${WarningType}:${WarningLevel}`
  | `${ElementLocalName}:${WarningType}:${WarningLevel}:${string}`
  | `${ElementLocalName}:SWC-${string}`;

declare namespace NodeJS {
  interface ProcessEnv {
    /**
     * Bundlers replace `process.env.NODE_ENV` by its dotted name to strip
     * dev-only code, so read it with dot access, never `env['NODE_ENV']`.
     */
    NODE_ENV?: string;
  }
}

/**
 * ARIA element-reflection properties (IDRef-free associations). Not yet in the
 * TypeScript DOM lib.
 */
interface ARIAMixin {
  ariaDescribedByElements: readonly Element[] | null;
  ariaLabelledByElements: readonly Element[] | null;
}

interface Window {
  __swc: {
    DEBUG: boolean;
    /**
     * Dispatch a Dev Mode warning into the console.
     *
     * @param id {string:string:string} - the id of the warning, a `:` joined string of the component directory, the warning type, and the warning level
     * @param warning {string} - the primary message to delivery to the developer
     * @param url {string} - a URL at which more infromation, or the standard documentation, can be found
     * @param issues {string[]} - an optional array of issues to format into the message
     */
    warn(
      element: HTMLElement | undefined,
      message: string,
      url: string,
      options?: SWCWarningOptions
    ): void;
    issuedWarnings: Set<BrandedSWCWarningID>;
    ignoreWarningTypes: Record<WarningType, boolean>;
    ignoreWarningLevels: Record<WarningLevel, boolean>;
    ignoreWarningLocalNames: Record<ElementLocalName, boolean>;
    verbose?: boolean;
    /**
     * Calls `handler` with each warning that reaches the console, after the
     * ignore filters and the once-per-page dedup. Returns a function that
     * removes the handler. gen2 development builds only.
     */
    onWarning?(handler: (warning: SWCWarning) => void): () => void;
    /**
     * The handlers registered with `onWarning()`, kept on the global so a
     * second install of dev mode keeps them.
     *
     * @internal
     */
    warningHandlers?: Set<(warning: SWCWarning) => void>;
    /**
     * Set to `true` before components load to check the dev-mode invariants
     * (ID references, roving tab stops, undefined elements, the top-layer
     * stack) after component updates, and report each violation as an
     * `SWC-INVARIANT-VIOLATION` warning. gen2 development builds only.
     */
    monitor?: boolean;
  };
}
