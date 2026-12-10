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

import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { checkDependencies, readSwcSources } from '../check-dependencies.js';

const ICON = `
export class Icon extends SpectrumElement {
  static tagName = 'swc-icon';
}
`;

const LOUPE = `
import { Icon as Glyph } from '../icon/Icon.js';
export class Loupe extends SpectrumElement {
  static tagName = 'swc-loupe';
  static dependencies = [Glyph];
  render() {
    return html\`<swc-icon></swc-icon>\`;
  }
}
`;

const handle = (dependencies) => `
/**
 * @example
 * <swc-handle><swc-not-rendered></swc-not-rendered></swc-handle>
 */
export class Handle extends SpectrumElement {
  static tagName = 'swc-handle';
  static dependencies = [${dependencies}];
  render() {
    return html\`\${this.open ? html\`<swc-loupe></swc-loupe><swc-icon></swc-icon>\` : ''}\`;
  }
}
`;

const sources = (handleSource) =>
  new Map([
    ['icon/Icon.ts', ICON],
    ['loupe/Loupe.ts', LOUPE],
    ['handle/Handle.ts', handleSource],
  ]);

describe('checkDependencies', () => {
  test('passes when dependencies cover the rendered tags transitively', () => {
    // Handle renders <swc-icon> through Loupe's dependencies; the JSDoc
    // example tag is not rendered.
    assert.deepEqual(checkDependencies(sources(handle('Loupe'))), []);
  });

  test('reports a rendered tag that no dependency defines', () => {
    assert.deepEqual(checkDependencies(sources(handle(''))), [
      'handle/Handle.ts: <swc-handle> renders <swc-loupe>, but no class in its static dependencies defines it. Add the class to `static dependencies` so scoped registries define it.',
      'handle/Handle.ts: <swc-handle> renders <swc-icon>, but no class in its static dependencies defines it. Add the class to `static dependencies` so scoped registries define it.',
    ]);
  });

  test('a subclass inherits the parent template and dependencies', () => {
    const subclass = `export class FancyLoupe extends Loupe {
      static tagName = 'swc-fancy-loupe';
      static dependencies = [];
    }`;
    const all = new Map([...sources(handle('Loupe')), ['Fancy.ts', subclass]]);
    assert.deepEqual(checkDependencies(all), [
      'Fancy.ts: <swc-fancy-loupe> renders <swc-icon>, but no class in its static dependencies defines it. Add the class to `static dependencies` so scoped registries define it.',
    ]);
  });

  test('a mixin-wrapped parent, a spread, and a directive count', () => {
    // A core directive renders <swc-icon>; a core base calls it, and the swc
    // class extends the base through a mixin.
    const directive = `export function renderGlyph() {
      return html\`<swc-icon></swc-icon>\`;
    }`;
    const base = `import { renderGlyph } from '../directives/glyph.js';
    export class GlyphBase extends SpectrumElement {
      static dependencies = [Icon];
      protected renderGlyph() {
        return renderGlyph();
      }
    }`;
    const glyph = (
      dependencies
    ) => `import { GlyphBase } from '../core/GlyphBase.js';
    export class Glyph extends PendingMixin(GlyphBase) {
      static tagName = 'swc-glyph';
      static dependencies = [${dependencies}];
    }`;
    const all = (dependencies) =>
      new Map([
        ['icon/Icon.ts', ICON],
        ['directives/glyph.ts', directive],
        ['core/GlyphBase.ts', base],
        ['glyph/Glyph.ts', glyph(dependencies)],
      ]);
    assert.deepEqual(checkDependencies(all('...GlyphBase.dependencies')), []);
    assert.deepEqual(checkDependencies(all('')), [
      'glyph/Glyph.ts: <swc-glyph> renders <swc-icon>, but no class in its static dependencies defines it. Add the class to `static dependencies` so scoped registries define it.',
    ]);
  });

  test('the swc package passes', () => {
    assert.deepEqual(checkDependencies(readSwcSources()), []);
  });
});
