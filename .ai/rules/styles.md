---
description: Rules for consistent styling in component CSS
paths:
  - '**/*.css'
---

Run `yarn lint:styles` to check CSS, `yarn format:styles` to fix what Stylelint can fix (property order, duplicate properties, the license header, and some `swc/*` rules), and `yarn tokens:fix` to update renamed and deleted tokens. The gen2 `swc/*` rules are listed in [Stylelint rules for gen2 CSS](../../CONTRIBUTOR-DOCS/02_style-guide/03_linting-tools.md#stylelint-rules-for-gen2-css). Then follow these rules, which Stylelint doesn't check:

1. Follow the [CSS style guide](../../CONTRIBUTOR-DOCS/02_style-guide/01_css/README.md). Start with its [contributor TL;DR](../../CONTRIBUTOR-DOCS/02_style-guide/01_css/01_component-css.md#contributor-tldr).
2. Write comments in sentence case, never title case.
3. Never rename an exposed custom property without explicit approval. Renaming one is a breaking change for consumers.
4. Put media queries at the bottom of the file. Stylelint (`swc/component-rule-order`) checks only that forced colors comes last.
5. Document every exposed `--swc-*` custom property with a `@cssprop` tag on the swc component class.
6. When you delete a CSS file, remove its entry from the `exports` of the package's `package.json`. In gen2, files that only a wildcard entry (such as `./components/*`) covers need no change, but explicit entries (such as `./link.css` in `gen2/packages/swc/package.json`) do.
