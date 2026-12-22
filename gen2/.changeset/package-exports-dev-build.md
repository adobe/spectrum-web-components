---
'@adobe/spectrum-wc-core': minor
'@adobe/spectrum-wc': minor
'@adobe/spectrum-wc-icons': patch
---

**fix(packaging):** Production builds no longer need a `process.env.NODE_ENV` define.

- **Changed**: Dev mode warnings now load through the `development` export condition. Vite's dev server and webpack in `development` mode pick it up on their own. Production builds, esbuild and Rollup without that condition, and pages without a bundler get a build with the validation code removed and no reference to `process`, so they no longer throw `ReferenceError: process is not defined`. See the [dev mode warnings guide](https://spectrum-web-components.adobe.com/?path=/docs/guides-dev-mode-warnings--docs).
- **Removed**: `@adobe/spectrum-wc-icons` no longer ships an empty `vite-env.d.js` file.
