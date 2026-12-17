#!/usr/bin/env node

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

import process from 'node:process';

import { runCli } from '../src/cli.js';

try {
  await runCli();
} catch (error) {
  process.stderr.write(`spectrum-wc: ${error.message}\n`);
  process.exitCode = 1;
}
