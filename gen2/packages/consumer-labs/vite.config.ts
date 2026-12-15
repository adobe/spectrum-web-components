/**
 * Copyright 2026 Adobe. All rights reserved.
 * Licensed under the Apache License, Version 2.0.
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

interface Manifest {
  modules: { path: string; declarations?: { tagName?: string }[] }[];
}

const manifest: Manifest = JSON.parse(
  readFileSync(
    fileURLToPath(import.meta.resolve('@adobe/spectrum-wc/customElements')),
    'utf8'
  )
);
const tags = [
  ...new Set(
    manifest.modules
      .filter((module) => /^(components|patterns)\//.test(module.path))
      .flatMap((module) =>
        (module.declarations ?? []).flatMap((declaration) =>
          declaration.tagName ? [declaration.tagName] : []
        )
      )
  ),
].sort();

export default defineConfig({
  define: { __SWC_COMPONENT_TAGS__: JSON.stringify(tags) },
});
