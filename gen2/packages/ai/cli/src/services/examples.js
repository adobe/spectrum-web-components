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

import { complete, failure } from '../core/output.js';
import { readSkill } from '../integrations.js';

const examples = [
  {
    id: 'button',
    title: 'Action button',
    description: 'Trigger an action with an accessible text label.',
    template: '<swc-button variant="accent">Save changes</swc-button>',
  },
  {
    id: 'badge',
    title: 'Status badge',
    description: 'Communicate a status with text, not color alone.',
    template: '<swc-badge variant="positive">Published</swc-badge>',
  },
  {
    id: 'button-group',
    title: 'Related actions',
    description: 'Group related actions in a labeled region.',
    template:
      '<div role="group" aria-label="Document actions"><swc-button>Save</swc-button><swc-button fill-style="outline">Cancel</swc-button></div>',
  },
];

export function createExamples(api, context) {
  async function render({ template, theme = 'light' }) {
    const validation = await api.validate({ template, lang: 'html' });
    if (validation.status === 'error') {
      return validation;
    }
    const imports = await api.imports({ template });
    if (imports.status === 'error') {
      return imports;
    }
    return complete({
      resourceUri: 'ui://swc/example-preview',
      template,
      html: template,
      theme,
      className: `swc-theme swc-theme--${theme}`,
      imports: imports.result.imports,
      validation: validation.result,
    });
  }
  return {
    async list({ query = '' }) {
      const catalog = await context.catalog();
      const available = [...examples, ...catalog.examples];
      return complete({
        examples: available.filter((item) =>
          JSON.stringify(item).toLowerCase().includes(query.toLowerCase())
        ),
      });
    },
    async get({ id }) {
      const catalog = await context.catalog();
      const example =
        examples.find((item) => item.id === id) ??
        (await catalog.metadataService?.getExample?.(id)) ??
        catalog.examples.find((item) => item.id === id);
      if (!example) {
        return failure(`Unknown example: ${id}`);
      }
      const reference = await readSkill(
        `spectrum-wc-skill/references/components/${id}.md`,
        ''
      );
      const preview = await render({
        ...example,
        template: example.template ?? example.html,
      });
      return preview.status === 'error'
        ? preview
        : complete({
            ...example,
            ...preview.result,
            ...(reference ? { reference } : {}),
          });
    },
    render,
  };
}
