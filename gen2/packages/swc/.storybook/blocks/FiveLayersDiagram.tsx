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

import React from 'react';

import '@adobe/spectrum-wc/components/badge/swc-badge.js';

interface Layer {
  number: number;
  name: string;
  badge: string;
  badgeVariant: string;
  packages: string;
  href: string;
}

// Ordered top to bottom: each layer reads only the layer below it.
const LAYERS: Layer[] = [
  {
    number: 5,
    name: 'Skills and hooks',
    badge: '4-step loop',
    badgeVariant: 'purple',
    packages: 'spectrum-wc skill, @adobe/spectrum-wc-hooks',
    href: '?path=/docs/ai-and-tooling-skills--docs',
  },
  {
    number: 4,
    name: 'MCP and MCP Apps',
    badge: '14 tools',
    badgeVariant: 'indigo',
    packages: 'spectrum-wc mcp, @adobe/spectrum-wc-mcp-apps',
    href: '?path=/docs/ai-and-tooling-mcp--docs',
  },
  {
    number: 3,
    name: 'CLI',
    badge: '14 commands',
    badgeVariant: 'blue',
    packages: '@adobe/spectrum-wc-cli',
    href: '?path=/docs/ai-and-tooling-cli--docs',
  },
  {
    number: 2,
    name: 'Static lint',
    badge: '22 rules',
    badgeVariant: 'cyan',
    packages: '@adobe/spectrum-wc-lint',
    href: '?path=/docs/ai-and-tooling-lint--docs',
  },
  {
    number: 1,
    name: 'Metadata',
    badge: 'Source of truth',
    badgeVariant: 'seafoam',
    packages: '@adobe/spectrum-wc-metadata, DESIGN.md, llms.txt',
    href: '?path=/docs/ai-and-tooling-design-md--docs',
  },
];

/** Flat stack of the five agent harness layers for the AI and tooling overview. */
export const FiveLayersDiagram = () => (
  <figure className="swc-FiveLayers sb-unstyled">
    <ol className="swc-FiveLayers-stack" reversed>
      {LAYERS.map((layer) => (
        <li key={layer.number} className="swc-FiveLayers-layer">
          <span className="swc-FiveLayers-number">{layer.number}</span>
          <a className="swc-FiveLayers-name" href={layer.href}>
            {layer.name}
          </a>
          {React.createElement(
            'swc-badge',
            { variant: layer.badgeVariant, subtle: true, size: 's' },
            layer.badge
          )}
          <code className="swc-FiveLayers-packages swc-Code swc-Code--sizeXS sb-unstyled">
            {layer.packages}
          </code>
        </li>
      ))}
    </ol>
    <div className="swc-FiveLayers-source">
      Component source and{' '}
      <code className="swc-Code swc-Code--sizeS sb-unstyled">--swc-*</code>{' '}
      tokens, compiled into the custom elements manifest
    </div>
    <figcaption className="swc-FiveLayers-caption">
      Each layer reads only the layer below it, so a rule fix in one place
      reaches every surface.
    </figcaption>
  </figure>
);
