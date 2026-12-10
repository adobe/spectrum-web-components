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

import hostHidden from './rules/host-hidden.js';
import noFocusOutlineNone from './rules/no-focus-outline-none.js';
import noHostCompoundNesting from './rules/no-host-compound-nesting.js';
import noInvalidAttributeSelector from './rules/no-invalid-attribute-selector.js';
import noPrivatePropertyOnHost from './rules/no-private-property-on-host.js';

/**
 * Stylelint plugins for gen2 component CSS. Each rule encodes one item from
 * `CONTRIBUTOR-DOCS/02_style-guide/01_css/`.
 */
export default [
  hostHidden,
  noFocusOutlineNone,
  noHostCompoundNesting,
  noInvalidAttributeSelector,
  noPrivatePropertyOnHost,
];
