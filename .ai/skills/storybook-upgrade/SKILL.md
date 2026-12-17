---
name: storybook-upgrade
description: Upgrades gen2's Storybook packages, from a patch release to a new major, and regenerates the repository's Storybook patches. Use when bumping Storybook in gen2.
---

gen2's Storybook lives in `gen2/packages/swc`. 1st-gen stays on Storybook 8.6: change only its `eslint-plugin-storybook` pin.

1. **Pick a version past the age gate.** Yarn refuses packages younger than `npmMinimalAgeGate` (1,440 minutes). Check publish times with `npm view storybook time --json`, and read the release's changelog. For a new major, also fetch the raw upgrade guide in full (`https://storybook.js.org/docs/releases/upgrading.md`) and run `npx storybook@<version> upgrade` from `gen2/packages/swc`.
2. **Move every pin together.** `git grep -n '"<old version>"' -- '*package.json'` lists them: the gen2 packages, the root `eslint-plugin-storybook` and `@storybook/web-components` resolution, and 1st-gen's `eslint-plugin-storybook`. Point the two patched packages at plain versions for now, then `yarn install`.
3. **Regenerate both patches** in `.yarn/patches/`:
   - `storybook`: plays a story's `play` function on first render only when the story sets `parameters.autoplay` (Chromatic sets it), and keeps MDX docs pages in the sidebar despite the global `!dev` tag.
   - `@storybook/web-components`: orders Controls categories slots first.

   Check the changelog for an upstream fix first; drop a patch whose fix shipped. Otherwise, for each package, run `yarn patch <package>@npm:<version> --json`, apply the previous patch in that folder with `patch -p1` (hashed chunk names can change between releases; find each site with `grep -rlF` and a line from the diff), and run `yarn patch-commit -s <folder>`. `patch-commit` rewrites `package.json` files, 1st-gen included, so copy them before and restore them after. Then wire the patches by hand, as before: `storybook` through the `patch:` specifier in `gen2/packages/swc/package.json`, `@storybook/web-components` through the root `resolutions`. `git rm` the old patches and run `yarn install`.

4. **Remove what the upgrade adds.** `storybook upgrade` reinstalls Storybook's agent skills: delete `.agents/skills/`, `skills-lock.json`, and the skills it adds to `.ai/skills/`, run `git checkout -- .ai/skills` to restore the ones it overwrote, and delete the `BEGIN:storybook-skills` block it writes to `AGENTS.md`. `.ai/skills/` is the single source of truth.
5. **Verify** with `yarn install --immutable`, `yarn type-check`, `yarn lint`, and, from `gen2/packages/swc`, a VRT build (`NODE_ENV=production SWC_STORYBOOK_MODE=vrt npx storybook build`) plus `VITEST_BROWSER_INSTANCES=chromium npx vitest --run`, then again with `webkit`. Chromatic covers visual changes in CI.
