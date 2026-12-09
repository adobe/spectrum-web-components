---
description: Rules for consistent styling in component CSS
paths:
  - '**/*.css'
---

Run `yarn lint:styles` to check CSS and `yarn format:styles` to fix what Stylelint can fix (property order, duplicate properties, the license header). Then follow these rules, which Stylelint doesn't check:

1. Follow the [CSS style guide](../../CONTRIBUTOR-DOCS/02_style-guide/01_css/README.md). Start with its [contributor TL;DR](../../CONTRIBUTOR-DOCS/02_style-guide/01_css/01_component-css.md#contributor-tldr).
2. Write comments in sentence case, never title case.
3. Never rename an exposed custom property without explicit approval. Renaming one is a breaking change for consumers.
4. Put high-contrast and other media queries at the bottom of the file.
5. Document every exposed `--swc-*` custom property with a `@cssprop` tag on the swc component class.
6. In gen1, when you delete a CSS file, remove it from the exports of the component's `package.json`. gen2 uses wildcard exports, so it needs no change.
