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
};
/**
 * The deduplication key of a dev-mode warning. gen1 installs its own
 * `window.__swc` and keys by element, type, and level; gen2 adds the message so
 * distinct warnings don't suppress each other. A page that loads both keeps
 * whichever installed last.
 */
type BrandedSWCWarningID =
  | `${ElementLocalName}:${WarningType}:${WarningLevel}`
  | `${ElementLocalName}:${WarningType}:${WarningLevel}:${string}`;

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
  };
}
