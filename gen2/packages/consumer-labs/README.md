# Consumer labs

A local workbench for the SWC team to test Spectrum 2 components in small working apps and record findings. This private workspace is separate from the website showcase and Storybook; it is not intended for deployment.

## Run locally

Use the repository's supported Node.js and Yarn versions. From the repository root:

```sh
yarn install
yarn build:gen2
yarn workspace @spectrum-web-components/consumer-labs dev
```

Open <http://127.0.0.1:4186>. The lab uses public exports from the built local `@adobe/spectrum-wc` package, not component source aliases. Rebuild gen2 after changing components, then restart the lab to refresh its inventory. This does not test installation from a published package or tarball.

## Explore

- **Mini apps** is the home page, with preview cards for Asset library, Photo studio, Poster maker, and AI assistant. Each whole card opens its app. The header groups these destinations under the **Mini apps** dropdown, alongside **S2 components** and **Findings**. Use **All mini apps** in the dropdown or the Consumer labs name to return home. The dropdown supports keyboard selection and Escape to close and restore focus.
- **Asset library** provides All assets, Collections, and Favorites views, a searchable and sortable asset grid, and an asset-details inspector. Rename and favorite images, create collections, and manage image membership in one or more collections. Two sample collections organize the four local artworks. Open a selected image in either editor or attach it as an assistant reference. **Import images** opens the file picker; **Import options** expands the dropzone. PNG, JPEG, WebP, GIF, and AVIF files are supported, up to 8 MB each and 32 images across the library. Imports report file-reading progress, decoding activity, and individual errors. Leaving the library cancels unfinished imports.
- **Photo studio** provides a shared-photo browser, editing canvas, and inspector. Search photos or browse favorites and collections, adjust exposure, contrast, and saturation, and try Auto light, Black & white, and Vivid presets. Auto light is a fixed lightening preset, not image analysis. Compare the original with the edited preview, fit the image or zoom to 100%, 150%, or 200% of its original pixel size, and scroll the zoomed canvas with the keyboard. Undo, redo, or restore a step from the History tab; a new edit after undo replaces the redo branch. Each slider gesture creates one history entry. Save/Unsave uses shared favorites. **Download PNG** exports the current edits at the original image dimensions, even while comparing the original. Export supports images up to 16 megapixels and requires Canvas 2D filter support; failures appear explicitly and leave edits intact. Animated images export as a still frame, not an animation. Originals stay unchanged; import images through Asset library.
- **Poster maker** lets you edit a headline and supporting text, step the headline size, select a color story, adjust the accent hue, and optionally add the selected library image. Downloading produces a standalone SVG with any included image embedded. The design is an original portrait template.
- **AI assistant** supports typed prompts, suggestions, local reference attachments, prepared visual directions, direction selection, follow-up collection names and launch captions, feedback, stop, and reset. Generation displays progress steps; completed replies include source links. **Fail next response** exercises an error alert with retry and dismiss controls. Responses are simulated; references are neither uploaded nor analyzed. Timers and owned attachment URLs are released when resetting or leaving the app.
- The earlier project tracker remains available at `/#projects` and in instance-count breakdowns, but is not a primary launcher.
- **S2 components**, also available at `/#components`, lists unique component and pattern element tags from the built package's public Custom Elements Manifest, with total instance counts and a breakdown by lab. Core base declarations are excluded to avoid duplicates. Child elements and icon primitives appear separately; global styles, controllers, and non-element helpers are not counted. A source component appears after it is included in the generated manifest.
- **Findings** records a component or app association, category, reproduction steps, expected and actual behavior, timestamp, browser, viewport, and theme. Findings can be resolved, reopened, exported as JSON, or used to prefill a GitHub issue. Opening the issue link does not submit it.

Findings are saved in this browser's local storage under `swc-consumer-labs-findings-v1`. They are not shared across browsers or teammates. Export backups and use the issue tracker for collaboration. Storage errors are displayed explicitly; unsuccessful saves retain the form, and unreadable saved data is not overwritten. Do not enter private data. There is no backend, telemetry, account system, or connected AI model.

The shared images, names, selection, favorites, collection memberships, and per-photo edits and history stay in memory across app navigation, until reset or reload. Photo studio's Save/Unsave actions use the same favorites as Asset library. Reset restores the sample collections and clears favorites, photo edits, and custom collections. Imported images use local data URLs and are not saved to local storage. Poster edits and assistant conversations reset when you leave the corresponding app or reload. The earlier project tracker keeps its state until reload. Findings persist independently.

In Asset library, selecting a card updates the asset-details inspector and its editor handoffs. Sidebar destinations have their own hash URLs and support browser history. Direct links to custom collections work only while that session's collection exists; stale links show an explicit unavailable state. Collections support name search, and asset views support name search and sorting by insertion order or name. Removing a favorite or collection membership moves focus to the view heading if its inspector disappears. **Library actions** opens the remove/reset menu; its trailing chevron turns down while open, and Escape closes the menu and restores focus. Chevron and card-hover transitions respect reduced motion. The sidebar, content, and inspector form a three-column workspace on wide screens and stack on narrow screens. The expandable import prompt retains a large dropzone with extra spacing between its heading, helper text, and browse action; its height grows when text wraps.

Instance counts include only the component elements rendered in each lab's consumer markup, not elements inside shadow roots or components in the shell, home launcher, inventory, and findings tools. Counts start from tested default-screen snapshots in `src/apps.ts`. A MutationObserver replaces a lab's snapshot as its rendered markup changes, including repeated cards, conversation turns, and attachments. Navigating away retains the last observed counts; revisiting a reset app measures its new initial state. Reloading clears observed snapshots. These are individual instances, not counts of labs, imports, or tag references in source, and they do not represent test coverage.

Workflow availability is separate from instance counts. A component can have a reachable workflow while showing zero instances because it appears only during an import, generation, error, or another interaction. Conditional associations remain visible after those instances disappear. **Only without a workflow** filters for tags that have no associated lab, not tags currently showing zero instances.

The findings form uses native select, input, and textarea controls. Photo adjustments and poster hue use native range inputs because gen2 has no slider component yet. The color handle and loupe provide visual previews; the native hue control owns keyboard and pointer interaction. A native number input provides keyboard stepping alongside the poster's infield buttons. These choices do not pretend to exercise unavailable components.

The four artwork images are copies of the original user-supplied Firefly artwork from the garage-week showcase. They are local assets; the lab does not import the website app or change its files.

Photo studio's **Browse photos** and **Zoom** dropdowns retain native selection and keyboard behavior. Compact Spectrum carets point down while the native picker is open and return when it closes; hover and focus feedback match the workspace, and animations respect reduced motion. Browsers without `select:open` support retain their native dropdown arrows.

## Add a component home

1. Add a meaningful workflow to an existing mini app, or introduce a new mini app. Consume public package exports; do not patch shadow DOM or import private implementation details.
2. Update the lab's `initialInstances` in `src/apps.ts` to match its default rendered screen. Add tags rendered only after interaction to `conditionalComponents` so the inventory links to their workflows even when no instance is present. Their instances are measured automatically when they appear. Importing or registering a component alone does not count as an instance.
3. Add a focused journey test. The initial-count regression test measures each lab's actual default markup and compares all inventory totals and per-lab breakdowns; include any new lab in that test. Extend the all-elements journey to reach new tags through actual interactions. Counts and tag presence do not claim exhaustive testing or accessibility certification.
4. Record limitations and workarounds as findings instead of hiding component problems with app-specific fixes.

The inventory is reduced to tag names at Vite startup/build time, so the browser does not download the full API manifest. New manifest tags appear automatically, but need an intentional workflow and test before they count as integrated.

## Validate

```sh
yarn workspace @spectrum-web-components/consumer-labs test
yarn eslint gen2/packages/consumer-labs
yarn stylelint 'gen2/packages/consumer-labs/src/*.css' --max-warnings 0
yarn prettier gen2/packages/consumer-labs --check
```

The test command runs TypeScript checking and a production build, then Playwright starts an isolated preview on port 4186. Do not run a lab dev server on that port while testing. Tests exercise desktop and mobile Chromium, shared image import and selection, invalid imports, photo adjustments, poster editing and embedded-image SVG export, assistant prompts and references, simulated failure and retry, cancel/reset/navigation cleanup, legacy project workflows, manifest inventory, findings persistence and export, storage failures, theme switching, automated accessibility, and horizontal overflow. The all-elements journey collects consumer-owned tags across reachable screens and transient states, then compares them with the complete public manifest inventory. It excludes shadow-root internals and adds no hidden coverage fixtures. Creative-app accessibility checks request reduced motion and retry the post-toggle scan until theme transitions settle; persistent violations still fail. If Chromium is missing, run `yarn playwright install chromium`.

Automated accessibility checks do not replace manual keyboard and assistive-technology testing. Library changes still require the library's own tests. The lab has its own build and test commands; the root gen2 library build does not automatically validate this app.

## Consumer findings encountered

- **Tooltip/menu composition (open):** rapid keyboard and pointer interaction with a tooltip and menu sharing a trigger raised a Chromium `InvalidStateError` from the tooltip's `showPopover()` call. The library suppresses the tooltip while the menu is open through its public `disabled` property, avoiding competing surfaces. The interaction regression checks opening, Escape, action selection, and outside dismissal for uncaught errors. The shared components remain unchanged.
- **Radio group packaging (fixed):** consuming Radio group from the built SWC package initially prevented Vite from building because its core base imported two controller subpaths that core does not export. The base now uses relative internal imports, consistent with sibling components. The poster journey and production build exercise the public-package consumption path that caught this problem. No lab-only resolution aliases were added.
- **Prompt field focus API (open):** Prompt field does not forward its host's `focus()` call to the textarea through a public method. The assistant does not reach into its shadow DOM to work around this; **Start over** retains keyboard focus on its stable initiating button.
