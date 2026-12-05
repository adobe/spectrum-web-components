/**
 * Copyright 2026 Adobe. All rights reserved.
 * Licensed under the Apache License, Version 2.0.
 * You may obtain a copy at http://www.apache.org/licenses/LICENSE-2.0
 * Unless required by applicable law or agreed to in writing, software distributed
 * under the License is distributed on an "AS IS" BASIS, WITHOUT WARRANTIES OR
 * CONDITIONS OF ANY KIND, either express or implied.
 */

import { compareNames } from './paths.js';

export function generateVscodeCustomData(metadata) {
  const tags = new Map();
  const properties = new Map();
  for (const component of metadata.components ?? []) {
    if (!component.tagName.startsWith('swc-')) {
      continue;
    }
    tags.set(component.tagName, {
      name: component.tagName,
      description: component.description,
      attributes: component.attributes.map((attribute) => ({
        name: attribute.name,
        description: attribute.description,
        ...(attribute.values.length
          ? { values: attribute.values.map((name) => ({ name })) }
          : {}),
      })),
    });
    for (const property of component.cssProperties) {
      if (!property.name.startsWith('--swc-')) {
        continue;
      }
      properties.set(property.name, {
        name: property.name,
        description: property.description,
      });
    }
  }
  for (const icon of metadata.icons ?? []) {
    if (!icon.tagName || tags.has(icon.tagName)) {
      continue;
    }
    tags.set(icon.tagName, {
      name: icon.tagName,
      description: `${icon.name} ${icon.set} icon.`,
      attributes: [],
    });
  }
  for (const token of metadata.tokens ?? []) {
    if (!token.name.startsWith('--swc-')) {
      continue;
    }
    properties.set(token.name, {
      name: token.name,
      description:
        token.description ?? `${token.category} token. Default: ${token.value}`,
    });
  }
  return {
    html: { version: 1.1, tags: [...tags.values()].sort(compareNames('name')) },
    css: {
      version: 1.1,
      properties: [...properties.values()].sort(compareNames('name')),
    },
  };
}
