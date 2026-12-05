/**
 * Copyright 2026 Adobe. All rights reserved.
 * Licensed under the Apache License, Version 2.0.
 * You may obtain a copy at http://www.apache.org/licenses/LICENSE-2.0
 * Unless required by applicable law or agreed to in writing, software distributed
 * under the License is distributed on an "AS IS" BASIS, WITHOUT WARRANTIES OR
 * CONDITIONS OF ANY KIND, either express or implied.
 */

import process from 'node:process';

import { generateMetadata } from './index.js';

try {
  const metadata = await generateMetadata();
  const counts = ['components', 'tokens', 'icons', 'examples', 'migrations']
    .map((kind) => `${metadata[kind].length} ${kind}`)
    .join(', ');
  process.stdout.write(`Generated @adobe/swc-metadata: ${counts}.\n`);
} catch (error) {
  console.error(`Metadata generation failed: ${error.message}`);
  process.exitCode = 1;
}
