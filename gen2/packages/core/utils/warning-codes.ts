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

import { docsUrl } from './docs-href.js';

/**
 * The stable code of every gen2 dev-mode warning. A code names a class of
 * problem, not a component: consumers and tests filter and allowlist warnings
 * by code, and the code never changes when the message text does.
 *
 * Each code has a section with the same heading in the "Dev mode warnings"
 * guide (`gen2/packages/swc/.storybook/guides/dev-mode/dev-mode-warnings.mdx`),
 * and `yarn validate:warning-codes` checks that the two lists match. To add a
 * code, add it here and add its section to the guide. Never rename or reuse a
 * code.
 *
 * This is a type only, so production builds contain no code list.
 */
export type SWCWarningCode =
  | 'SWC-ACCESSIBLE-NAME-MISSING'
  | 'SWC-ACCESSIBLE-NAME-PLACEHOLDER'
  | 'SWC-ATTRIBUTE-CONFLICT'
  | 'SWC-ATTRIBUTE-IGNORED'
  | 'SWC-COLOR-INVALID'
  | 'SWC-DEPRECATED'
  | 'SWC-DEV-MODE'
  | 'SWC-ELEMENT-REDEFINED'
  | 'SWC-ENUM-INVALID'
  | 'SWC-IDREF-UNRESOLVED'
  | 'SWC-INVARIANT-VIOLATION'
  | 'SWC-LANGUAGE-INVALID'
  | 'SWC-MULTIPLE-CORE-VERSIONS'
  | 'SWC-PARENT-REQUIRED'
  | 'SWC-SELECTION-CONFLICT'
  | 'SWC-SHOW-FAILED'
  | 'SWC-SLOT-CHILD-NOT-ALLOWED'
  | 'SWC-SLOT-CONTENT-INVALID'
  | 'SWC-SLOT-REQUIRED'
  | 'SWC-VALUE-DUPLICATE'
  | 'SWC-VALUE-INVALID'
  | 'SWC-VALUE-NOT-FINITE'
  | 'SWC-VALUE-OUT-OF-RANGE';

/**
 * Builds the URL of a warning code's section in the "Dev mode warnings" guide.
 * Storybook derives a heading's anchor from its text in lowercase.
 *
 * @param code - The warning code.
 */
export function warningCodeHref(code: string): string {
  return `${docsUrl('guides-dev-mode-warnings')}#${code.toLowerCase()}`;
}
