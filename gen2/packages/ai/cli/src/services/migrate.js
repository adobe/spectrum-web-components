/**
 * Copyright 2026 Adobe. All rights reserved.
 * Licensed under the Apache License, Version 2.0.
 * You may obtain a copy at http://www.apache.org/licenses/LICENSE-2.0
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

import path from 'node:path';

import { complete, failure } from '../core/output.js';
import { readOptional, readSkill, SWC_ROOT } from '../integrations.js';

const buttonChanges = [
  { from: 'treatment', to: 'fill-style' },
  { from: 'label', to: 'accessible-label' },
  { from: 'no-wrap', to: 'truncate' },
  { from: 'quiet', to: 'fill-style="outline"' },
  { from: 'variant="cta"', to: 'variant="accent"' },
  {
    from: 'variant="overBackground" or variant="white"',
    to: 'variant="primary" static-color="white"',
  },
  { from: 'variant="black"', to: 'variant="primary" static-color="black"' },
  {
    from: 'href, target, download, referrerpolicy, rel',
    to: 'native <a> with global-button.css',
  },
  {
    from: 'type="submit" or type="reset"',
    to: 'native <button> with global-button.css',
  },
];

export function createMigration(context) {
  return async ({ tag }) => {
    if (!/^(?:sp|swc)-[a-z0-9-]+$/.test(tag)) {
      return failure('Supply a Spectrum tag such as sp-button or swc-button.');
    }
    const to = tag.replace(/^sp-/, 'swc-');
    const { components, metadataService, migrations } = await context.catalog();
    const component = components.find((item) => item.tag === to);
    if (!component) {
      return failure(
        `No Gen 2 component is available for ${tag}; keep its Gen 1 package.`
      );
    }
    const name = to.slice(4);
    const migration =
      (await metadataService?.getMigration?.(to)) ??
      migrations.find((item) => item.swcTag === to);
    const guidePath = path.join(
      SWC_ROOT,
      'components',
      name,
      'migration-guide.mdx'
    );
    const guide =
      migration?.markdown ??
      (await readOptional(guidePath)) ??
      (await readSkill(`gen2-migration/references/components/${name}.md`, ''));
    const overall = await readSkill(
      'gen2-migration/SKILL.md',
      'Install @adobe/spectrum-wc, import swc.css, and apply swc-theme swc-theme--light. Keep Gen 1 packages while sp-* tags remain.'
    );
    const cssProperties = component.cssProperties ?? [];
    // Prefix-only replacement is not a valid general migration: CSS names and semantics can change.
    const cssRenames =
      name === 'button'
        ? [
            {
              from: '--mod-button-height',
              to: '--swc-button-min-block-size',
              note: 'Minimum block size, not a fixed height.',
            },
            {
              from: '--mod-button-border-radius',
              to: '--swc-button-border-radius',
            },
            { from: '--mod-button-font-size', to: '--swc-button-font-size' },
            {
              from: '--mod-button-*',
              to: '--swc-button-*',
              note: 'Not a mechanical rename. Compare the supported public properties in the migration guide.',
            },
          ]
        : (migration?.cssVarMappings ?? [
            {
              from: `--mod-${name}-*`,
              to: `--swc-${name}-*`,
              note: 'Compare the migration guide; not every property has an equivalent.',
            },
          ]);
    return complete({
      from: to.replace(/^swc-/, 'sp-'),
      to,
      import: `import '${component.importPath}';`,
      stylesheet: "import '@adobe/spectrum-wc/swc.css';",
      attributeRenames:
        name === 'button' ? buttonChanges : (migration?.attributeChanges ?? []),
      cssRenames,
      publicCssProperties: cssProperties,
      guidance:
        guide ||
        (name === 'button'
          ? 'Replace treatment with fill-style, label with accessible-label, and no-wrap with truncate. Use a native <a> for navigation and a native <button> for submit/reset.'
          : 'No per-component guide is installed. Do not infer attribute or CSS equivalence; compare the returned Gen 2 API with the Gen 1 API.'),
      migrationSkill: overall,
    });
  };
}
