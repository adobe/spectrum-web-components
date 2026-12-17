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
  gradStart: string;
  gradEnd: string;
  edgeLeft: string;
  edgeRight: string;
  accent: string;
  badgeBgLight: string;
  badgeTextLight: string;
  badgeBgDark: string;
  badgeTextDark: string;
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
    gradStart: '#F03823',
    gradEnd: '#D9299B',
    edgeLeft: '#C41D3B',
    edgeRight: '#EB3B8B',
    accent: '#D73220',
    badgeBgLight: '#FFEBE8',
    badgeTextLight: '#B72818',
    badgeBgDark: '#571107',
    badgeTextDark: '#FF9B8E',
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
    gradStart: '#C832E5',
    gradEnd: '#734BF0',
    edgeLeft: '#6A30C9',
    edgeRight: '#A64BF5',
    accent: '#893DE7',
    badgeBgLight: '#F3EBFF',
    badgeTextLight: '#6A27C9',
    badgeBgDark: '#33145C',
    badgeTextDark: '#D2B5FF',
    glyph: 'plug',
  },
  {
    id: 3,
    code: '03',
    name: 'CLI',
    badge: '14 commands',
    packages: '@adobe/spectrum-wc-cli (spectrum-wc)',
    summary: 'Deterministic commands for lookup, imports, validation, and setup.',
    readers: 'Developers, CI scripts, and shell agents',
    href: '?path=/docs/ai-and-tooling-cli--docs',
    gradStart: '#4B75FF',
    gradEnd: '#274DEA',
    edgeLeft: '#1E3FC4',
    edgeRight: '#4B75FF',
    accent: '#3B63FB',
    badgeBgLight: '#E5F0FE',
    badgeTextLight: '#274DEA',
    badgeBgDark: '#0C2175',
    badgeTextDark: '#96B5FF',
    glyph: 'terminal',
  },
  {
    id: 2,
    code: '02',
    name: 'Static lint',
    badge: '22 rules',
    packages: '@adobe/spectrum-wc-lint',
    summary: 'Checks HTML, Lit, JSX, and CSS against metadata with zero LLM calls.',
    readers: 'ESLint, CI pipelines, CLI, and hooks',
    href: '?path=/docs/ai-and-tooling-lint--docs',
    gradStart: '#22B2E6',
    gradEnd: '#007FA8',
    edgeLeft: '#04698C',
    edgeRight: '#1CA2D1',
    accent: '#0082AC',
    badgeBgLight: '#E0F5FC',
    badgeTextLight: '#04688A',
    badgeBgDark: '#053142',
    badgeTextDark: '#7AD8F7',
    glyph: 'shield',
  },
  {
    id: 1,
    code: '01',
    name: 'Metadata',
    badge: 'Single source',
    packages: '@adobe/spectrum-wc-metadata · DESIGN.md · llms.txt',
    summary: 'Compiles components, tokens, icons, examples, and migrations from CEM.',
    readers: 'Every layer above, plus context-fetching agents',
    href: '?path=/docs/ai-and-tooling-design-md--docs',
    gradStart: '#18B874',
    gradEnd: '#05834E',
    edgeLeft: '#036B42',
    edgeRight: '#11A064',
    accent: '#05834E',
    badgeBgLight: '#D7F7E1',
    badgeTextLight: '#036E45',
    badgeBgDark: '#003326',
    badgeTextDark: '#6BE0A8',
    glyph: 'layers',
  },
];

/** Builds sleek rounded isometric diamond top face + extruded glass bevels. */
function buildIsoSlab(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  h: number,
  cornerRatio = 0.11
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
    `L ${B[0]} ${B[1]}`,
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
            d="M0 -8 C0.5 -2.5 2.5 -0.5 8 0 C2.5 0.5 0.5 2.5 0 8 C-0.5 2.5 -2.5 0.5 -8 0 C-2.5 -0.5 -0.5 -2.5 0 -8 Z"
            fill={color}
          />
        </g>
      );
    case 'plug':
      return (
        <g transform={`translate(${x}, ${y})`} {...common}>
          <path d="M-3.5 -6 V-1.5 M3.5 -6 V-1.5" />
          <path d="M-5.5 -1.5 H5.5 V1.5 A5.5 5.5 0 0 1 -5.5 1.5 Z" />
          <path d="M0 7.5 V4.5" />
        </g>
      );
    case 'terminal':
      return (
        <g transform={`translate(${x}, ${y})`} {...common}>
          <path d="M-5.5 -3.5 L-1 0 L-5.5 3.5" />
          <path d="M1.5 3.5 H6.5" />
        </g>
      );
    case 'shield':
      return (
        <g transform={`translate(${x}, ${y})`} {...common}>
          <path d="M0 -7.5 L6.5 -4.5 V0 C6.5 4.2 3.5 6.8 0 8 C-3.5 6.8 -6.5 4.2 -6.5 0 V-4.5 Z" />
          <path d="M-2.8 0.5 L-0.7 2.6 L3.2 -1.8" />
        </g>
      );
    case 'layers':
      return (
        <g transform={`translate(${x}, ${y})`} {...common}>
          <path d="M0 -6.5 L7.5 -2.8 L0 0.8 L-7.5 -2.8 Z" />
          <path d="M-7.5 1.2 L0 4.8 L7.5 1.2" />
          <path d="M-7.5 5 L0 8.5 L7.5 5" />
        </g>
      );
  }
}

export const FiveLayersDiagram = () => {
  const [viewMode, setViewMode] = useState<'3d' | '2d'>('3d');
  const [activeId, setActiveId] = useState<number | null>(null);

  const selectedLayer =
    LAYERS.find((layer) => layer.id === activeId) ?? null;

  const cx = 252;
  const rx = 160;
  const ry = 44;
  const slabHeight = 12;
  const baseY = 74;
  const stepY = 82;
  const foundationY = baseY + LAYERS.length * stepY + 2;
  const foundation = buildIsoSlab(cx, foundationY, rx + 8, ry + 2, 7, 0.11);

  return (
    <figure
      className="swc-FiveLayers sb-unstyled"
      aria-label="The five layers of the Spectrum Web Components AI harness"
    >
      <div className="swc-FiveLayers-header">
        <div>
          <p className="swc-FiveLayers-eyebrow">Spectrum 2 · Agent harness</p>
          <p className="swc-FiveLayers-subtitle">
            Dependencies flow strictly upward from one source of truth. Select any layer to inspect it.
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
            viewBox="0 0 920 558"
            role="img"
            aria-label="3D isometric stack of the five SWC AI harness layers from Metadata at the base up to Skills and hooks at the top"
          >
            <defs>
              <radialGradient id="swc-fl-glow-top" cx="30%" cy="22%" r="36%">
                <stop offset="0%" stopColor="#F03823" stopOpacity="0.13" />
                <stop offset="50%" stopColor="#C832E5" stopOpacity="0.09" />
                <stop offset="100%" stopColor="#C832E5" stopOpacity="0" />
              </radialGradient>
              <radialGradient id="swc-fl-glow-bot" cx="28%" cy="72%" r="38%">
                <stop offset="0%" stopColor="#3B63FB" stopOpacity="0.12" />
                <stop offset="55%" stopColor="#18B874" stopOpacity="0.08" />
                <stop offset="100%" stopColor="#18B874" stopOpacity="0" />
              </radialGradient>

              <linearGradient
                id="swc-fl-rail"
                gradientUnits="userSpaceOnUse"
                x1="46"
                y1={foundationY}
                x2="46"
                y2={baseY}
              >
                <stop offset="0%" stopColor="#05834E" />
                <stop offset="25%" stopColor="#0082AC" />
                <stop offset="50%" stopColor="#3B63FB" />
                <stop offset="75%" stopColor="#893DE7" />
                <stop offset="100%" stopColor="#E52B4B" />
              </linearGradient>

              {LAYERS.map((layer) => (
                <React.Fragment key={`defs-${layer.id}`}>
                  <linearGradient
                    id={`swc-fl-rim-${layer.id}`}
                    x1="0%"
                    y1="0%"
                    x2="100%"
                    y2="100%"
                  >
                    <stop offset="0%" stopColor={layer.gradStart} />
                    <stop offset="100%" stopColor={layer.gradEnd} />
                  </linearGradient>
                  <linearGradient
                    id={`swc-fl-sheen-${layer.id}`}
                    x1="0%"
                    y1="0%"
                    x2="100%"
                    y2="100%"
                  >
                    <stop offset="0%" stopColor={layer.gradStart} stopOpacity="0.22" />
                    <stop offset="55%" stopColor={layer.gradEnd} stopOpacity="0.06" />
                    <stop offset="100%" stopColor={layer.gradEnd} stopOpacity="0.16" />
                  </linearGradient>
                  <linearGradient
                    id={`swc-fl-edgeR-${layer.id}`}
                    x1="0%"
                    y1="0%"
                    x2="100%"
                    y2="0%"
                  >
                    <stop offset="0%" stopColor={layer.edgeLeft} />
                    <stop offset="100%" stopColor={layer.edgeRight} />
                  </linearGradient>
                </React.Fragment>
              ))}

              <filter
                id="swc-fl-shadow"
                x="-15%"
                y="-15%"
                width="130%"
                height="150%"
              >
                <feDropShadow
                  dx="0"
                  dy="9"
                  stdDeviation="8"
                  floodColor="#000000"
                  floodOpacity="0.12"
                />
              </filter>
            </defs>

            <rect x="0" y="0" width="500" height="558" fill="url(#swc-fl-glow-top)" />
            <rect x="0" y="0" width="500" height="558" fill="url(#swc-fl-glow-bot)" />

            <g className="swc-FiveLayers-rail" aria-hidden="true">
              <line
                x1="46"
                y1={foundationY - 4}
                x2="46"
                y2={baseY + 2}
                stroke="url(#swc-fl-rail)"
                strokeWidth="2"
                strokeLinecap="round"
              />
              <polygon
                points={`46,${baseY - 9} 40.5,${baseY + 3} 51.5,${baseY + 3}`}
                fill="#E52B4B"
              />
              {[1, 2, 3, 4].map((step) => {
                const arrowY = baseY + step * stepY - stepY / 2 + 4;
                return (
                  <path
                    key={step}
                    d={`M 41.5 ${arrowY + 4} L 46 ${arrowY - 1.5} L 50.5 ${arrowY + 4}`}
                    fill="none"
                    stroke="url(#swc-fl-rail)"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                );
              })}
              <text
                x="26"
                y={(baseY + foundationY) / 2}
                textAnchor="middle"
                className="swc-FiveLayers-railLabel"
                transform={`rotate(-90 26 ${(baseY + foundationY) / 2})`}
              >
                ONE-WAY COMPILATION · NO DUPLICATE RULES
              </text>
            </g>

            <g className="swc-FiveLayers-foundation">
              <path d={foundation.leftEdge} className="swc-FiveLayers-baseEdgeLeft" />
              <path d={foundation.rightEdge} className="swc-FiveLayers-baseEdgeRight" />
              <path
                d={foundation.top}
                className="swc-FiveLayers-baseTop"
                strokeDasharray="5 4"
              />
              <text
                x={cx}
                y={foundationY + 4}
                textAnchor="middle"
                className="swc-FiveLayers-baseText"
              >
                Source + --swc-* tokens → CEM
              </text>
              <line
                x1={cx + rx + 12}
                y1={foundationY + 1}
                x2="466"
                y2={foundationY + 1}
                className="swc-FiveLayers-leaderMuted"
                strokeDasharray="4 4"
              />
              <rect
                x="472"
                y={foundationY - 18}
                width="428"
                height="38"
                rx="12"
                className="swc-FiveLayers-baseCard"
              />
              <text
                x="488"
                y={foundationY + 5}
                className="swc-FiveLayers-baseCardText"
              >
                Input: component source, Spectrum 2 tokens &amp; custom-elements.json
              </text>
            </g>

            {[...LAYERS].reverse().map((layer) => {
              const stackIndex = 5 - layer.id;
              const cy = baseY + stackIndex * stepY;
              const isActive = activeId === layer.id;
              const isDimmed = activeId !== null && !isActive;
              const lift = isActive ? -6 : 0;
              const slab = buildIsoSlab(cx, cy, rx, ry, slabHeight, 0.11);
              const innerSlab = buildIsoSlab(cx, cy, rx - 10, ry - 4, 0, 0.1);
              const cardY = cy - 31;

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
                  <g
                    className="swc-FiveLayers-slab"
                    style={{
                      transform: `translateY(${lift}px)`,
                      ['--layer-badge-bg-light' as string]: layer.badgeBgLight,
                      ['--layer-badge-text-light' as string]: layer.badgeTextLight,
                      ['--layer-badge-bg-dark' as string]: layer.badgeBgDark,
                      ['--layer-badge-text-dark' as string]: layer.badgeTextDark,
                    }}
                    filter="url(#swc-fl-shadow)"
                  >
                    <path d={slab.leftEdge} fill={layer.edgeLeft} />
                    <path
                      d={slab.rightEdge}
                      fill={`url(#swc-fl-edgeR-${layer.id})`}
                    />
                    <path d={slab.top} className="swc-FiveLayers-slabBase" />
                    <path
                      d={slab.top}
                      fill={`url(#swc-fl-sheen-${layer.id})`}
                      stroke={`url(#swc-fl-rim-${layer.id})`}
                      strokeWidth={isActive ? 2.2 : 1.4}
                    />
                    <path
                      d={innerSlab.top}
                      fill="none"
                      stroke="#FFFFFF"
                      strokeOpacity="0.32"
                      strokeWidth="0.9"
                    />

                    <g transform={`translate(${cx - 90}, ${cy})`}>
                      <rect
                        x="-16"
                        y="-10.5"
                        width="32"
                        height="21"
                        rx="10.5"
                        fill={`url(#swc-fl-rim-${layer.id})`}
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

                  <line
                    x1={cx + rx + 4}
                    y1={cy + 1 + lift}
                    x2="466"
                    y2={cy + 1}
                    stroke={layer.accent}
                    strokeWidth={isActive ? 2 : 1.25}
                    strokeOpacity={isActive ? 0.95 : 0.45}
                  />
                  <circle
                    cx={cx + rx + 4}
                    cy={cy + 1 + lift}
                    r={isActive ? 4 : 3}
                    fill={layer.accent}
                  />
                  <circle
                    cx="466"
                    cy={cy + 1}
                    r="2.75"
                    fill={layer.accent}
                    fillOpacity={isActive ? 1 : 0.65}
                  />

                  <g
                    className="swc-FiveLayers-callout"
                    style={{
                      ['--layer-badge-bg-light' as string]: layer.badgeBgLight,
                      ['--layer-badge-text-light' as string]: layer.badgeTextLight,
                      ['--layer-badge-bg-dark' as string]: layer.badgeBgDark,
                      ['--layer-badge-text-dark' as string]: layer.badgeTextDark,
                    }}
                  >
                    <rect
                      x="472"
                      y={cardY}
                      width="428"
                      height="64"
                      rx="14"
                      className="swc-FiveLayers-cardBg"
                      stroke={isActive ? layer.accent : undefined}
                      strokeWidth={isActive ? 1.8 : 1}
                    />
                    <circle
                      cx="490"
                      cy={cardY + 17}
                      r="4.5"
                      fill={`url(#swc-fl-rim-${layer.id})`}
                    />
                    <text
                      x="503"
                      y={cardY + 21}
                      className="swc-FiveLayers-cardTitle"
                    >
                      {layer.id}. {layer.name}
                    </text>
                    <g transform={`translate(886, ${cardY + 17})`}>
                      <rect
                        x="-120"
                        y="-10"
                        width="120"
                        height="20"
                        rx="6"
                        className="swc-FiveLayers-cardBadgeBg"
                      />
                      <text
                        x="-60"
                        y="3.5"
                        textAnchor="middle"
                        className="swc-FiveLayers-cardBadge"
                      >
                        {layer.badge}
                      </text>
                    </g>
                    <text
                      x="488"
                      y={cardY + 39}
                      className="swc-FiveLayers-cardPkg"
                    >
                      {layer.packages}
                    </text>
                    <text
                      x="488"
                      y={cardY + 54}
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
                  style={{
                    ['--layer-accent' as string]: layer.accent,
                    ['--layer-grad-start' as string]: layer.gradStart,
                    ['--layer-grad-end' as string]: layer.gradEnd,
                    ['--layer-badge-bg-light' as string]: layer.badgeBgLight,
                    ['--layer-badge-text-light' as string]: layer.badgeTextLight,
                    ['--layer-badge-bg-dark' as string]: layer.badgeBgDark,
                    ['--layer-badge-text-dark' as string]: layer.badgeTextDark,
                  }}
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
              style={{
                background: `linear-gradient(135deg, ${selectedLayer.gradStart}, ${selectedLayer.gradEnd})`,
              }}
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
