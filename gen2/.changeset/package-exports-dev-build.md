---
'@adobe/spectrum-wc-core': minor
'@adobe/spectrum-wc': minor
'@adobe/spectrum-wc-icons': patch
---

**fix(packaging):** Production builds no longer need a `process.env.NODE_ENV` define, and the published `exports` maps now match the files that ship.

- **Changed**: Dev mode warnings now load through the `development` export condition. Vite's dev server and webpack in `development` mode pick it up on their own. Production builds, esbuild and Rollup without that condition, and pages without a bundler get a build with the validation code removed and no reference to `process`, so they no longer throw `ReferenceError: process is not defined`. See the [dev mode warnings guide](https://spectrum-web-components.adobe.com/?path=/docs/guides-dev-mode-warnings--docs).
- **Fixed**: `@adobe/spectrum-wc` no longer declares a root entry (`main`, `module`, and the `"."` export) that pointed at `dist/index.js`, which never shipped. Import components by subpath, for example `@adobe/spectrum-wc/badge`.
- **Fixed**: Every module that components import is exported, including the ones `<swc-radio-group>` uses. Before, some imports only resolved inside this repository.
- **Removed**: The compiled stylesheet modules (`@adobe/spectrum-wc/components/*/*.css.js` and `@adobe/spectrum-wc/patterns/**/*.css.js`) and `@adobe/spectrum-wc-icons/stylesheets/*` are no longer importable. They were internal and had no types.
- **Removed**: The `typesVersions` field. TypeScript reads types from `exports` with `moduleResolution` set to `bundler`, `node16`, or `nodenext`.
- **Removed**: `@adobe/spectrum-wc-icons` no longer ships an empty `vite-env.d.js` file.
