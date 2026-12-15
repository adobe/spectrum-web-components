/**
 * Copyright 2026 Adobe. All rights reserved.
 * Licensed under the Apache License, Version 2.0.
 */
export type LabRoute =
  | 'library'
  | 'photos'
  | 'posters'
  | 'assistant'
  | 'projects';

interface Lab {
  route: LabRoute;
  name: string;
  initialInstances: Readonly<Record<string, number>>;
  conditionalComponents?: readonly string[];
}

export const miniApps = [
  {
    route: 'library',
    name: 'Asset library',
    description: 'Import and organize images to use across the labs.',
    initialInstances: {
      'swc-action-button': 2,
      'swc-asset': 5,
      'swc-avatar': 1,
      'swc-badge': 1,
      'swc-button': 11,
      'swc-button-group': 1,
      'swc-card': 4,
      'swc-close-button': 1,
      'swc-divider': 1,
      'swc-dropzone': 1,
      'swc-icon': 1,
      'swc-illustrated-message': 1,
      'swc-menu': 1,
      'swc-menu-item': 2,
      'swc-meter': 1,
      'swc-popover': 1,
      'swc-status-light': 4,
      'swc-text-field': 2,
      'swc-tooltip': 1,
      'swc-ui-icon': 1,
    },
    conditionalComponents: ['swc-progress-bar', 'swc-progress-circle'],
  },
  {
    route: 'photos',
    name: 'Photo studio',
    description: 'Edit shared photos, compare changes, and export a PNG.',
    initialInstances: {
      'swc-action-button': 11,
      'swc-action-group': 1,
      'swc-accordion': 1,
      'swc-accordion-item': 2,
      'swc-badge': 1,
      'swc-button': 3,
      'swc-button-group': 1,
      'swc-tabs': 1,
      'swc-tab': 3,
      'swc-tab-panel': 3,
      'swc-text-field': 1,
      'swc-thumbnail': 4,
      'swc-ui-icon': 2,
    },
  },
  {
    route: 'posters',
    name: 'Poster maker',
    description: 'Create a poster with your images and export an SVG.',
    initialInstances: {
      'swc-action-button': 1,
      'swc-button': 2,
      'swc-color-handle': 1,
      'swc-color-loupe': 1,
      'swc-infield-button': 2,
      'swc-radio': 3,
      'swc-radio-group': 1,
      'swc-text-field': 2,
      'swc-ui-icon': 2,
    },
  },
  {
    route: 'assistant',
    name: 'AI assistant',
    description: 'Try simulated visual directions and creative conversations.',
    initialInstances: {
      'swc-action-button': 1,
      'swc-ai-button': 1,
      'swc-conversation-thread': 1,
      'swc-conversation-turn': 1,
      'swc-prompt-field': 1,
      'swc-suggestion-group': 1,
      'swc-suggestion-item': 3,
      'swc-system-message': 1,
    },
    conditionalComponents: [
      'swc-button',
      'swc-card',
      'swc-close-button',
      'swc-message-feedback',
      'swc-message-sources',
      'swc-pixel-loader',
      'swc-response-status',
      'swc-response-status-step',
      'swc-thread-alert',
      'swc-upload-attachment',
      'swc-user-message',
    ],
  },
] as const;

export const labs: readonly Lab[] = [
  ...miniApps,
  {
    route: 'projects',
    name: 'Project tracker',
    initialInstances: {
      'swc-badge': 1,
      'swc-button': 4,
      'swc-card': 3,
      'swc-status-light': 3,
      'swc-text-field': 2,
    },
  },
];
