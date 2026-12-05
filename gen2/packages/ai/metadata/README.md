# SWC metadata

`@adobe/swc-metadata` provides a shared machine-readable snapshot of Spectrum 2 components, AI toolkit patterns, design tokens, icons, examples, and migration guides. It uses ESM and Node.js 24 built-ins, with no package dependencies.

## Generate and test

Run these commands from the repository root:

```sh
node gen2/packages/ai/metadata/src/generate.js
node --test gen2/packages/ai/metadata/test/metadata.test.js
```

Generation requires the existing `gen2/packages/swc/dist/custom-elements.json` build. It reads registration files, icon registries, stories, and migration guides from the same checkout. It calls the repository's `allTokenData('swc')` loader when available, and falls back to the built `tokens.css` and `typography.css` when token build dependencies are missing.

Generation writes three deterministic files under `dist/`:

- `index.json`: metadata with `schemaVersion: 1` and `components`, `tokens`, `icons`, `examples`, and `migrations` arrays.
- `vscode.html-custom-data.json`: VS Code HTML custom data, version 1.1.
- `vscode.css-custom-data.json`: VS Code CSS custom data, version 1.1.

## Query the snapshot

```js
import { loadMetadata, createMetadataService } from '@adobe/swc-metadata';

const metadata = await loadMetadata();
const service = createMetadataService(metadata);

const button = service.getComponent('swc-button');
const patterns = service.listComponents({ category: 'pattern' });
const suggestions = service.searchComponents('action buton', 5);
const colors = service.listTokens({ category: 'color' });
const icons = service.listIcons({ set: 'workflow' });
const examples = service.listExamples({ componentTag: 'swc-button' });
const migration = service.getMigration('sp-button');
```

`generateMetadata({ rootDir, outDir })` returns the snapshot after writing it. `rootDir` means the repository root, not the package directory. The default repository root is resolved from the module location, not the working directory. `outDir` defaults to `gen2/packages/ai/metadata/dist` under that root. `loadMetadata({ rootDir })` reads `dist/index.json` at that default location; it does not regenerate missing files.

`createMetadataService(metadata)` also accepts a deserialized snapshot supplied by a caller. It never needs the repository or token build dependencies.

| Method                                                   | Result                                                                |
| -------------------------------------------------------- | --------------------------------------------------------------------- |
| `listComponents(filter?)`                                | Component and pattern records                                         |
| `getComponent(tagOrName)`                                | Record by tag, class name, or unprefixed name; `undefined` if missing |
| `searchComponents(query, limit?)`                        | Ranked component records                                              |
| `listTokens(filter?)`, `searchTokens(query, limit?)`     | Design token records                                                  |
| `listIcons(filter?)`, `searchIcons(query, limit?)`       | Workflow and UI icon records                                          |
| `listExamples(filter?)`, `searchExamples(query, limit?)` | Stateless HTML examples                                               |
| `getExample(id)`                                         | Example record, or `undefined`                                        |
| `getMigration(tagOrName)`, `listMigrations()`            | Structured migration records with full guide source                   |
| `generateVscodeCustomData()`                             | `{ html, css }` custom-data objects                                   |

List filters match record fields by equality; array fields match membership. Lists are new arrays, but records belong to the snapshot and should be treated as read-only. Search builds weighted indexes once per service, splits kebab-case and camelCase, and supports prefixes and single-edit misspellings, including adjacent transpositions. Search defaults to 20 results and requires every query term to match. Empty queries and nonpositive limits return no results.

The `./search` entry exports `createSearchIndex(records, weights?)`, `searchMetadata(metadata, query, limit?)`, and `tokenize(value)`. Unified search adds a `kind` field (`components`, `tokens`, `icons`, or `examples`) to each result. The `./service` and `./vscode` entries expose the corresponding service and custom-data generators.

## Extraction boundaries

- Components come from concrete gen2 declarations, not duplicate core base classes. The registration import is verified against a literal registration in the actual TypeScript source. Unregistered declarations have a `null` registration import rather than a guessed path. Gen1 extraction is not included.
- Attribute types prefer expanded `parsedType` unions; literal values remain available separately for validation and completion. Reflection and other member metadata are merged into attribute records.
- Tokens reuse the token producer's CSS serialization, including shadows, scaling, and split light/dark opacity properties. Color pairs also expose `lightValue` and `darkValue`. Composite typography recipes that do not define a CSS custom property are excluded.
- Workflow icons use their logical manifest names and registration imports. UI icons use the `swc-ui-icon` registry keys and the shared UI icon registration import.
- Examples never execute or import stories. The extractor reads literal templates, literal constants, and literal arguments to the standard Storybook helper. It skips unresolved expressions, event handlers, property bindings, demo-only elements, internal stories, and visual regression stories. It does not claim complete coverage of interactive stories.
- Migration entries preserve `markdown` for changes that need human judgment. `attributeChanges` contains `{ kind, from, to, description }` records; `cssVarMappings` contains `{ from, to }` records. Wildcard CSS mappings remain wildcards. Utilities such as typography can have `null` element tags.
- VS Code CSS data combines design tokens with component CSS custom properties. HTML data includes gen2 component and pattern tags plus workflow icon tags.
