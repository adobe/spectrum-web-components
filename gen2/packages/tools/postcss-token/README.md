# @adobe/postcss-token

This package provides a PostCSS plugin that enables the use of a `token()` function in CSS, allowing authors to reference Spectrum design tokens by name.

It is intended for use alongside `@adobe/swc-tokens`, which supplies the processed token data and resolution logic.

## Overview

`@adobe/postcss-token` allows CSS such as:

```css
.swc-Button {
  background-color: token('accent-background-color-default');
}
```

to be transformed at build time into valid CSS values:

```css
.swc-Button {
  background-color: var(--swc-accent-background-color-default);
}
```

The plugin resolves token references using the exported `lookupToken()` function from `@adobe/swc-tokens`.

## Responsibilities

This package is intentionally **narrow in scope**.

### What This Plugin Does

- Parses `token('…')` function calls in CSS
- Replaces them with resolved token values from `@adobe/swc-tokens`
- Works in:
  - Property values
  - Nested functions
  - Fallback expressions (e.g., inside `var()`)
- Fails fast when a referenced token does not exist

### What This Plugin Does _Not_ Do

- ❌ Does not read or parse token JSON files
- ❌ Does not resolve aliases
- ❌ Does not understand token sets (light/dark, scale sets, etc.)
- ❌ Does not apply theming or runtime logic
- ❌ Does not generate CSS custom properties

All of the above are handled by `@adobe/swc-tokens`.

## Relationship to `@adobe/swc-tokens`

```mermaid
flowchart LR
    A["Design Token Data"] --> B["@adobe/swc-tokens"]
    B -->|"lookupToken()"| C["@adobe/postcss-token"]
    C --> D["Final CSS Output"]
```

## Usage

### Installation

```bash
npm install @adobe/postcss-token
```

### PostCSS Configuration

```js
import postcss from 'postcss';
import postcssToken from '@adobe/postcss-token';

export default {
  plugins: [
    postcssToken({
      prefix: 'swc',
    }),
  ],
};
```

## Supported Patterns

### Basic Token Replacement

```css
color: token('transparent-static-black-1000');
```

⬇

```css
color: rgb(0 0 0);
```

### Composite Tokens

```css
color: token('gray-700');
```

⬇

```css
color: var(--swc-gray-700);
```

### Composite Shadow Tokens

```css
box-shadow: token('drop-shadow-dragged');
```

⬇

```css
box-shadow: var(--swc-drop-shadow-dragged);
```

### Light/Dark Tokens Split Into Two Properties

Some light/dark color tokens are emitted as separate `-light` and `-dark` custom properties. `token()` combines them with `light-dark()`:

```css
background: token('opacity-checkerboard-square-dark');
```

⬇

```css
background: light-dark(
  var(--swc-opacity-checkerboard-square-dark-light),
  var(--swc-opacity-checkerboard-square-dark-dark)
);
```

### Nested and Fallback Usage

```css
min-height: var(--swc-button-height, token('base-height-medium'));
```

⬇

```css
min-height: var(--swc-button-height, var(--swc-base-height-medium));
```

## Error Handling

If a token cannot be found, the plugin throws an error during the PostCSS transform:

```css
color: token('not-a-real-token');
```

```
Error: token() not found: 'not-a-real-token'
```

The plugin also throws for a token that has no single CSS value:

- A light/dark token whose values are not colors, such as `overlay-opacity`. `light-dark()` accepts only colors, so use `var(--swc-overlay-opacity-light)` and `var(--swc-overlay-opacity-dark)` directly.
- A composite token, such as the typography token `component-m-bold`. The error lists its parts (which you can reference one at a time) and, for typography tokens, points to the matching `type-<name>` VS Code snippet (for example `type-component-m-bold`).

## Plugin Options

### `prefix`

**Required** to match prefix provided via CLI to `@adobe/swc-tokens` in order to correctly reference custom properties from the token stylesheet.

## Testing

Tests are written using [Vitest](https://vitest.dev/).

```bash
yarn test
yarn test:watch
```
