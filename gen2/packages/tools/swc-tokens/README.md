# @adobe/swc-tokens

This package ingests Spectrum design token source data and converts it into CSS custom properties and a unified stylesheet for use by `@adobe/spectrum-wc` components.

An additional function, `lookupToken()`, is exported for use by `@adobe/postcss-token`. It powers the `token()` CSS function by resolving token names to either computed values or composed custom properties.

A stylesheet with typography classes can also be generated.

## Terminology

- **Token** – A named design value (e.g., `gray-500`)
- **Alias** – A reference to another token (`{gray-500}`)
- **Set** – A token with multiple contextual values (e.g., `light` / `dark`)
- **Resolved value** – A final primitive value
- **Custom property** – A CSS variable (`var(--swc-gray-500)`)

## Updating tokens

There are two distinct paths, depending on what changed:

- **Custom tokens only** (adding/editing files in `./custom`, no `@adobe/spectrum-tokens` version change): follow [Upon Custom Token Data Update](#upon-custom-token-data-update). A single `yarn tokens:update` is sufficient.
- **Bumping the `@adobe/spectrum-tokens` package version**: follow [Upgrading @adobe/spectrum-tokens](#upgrading-adobespectrum-tokens). This is a seven-step process; `yarn tokens:update` is only one of those steps.

## Upon Custom Token Data Update

> If you modify **custom tokens only**, with no `@adobe/spectrum-tokens` version change, run the following at the _root level_ of the repo:

```bash
yarn tokens:update
```

This will first run all token related tests, then update the extension-relative `tokens.json` for `swc-vscode-token` and the library-relative `tokens.css` and `typography.css` for `@adobe/spectrum-wc`. Last, it regenerates `color-tokens.json` for the Storybook color token reference page (see `yarn generate:reference` under [Commands](#commands)), then runs `yarn tokens:format`. That applies the Stylelint and Prettier fixes the pre-commit hook would apply, so the working tree shows only real token changes.

If any test fails, the artifacts will not be generated, allowing you to investigate and fix any issues.

> ⚠️ **Important:** `yarn tokens:update` alone is **not** sufficient when bumping the `@adobe/spectrum-tokens` package version. That is a multi-step process with `yarn tokens:update` as only one step; see [Upgrading @adobe/spectrum-tokens](#upgrading-adobespectrum-tokens) below for the full required workflow.

## Upgrading @adobe/spectrum-tokens

When bumping the `@adobe/spectrum-tokens` version, some tokens may have been removed entirely (no rename mapping). The `diff:versions` script identifies these before you bump so you can curate `custom/deleted.json` before the new token data is generated.

> ⚠️ **Important:** Follow all seven steps below in order. Running only `yarn tokens:update` will silently skip deleted-token curation and leave broken `token()` references in migrated CSS.

### Step 1: run the diff

From the `swc-tokens` package directory, run:

```bash
node scripts/diff-versions.js --to <target-version>
```

For example:

```bash
node scripts/diff-versions.js --to 14.13.0
```

The script:

- Compares the currently installed version against the target version
- Identifies tokens that are **deleted** (active in the old version, absent from the new one and not captured by any rename mapping)
- Seeds `custom/deleted.json`, preferring Spectrum's own data over guesses:
  - Tokens with zero-value removal comments in the source data are seeded as `"0"` automatically
  - Tokens with any other `deprecated_comment` are seeded as `null`, and the comment is listed so you can read the design rationale. `fix-token-refs.js` later puts the same comment in the inline TODO
  - Tokens without a comment get a fuzzy-matched candidate from the added token set, or `null` if no match is close enough
  - Newly seeded replacements are value-checked against the deleted token on desktop and mobile, and mismatches are listed for review
  - Previously curated entries are preserved unless the target version has made that token active again or given it an official `renamed`
- Removes stale `custom/deleted.json` entries whose token names are active in, or renamed by, the target version, even when there are no newly deleted tokens
- Warns about any new source JSON files in the package that are not yet listed in `SPECTRUM_TOKENS` in `src/tokens.js`
- Lists newly deprecated+renamed tokens (these are handled automatically after the bump via `extractRenamedTokenValues` — no curation needed)

### Step 2: curate `custom/deleted.json`

Review the seeded file and fill in replacement values where possible:

- **`"0"` entries**: already correct for zero-pixel spacing tokens; no action needed
- **Fuzzy-matched entries**: verify the suggestion is semantically correct, and check any value mismatches the script reported; update or set to `null` if not
- **`null` entries with a Spectrum comment**: read the comment before adding a replacement. If it says the value is derived (for example, from content and padding) or that no token is needed, leave it as `null` and handle it in the component CSS so the design intent is kept
- **Other `null` entries**: investigate whether a reasonable replacement exists in the new token set; if not, leave as `null` and the VS Code extension will prompt engineers to check Design specs or React

Commit the curated `custom/deleted.json` before proceeding.

### Step 3: bump the version

Update `@adobe/spectrum-tokens` in `package.json`, then install:

```bash
yarn install
```

### Step 4: regenerate token data

From the root of the repo:

```bash
yarn tokens:update
```

This runs tests, regenerates `tokens.json` for the VS Code extension (now including `renamed`, `deleted`, and `deprecatedComments`), regenerates `tokens.css` and `typography.css` for `@adobe/spectrum-wc`, regenerates `color-tokens.json` for the Storybook color token reference page, and formats the generated files with `yarn tokens:format`. Commit the regenerated `color-tokens.json` with the version bump.

### Step 5: re-deploy the VSCode extension

The previous step updated the tokens _data_ for the extension, but it will not reflect in the extension without running the extensions deploy script which will re-package it with the updated tokens.

Run the following in the `gen2/packages/tools/swc-vscode-token` directory:

```bash
yarn deploy
```

Post-build, will require uninstalling and re-installing the extension to see changes take effect.

### Step 6: fix broken token references in CSS

Run the fix script to automatically replace all known broken `token()` references across migrated component CSS:

```bash
# From gen2/packages/tools/swc-tokens/:
node scripts/fix-token-refs.js --dry-run   # preview first
node scripts/fix-token-refs.js             # apply
```

This handles renamed tokens, zero-value tokens, and deleted tokens with curated replacements, in both `token("…")` calls and generated custom property references such as `var(--swc-old-name)` or an override like `--swc-old-name: 4px`.

By default it scans CSS, TS, JS, MDX and Markdown across `gen2/` (including stories and Storybook docs), `CONTRIBUTOR-DOCS/`, `.ai/` and the tool READMEs. It skips tool source and tests, gitignored build output, and the generated `tokens.css` and `typography.css`.

Deleted tokens with no known replacement are handled differently depending on where they appear:

- In CSS `token()` calls, they're flagged with an inline `/* TODO */` comment that includes Spectrum's deprecation comment when one exists.
- In other file types, and in custom property references, they're left unchanged and listed under "References left as-is" in the output.

Review both manually. If the script changes any `.ai/` sources, run `yarn ai:sync` afterward.

### Step 7: verify

- Review the git diff on `tokens.json` to confirm `deleted` and `deprecatedComments` are populated as expected
- Review the CSS diffs from the fix script and address any `/* TODO */` comments
- Trigger the updated VS Code extension and verify that remaining deleted tokens surface the correct diagnostic messages and any new tokens are recognized

## Data Sources

Design token data is sourced from [@adobe/spectrum-tokens](https://www.npmjs.com/package/@adobe/spectrum-tokens) and the original [/tokens/src](https://github.com/adobe/spectrum-design-data/tree/main/packages/tokens/src) files.

> The source data from `@adobe/spectrum-tokens` is treated as read-only and is never modified directly.

### Custom Tokens and Overrides

Additional tokens may be added within `./custom` as JSON files in the following format:

```js
{
    // Primitive value only
    "animation-duration-0": {
        "value": "0ms"
    },
    // Value with embedded alias, marked by curly braces
    "serif-font-family-stack": {
        "value": "adobe-clean-serif, '{serif-font-family}', 'Source Serif Pro', Georgia, serif"
    },
    // Value of a token alias, with `skipResolution` flag to express alias as a custom property and not a resolved alias value
    "serif-font": {
        "value": "{serif-font-family-stack}",
        "skipResolution": true
    },
}
```

The `skipResolution` flag indicates that an alias **should remain an alias** and be emitted as a CSS custom property reference, rather than being resolved to its final primitive value.

If a new custom file is added, also include its name and whether to resolve aliases in the `CUSTOM_TOKENS` array in `tokens.js`.

### `custom/deleted.json`

A curated map of tokens that have been removed from `@adobe/spectrum-tokens` without a rename mapping. Each entry is:

```json
{
  "removed-token-name": "suggested-replacement-token",
  "zero-value-token": "0",
  "no-known-replacement": null
}
```

This file is the source for the `deleted` key in the generated `tokens.json`. It is seeded automatically by `scripts/diff-versions.js` when upgrading `@adobe/spectrum-tokens` (see [Upgrading @adobe/spectrum-tokens](#upgrading-adobespectrum-tokens)) and then curated by hand before committing.

## Token and Alias Resolution

Tokens from `@adobe/spectrum-tokens` appear in different shapes. Some define a flat `value`, while others define a `sets` object (e.g., `light` / `dark`, `desktop` / `mobile`).

Token values may be:

- Static primitives (e.g., `16px`)
- Aliases referencing another token (e.g., `{gray-500}`)
- Composite values containing embedded aliases
- Structured composite values such as arrays or objects that are serialized for CSS output

At a high level:

1. All source JSON files are loaded
2. A global lookup table of raw token values is created
3. Tokens are normalized and aliases are resolved (or preserved) based on configuration
4. The final result is emitted as CSS custom properties or queried via `lookupToken()`

<details>
<summary>View Mermaid chart of token/alias flow</summary>

```mermaid
flowchart TD
    A["@adobe/spectrum-tokens JSON"] --> B["Load token files"]
    A2["./custom JSON"] --> B

    B --> C["Build raw lookup map"]
    C --> D["extractTokenValues()"]

    D --> E{"resolveAliases?"}

    E -- Yes --> F["resolveAlias()"]
    E -- No --> G["Preserve alias"]

    F --> H["normalizePrimitive()"]
    G --> H

    H --> I["Normalized token map"]

    I --> J["generateCSS()"]
    I --> K["lookupToken()"]

    J --> L["tokens.css"]
    K --> M["@adobe/postcss-token"]

```

</details>

### Controlling Alias Resolution

Alias resolution is controlled per source file via configuration in `tokens.js`. The `SPECTRUM_TOKENS` and `CUSTOM_TOKENS` lists the source JSON filenames and also flags files to either resolve found aliases or not.

Some sources intentionally preserve aliases to ensure correct composition across multiple token layers.

Additionally, resolution of `CUSTOM_TOKENS` can be managed per token, as described for [custom tokens and overrides](#custom-tokens-and-overrides).

### Alias Resolution Logic

<details>
<summary>View Mermaid chart of alias resolution</summary>

```mermaid
flowchart TD
    A["resolveAlias(value)"] --> B{Is value an alias?}
    B -- No --> C["Return value as-is"]
    B -- Yes --> D["Lookup alias target"]

    D --> E{Target exists?}
    E -- No --> F["Error + undefined"]
    E -- Yes --> G{Circular reference?}

    G -- Yes --> H["Error + undefined"]
    G -- No --> I{Target is alias?}

    I -- Yes --> J["Return var(--token-name)"]
    I -- No --> K{Target is object?}

    K -- No --> L["Return primitive"]
    K -- Yes --> M["Recursively resolve object"]
```

</details>

## Renamed/Deprecated Tokens

Deprecated tokens in the source data have an optional `renamed` field that points to the replacement token name.

The token JSON created from `--outputType data` is in the following shape:

```json
{
  "tokens": { "token-name": "value" },
  "renamed": { "old-token": "new-token" },
  "deleted": { "removed-token": "suggested-replacement-or-null" },
  "deprecatedComments": {
    "removed-token": "guidance from the Spectrum tokens team"
  }
}
```

- **`tokens`**: all active tokens with resolved values
- **`renamed`**: tokens deprecated with a known rename target; consumers should migrate to the replacement name
- **`deleted`**: tokens removed from `@adobe/spectrum-tokens` with no rename mapping. Values are:
  - A token name string: a suggested replacement (review before using)
  - `"0"`: a zero-pixel spacing value that was removed; hardcode `0` in CSS, do not use `token()`
  - `null`: no known replacement; requires manual review
- **`deprecatedComments`**: the Spectrum tokens team's removal notes for deleted tokens, surfaced as hover guidance in the VS Code extension

The `deleted` values are curated in `custom/deleted.json` (see [Custom Tokens and Overrides](#custom-tokens-and-overrides)). The `deprecatedComments` are extracted automatically from the source JSON.

The `swc-vscode-token` package uses all four maps for autocomplete, diagnostics, and hover guidance.

## Token Stylesheet Generation

The unified token stylesheet splits tokens into two groups:

- non-scaling:
  - primitive values (`corner-radius-100`)
  - `light-dark()` eligible color tokens (`blue-800`)
  - values that never change across size scales
- scaling
  - tokens that composite medium and large values

The token groups are segmented into specific selectors in the final unified stylesheet:

```css
:root,
:host {
  /* Non-scaling values */
}

:root,
:host,
.swc-theme {
  /* Scaling values */
}
```

`:host` matches nothing in the document. When an app loads the stylesheet in its shadow root, for example to use its own version of Spectrum Web Components with a scoped registry, `:host` sets the tokens on the shadow host. For the same reason, `swc.css` declares the toggles that the scaling tokens read (`--swc-theme-size`, `--swc-theme--sizeM`, and `--swc-theme--sizeL`) on `:host`. Without them, a scaling token holds both its medium and its large value, for example `14px 17px`, instead of one.

CSS computes custom property values at declaration time. For scale-aware tokens, their resolved values must be re-evaluated whenever a size context changes (for example, from medium to large).

By declaring scaling tokens under both `:root` and `.swc-theme`:

- Tokens remain available globally by default
- Consumers can locally override scale by applying `.swc-theme` plus a corresponding size class (e.g., `--swc-theme--sizeL`)

Without this structure, scaling tokens would not recompute correctly when applied within a scoped theme or size container.

Some composite tokens are also serialized into CSS-ready values during generation. For example, `drop-shadow` tokens authored as layered arrays are emitted as a single custom property that can be used directly in `box-shadow`, while related primitive shadow tokens like `-x`, `-y`, and `-blur` continue to be emitted separately.

```css
box-shadow: var(--swc-drop-shadow-dragged);
```

### Updating the Tokens Stylesheet

If changes are made to the token data or processing, see [Updating tokens](#updating-tokens) for which workflow to follow, both of which include regenerating the tokens stylesheet.

> Review stylesheet changes via git to ensure there are no regressions and that changes are expected.

## Function: `lookupToken()`

This function is provided primarily for use by `@adobe/postcss-token` and powers the custom PostCSS `token()` function.

It acts as a read-only query interface over the processed token map produced by this package.

### What `lookupToken()` Does

- Looks up a token by name after all normalization and alias resolution rules have been applied
- Returns the final CSS-safe value, which may be:
  - A resolved primitive (e.g., rgb(0 0 0))
  - A composed custom property (e.g., var(--swc-gray-700))
  - A custom property referencing a serialized composite token (e.g., var(--swc-drop-shadow-dragged))
  - A `light-dark()` of the `-light` and `-dark` custom properties, for a light/dark color token that the stylesheet splits into two properties (e.g., light-dark(var(--swc-opacity-checkerboard-square-dark-light), var(--swc-opacity-checkerboard-square-dark-dark)))
- Throws an error if the requested token does not exist or is not resolvable
- Throws an error if the token has no single CSS value: a light/dark token whose values are not colors (e.g., `overlay-opacity`), or a composite token that the stylesheet does not emit (e.g., the typography token `component-m-bold`)

> `lookupToken()` does not perform token parsing, normalization, or resolution itself. It only queries the already-processed token data.

<details>
<summary>View Mermaid diagram of lookupToken() flow</summary>

```mermaid
sequenceDiagram
    participant CSS as CSS source
    participant PostCSS as @adobe/postcss-token
    participant Tokens as @adobe/swc-tokens

    CSS->>PostCSS: token('gray-700')
    PostCSS->>Tokens: lookupToken('gray-700')
    Tokens-->>PostCSS: var(--swc-gray-700)
    PostCSS-->>CSS: Replace token()
```

</details>

### What `lookupToken()` Does Not Do

- ❌ Does not read raw Spectrum or custom JSON files
- ❌ Does not resolve aliases dynamically
- ❌ Does not perform fallbacks or environment-specific logic
- ❌ Does not pick a single light, dark, medium, or large value at call time (sets resolve to custom properties that switch at runtime)

All of those concerns are handled during the token generation phase.

### Why This Function Exists

`lookupToken()` provides a stable contract between token generation (`@adobe/swc-tokens`) and token consumption (`@adobe/postcss-token`):

- Token data is generated once
- Consumers only perform lightweight lookups
- All aliasing, composition, and validation remain centralized

This keeps runtime usage predictable and avoids re-implementing token logic in downstream tooling.

## Typography Stylesheet

An additional option is to generate a stylesheet with classes for typography styles.

Classes are available for the following type style categories, and include CJK adjustments:

- heading
- title
- body
- detail
- code

## CLI Options

The main package provides a CLI to produce either the unified stylesheet `tokens.css`, the typography stylesheet `typography.css`, or the dump of processed token data as `tokens.json`.

> For purposes of the main package, those files are git ignored and intended for debugging purposes only.

For the primary consuming package `@adobe/spectrum-wc`, the following CLI command is used for generating the token stylesheet:

```bash
swc-tokens --outputType tokens --out ./stylesheets/tokens.css --prefix swc
```

This outputs the stylesheet into the noted `--out` directory and filename, with the use of `swc` as a prefix for all custom properties.

> **Note**: The `--prefix` value must match with the `prefix` option for `@adobe/postcss-token`, if using.

Valid `--outputType` values include:

- `tokens` - token stylesheet
- `data` - token JSON with four keys: `tokens`, `renamed`, `deleted`, and `deprecatedComments`
- `typography` - typography stylesheet

## Commands

These commands are primarily intended for local development and debugging of token changes.

The following command can be used in the main package to produce a debug log - `debug-tokens.txt`. By default, only errors will be logged. Add more `log()` statements as needed.

```bash
yarn debug:tokens
```

Generate commands are available to produce outputs like those available to consuming packages.

```bash
yarn generate:data
yarn generate:tokens
yarn generate:typography
```

`yarn generate:reference` writes `gen2/packages/swc/.storybook/guides/design-tokens/color-tokens.json`, the data for the Storybook color token reference page. It reads `@adobe/spectrum-tokens` and the generated `stylesheets/tokens.css`, so run it after `tokens.css` is current. `yarn tokens:update` runs it for you.

For the `diff-versions.js` and `fix:tokens` commands used when bumping the `@adobe/spectrum-tokens` package version, see [Upgrading @adobe/spectrum-tokens](#upgrading-adobespectrum-tokens); do not run them in isolation from that workflow.

## Testing Changes

Tests cover alias resolution, set handling, custom overrides, and CSS output.

Tests are set up using [Vitest](https://vitest.dev/guide/), located in `./tests`.

```bash
yarn test
yarn test:watch
```

Additionally, you can run all token-package related tests at the _root level_ of the repo. This test command is also run at the start of `tokens:update`.

```bash
yarn tokens:test
```
