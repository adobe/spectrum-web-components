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

import React, { useState } from 'react';

interface LayerSpec {
  id: number;
  code: string;
  name: string;
  badge: string;
  packages: string;
  summary: string;
  readers: string;
  href: string;
  topLight: string;
  topDark: string;
  leftEdge: string;
  rightEdge: string;
  stroke: string;
  accent: string;
  badgeLight: string;
  badgeDark: string;
  glyph: 'spark' | 'plug' | 'terminal' | 'shield' | 'layers';
}

const LAYERS: LayerSpec[] = [
  {
    id: 5,
    code: '05',
    name: 'Skills and hooks',
    badge: '4-step loop',
    packages: 'spectrum-wc skill · @adobe/spectrum-wc-hooks',
    summary: 'Teaches the authoring workflow, then validates every agent edit.',
    readers: 'Coding agents during a task',
    href: '?path=/docs/ai-and-tooling-skills--docs',
    topLight: '#FDF2FA',
    topDark: '#3A1934',
    leftEdge: '#A91F93',
    rightEdge: '#D83BC0',
    stroke: '#C82CB0',
    accent: '#C027A8',
    badgeLight: '#A91F93',
    badgeDark: '#F78CE6',
    glyph: 'spark',
  },
  {
    id: 4,
    code: '04',
    name: 'MCP and MCP Apps',
    badge: '14 tools · 3 previews',
    packages: 'spectrum-wc mcp · @adobe/spectrum-wc-mcp-apps',
    summary: 'Exposes tools, prompts, and sandboxed live previews over MCP.',
    readers: 'Claude Code, Copilot, Cursor, Codex',
    href: '?path=/docs/ai-and-tooling-mcp--docs',
    topLight: '#F4F1FF',
    topDark: '#261C45',
    leftEdge: '#5B2DC2',
    rightEdge: '#8354F2',
    stroke: '#7A43E8',
    accent: '#7A43E8',
    badgeLight: '#6330D4',
    badgeDark: '#BFA3FF',
    glyph: 'plug',
  },
  {
    id: 3,
    code: '03',
    name: 'CLI',
    badge: '14 commands',
    packages: '@adobe/spectrum-wc-cli (spectrum-wc)',
    summary:
      'Deterministic commands for lookup, imports, validation, and setup.',
    readers: 'Developers, CI scripts, and shell agents',
    href: '?path=/docs/ai-and-tooling-cli--docs',
    topLight: '#EFF4FF',
    topDark: '#172347',
    leftEdge: '#2749CE',
    rightEdge: '#4B72FF',
    stroke: '#3B63FB',
    accent: '#3B63FB',
    badgeLight: '#284CD8',
    badgeDark: '#8AA8FF',
    glyph: 'terminal',
  },
  {
    id: 2,
    code: '02',
    name: 'Static lint',
    badge: '22 rules',
    packages: '@adobe/spectrum-wc-lint',
    summary:
      'Checks HTML, Lit, JSX, and CSS against metadata with zero LLM calls.',
    readers: 'ESLint, CI pipelines, CLI, and hooks',
    href: '?path=/docs/ai-and-tooling-lint--docs',
    topLight: '#ECF8FC',
    topDark: '#122E3B',
    leftEdge: '#06668A',
    rightEdge: '#1593BF',
    stroke: '#0B83AE',
    accent: '#0B83AE',
    badgeLight: '#076E94',
    badgeDark: '#5ED0F7',
    glyph: 'shield',
  },
  {
    id: 1,
    code: '01',
    name: 'Metadata',
    badge: 'Single source',
    packages: '@adobe/spectrum-wc-metadata · DESIGN.md · llms.txt',
    summary:
      'Compiles components, tokens, icons, examples, and migrations from CEM.',
    readers: 'Every layer above, plus context-fetching agents',
    href: '?path=/docs/ai-and-tooling-design-md--docs',
    topLight: '#ECF9F5',
    topDark: '#103029',
    leftEdge: '#056A58',
    rightEdge: '#129880',
    stroke: '#07826C',
    accent: '#07826C',
    badgeLight: '#056E5B',
    badgeDark: '#4DE0C1',
    glyph: 'layers',
  },
];

/** Builds rounded isometric diamond top face plus left and right extruded 3D edges. */
function buildIsoSlab(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  h: number,
  cornerRatio = 0.08
) {
  const t = cornerRatio;
  const lerp = (x1: number, y1: number, x2: number, y2: number, k: number) => [
    +(x1 + (x2 - x1) * k).toFixed(2),
    +(y1 + (y2 - y1) * k).toFixed(2),
  ];

  const T = [cx, cy - ry];
  const R = [cx + rx, cy];
  const B = [cx, cy + ry];
  const L = [cx - rx, cy];

  const TR1 = lerp(T[0], T[1], R[0], R[1], t);
  const TR2 = lerp(T[0], T[1], R[0], R[1], 1 - t);
  const RB1 = lerp(R[0], R[1], B[0], B[1], t);
  const RB2 = lerp(R[0], R[1], B[0], B[1], 1 - t);
  const BL1 = lerp(B[0], B[1], L[0], L[1], t);
  const BL2 = lerp(B[0], B[1], L[0], L[1], 1 - t);
  const LT1 = lerp(L[0], L[1], T[0], T[1], t);
  const LT2 = lerp(L[0], L[1], T[0], T[1], 1 - t);

  const top = [
    `M ${TR1[0]} ${TR1[1]}`,
    `L ${TR2[0]} ${TR2[1]}`,
    `Q ${R[0]} ${R[1]} ${RB1[0]} ${RB1[1]}`,
    `L ${RB2[0]} ${RB2[1]}`,
    `Q ${B[0]} ${B[1]} ${BL1[0]} ${BL1[1]}`,
    `L ${BL2[0]} ${BL2[1]}`,
    `Q ${L[0]} ${L[1]} ${LT1[0]} ${LT1[1]}`,
    `L ${LT2[0]} ${LT2[1]}`,
    `Q ${T[0]} ${T[1]} ${TR1[0]} ${TR1[1]}`,
    'Z',
  ].join(' ');

  const leftEdge = [
    `M ${L[0]} ${L[1]}`,
    `Q ${L[0]} ${L[1] + 2} ${BL2[0]} ${BL2[1]}`,
    `L ${BL1[0]} ${BL1[1]}`,
    `Q ${B[0]} ${B[1]} ${B[0]} ${B[1]}`,
    `L ${B[0]} ${B[1] + h}`,
    `L ${BL1[0]} ${BL1[1] + h}`,
    `L ${BL2[0]} ${BL2[1] + h}`,
    `Q ${L[0]} ${L[1] + h + 2} ${L[0]} ${L[1] + h}`,
    'Z',
  ].join(' ');

  const rightEdge = [
    `M ${B[0]} ${B[1]}`,
    `L ${RB2[0]} ${RB2[1]}`,
    `L ${RB1[0]} ${RB1[1]}`,
    `Q ${R[0]} ${R[1] + 2} ${R[0]} ${R[1]}`,
    `L ${R[0]} ${R[1] + h}`,
    `Q ${R[0]} ${R[1] + h + 2} ${RB1[0]} ${RB1[1] + h}`,
    `L ${RB2[0]} ${RB2[1] + h}`,
    `L ${B[0]} ${B[1] + h}`,
    'Z',
  ].join(' ');

  return { top, leftEdge, rightEdge };
}

function renderLayerGlyph(
  glyph: LayerSpec['glyph'],
  x: number,
  y: number,
  color: string
) {
  const common = {
    fill: 'none',
    stroke: color,
    strokeWidth: 1.75,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
  };
  switch (glyph) {
    case 'spark':
      return (
        <g transform={`translate(${x}, ${y})`}>
          <path
            d="M0 -8 L2.2 -2.2 L8 0 L2.2 2.2 L0 8 L-2.2 2.2 L-8 0 L-2.2 -2.2 Z"
            fill={color}
            opacity="0.9"
          />
        </g>
      );
    case 'plug':
      return (
        <g transform={`translate(${x}, ${y})`} {...common}>
          <path d="M-4 -6 V-1 M4 -6 V-1" />
          <path d="M-6 -1 H6 V2 A6 6 0 0 1 -6 2 Z" />
          <path d="M0 8 V5" />
        </g>
      );
    case 'terminal':
      return (
        <g transform={`translate(${x}, ${y})`} {...common}>
          <path d="M-6 -4 L-1 0 L-6 4" />
          <path d="M1 4 H7" />
        </g>
      );
    case 'shield':
      return (
        <g transform={`translate(${x}, ${y})`} {...common}>
          <path d="M0 -8 L7 -5 V0 C7 4.5 3.8 7 0 8.5 C-3.8 7 -7 4.5 -7 0 V-5 Z" />
          <path d="M-3 0.5 L-0.8 2.8 L3.5 -2" />
        </g>
      );
    case 'layers':
      return (
        <g transform={`translate(${x}, ${y})`} {...common}>
          <path d="M0 -7 L8 -3 L0 1 L-8 -3 Z" />
          <path d="M-8 1 L0 5 L8 1" />
          <path d="M-8 5 L0 9 L8 5" />
        </g>
      );
  }
}

export const FiveLayersDiagram = () => {
  const [viewMode, setViewMode] = useState<'3d' | '2d'>('3d');
  const [activeId, setActiveId] = useState<number | null>(null);

  const selectedLayer = LAYERS.find((layer) => layer.id === activeId) ?? null;

  const cx = 258;
  const rx = 160;
  const ry = 44;
  const slabHeight = 15;
  const baseY = 76;
  const stepY = 82;
  const foundationY = baseY + LAYERS.length * stepY + 2;
  const foundation = buildIsoSlab(cx, foundationY, rx + 8, ry + 2, 9, 0.08);

  return (
    <figure
      className="swc-FiveLayers sb-unstyled"
      aria-label="The five layers of the Spectrum Web Components AI harness"
    >
      <div className="swc-FiveLayers-header">
        <div>
          <p className="swc-FiveLayers-eyebrow">Policy compiler architecture</p>
          <p className="swc-FiveLayers-subtitle">
            Dependencies flow strictly upward from one source of truth. Select
            any layer to inspect it.
          </p>
        </div>
        <div
          className="swc-FiveLayers-toggle"
          role="group"
          aria-label="Diagram projection"
        >
          <button
            type="button"
            className="swc-FiveLayers-toggleBtn"
            aria-pressed={viewMode === '3d'}
            onClick={() => setViewMode('3d')}
          >
            3D isometric
          </button>
          <button
            type="button"
            className="swc-FiveLayers-toggleBtn"
            aria-pressed={viewMode === '2d'}
            onClick={() => setViewMode('2d')}
          >
            2D stack
          </button>
        </div>
      </div>

      {viewMode === '3d' ? (
        <div className="swc-FiveLayers-canvas">
          <svg
            className="swc-FiveLayers-svg"
            viewBox="0 0 920 560"
            role="img"
            aria-label="3D isometric stack of the five SWC AI harness layers from Metadata at the base up to Skills and hooks at the top"
          >
            <defs>
              <linearGradient
                id="swc-fl-rail"
                gradientUnits="userSpaceOnUse"
                x1="54"
                y1={foundationY}
                x2="54"
                y2={baseY}
              >
                <stop offset="0%" stopColor="#07826C" />
                <stop offset="25%" stopColor="#0B83AE" />
                <stop offset="50%" stopColor="#3B63FB" />
                <stop offset="75%" stopColor="#7A43E8" />
                <stop offset="100%" stopColor="#C027A8" />
              </linearGradient>
              <filter
                id="swc-fl-shadow"
                x="-15%"
                y="-15%"
                width="130%"
                height="145%"
              >
                <feDropShadow
                  dx="0"
                  dy="8"
                  stdDeviation="6"
                  floodColor="#0B1220"
                  floodOpacity="0.14"
                />
              </filter>
            </defs>

            {/* Left one-way dependency rail */}
            <g className="swc-FiveLayers-rail" aria-hidden="true">
              <line
                x1="54"
                y1={foundationY - 4}
                x2="54"
                y2={baseY + 2}
                stroke="url(#swc-fl-rail)"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
              <polygon
                points={`54,${baseY - 10} 48,${baseY + 3} 60,${baseY + 3}`}
                fill="#C027A8"
              />
              {[1, 2, 3, 4].map((step) => {
                const arrowY = baseY + step * stepY - stepY / 2 + 6;
                return (
                  <path
                    key={step}
                    d={`M 49 ${arrowY + 4} L 54 ${arrowY - 2} L 59 ${arrowY + 4}`}
                    fill="none"
                    stroke="url(#swc-fl-rail)"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                );
              })}
              <text
                x="34"
                y={(baseY + foundationY) / 2}
                textAnchor="middle"
                className="swc-FiveLayers-railLabel"
                transform={`rotate(-90 34 ${(baseY + foundationY) / 2})`}
              >
                ONE-WAY COMPILATION · NO DUPLICATE RULES
              </text>
            </g>

            {/* Foundation baseplate: Component source + tokens -> CEM */}
            <g className="swc-FiveLayers-foundation">
              <path
                d={foundation.leftEdge}
                className="swc-FiveLayers-baseEdgeLeft"
              />
              <path
                d={foundation.rightEdge}
                className="swc-FiveLayers-baseEdgeRight"
              />
              <path
                d={foundation.top}
                className="swc-FiveLayers-baseTop"
                strokeDasharray="6 4"
              />
              <text
                x={cx}
                y={foundationY + 5}
                textAnchor="middle"
                className="swc-FiveLayers-baseText"
              >
                Source + --swc-* tokens → CEM
              </text>
              <line
                x1={cx + rx + 12}
                y1={foundationY + 2}
                x2="472"
                y2={foundationY + 2}
                className="swc-FiveLayers-leaderMuted"
                strokeDasharray="4 4"
              />
              <rect
                x="476"
                y={foundationY - 18}
                width="420"
                height="38"
                rx="10"
                className="swc-FiveLayers-baseCard"
              />
              <text
                x="492"
                y={foundationY + 5}
                className="swc-FiveLayers-baseCardText"
              >
                Input: component source, design tokens &amp;
                custom-elements.json
              </text>
            </g>

            {/* Render layers bottom-to-top so upper slabs overlap lower ones naturally */}
            {[...LAYERS].reverse().map((layer) => {
              const stackIndex = 5 - layer.id; // 0 = top (Layer 5), 4 = bottom (Layer 1)
              const cy = baseY + stackIndex * stepY;
              const isActive = activeId === layer.id;
              const isDimmed = activeId !== null && !isActive;
              const lift = isActive ? -7 : 0;
              const slab = buildIsoSlab(cx, cy, rx, ry, slabHeight, 0.09);
              const innerSlab = buildIsoSlab(cx, cy, rx - 14, ry - 6, 0, 0.08);
              const cardY = cy - 30;

              return (
                <g
                  key={layer.id}
                  className={`swc-FiveLayers-layer ${isActive ? 'is-active' : ''} ${isDimmed ? 'is-dimmed' : ''}`}
                  tabIndex={0}
                  role="button"
                  aria-pressed={isActive}
                  aria-label={`Layer ${layer.id}: ${layer.name}. ${layer.summary}`}
                  onMouseEnter={() => setActiveId(layer.id)}
                  onMouseLeave={() => setActiveId(null)}
                  onFocus={() => setActiveId(layer.id)}
                  onBlur={() => setActiveId(null)}
                  onClick={() =>
                    setActiveId((prev) => (prev === layer.id ? null : layer.id))
                  }
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      setActiveId((prev) =>
                        prev === layer.id ? null : layer.id
                      );
                    }
                  }}
                >
                  {/* Animated 3D isometric slab */}
                  <g
                    className="swc-FiveLayers-slab"
                    style={{
                      transform: `translateY(${lift}px)`,
                      ['--layer-top-light' as string]: layer.topLight,
                      ['--layer-top-dark' as string]: layer.topDark,
                    }}
                    filter="url(#swc-fl-shadow)"
                  >
                    <path d={slab.leftEdge} fill={layer.leftEdge} />
                    <path d={slab.rightEdge} fill={layer.rightEdge} />
                    <path
                      d={slab.top}
                      className="swc-FiveLayers-slabTop"
                      stroke={layer.stroke}
                      strokeWidth={isActive ? 2.2 : 1.5}
                    />
                    <path
                      d={innerSlab.top}
                      fill="none"
                      stroke={layer.stroke}
                      strokeOpacity="0.22"
                      strokeWidth="1"
                    />

                    {/* Subtle front-face layer number chip on top slab */}
                    <g transform={`translate(${cx - 88}, ${cy + 1})`}>
                      <rect
                        x="-17"
                        y="-11"
                        width="34"
                        height="22"
                        rx="11"
                        fill={layer.accent}
                      />
                      <text
                        x="0"
                        y="3.5"
                        textAnchor="middle"
                        className="swc-FiveLayers-slabNum"
                      >
                        {layer.code}
                      </text>
                    </g>

                    {/* Isometric center label & icon */}
                    {renderLayerGlyph(layer.glyph, cx + 92, cy, layer.accent)}
                    <text
                      x={cx + 2}
                      y={cy + 4}
                      textAnchor="middle"
                      className="swc-FiveLayers-slabTitle"
                    >
                      {layer.name}
                    </text>
                  </g>

                  {/* Connector leader line */}
                  <line
                    x1={cx + rx + 4}
                    y1={cy + 2 + lift}
                    x2="472"
                    y2={cy + 2}
                    stroke={layer.stroke}
                    strokeWidth={isActive ? 2.2 : 1.4}
                    strokeOpacity={isActive ? 1 : 0.65}
                  />
                  <circle
                    cx={cx + rx + 4}
                    cy={cy + 2 + lift}
                    r={isActive ? 4.5 : 3.5}
                    fill={layer.accent}
                  />
                  <circle cx="472" cy={cy + 2} r="3" fill={layer.accent} />

                  {/* Right-hand callout card */}
                  <g
                    className="swc-FiveLayers-callout"
                    style={{
                      ['--layer-badge-light' as string]: layer.badgeLight,
                      ['--layer-badge-dark' as string]: layer.badgeDark,
                    }}
                  >
                    <rect
                      x="476"
                      y={cardY}
                      width="420"
                      height="64"
                      rx="12"
                      className="swc-FiveLayers-cardBg"
                      stroke={isActive ? layer.accent : undefined}
                      strokeWidth={isActive ? 2 : 1}
                    />
                    <rect
                      x="476"
                      y={cardY + 10}
                      width="4"
                      height="44"
                      rx="2"
                      fill={layer.accent}
                    />
                    <text
                      x="492"
                      y={cardY + 21}
                      className="swc-FiveLayers-cardTitle"
                    >
                      {layer.id}. {layer.name}
                    </text>
                    <g transform={`translate(882, ${cardY + 17})`}>
                      <rect
                        x="-124"
                        y="-10"
                        width="124"
                        height="20"
                        rx="10"
                        fill={layer.accent}
                        fillOpacity="0.16"
                      />
                      <text
                        x="-62"
                        y="3.5"
                        textAnchor="middle"
                        className="swc-FiveLayers-cardBadge"
                      >
                        {layer.badge}
                      </text>
                    </g>
                    <text
                      x="492"
                      y={cardY + 38}
                      className="swc-FiveLayers-cardPkg"
                    >
                      {layer.packages}
                    </text>
                    <text
                      x="492"
                      y={cardY + 53}
                      className="swc-FiveLayers-cardDesc"
                    >
                      {layer.summary}
                    </text>
                  </g>
                </g>
              );
            })}
          </svg>
        </div>
      ) : (
        <div className="swc-FiveLayers-stack2d">
          {LAYERS.map((layer, index) => {
            const isActive = activeId === layer.id;
            return (
              <React.Fragment key={layer.id}>
                <button
                  type="button"
                  className={`swc-FiveLayers-band ${isActive ? 'is-active' : ''}`}
                  style={{ ['--layer-accent' as string]: layer.accent }}
                  aria-pressed={isActive}
                  onMouseEnter={() => setActiveId(layer.id)}
                  onMouseLeave={() => setActiveId(null)}
                  onClick={() =>
                    setActiveId((prev) => (prev === layer.id ? null : layer.id))
                  }
                >
                  <span className="swc-FiveLayers-bandNum">{layer.code}</span>
                  <span className="swc-FiveLayers-bandMain">
                    <span className="swc-FiveLayers-bandTop">
                      <strong>{layer.name}</strong>
                      <span className="swc-FiveLayers-bandBadge">
                        {layer.badge}
                      </span>
                    </span>
                    <code className="swc-FiveLayers-bandPkg">
                      {layer.packages}
                    </code>
                    <span className="swc-FiveLayers-bandDesc">
                      {layer.summary}
                    </span>
                  </span>
                </button>
                {index < LAYERS.length - 1 && (
                  <div className="swc-FiveLayers-arrow" aria-hidden="true">
                    ↑
                  </div>
                )}
              </React.Fragment>
            );
          })}
          <div className="swc-FiveLayers-arrow" aria-hidden="true">
            ↑
          </div>
          <div className="swc-FiveLayers-baseBand">
            <strong>Input foundation:</strong> Component source +{' '}
            <code>--swc-*</code> design tokens → Custom Elements Manifest (CEM)
          </div>
        </div>
      )}

      <figcaption className="swc-FiveLayers-inspector" aria-live="polite">
        {selectedLayer ? (
          <>
            <span
              className="swc-FiveLayers-inspectorDot"
              style={{ background: selectedLayer.accent }}
            />
            <span>
              <strong>
                Layer {selectedLayer.id} ({selectedLayer.name}):
              </strong>{' '}
              Read by {selectedLayer.readers.toLowerCase()}.{' '}
              <a
                className="swc-FiveLayers-inspectorLink"
                href={selectedLayer.href}
              >
                Open {selectedLayer.name.toLowerCase()} docs →
              </a>
            </span>
          </>
        ) : (
          <span>
            Each layer reads only the layer beneath it. For example,{' '}
            <code>spectrum-wc api.validate</code>, the <code>api_validate</code>{' '}
            MCP tool, and the post-edit hook all call{' '}
            <code>@adobe/spectrum-wc-lint</code>, so one rule fix reaches every
            surface.
          </span>
        )}
      </figcaption>
    </figure>
  );
};
