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

import { createClientBridgeScript } from '../client-bridge.js';
import {
  escapeCodeText,
  escapeHtml,
  normalizeScale,
  normalizeTheme,
  renderAppHeader,
  safeJsonForScript,
  scaleToThemeClass,
  SHARED_SWC_APP_CSS,
  SHARED_TOOLBAR_RUNTIME_JS,
} from '../shared-styles.js';

export const ICONS_BROWSER_URI = 'ui://swc/icons-browser';

export const ICON_PREVIEW_SIZES = Object.freeze(['s', 'm', 'l', 'xl']);

/**
 * Authentic Spectrum 2 workflow icons (`@adobe/spectrum-wc-icons`) and UI icons
 * (`<swc-ui-icon>`) with official vector paths for zero-build rendering.
 */
export const DEFAULT_SWC_ICONS = Object.freeze([
  // Workflow icons (@adobe/spectrum-wc-icons)
  Object.freeze({
    name: 'add',
    kind: 'workflow',
    category: 'actions',
    tag: 'swc-icon-add',
    importPath: '@adobe/spectrum-wc-icons/swc-icon-add.js',
    svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path fill="var(--swc-icon-color, currentColor)" d="M16.25 9.25h-5.5v-5.5a.75.75 0 0 0-1.5 0v5.5h-5.5a.75.75 0 0 0 0 1.5h5.5v5.5a.75.75 0 0 0 1.5 0v-5.5h5.5a.75.75 0 0 0 0-1.5"/></svg>',
  }),
  Object.freeze({
    name: 'add-circle',
    kind: 'workflow',
    category: 'actions',
    tag: 'swc-icon-add-circle',
    importPath: '@adobe/spectrum-wc-icons/swc-icon-add-circle.js',
    svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path fill="var(--swc-icon-color, currentColor)" d="M10 18.78c-4.825 0-8.75-3.926-8.75-8.75S5.175 1.28 10 1.28s8.75 3.924 8.75 8.75-3.925 8.75-8.75 8.75m0-16c-3.998 0-7.25 3.251-7.25 7.25s3.252 7.25 7.25 7.25 7.25-3.253 7.25-7.25S13.998 2.78 10 2.78"/><path fill="var(--swc-icon-color, currentColor)" d="M13.25 9.25h-2.5v-2.5a.75.75 0 0 0-1.5 0v2.5h-2.5a.75.75 0 0 0 0 1.5h2.5v2.5a.75.75 0 0 0 1.5 0v-2.5h2.5a.75.75 0 0 0 0-1.5"/></svg>',
  }),
  Object.freeze({
    name: 'ai-chat-conversation',
    kind: 'workflow',
    category: 'ai',
    tag: 'swc-icon-ai-chat-conversation',
    importPath: '@adobe/spectrum-wc-icons/swc-icon-ai-chat-conversation.js',
    svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path fill="var(--swc-icon-color, currentColor)" d="M2.305 2.197C2.305 1.133 2.437 1 3.5 1s1.195.133 1.195 1.197c0 1.063-.132 1.196-1.195 1.196S2.305 3.26 2.305 2.197M4.61 4.5c0-1.064.132-1.196 1.195-1.196S7 3.436 7 4.5s-.133 1.197-1.195 1.197S4.609 5.564 4.609 4.5M0 4.5c0-1.064.133-1.196 1.195-1.196s1.196.132 1.196 1.196-.133 1.197-1.196 1.197S0 5.564 0 4.5m2.305 2.304c0-1.064.132-1.197 1.195-1.197s1.195.133 1.195 1.197C4.695 7.867 4.563 8 3.5 8s-1.195-.133-1.195-1.196M3.75 19a.75.75 0 0 1-.75-.75v-2.5a3.26 3.26 0 0 1-2-3v-2.5a.75.75 0 0 1 1.5 0v2.5c0 .83.589 1.55 1.4 1.715a.75.75 0 0 1 .6.735v1.24l1.72-1.72a.75.75 0 0 1 .53-.22h3c.965 0 1.75-.785 1.75-1.75v-2.5c0-.965-.785-1.75-1.75-1.75H8.177a.75.75 0 0 1 0-1.5H9.75A3.254 3.254 0 0 1 13 10.25v2.5A3.254 3.254 0 0 1 9.75 16H7.06l-2.78 2.78a.75.75 0 0 1-.53.22"/><path fill="var(--swc-icon-color, currentColor)" d="M16.25 14a.75.75 0 0 1-.526-.215l-1.402-1.378a.75.75 0 0 1 1.052-1.07l.126.125V10.2a.75.75 0 0 1 .6-.735 1.755 1.755 0 0 0 1.4-1.715v-2.5c0-.965-.785-1.75-1.75-1.75h-5.352a.75.75 0 0 1 0-1.5h5.352A3.254 3.254 0 0 1 19 5.25v2.5a3.26 3.26 0 0 1-2 3v2.5a.75.75 0 0 1-.75.75"/></svg>',
  }),
  Object.freeze({
    name: 'ai-mark',
    kind: 'workflow',
    category: 'ai',
    tag: 'swc-icon-ai-mark',
    importPath: '@adobe/spectrum-wc-icons/swc-icon-ai-mark.js',
    svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path fill="var(--swc-icon-color, currentColor)" d="M10 4c1.32 0 1.5-.18 1.5-1.5S11.32 1 10 1s-1.5.18-1.5 1.5S8.68 4 10 4m-7.5 7.51c1.329 0 1.51-.181 1.51-1.51S3.83 8.49 2.5 8.49.99 8.67.99 10s.181 1.51 1.51 1.51m15 0c1.329 0 1.51-.181 1.51-1.51s-.181-1.51-1.51-1.51-1.51.181-1.51 1.51.181 1.51 1.51 1.51m-7.5 7.5c1.329 0 1.51-.181 1.51-1.51s-.181-1.51-1.51-1.51-1.51.181-1.51 1.51.181 1.51 1.51 1.51M6.02 4.51C6.02 3.181 5.84 3 4.51 3S3 3.181 3 4.51s.181 1.51 1.51 1.51h.705c.523 0 .786.102.786.666v.704c0 1.228.161 1.39 1.39 1.39S8.78 8.618 8.78 7.39s-.162-1.389-1.39-1.389h-.704c-.383 0-.666-.263-.666-.786zm7.96.705c0 .523-.283.786-.666.786h-.704c-1.228 0-1.39.161-1.39 1.39 0 1.227.162 1.389 1.39 1.389s1.389-.162 1.389-1.39v-.704c0-.564.263-.666.786-.666h.705c1.329 0 1.51-.181 1.51-1.51S16.819 3 15.49 3s-1.51.181-1.51 1.51zm-7.96 9.57c0-.523.283-.786.666-.786h.704c1.228 0 1.39-.161 1.39-1.39s-.162-1.389-1.39-1.389-1.389.162-1.389 1.39v.704c0 .564-.263.666-.786.666H4.51c-1.329 0-1.51.181-1.51 1.51S3.181 17 4.51 17s1.51-.181 1.51-1.51zm7.96.705c0 1.329.181 1.51 1.51 1.51S17 16.819 17 15.49s-.181-1.51-1.51-1.51h-.705c-.523 0-.786-.102-.786-.666v-.704c0-1.228-.161-1.39-1.39-1.39-1.227 0-1.389.162-1.389 1.39s.162 1.389 1.39 1.389h.704c.383 0 .666.263.666.786z"/></svg>',
  }),
  Object.freeze({
    name: 'alert-triangle',
    kind: 'workflow',
    category: 'status',
    tag: 'swc-icon-alert-triangle',
    importPath: '@adobe/spectrum-wc-icons/swc-icon-alert-triangle.js',
    svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path fill="var(--swc-icon-color, currentColor)" d="M10 15.123a.9.9 0 0 1-.627-.228.956.956 0 0 1 0-1.285.87.87 0 0 1 .626-.234c.237-.01.466.08.633.247a.86.86 0 0 1 .242.627.88.88 0 0 1-.228.639.86.86 0 0 1-.647.234M10 11.75a.75.75 0 0 1-.75-.75V7a.75.75 0 0 1 1.5 0v4a.75.75 0 0 1-.75.75"/><path fill="var(--swc-icon-color, currentColor)" d="M16.733 18H3.267c-.8 0-1.523-.41-1.933-1.098s-.427-1.518-.046-2.222L8.02 2.232a2.248 2.248 0 0 1 3.958 0l6.733 12.448c.381.704.364 1.535-.046 2.222S17.534 18 16.733 18M10 2.553a.73.73 0 0 0-.66.392L2.607 15.393a.74.74 0 0 0 .016.74.74.74 0 0 0 .644.367h13.466a.74.74 0 0 0 .644-.366.74.74 0 0 0 .016-.741L10.66 2.945a.73.73 0 0 0-.66-.392"/></svg>',
  }),
  Object.freeze({
    name: 'bell',
    kind: 'workflow',
    category: 'status',
    tag: 'swc-icon-bell',
    importPath: '@adobe/spectrum-wc-icons/swc-icon-bell.js',
    svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path fill="var(--swc-icon-color, currentColor)" d="M17.786 12.676q-.253-.462-.511-.903c-.827-1.434-1.541-2.672-1.541-4.62 0-3.119-2.538-5.657-5.657-5.657S4.419 4.034 4.419 7.153c0 1.767-.758 3.05-1.562 4.406-.22.372-.441.746-.649 1.13a2.21 2.21 0 0 0 .05 2.205 2.24 2.24 0 0 0 1.94 1.102H7.25c0 1.517 1.233 2.75 2.75 2.75s2.75-1.233 2.75-2.75h3.055c.803 0 1.528-.413 1.939-1.105a2.22 2.22 0 0 0 .042-2.215M10 17.246c-.69 0-1.25-.56-1.25-1.25h2.5c0 .69-.561 1.25-1.25 1.25m6.454-3.121a.75.75 0 0 1-.65.371H4.198a.75.75 0 0 1-.65-.371.72.72 0 0 1-.019-.723c.199-.368.41-.724.62-1.079.871-1.47 1.771-2.992 1.771-5.17 0-2.254 1.904-4.157 4.158-4.157s4.157 1.903 4.157 4.157c0 2.349.885 3.884 1.742 5.37.164.285.33.573.493.872.18.33.05.62-.015.73"/></svg>',
  }),
  Object.freeze({
    name: 'calendar',
    kind: 'workflow',
    category: 'objects',
    tag: 'swc-icon-calendar',
    importPath: '@adobe/spectrum-wc-icons/swc-icon-calendar.js',
    svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path fill="var(--swc-icon-color, currentColor)" d="M15.75 3h-2V2a.75.75 0 0 0-1.5 0v1h-4.5V2a.75.75 0 0 0-1.5 0v1h-2C3.01 3 2 4.01 2 5.25v10.5C2 16.99 3.01 18 4.25 18h11.5c1.24 0 2.25-1.01 2.25-2.25V5.25C18 4.01 16.99 3 15.75 3M4.25 4.5h2V5a.75.75 0 0 0 1.5 0v-.5h4.5V5a.75.75 0 0 0 1.5 0v-.5h2a.75.75 0 0 1 .75.75V7h-13V5.25a.75.75 0 0 1 .75-.75m11.5 12H4.25a.75.75 0 0 1-.75-.75V8.5h13v7.25a.75.75 0 0 1-.75.75"/><rect width="2" height="2" x="5" y="10" fill="var(--swc-icon-color, currentColor)" rx="1" ry="1"/><rect width="2" height="2" x="9" y="10" fill="var(--swc-icon-color, currentColor)" rx="1" ry="1"/><rect width="2" height="2" x="13" y="10" fill="var(--swc-icon-color, currentColor)" rx="1" ry="1"/><rect width="2" height="2" x="5" y="13" fill="var(--swc-icon-color, currentColor)" rx="1" ry="1"/><rect width="2" height="2" x="9" y="13" fill="var(--swc-icon-color, currentColor)" rx="1" ry="1"/><rect width="2" height="2" x="13" y="13" fill="var(--swc-icon-color, currentColor)" rx="1" ry="1"/></svg>',
  }),
  Object.freeze({
    name: 'checkmark-circle',
    kind: 'workflow',
    category: 'status',
    tag: 'swc-icon-checkmark-circle',
    importPath: '@adobe/spectrum-wc-icons/swc-icon-checkmark-circle.js',
    svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path fill="var(--swc-icon-color, currentColor)" d="M10 18.75c-4.825 0-8.75-3.925-8.75-8.75S5.175 1.25 10 1.25s8.75 3.925 8.75 8.75-3.925 8.75-8.75 8.75m0-16c-3.998 0-7.25 3.252-7.25 7.25s3.252 7.25 7.25 7.25 7.25-3.252 7.25-7.25S13.998 2.75 10 2.75"/><path fill="var(--swc-icon-color, currentColor)" d="M9.223 13.5a.75.75 0 0 1-.558-.248l-2.51-2.792A.75.75 0 0 1 7.27 9.456l1.893 2.107 3.487-4.756a.75.75 0 1 1 1.209.887l-4.032 5.5a.75.75 0 0 1-.567.305z"/></svg>',
  }),
  Object.freeze({
    name: 'code',
    kind: 'workflow',
    category: 'development',
    tag: 'swc-icon-code',
    importPath: '@adobe/spectrum-wc-icons/swc-icon-code.js',
    svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path fill="var(--swc-icon-color, currentColor)" d="M5.5 14.5a.75.75 0 0 1-.53-.22l-3.75-3.75a.75.75 0 0 1 0-1.06l3.75-3.75a.75.75 0 1 1 1.06 1.06L2.81 10l3.22 3.22a.75.75 0 0 1-.53 1.28m9 0a.75.75 0 0 1-.53-1.28L17.19 10l-3.22-3.22a.75.75 0 1 1 1.06-1.06l3.75 3.75a.75.75 0 0 1 0 1.06l-3.75 3.75a.75.75 0 0 1-.53.22M8.229 18a.75.75 0 0 1-.73-.926l3.5-14.5a.76.76 0 0 1 .904-.553.75.75 0 0 1 .554.905l-3.5 14.5a.75.75 0 0 1-.728.574"/></svg>',
  }),
  Object.freeze({
    name: 'copy',
    kind: 'workflow',
    category: 'actions',
    tag: 'swc-icon-copy',
    importPath: '@adobe/spectrum-wc-icons/swc-icon-copy.js',
    svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path fill="var(--swc-icon-color, currentColor)" d="M11.75 18h-7.5C3.01 18 2 16.99 2 15.75v-7.5C2 7.01 3.01 6 4.25 6a.75.75 0 0 1 0 1.5.75.75 0 0 0-.75.75v7.5c0 .413.337.75.75.75h7.5c.413 0 .75-.337.75-.75a.75.75 0 0 1 1.5 0c0 1.24-1.01 2.25-2.25 2.25m-5-13A.75.75 0 0 1 6 4.25C6 3.01 7.01 2 8.25 2a.75.75 0 0 1 0 1.5.75.75 0 0 0-.75.75.75.75 0 0 1-.75.75M13 3.5h-2A.75.75 0 0 1 11 2h2a.75.75 0 0 1 0 1.5"/><path fill="var(--swc-icon-color, currentColor)" d="M13 14h-2a.75.75 0 0 1 0-1.5h2a.75.75 0 0 1 0 1.5m2.75 0a.75.75 0 0 1 0-1.5c.413 0 .75-.337.75-.75a.75.75 0 0 1 1.5 0c0 1.24-1.01 2.25-2.25 2.25m1.5-9a.75.75 0 0 1-.75-.75.75.75 0 0 0-.75-.75.75.75 0 0 1 0-1.5C16.99 2 18 3.01 18 4.25a.75.75 0 0 1-.75.75m0 4.75A.75.75 0 0 1 16.5 9V7A.75.75 0 0 1 18 7v2a.75.75 0 0 1-.75.75m-10.5 0A.75.75 0 0 1 6 9V7a.75.75 0 0 1 1.5 0v2a.75.75 0 0 1-.75.75M8.25 14C7.01 14 6 12.99 6 11.75a.75.75 0 0 1 1.5 0c0 .413.337.75.75.75a.75.75 0 0 1 0 1.5"/></svg>',
  }),
  Object.freeze({
    name: 'delete',
    kind: 'workflow',
    category: 'actions',
    tag: 'swc-icon-delete',
    importPath: '@adobe/spectrum-wc-icons/swc-icon-delete.js',
    svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path fill="var(--swc-icon-color, currentColor)" d="M8.249 15.021a.75.75 0 0 1-.748-.72l-.25-6.5a.75.75 0 0 1 .72-.779H8c.4 0 .733.317.748.72l.25 6.5a.75.75 0 0 1-.72.778zm3.502 0h-.03a.75.75 0 0 1-.72-.779l.25-6.5a.75.75 0 0 1 .748-.72h.03a.75.75 0 0 1 .72.779l-.25 6.5a.75.75 0 0 1-.748.72"/><path fill="var(--swc-icon-color, currentColor)" d="M17 4h-3.5v-.75C13.5 2.01 12.49 1 11.25 1h-2.5C7.51 1 6.5 2.01 6.5 3.25V4H3a.75.75 0 0 0 0 1.5h.52l.422 10.342A2.243 2.243 0 0 0 6.19 18h7.62c1.211 0 2.2-.948 2.248-2.158L16.48 5.5H17A.75.75 0 0 0 17 4m-9-.75c0-.413.337-.75.75-.75h2.5c.413 0 .75.337.75.75V4H8zm6.56 12.531a.75.75 0 0 1-.75.719H6.19a.75.75 0 0 1-.75-.719L5.02 5.5h9.96z"/></svg>',
  }),
  Object.freeze({
    name: 'download',
    kind: 'workflow',
    category: 'actions',
    tag: 'swc-icon-download',
    importPath: '@adobe/spectrum-wc-icons/swc-icon-download.js',
    svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path fill="var(--swc-icon-color, currentColor)" d="M13.53 9.427a.75.75 0 0 0-1.06 0l-1.717 1.714V2.75a.75.75 0 0 0-1.5 0v8.4L7.53 9.426a.75.75 0 1 0-1.06 1.06l2.998 2.998a.747.747 0 0 0 1.06 0l3.002-2.998a.75.75 0 0 0 0-1.06"/><path fill="var(--swc-icon-color, currentColor)" d="M15.75 18H4.25C3.01 18 2 16.99 2 15.75v-2.021a.75.75 0 0 1 1.5 0v2.021c0 .413.337.75.75.75h11.5c.413 0 .75-.337.75-.75v-2.021a.75.75 0 0 1 1.5 0v2.021c0 1.24-1.01 2.25-2.25 2.25"/></svg>',
  }),
  Object.freeze({
    name: 'edit',
    kind: 'workflow',
    category: 'actions',
    tag: 'swc-icon-edit',
    importPath: '@adobe/spectrum-wc-icons/swc-icon-edit.js',
    svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path fill="var(--swc-icon-color, currentColor)" d="M17.78 1.757c-1.27-1.041-3.225-.899-4.45.323L3.079 12.334c-.32.32-.559.717-.69 1.15l-1.384 4.584a.75.75 0 0 0 .935.935l4.582-1.384a2.74 2.74 0 0 0 1.151-.688L18.028 6.575a3.26 3.26 0 0 0 .948-2.46 3.27 3.27 0 0 0-1.195-2.358M2.846 17.163l.98-3.246a1.2 1.2 0 0 1 .113-.257l2.41 2.409a1.3 1.3 0 0 1-.259.114zm14.12-11.647-9.525 9.526-2.475-2.476 9.425-9.425a1.98 1.98 0 0 1 1.39-.586c.38 0 .752.119 1.05.362a1.754 1.754 0 0 1 .135 2.599"/></svg>',
  }),
  Object.freeze({
    name: 'filter',
    kind: 'workflow',
    category: 'navigation',
    tag: 'swc-icon-filter',
    importPath: '@adobe/spectrum-wc-icons/swc-icon-filter.js',
    svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path fill="var(--swc-icon-color, currentColor)" d="M8.999 18.729c-.36 0-.717-.099-1.037-.293A1.99 1.99 0 0 1 7 16.726V10.49a.75.75 0 0 0-.192-.501l-4.18-4.644a1.97 1.97 0 0 1-.349-2.152A1.98 1.98 0 0 1 4.11 2h11.782c.804 0 1.505.457 1.83 1.193s.19 1.562-.353 2.156l-4.176 4.64a.75.75 0 0 0-.192.501v5.046c0 .843-.465 1.609-1.213 1.997l-1.865.968a2 2 0 0 1-.923.228M4.109 3.5c-.295 0-.418.209-.458.298s-.11.322.088.54l4.184 4.647c.372.413.577.948.577 1.505v6.236c0 .254.168.383.24.427a.5.5 0 0 0 .49.017l1.866-.969a.75.75 0 0 0 .404-.665V10.49c0-.557.205-1.092.577-1.505l4.18-4.644c.202-.22.132-.453.092-.543s-.163-.298-.458-.298z"/></svg>',
  }),
  Object.freeze({
    name: 'folder',
    kind: 'workflow',
    category: 'objects',
    tag: 'swc-icon-folder',
    importPath: '@adobe/spectrum-wc-icons/swc-icon-folder.js',
    svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path fill="var(--swc-icon-color, currentColor)" d="M16.75 5h-5.964a.75.75 0 0 1-.567-.259L8.516 2.776A2.25 2.25 0 0 0 6.816 2H3.25C2.01 2 1 3.01 1 4.25v10.5C1 15.99 2.01 17 3.25 17h13.5c1.24 0 2.25-1.01 2.25-2.25v-7.5C19 6.01 17.99 5 16.75 5M3.25 3.5h3.565c.218 0 .424.095.567.259L8.458 5H2.5v-.75a.75.75 0 0 1 .75-.75M17.5 14.75a.75.75 0 0 1-.75.75H3.25a.75.75 0 0 1-.75-.75V6.5h14.25a.75.75 0 0 1 .75.75z"/></svg>',
  }),
  Object.freeze({
    name: 'home',
    kind: 'workflow',
    category: 'navigation',
    tag: 'swc-icon-home',
    importPath: '@adobe/spectrum-wc-icons/swc-icon-home.js',
    svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path fill="var(--swc-icon-color, currentColor)" d="m17.13 5.734-5.75-4.472a2.25 2.25 0 0 0-2.76 0L2.87 5.735h-.002A2.27 2.27 0 0 0 2 7.511v8.239C2 16.99 3.01 18 4.25 18h11.5c1.24 0 2.25-1.01 2.25-2.25V7.51a2.26 2.26 0 0 0-.87-1.776M11.5 16.5h-3v-4.75c0-.413.337-.75.75-.75h1.5c.413 0 .75.337.75.75zm5-.75c0 .413-.337.75-.75.75H13v-4.75c0-1.24-1.01-2.25-2.25-2.25h-1.5C8.01 9.5 7 10.51 7 11.75v4.75H4.25a.75.75 0 0 1-.75-.75V7.51a.76.76 0 0 1 .29-.592l5.75-4.47a.75.75 0 0 1 .92-.002l5.75 4.472c.182.142.29.363.29.593z"/></svg>',
  }),
  Object.freeze({
    name: 'info-circle',
    kind: 'workflow',
    category: 'status',
    tag: 'swc-icon-info-circle',
    importPath: '@adobe/spectrum-wc-icons/swc-icon-info-circle.js',
    svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path fill="var(--swc-icon-color, currentColor)" d="M10 18.75c-4.825 0-8.75-3.925-8.75-8.75S5.175 1.25 10 1.25s8.75 3.925 8.75 8.75-3.925 8.75-8.75 8.75m0-16c-3.998 0-7.25 3.252-7.25 7.25s3.252 7.25 7.25 7.25 7.25-3.252 7.25-7.25S13.998 2.75 10 2.75"/><path fill="var(--swc-icon-color, currentColor)" d="M10 5.26a.9.9 0 0 1 .627.229c.33.365.33.921 0 1.286a.87.87 0 0 1-.626.235.85.85 0 0 1-.633-.248.86.86 0 0 1-.242-.627.88.88 0 0 1 .228-.64A.86.86 0 0 1 10 5.26m0 9.803a.75.75 0 0 1-.75-.75V9.478a.75.75 0 0 1 1.5 0v4.835a.75.75 0 0 1-.75.75"/></svg>',
  }),
  Object.freeze({
    name: 'lock',
    kind: 'workflow',
    category: 'status',
    tag: 'swc-icon-lock',
    importPath: '@adobe/spectrum-wc-icons/swc-icon-lock.js',
    svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path fill="var(--swc-icon-color, currentColor)" d="M11.25 11.5a1.251 1.251 0 0 0-2.5 0c0 .403.204.745.5.974v.776a.75.75 0 0 0 1.5 0v-.776c.296-.23.5-.571.5-.974"/><path fill="var(--swc-icon-color, currentColor)" d="M15 7.025V6.5c0-2.757-2.243-5-5-5s-5 2.243-5 5v.525c-1.122.127-2 1.07-2 2.225v6.5C3 16.99 4.01 18 5.25 18h9.5c1.24 0 2.25-1.01 2.25-2.25v-6.5a2.246 2.246 0 0 0-2-2.225M10 3c1.93 0 3.5 1.57 3.5 3.5V7h-7v-.5C6.5 4.57 8.07 3 10 3m5.5 12.75c0 .413-.337.75-.75.75h-9.5a.75.75 0 0 1-.75-.75v-6.5c0-.413.337-.75.75-.75h9.5c.413 0 .75.337.75.75z"/></svg>',
  }),
  Object.freeze({
    name: 'refresh',
    kind: 'workflow',
    category: 'actions',
    tag: 'swc-icon-refresh',
    importPath: '@adobe/spectrum-wc-icons/swc-icon-refresh.js',
    svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path fill="var(--swc-icon-color, currentColor)" d="M18.207 3.897a.75.75 0 0 0-.906.554l-.38 1.575A7.97 7.97 0 0 0 10 2.02 7.98 7.98 0 0 0 2.24 8.1a.75.75 0 1 0 1.457.36A6.48 6.48 0 0 1 10 3.52a6.47 6.47 0 0 1 5.809 3.633l-2.102-.508a.75.75 0 0 0-.353 1.459l3.245.784a.75.75 0 0 0 .612.12c.048-.011.086-.04.13-.06.069-.019.142-.02.205-.058a.75.75 0 0 0 .338-.464l.875-3.624a.75.75 0 0 0-.552-.906m-.997 7.136a.755.755 0 0 0-.907.55A6.48 6.48 0 0 1 10 16.521a6.47 6.47 0 0 1-5.81-3.634l2.103.508a.75.75 0 0 0 .353-1.459l-3.255-.786a.74.74 0 0 0-.602-.119c-.015.004-.026.015-.04.02a.73.73 0 0 0-.633.563l-.875 3.624a.75.75 0 0 0 1.458.352l.38-1.575A7.97 7.97 0 0 0 10 18.021a7.98 7.98 0 0 0 7.76-6.08.75.75 0 0 0-.549-.909"/></svg>',
  }),
  Object.freeze({
    name: 'search',
    kind: 'workflow',
    category: 'navigation',
    tag: 'swc-icon-search',
    importPath: '@adobe/spectrum-wc-icons/swc-icon-search.js',
    svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path fill="var(--swc-icon-color, currentColor)" d="m18.53 17.47-5.083-5.084A6.96 6.96 0 0 0 15 8c0-3.86-3.14-7-7-7S1 4.14 1 8s3.14 7 7 7c1.66 0 3.185-.584 4.386-1.553l5.084 5.083a.747.747 0 0 0 1.06 0 .75.75 0 0 0 0-1.06M8 13.5c-3.032 0-5.5-2.468-5.5-5.5S4.968 2.5 8 2.5s5.5 2.468 5.5 5.5-2.468 5.5-5.5 5.5"/></svg>',
  }),
  Object.freeze({
    name: 'send',
    kind: 'workflow',
    category: 'communication',
    tag: 'swc-icon-send',
    importPath: '@adobe/spectrum-wc-icons/swc-icon-send.js',
    svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path fill="var(--swc-icon-color, currentColor)" d="M18.649 9.974a.75.75 0 0 0-.443-.683L4.058 2.933a.75.75 0 0 0-1.043.834l1.272 6.241-1.222 6.23a.75.75 0 0 0 1.046.828l14.098-6.408a.75.75 0 0 0 .44-.684m-4.243-.747-8.742.027L4.777 4.9zm-9.589 5.87.852-4.344 8.763-.027z"/></svg>',
  }),
  Object.freeze({
    name: 'star',
    kind: 'workflow',
    category: 'objects',
    tag: 'swc-icon-star',
    importPath: '@adobe/spectrum-wc-icons/swc-icon-star.js',
    svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path fill="var(--swc-icon-color, currentColor)" d="M5.506 18.63c-.36 0-.719-.112-1.027-.337a1.74 1.74 0 0 1-.66-1.876l.977-3.577a.75.75 0 0 0-.254-.783l-2.893-2.32a1.74 1.74 0 0 1-.57-1.906 1.74 1.74 0 0 1 1.582-1.206l3.703-.176a.75.75 0 0 0 .665-.483l1.313-3.469c.26-.687.902-1.131 1.637-1.131s1.376.444 1.636 1.13v.001l1.31 3.468c.107.28.369.47.667.484l3.704.176a1.74 1.74 0 0 1 1.582 1.207 1.74 1.74 0 0 1-.57 1.906l-2.894 2.32a.75.75 0 0 0-.254.782l.977 3.574a1.74 1.74 0 0 1-.662 1.879 1.735 1.735 0 0 1-1.994.041l-3.07-2.036a.75.75 0 0 0-.827-.002l-3.117 2.045c-.295.193-.628.29-.961.29M9.979 2.866a.235.235 0 0 0-.235.162L8.433 6.496a2.25 2.25 0 0 1-1.998 1.451l-3.704.176a.234.234 0 0 0-.225.172.235.235 0 0 0 .08.273l2.893 2.319a2.25 2.25 0 0 1 .764 2.349l-.977 3.576a.23.23 0 0 0 .094.268.235.235 0 0 0 .285.007l3.117-2.045a2.25 2.25 0 0 1 2.476.005l3.072 2.037c.12.08.221.04.285-.006a.23.23 0 0 0 .094-.268l-.976-3.575a2.25 2.25 0 0 1 .764-2.348l2.893-2.32a.23.23 0 0 0 .081-.272.234.234 0 0 0-.225-.172l-3.705-.176a2.25 2.25 0 0 1-1.998-1.45l-1.31-3.47a.235.235 0 0 0-.234-.161"/></svg>',
  }),
  Object.freeze({
    name: 'user',
    kind: 'workflow',
    category: 'people',
    tag: 'swc-icon-user',
    importPath: '@adobe/spectrum-wc-icons/swc-icon-user.js',
    svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path fill="var(--swc-icon-color, currentColor)" d="M10 11.25c-2.62 0-4.75-2.243-4.75-5s2.13-5 4.75-5 4.75 2.243 4.75 5-2.13 5-4.75 5m0-8.5c-1.792 0-3.25 1.57-3.25 3.5s1.458 3.5 3.25 3.5 3.25-1.57 3.25-3.5-1.458-3.5-3.25-3.5m7.249 16a.75.75 0 0 1-.745-.669c-.262-2.429-3.12-4.331-6.504-4.331-3.414 0-6.27 1.898-6.503 4.322-.04.412-.41.728-.819.674a.75.75 0 0 1-.675-.818C2.31 14.744 5.823 12.25 10 12.25c4.209 0 7.646 2.438 7.996 5.669a.75.75 0 0 1-.747.831"/></svg>',
  }),

  // UI icons (<swc-ui-icon icon="..."> from @adobe/spectrum-wc)
  Object.freeze({
    name: 'add',
    kind: 'ui',
    category: 'ui',
    tag: 'swc-ui-icon',
    importPath: '@adobe/spectrum-wc/components/ui-icons/swc-ui-icon.js',
    svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><path fill="var(--swc-icon-color, currentColor)" d="M8.5 4.25H5.75V1.5a.75.75 0 0 0-1.5 0v2.75H1.5a.75.75 0 0 0 0 1.5h2.75V8.5a.75.75 0 0 0 1.5 0V5.75H8.5a.75.75 0 0 0 0-1.5"/></svg>',
  }),
  Object.freeze({
    name: 'arrow',
    kind: 'ui',
    category: 'ui',
    tag: 'swc-ui-icon',
    importPath: '@adobe/spectrum-wc/components/ui-icons/swc-ui-icon.js',
    svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><path fill="var(--swc-icon-color, currentColor)" d="m9.605 4.47-3.26-3.26a.75.75 0 1 0-1.06 1.06l1.98 1.98H.925a.75.75 0 0 0 0 1.5h6.34l-1.98 1.98a.75.75 0 1 0 1.06 1.06l3.26-3.26a.75.75 0 0 0 0-1.06"/></svg>',
  }),
  Object.freeze({
    name: 'asterisk',
    kind: 'ui',
    category: 'ui',
    tag: 'swc-ui-icon',
    importPath: '@adobe/spectrum-wc/components/ui-icons/swc-ui-icon.js',
    svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><path fill="var(--swc-icon-color, currentColor)" d="M7.765 7.725c.06.06.099.14 0 .214l-1.23.794c-.1.06-.14.02-.179-.079l-1.528-2.66-2.005 2.208c-.02.038-.079.078-.138 0l-.952-.993c-.1-.06-.08-.12 0-.178l2.262-1.886-2.58-.972c-.04 0-.1-.08-.06-.179l.675-1.349a.107.107 0 0 1 .13-.07q.028.008.048.032L4.47 4.075l.14-2.894a.107.107 0 0 1 .086-.118c.033 0 1.68.214 1.68.214.1 0 .118.04.1.14L5.7 4.251l2.62-.794c.06-.04.12-.04.159.08l.258 1.468c.02.1 0 .139-.08.139l-2.738.214z"/></svg>',
  }),
  Object.freeze({
    name: 'checkmark',
    kind: 'ui',
    category: 'ui',
    tag: 'swc-ui-icon',
    importPath: '@adobe/spectrum-wc/components/ui-icons/swc-ui-icon.js',
    svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><path fill="var(--swc-icon-color, currentColor)" d="M3.664 9.241a.75.75 0 0 1-.562-.254L.485 6.02a.75.75 0 1 1 1.125-.993l2 2.269L8.341.813a.75.75 0 0 1 1.21.885L4.27 8.934a.75.75 0 0 1-.572.306z"/></svg>',
  }),
  Object.freeze({
    name: 'chevron',
    kind: 'ui',
    category: 'ui',
    tag: 'swc-ui-icon',
    importPath: '@adobe/spectrum-wc/components/ui-icons/swc-ui-icon.js',
    svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><path fill="var(--swc-icon-color, currentColor)" d="M2.838 9.825a.75.75 0 0 1-.53-1.28L5.852 5 2.308 1.455a.75.75 0 1 1 1.06-1.06L7.442 4.47a.75.75 0 0 1 0 1.06L3.368 9.605a.75.75 0 0 1-.53.22"/></svg>',
  }),
  Object.freeze({
    name: 'corner-triangle',
    kind: 'ui',
    category: 'ui',
    tag: 'swc-ui-icon',
    importPath: '@adobe/spectrum-wc/components/ui-icons/swc-ui-icon.js',
    svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><path fill="var(--swc-icon-color, currentColor)" d="M10 5.501V9.25a.75.75 0 0 1-.75.75H5.501a.5.5 0 0 1-.354-.854l4-3.999a.5.5 0 0 1 .853.354"/></svg>',
  }),
  Object.freeze({
    name: 'cross',
    kind: 'ui',
    category: 'ui',
    tag: 'swc-ui-icon',
    importPath: '@adobe/spectrum-wc/components/ui-icons/swc-ui-icon.js',
    svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><path fill="var(--swc-icon-color, currentColor)" d="m6.06 5 2.595-2.595a.75.75 0 1 0-1.06-1.06L5 3.939 2.405 1.345a.75.75 0 1 0-1.06 1.06L3.939 5 1.345 7.595a.75.75 0 1 0 1.06 1.06L5 6.061l2.595 2.594a.747.747 0 0 0 1.06 0 .75.75 0 0 0 0-1.06z"/></svg>',
  }),
  Object.freeze({
    name: 'dash',
    kind: 'ui',
    category: 'ui',
    tag: 'swc-ui-icon',
    importPath: '@adobe/spectrum-wc/components/ui-icons/swc-ui-icon.js',
    svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><path fill="var(--swc-icon-color, currentColor)" d="M8.5 5.75h-7a.75.75 0 0 1 0-1.5h7a.75.75 0 0 1 0 1.5"/></svg>',
  }),
  Object.freeze({
    name: 'drag-handle',
    kind: 'ui',
    category: 'ui',
    tag: 'swc-ui-icon',
    importPath: '@adobe/spectrum-wc/components/ui-icons/swc-ui-icon.js',
    svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><circle cx="3" cy="9" r="1" fill="var(--swc-icon-color, currentColor)"/><circle cx="3" cy="5" r="1" fill="var(--swc-icon-color, currentColor)"/><circle cx="3" cy="1" r="1" fill="var(--swc-icon-color, currentColor)"/><circle cx="7" cy="9" r="1" fill="var(--swc-icon-color, currentColor)"/><circle cx="7" cy="5" r="1" fill="var(--swc-icon-color, currentColor)"/><circle cx="7" cy="1" r="1" fill="var(--swc-icon-color, currentColor)"/></svg>',
  }),
  Object.freeze({
    name: 'link-out',
    kind: 'ui',
    category: 'ui',
    tag: 'swc-ui-icon',
    importPath: '@adobe/spectrum-wc/components/ui-icons/swc-ui-icon.js',
    svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><path fill="var(--swc-icon-color, currentColor)" d="M9.25 0H4.625a.75.75 0 0 0 0 1.5h2.814L1.47 7.47a.75.75 0 1 0 1.06 1.06L8.5 2.56v2.815a.75.75 0 0 0 1.5 0V.75A.75.75 0 0 0 9.25 0"/></svg>',
  }),
]);

const ICONS_BROWSER_CSS = `
.swc-icons-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--swc-spacing-100);
}

.swc-icons-search {
  flex: 1 1 220px;
  min-inline-size: 180px;
}

.swc-icons-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(156px, 1fr));
  gap: var(--swc-spacing-100);
}

.swc-icon-tile {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: space-between;
  gap: var(--swc-spacing-100);
  padding: var(--swc-spacing-200);
  background-color: var(--swc-background-layer-2-color);
  border: var(--swc-border-width-100) solid var(--swc-gray-200);
  border-radius: var(--swc-corner-radius-500);
  cursor: pointer;
  text-align: center;
  transition: border-color 120ms ease, box-shadow 120ms ease;
}

.swc-icon-tile:hover {
  border-color: var(--swc-accent-background-color-default);
}

.swc-icon-tile[data-selected="true"] {
  border-color: var(--swc-accent-background-color-default);
  box-shadow: var(--swc-drop-shadow-emphasized);
}

.swc-icon-glyph {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: var(--swc-gray-900);
}

.swc-icon-glyph[data-size="s"] {
  inline-size: var(--swc-workflow-icon-small);
  block-size: var(--swc-workflow-icon-small);
}

.swc-icon-glyph[data-size="m"] {
  inline-size: var(--swc-workflow-icon-medium);
  block-size: var(--swc-workflow-icon-medium);
}

.swc-icon-glyph[data-size="l"] {
  inline-size: var(--swc-workflow-icon-large);
  block-size: var(--swc-workflow-icon-large);
}

.swc-icon-glyph[data-size="xl"] {
  inline-size: var(--swc-workflow-icon-extra-large);
  block-size: var(--swc-workflow-icon-extra-large);
}

.swc-icon-glyph svg {
  inline-size: 100%;
  block-size: 100%;
  display: block;
}

.swc-icon-label {
  font-family: var(--swc-code-font-family-stack);
  font-size: var(--swc-font-size-50);
  color: var(--swc-gray-800);
  word-break: break-word;
}

.swc-icon-kind-pill {
  font-size: 10px;
  font-weight: 600;
  text-transform: uppercase;
  padding: 1px 6px;
  border-radius: var(--swc-corner-radius-full);
  background-color: var(--swc-gray-100);
  color: var(--swc-neutral-subdued-content-color-default);
}

.swc-icon-inspector {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--swc-spacing-200);
  padding: var(--swc-spacing-200) var(--swc-spacing-300);
  background-color: var(--swc-background-layer-1-color);
  border: var(--swc-border-width-100) solid var(--swc-gray-200);
  border-radius: var(--swc-corner-radius-700);
}

.swc-icon-snippet {
  flex: 1 1 320px;
  margin: 0;
  padding: var(--swc-spacing-100) var(--swc-spacing-200);
  background-color: var(--swc-background-layer-2-color);
  border: var(--swc-border-width-100) solid var(--swc-gray-200);
  border-radius: var(--swc-corner-radius-500);
  font-family: var(--swc-code-font-family-stack);
  font-size: var(--swc-font-size-75);
  overflow-x: auto;
  white-space: pre-wrap;
}
`;

/**
 * Format the 1-click ESM import + HTML tag snippet for an icon and size.
 *
 * @param {object} icon - Icon descriptor (`kind`: `'workflow'` | `'ui'`).
 * @param {'s' | 'm' | 'l' | 'xl'} size - Preview icon size.
 * @returns {string} Combined import statement and HTML markup snippet.
 */
export function buildIconSnippet(icon, size = 'm') {
  const label = icon.name
    .split('-')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');

  if (icon.kind === 'ui') {
    return [
      "import '@adobe/spectrum-wc/components/ui-icons/swc-ui-icon.js';",
      `<swc-ui-icon icon="${icon.name}" size="${size}" accessible-label="${label}"></swc-ui-icon>`,
    ].join('\n');
  }

  const tag = icon.tag || `swc-icon-${icon.name}`;
  const importPath = icon.importPath || `@adobe/spectrum-wc-icons/${tag}.js`;
  return [
    `import '${importPath}';`,
    `<${tag} size="${size}" accessible-label="${label}"></${tag}>`,
  ].join('\n');
}

/**
 * Render the self-contained `ui://swc/icons-browser` MCP App HTML document.
 *
 * @param {object} [data] - Initial icons/query/size/set payload.
 * @returns {string} Complete HTML document (`text/html;profile=mcp-app`).
 */
export function renderIconsBrowserApp(data = {}) {
  const activeTheme = normalizeTheme(data.theme);
  const activeScale = normalizeScale(data.scale);
  const scaleClass = scaleToThemeClass(activeScale);

  const icons =
    Array.isArray(data.icons) && data.icons.length > 0
      ? data.icons
      : DEFAULT_SWC_ICONS;

  const initialQuery = typeof data.query === 'string' ? data.query.trim() : '';
  const requestedSet = String(data.set ?? 'all')
    .trim()
    .toLowerCase();
  const initialSet =
    requestedSet === 'workflow' || requestedSet === 'ui' ? requestedSet : 'all';

  const requestedSize = String(data.size ?? 'm')
    .trim()
    .toLowerCase();
  const initialSize = ICON_PREVIEW_SIZES.includes(requestedSize)
    ? requestedSize
    : 'm';

  const firstIcon = icons[0];
  const initialSnippet = firstIcon
    ? buildIconSnippet(firstIcon, initialSize)
    : '';

  const headerHtml = renderAppHeader({
    title: 'Spectrum 2 Icons Browser',
    subtitle:
      'Browse @adobe/spectrum-wc-icons workflow icons and <swc-ui-icon> primitives, preview sizes, and copy snippets.',
    uri: ICONS_BROWSER_URI,
    theme: activeTheme,
    scale: activeScale,
    scaleLabels: { medium: 'Medium', large: 'Large' },
  });

  const sizeButtonsHtml = ICON_PREVIEW_SIZES.map(
    (size) => `<button
      type="button"
      data-icon-size="${escapeHtml(size)}"
      aria-pressed="${size === initialSize}"
    >${escapeHtml(size.toUpperCase())}</button>`
  ).join('\n');

  const initialTilesHtml = icons
    .map((icon, index) => {
      const key = `${icon.kind}:${icon.name}`;
      return `
        <button
          type="button"
          class="swc-icon-tile"
          data-icon-key="${escapeHtml(key)}"
          data-selected="${index === 0}"
          aria-label="Copy ${escapeHtml(icon.kind)} icon ${escapeHtml(icon.name)}"
        >
          <span class="swc-icon-kind-pill">${escapeHtml(icon.kind)}</span>
          <span class="swc-icon-glyph" data-size="${escapeHtml(initialSize)}">${icon.svg || ''}</span>
          <code class="swc-icon-label">${escapeHtml(
            icon.kind === 'ui' ? icon.name : `swc-icon-${icon.name}`
          )}</code>
        </button>
      `;
    })
    .join('\n');

  const initialState = {
    icons,
    query: initialQuery,
    set: initialSet,
    size: initialSize,
    selectedKey: firstIcon ? `${firstIcon.kind}:${firstIcon.name}` : '',
  };

  return `<!doctype html>
<html lang="en" class="swc-theme swc-theme--${activeTheme} ${scaleClass}">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Spectrum 2 Icons Browser</title>
    <style>${SHARED_SWC_APP_CSS}\n${ICONS_BROWSER_CSS}</style>
  </head>
  <body>
    <div class="swc-mcp-shell" data-swc-mcp-app="icons-browser">
      ${headerHtml}

      <div class="swc-icons-toolbar">
        <input
          id="icon-search"
          type="search"
          class="swc-input swc-icons-search"
          placeholder="Search workflow or UI icons (e.g. star, ai-mark, chevron)..."
          value="${escapeHtml(initialQuery)}"
          aria-label="Search Spectrum 2 icons"
        />
        <div class="swc-segmented" role="group" aria-label="Filter icon set">
          <button type="button" data-icon-set="all" aria-pressed="${initialSet === 'all'}">All</button>
          <button type="button" data-icon-set="workflow" aria-pressed="${initialSet === 'workflow'}">Workflow</button>
          <button type="button" data-icon-set="ui" aria-pressed="${initialSet === 'ui'}">UI Icons</button>
        </div>
        <div class="swc-segmented" role="group" aria-label="Preview icon size">
          ${sizeButtonsHtml}
        </div>
        <span id="icon-count" class="swc-mcp-subtitle">${icons.length} icons</span>
      </div>

      <section class="swc-icon-inspector" aria-label="Selected icon import and HTML snippet">
        <pre id="icon-snippet-viewer" class="swc-icon-snippet">${escapeCodeText(initialSnippet)}</pre>
        <div class="swc-mcp-controls">
          <button type="button" id="copy-snippet-btn" class="swc-btn swc-btn--accent">Copy Import + HTML</button>
        </div>
      </section>

      <section id="icons-grid" class="swc-icons-grid" aria-label="Spectrum 2 icons grid">
        ${initialTilesHtml}
      </section>
    </div>

    <div id="swc-toast" class="swc-toast" role="status" aria-live="polite"></div>

    <script>${createClientBridgeScript({
      appName: 'swc-icons-browser',
      appVersion: '0.1.0',
    })}</script>
    <script type="module">
      ${SHARED_TOOLBAR_RUNTIME_JS}

      const STATE = ${safeJsonForScript(initialState)};
      const searchInput = document.getElementById('icon-search');
      const gridEl = document.getElementById('icons-grid');
      const countEl = document.getElementById('icon-count');
      const snippetViewerEl = document.getElementById('icon-snippet-viewer');
      const copySnippetBtn = document.getElementById('copy-snippet-btn');
      let searchDebounce = null;

      const FALLBACK_SVG =
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><circle cx="10" cy="10" r="7" fill="none" stroke="currentColor" stroke-width="1.75"/></svg>';

      function escapeClient(val) {
        return String(val ?? '')
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;');
      }

      function formatSnippet(icon, size) {
        if (!icon) {
          return '';
        }
        const label = String(icon.name || 'icon')
          .split('-')
          .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
          .join(' ');
        if (icon.kind === 'ui') {
          return (
            "import '@adobe/spectrum-wc/components/ui-icons/swc-ui-icon.js';\\n" +
            '<swc-ui-icon icon="' + icon.name + '" size="' + size + '" accessible-label="' + label + '"></swc-ui-icon>'
          );
        }
        const tag = icon.tag || 'swc-icon-' + icon.name;
        const importPath = icon.importPath || '@adobe/spectrum-wc-icons/' + tag + '.js';
        return (
          "import '" + importPath + "';\\n" +
          '<' + tag + ' size="' + size + '" accessible-label="' + label + '"></' + tag + '>'
        );
      }

      function sanitizeSvgMarkup(rawSvg) {
        if (!rawSvg || typeof rawSvg !== 'string' || !rawSvg.trim().startsWith('<svg')) {
          return FALLBACK_SVG;
        }
        const tpl = document.createElement('template');
        tpl.innerHTML = rawSvg;
        tpl.content.querySelectorAll('script, foreignObject').forEach((node) => node.remove());
        tpl.content.querySelectorAll('*').forEach((el) => {
          for (const attr of [...el.attributes]) {
            if (attr.name.toLowerCase().startsWith('on')) {
              el.removeAttribute(attr.name);
            }
          }
        });
        return tpl.innerHTML || FALLBACK_SVG;
      }

      function getFilteredIcons() {
        const needle = STATE.query.toLowerCase();
        return STATE.icons.filter((icon) => {
          if (STATE.set !== 'all' && icon.kind !== STATE.set) {
            return false;
          }
          if (!needle) {
            return true;
          }
          const haystack = [icon.name, icon.tag, icon.category, icon.kind]
            .filter(Boolean)
            .join(' ')
            .toLowerCase();
          return haystack.includes(needle);
        });
      }

      function renderIcons() {
        const filtered = getFilteredIcons();
        countEl.textContent =
          filtered.length === 1 ? '1 icon' : filtered.length + ' icons';

        const activeIcon =
          filtered.find((item) => item.kind + ':' + item.name === STATE.selectedKey) ||
          filtered[0] ||
          null;

        if (activeIcon) {
          STATE.selectedKey = activeIcon.kind + ':' + activeIcon.name;
          snippetViewerEl.textContent = formatSnippet(activeIcon, STATE.size);
        } else {
          snippetViewerEl.textContent = 'No icons match the current filter.';
        }

        gridEl.innerHTML = filtered
          .map((icon) => {
            const key = icon.kind + ':' + icon.name;
            const displayLabel =
              icon.kind === 'ui' ? icon.name : icon.tag || 'swc-icon-' + icon.name;
            return (
              '<button type="button" class="swc-icon-tile" data-icon-key="' + escapeClient(key) + '" data-selected="' + String(key === STATE.selectedKey) + '">' +
                '<span class="swc-icon-kind-pill">' + escapeClient(icon.kind) + '</span>' +
                '<span class="swc-icon-glyph" data-size="' + escapeClient(STATE.size) + '">' + sanitizeSvgMarkup(icon.svg) + '</span>' +
                '<code class="swc-icon-label">' + escapeClient(displayLabel) + '</code>' +
              '</button>'
            );
          })
          .join('');
      }

      function applyHostIcons(payload) {
        if (!payload || !Array.isArray(payload.icons) || payload.icons.length === 0) {
          return;
        }
        STATE.icons = payload.icons
          .filter((icon) => icon && typeof icon.name === 'string')
          .map((icon) => ({
            ...icon,
            kind: icon.kind || (icon.set === 'ui' ? 'ui' : 'workflow'),
            tag: icon.tag || icon.tagName || 'swc-icon-' + icon.name,
          }));
        renderIcons();
      }

      const shell = createSwcShellController();

      const bridge = window.__createSwcMcpBridge({
        onHostContext(context) {
          if (context && context.theme) {
            shell.applyTheme(context.theme, true);
          }
        },
        onToolInput(input) {
          if (!input || typeof input !== 'object') {
            return;
          }
          if (typeof input.query === 'string') {
            STATE.query = input.query;
            searchInput.value = input.query;
          }
          if (typeof input.set === 'string') {
            STATE.set = input.set.toLowerCase();
            document.querySelectorAll('[data-icon-set]').forEach((btn) => {
              btn.setAttribute('aria-pressed', String(btn.dataset.iconSet === STATE.set));
            });
          }
          if (typeof input.size === 'string') {
            STATE.size = input.size.toLowerCase();
            document.querySelectorAll('[data-icon-size]').forEach((btn) => {
              btn.setAttribute('aria-pressed', String(btn.dataset.iconSize === STATE.size));
            });
          }
          renderIcons();
        },
        onToolResult(payload) {
          applyHostIcons(payload);
        },
      });

      function requestHostIcons() {
        if (!bridge.isEmbedded()) {
          return;
        }
        clearTimeout(searchDebounce);
        searchDebounce = setTimeout(async () => {
          try {
            // api_icons_list only accepts query; the icon set filters locally.
            const result = await bridge.callTool('api_icons_list', {
              query: STATE.query,
            });
            applyHostIcons(result);
          } catch {
            /* Keep built-in Spectrum 2 icon set */
          }
        }, 220);
      }

      searchInput.addEventListener('input', () => {
        STATE.query = searchInput.value.trim();
        renderIcons();
        requestHostIcons();
      });

      document.querySelectorAll('[data-icon-set]').forEach((btn) => {
        btn.addEventListener('click', () => {
          STATE.set = btn.dataset.iconSet;
          document.querySelectorAll('[data-icon-set]').forEach((other) => {
            other.setAttribute('aria-pressed', String(other.dataset.iconSet === STATE.set));
          });
          renderIcons();
          requestHostIcons();
        });
      });

      document.querySelectorAll('[data-icon-size]').forEach((btn) => {
        btn.addEventListener('click', () => {
          STATE.size = btn.dataset.iconSize;
          document.querySelectorAll('[data-icon-size]').forEach((other) => {
            other.setAttribute('aria-pressed', String(other.dataset.iconSize === STATE.size));
          });
          renderIcons();
        });
      });

      gridEl.addEventListener('click', (event) => {
        const tile = event.target.closest('[data-icon-key]');
        if (!tile) {
          return;
        }
        STATE.selectedKey = tile.dataset.iconKey;
        renderIcons();
        shell.copyText(snippetViewerEl.textContent, 'Copied import + HTML snippet');
      });

      copySnippetBtn.addEventListener('click', () => {
        shell.copyText(snippetViewerEl.textContent, 'Copied import + HTML snippet');
      });

      renderIcons();
    </script>
  </body>
</html>`;
}
