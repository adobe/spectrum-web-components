/**
 * Copyright 2026 Adobe. All rights reserved.
 * Licensed under the Apache License, Version 2.0.
 */
export const artwork = [
  {
    id: 'orbit',
    name: 'Orbit',
    description: 'Sculptural glass with warm reflections',
    src: new URL('./artwork/orbit.jpg', import.meta.url).href,
  },
  {
    id: 'soft-signals',
    name: 'Soft signals',
    description: 'Soft color and flowing glass ribbons',
    src: new URL('./artwork/soft-signals.jpg', import.meta.url).href,
  },
  {
    id: 'new-wave',
    name: 'New wave',
    description: 'Luminous glass waves in cool colors',
    src: new URL('./artwork/new-wave.jpg', import.meta.url).href,
  },
  {
    id: 'common-ground',
    name: 'Common ground',
    description: 'Layered color and sculptural landscapes',
    src: new URL('./artwork/common-ground.jpg', import.meta.url).href,
  },
] as const;
