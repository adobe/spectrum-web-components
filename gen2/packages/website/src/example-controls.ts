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

import '@adobe/spectrum-wc/components/action-button/swc-action-button.js';
import '@adobe/spectrum-wc/components/tooltip/swc-tooltip.js';

function requestExpansion(event: Event): void {
  if (!(event.currentTarget instanceof HTMLElement)) {
    throw new TypeError('Expected an example expansion control.');
  }
  event.currentTarget.dispatchEvent(
    new CustomEvent('expand-example', {
      bubbles: true,
      composed: true,
    })
  );
}

export function renderExpandButton(
  name: 'Projects' | 'Photo studio' | 'Document review'
) {
  const id = `expand-${name.toLowerCase().replace(/ /g, '-')}`;
  return html`
    <span class="expand-example-control">
      <swc-action-button
        id=${id}
        quiet
        accessible-label=${`Expand ${name}`}
        @click=${requestExpansion}
      >
        <svg
          slot="icon"
          viewBox="0 0 24 24"
          stroke="currentColor"
          stroke-width="1.7"
          aria-hidden="true"
        >
          <path d="M8 3H3v5M16 3h5v5M3 16v5h5M21 16v5h-5"></path>
        </svg>
      </swc-action-button>
      <swc-tooltip for=${id}>Expand app</swc-tooltip>
    </span>
  `;
}
