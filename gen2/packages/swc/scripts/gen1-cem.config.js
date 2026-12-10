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

/**
 * The gen1 analyzer config, plus the `@spectrum-web-components/base`
 * sources that it leaves out, so mixins such as `SizedMixin` reach the
 * manifest that `check-docs-claims.js` reads. Run from `1st-gen/`.
 *
 * The gen1 config also globs the gen2 core components. They are left out
 * here: the analyzer resolves superclasses by name, so a gen2 base such as
 * `ButtonBase` would replace the gen1 class of the same name, and the gen1
 * manifest would show gen2 attributes and defaults.
 */

import config from '../../../../1st-gen/custom-elements-manifest.config.js';

export default {
  ...config,
  globs: [
    ...config.globs.filter((glob) => !glob.startsWith('../gen2/')),
    'tools/base/src/*.ts',
  ],
};
