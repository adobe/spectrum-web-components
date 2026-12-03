# Interactive website prototype

A gen2-only consumer website exploration, built with Vite, TypeScript, Lit, and real Spectrum Web Components. This private workspace is separate from the existing documentation site and Storybook; it does not replace either.

## Run locally

Use the repository's supported Node.js and Yarn versions. From the repository root:

```sh
yarn install
yarn build:gen2
yarn workspace @spectrum-web-components/website dev
```

Open <http://127.0.0.1:4175>. The app consumes the built workspace packages, including the generated Custom Elements Manifest. Rebuild gen2 after changing component implementations or API documentation.

## Explore

- The homepage uses a product-focused introduction and a working creative workspace, with a compact header inspired by React Spectrum and original copy informed by [Spectrum's introduction](https://spectrum.adobe.com/getting-started/introduction). A soft gray page background (`#f7f7f7` in light mode), white workspace, and restrained blue accents follow [Spectrum's homepage](https://spectrum.adobe.com/). The page background uses the theme-aware `--swc-silver-100` token. The header pairs the Adobe mark with the full Spectrum Web Components name at every screen size. The workspace follows the introduction directly; there is no separate decorative poster.
- Typography loads Adobe Clean Spectrum VF through the same Adobe Fonts kit as gen2 Storybook (`https://use.typekit.net/obc6cux.css`). This requires a network connection; the existing system-font stack remains available if Adobe Fonts is blocked.
- The hero keeps "Build apps with" fixed while accessibility, ease, consistency, polish, speed, any framework, and Spectrum Web Components slide upward in a 24-second loop. Each benefit has three seconds; the product name has six. A keyboard-accessible control pauses and resumes the animation. Reduced-motion preferences show the static product name and hide the control. Assistive technology receives one stable heading: "Build apps with Spectrum Web Components." The title reserves space for the longest ending so the content below does not jump.
- **Get started** and **Docs** open the [published SWC overview](https://spectrum-web-components.adobe.com/?path=/docs/learn-about-swc-overview--docs) in a new tab. **Playground** opens the local Button guide. **Explore the components** jumps to the working workspace. Real gen2 cards, avatars, status lights, and badges provide project context.
- The workspace uses the collection-first layout: a Projects heading and total-count badge, compact view controls, and the New project action replace the Studio bar and introductory copy. Search shares a row with compact status tabs on desktop. At widths of 900px or less, search shares a row with the view controls and tabs move below. The About popover remains available at every screen size; the workspace avatar is omitted on small screens.
- Component annotations remain enabled without a separate toolbar. On wide screens, pointer labels identify the Badge, Button, Popover, Status light, Text field, Tabs, and first visible Card, including a draft card. Smaller screens show a compact component guide instead; the same guide is available to assistive technology on desktop. Card labels and guide entries disappear in list view or when neither matching projects nor a draft card is visible.
- Desktop callouts use filled circular endpoints, high-contrast lines, and medium-weight sans-serif labels. All seven labels and their responsive guide entries link to the matching published SWC component documentation in a new tab, preserving the workspace state. Each link communicates the new-tab behavior. On desktop, keyboard focus reveals the otherwise visually hidden guide so its links never receive invisible focus.
- Search by project name or category, filter by status or saved projects, and switch between grid and list views without losing the current filters.
- The Status light callout uses a straight vertical line pointing up to the colored dot inside the last visible card, with the label centered below. There is no separate completion summary. Its guide entry disappears when no projects match. The heading badge counts all projects, regardless of active filters. A visually hidden live region announces the number of matching projects without adding a separate line above the cards. The workspace omits the implementation-credit strip and reset notice.
- The six project previews use user-supplied Firefly artwork, split from a three-column, two-row image into optimized local JPEGs in `src/artwork/`. The source order maps to Orbit, Soft signals, New wave, Common ground, Off the grid, and Another angle. Cards show the artwork without text overlays, with the project name, team, and status below it. Cards and list rows omit category sublines; categories remain searchable. List view reuses the same images as square thumbnails. Duplicated projects retain their artwork, and new projects without a selected image use the Orbit image.
- Create projects. Cards omit the demo footer and Save button; saving and unsaving remain available in list view. Card action buttons are vertically centered with their titles while retaining 44px touch targets; owner and status details align below. Content has 20px side insets and a compact 4px gap between the title row and team/status row. Bottom spacing compensates for the reserved title-row space to balance the visible top and bottom insets. Cards reserve space for the inline rename controls so opening or canceling the editor does not change card height or move the details. Narrow cards reserve a second line for the save and cancel controls. Open a project's action menu to rename, duplicate, mark it complete or in progress, or archive it. **Undo archive** restores the most recently archived project; a later archive replaces the pending undo.
- **New project** inserts a draft card at the start of the grid, or a draft row in list view, even when no projects match the filters. Drafts are not added to the project count until submitted. Renaming replaces the title within its card or row with an inline gen2 Text field and save/cancel Action buttons. Creating uses gen2 Buttons. <kbd>Enter</kbd> saves; **Cancel** or <kbd>Escape</kbd> discards the edit and returns focus to the initiating control. No modal opens and the rest of the workspace stays interactive. Unsaved names survive switching grid/list views. Search and status filters clear only when a new project is submitted.
- New projects include an optional **Team name** Text field. The entered name appears beside the team avatar in cards and list rows; blank or whitespace-only values use "Your team". Project and team names survive image selection and grid/list switching, and canceling discards both. <kbd>Enter</kbd> in either field submits the draft. Renaming an existing project changes only its project name.
- The draft preview uses gen2 Dropzone. Its **+** button opens a native image picker; dropping an image onto the preview selects it through the same validation path. Select one browser-decodable image; invalid files show an inline error without discarding the name or previous image. A pencil button replaces the selected image and names the current file for assistive technology. Focus moves from the hidden browse control to this replacement control after selection. The preview survives grid/list switching and is used by the created project and its duplicates. Object URLs are released when a draft image is replaced or discarded, or when the dashboard disconnects. Images stay local to the current page; there is no server upload or persistence.
- Action confirmations appear in a bottom-centered toast for five seconds without shifting the collection or moving focus. A new action replaces the message and restarts the timer. The toast uses a native polite status region because gen2 has no Toast component. Archive undo remains available below the collection after the toast disappears.
- Open **About this workspace** for a contextual popover. Action menus, tooltips, and the illustrated empty state also use the actual gen2 components.
- The view switch uses icon-only SWC Action buttons with tooltips, 44px touch targets, and a visible current-view treatment. Each button is independently keyboard-accessible through the component's native button. The current view is identified in its accessible name; these are ordinary view commands, not toggle buttons, because the Action button does not expose a pressed-state API. On small screens the controls remain available beside search rather than being hidden as in the visual study.
- Dashboard changes are in memory only. They reset when you navigate away from the homepage or reload.
- The Button page at `/#/components/button` provides live property controls, synchronized HTML, clipboard copying, setup instructions, and an attribute table read from the generated manifest.
- Theme switching applies to the site and its components. The initial theme follows the operating system; changes are not persisted.
- Navigation uses hash routes so the production build can be served as static files without route rewrites.
- The asset library and scripted AI assistant are deferred to a later iteration. This pass only refines the homepage and project workspace.

## Validate

```sh
yarn workspace @spectrum-web-components/website build
yarn workspace @spectrum-web-components/website test
```

The build includes a TypeScript check. The test command builds the app, then Playwright starts an isolated production preview on port 4175 and tests desktop and mobile Chromium, including keyboard interaction, clipboard copying, automated accessibility checks, and page overflow. Stop an existing prototype server before running tests. If the required browser is missing, run `yarn playwright install chromium` from this workspace.

The Vite configuration extracts Button attributes from the built manifest at startup. Only that component's metadata ships to the browser, not the full library manifest.

To serve the production build:

```sh
yarn workspace @spectrum-web-components/website preview
```

This is a prototype, not a complete documentation migration. It has no backend, accounts, persistent project storage, arbitrary code execution, or deployment integration. Automated accessibility checks do not replace manual assistive-technology testing.
