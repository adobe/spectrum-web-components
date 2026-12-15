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

interface ComponentDescription {
  label: string;
  description: string;
  href: string;
}

export function renderComponentAnnotation({
  label,
  description,
  href,
}: ComponentDescription) {
  return html`
    <a
      class="component-label"
      href=${href}
      target="_blank"
      rel="noopener noreferrer"
      title=${`${description} Opens documentation in a new tab.`}
    >
      ${label}
    </a>
  `;
}

export function renderComponentGuide(
  components: readonly ComponentDescription[]
) {
  return html`
    <aside class="component-guide" aria-label="Components in this example">
      <h3>Components in this example</h3>
      <p>Links open component documentation in a new tab.</p>
      <ul>
        ${components.map(
          ({ label, description, href }) => html`
            <li>
              <a
                href=${href}
                target="_blank"
                rel="noopener noreferrer"
                title="Opens documentation in a new tab."
              >
                ${label}
              </a>
              <span>${description}</span>
            </li>
          `
        )}
      </ul>
    </aside>
  `;
}
