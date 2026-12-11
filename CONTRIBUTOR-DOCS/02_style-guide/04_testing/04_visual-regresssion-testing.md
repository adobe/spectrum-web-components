<!-- Generated breadcrumbs - DO NOT EDIT -->

[CONTRIBUTOR-DOCS](../../README.md) / [Style guide](../README.md) / [Testing guide](README.md) / Visual regression testing

<!-- Document title (editable) -->

# Visual regression testing

<!-- Generated TOC - DO NOT EDIT -->

<details open>
<summary><strong>In this doc</strong></summary>

- [When to use](#when-to-use)
- [How to author VRT stories](#how-to-author-vrt-stories)
    - [Grouping permutations into rows](#grouping-permutations-into-rows)
    - [Forced pseudo-states](#forced-pseudo-states)
    - [Positioned overlay components](#positioned-overlay-components)
    - [Layout contexts](#layout-contexts)
- [Chromatic labels](#chromatic-labels)
- [Tips for reliable VRT](#tips-for-reliable-vrt)

</details>

<!-- Document content (editable) -->

Visual regression testing (VRT) catches rendering changes across browsers and themes. Chromatic captures dedicated Storybook stories and compares screenshots to approved baselines.

## When to use

VRT covers things that are hard to test programmatically:

- Color and styling
- Layout and spacing
- Cross-browser rendering
- Theme support (light, dark, high contrast)
- Animation states

## How to author VRT stories

Author dense visual coverage in `test/vrt/*.vrt.ts` for components and patterns. Keep documentation stories readable; use VRT stories for large matrices.

VRT stories run only in Chromatic, which also executes their `play` functions before capturing. Vitest excludes `*.vrt.ts`, so `yarn test` and the CircleCI gen2 browser jobs don't run them. They still appear in the dev Storybook for local preview.

Aim for maximum meaningful coverage: include every size, variant, state, anatomy, theme, static-color, global-style, custom-property, and component-specific visual axis that can produce a useful visual difference. Cover CJK language rendering explicitly when text metrics can change, e.g. `lang="ja"` / `lang="ko"` / `lang="zh"` line-height, wrapping, or truncation. Skip only impossible, unsupported, or truly redundant combinations.

One common source of "truly redundant" coverage: a visual axis that a component only passes through to a slotted or composed child, with no CSS of its own for that axis (e.g. a layout component that forwards `static-color` to its children but has no color rules itself). That axis is already covered by the child component's own VRT file; re-testing it here only re-renders the child's existing coverage under a layout that does not affect it. Cover the axis in this component's own VRT file only when this component's own CSS does something with that state, such as a layout or stacking change that applies only in that state.

Use this shape:

- `test/vrt/<component>.vrt.ts` for permutations, states, static colors, forced colors, wrapping, and anatomy.
- `test/vrt/<component>-global-styles.vrt.ts` when the component ships global class styles.
- `test/vrt/<component>-custom-properties.vrt.ts` when public custom properties need visual coverage.

Use shared helpers from `.storybook/helpers`: `createPermutations`, `groupPermutationsBy`, `row`, `theme`, `staticColorBackground`, `forcePseudoStates` (and `forcePseudoState` for individual slotted elements), `vrtParameters`, `forcedColorsVrtParameters`, `customPropertyRows`, and `verifyCustomPropertyCoverage`.

Keep component files small: local case lists and component-specific renderers only. Move reusable mechanics to `.storybook/helpers`.

### Grouping permutations into rows

A single dense row of every permutation is hard to scan when reviewing a Chromatic diff. Use `groupPermutationsBy(permutations, key)` to split a flat permutation list into one labeled `row()` per value of `key`, plus a `default` row for permutations that lack the key.

Which key to group by is a per-component decision, not a fixed rule. Pick the axis that carries the most meaning for the component:

- Components with a `variant` axis (button, badge, action button, status light): group by `'variant'`.
- Components whose primary axis is something else: group by that (for example `'size'` or `'direction'`).
- Components with no natural grouping axis (divider, icon, avatar, typography): grouping by a missing key collapses everything into a single `default` row and adds no value, so keep one ungrouped `row()` instead.

Split forced pseudo-states (`data-force-state`) into their own per-state rows (`hover`, `focus-visible`, `active`) rather than folding them into the variant rows. Once the row heading conveys the grouping axis, keep the component's own label plain: the heading and visual rendering already carry the permutation's meaning, so there is no need to print axis values into the component. Label rows with the `swc-Detail` typography classes rather than inline font styles.

Every item in a row must be identifiable. A single multi-item row is only fine when each item carries visible text that names it (a button label, link text, or a typography sample). When the items render near-identical visuals with no visible label — small controls such as a color handle or color loupe, or fixed-content widgets such as an accordion or avatar in different states — a generic `States` row does not tell a reviewer which item is which. Give each such state its own row labeled with the state name instead.

For composed patterns, use deterministic realistic content instead of behavior demos: fixed prompts, sources, attachments, feedback states, and response text.

Stories tagged with `'!test'` are excluded from VRT runs. See [Excluding stories from tests](01_testing-overview.md#excluding-stories-from-tests) for when and why to use this tag.

### Forced pseudo-states

`:hover`, `:focus-visible`, and `:active` cannot be triggered by synthetic events in a static Chromatic capture. The `forcePseudoStates` helper mirrors a component's own pseudo-state rules into equivalent selectors and applies a `data-forced-<state>` attribute to the target element from the story's `play` function.

The forced state is applied as a `data-*` attribute, never a class, on purpose. Components commonly scope default styles behind a `:not([class])` guard, so that a consumer-supplied class opts out of them. Forcing a state with a class would trip that guard and silently drop the default styling from the snapshot, making the VRT inaccurate. An attribute never sets `class`, so every such guard stays satisfied and no test-only class names need to leak into shipped component CSS.

Force only the states a component actually styles. A forced state with no matching rule just adds a snapshot that can never differ from its unforced counterpart. For example, Card styles hover and focus-visible but has no `:active` rule, so its VRT forces only `hover` and `focus-visible`.

`forcePseudoStates(selector, internalSelector?)` handles the common case: it forces the state on each host matching `selector` (typically `<tag>[data-force-state]`), or on an internal shadow element when `internalSelector` is provided.

#### Forcing state on a child element

`forcePseudoStates` reaches the host and its shadow internals, but not consumer content slotted into the light DOM. When the pseudo-state rule targets slotted content — for example `::slotted(a:hover)` on a linked card title — write a small custom `play` function, named `force<Component>States` by convention, that forces the host and then applies the same forced attribute to the child element itself:

```ts
const forceCardStates = async ({ canvasElement }) => {
  canvasElement
    .querySelectorAll('swc-card[data-force-state]')
    .forEach((host) => {
      const state = host.dataset.forceState;
      if (!state) return;
      forcePseudoState(host, state); // host rules + installs the mirror sheet
      // Slotted `::slotted(a:hover/:focus-visible)` rules match on the anchor's
      // own attribute, not the host's — so force it there too.
      host
        .querySelector('a[slot="title"]')
        ?.setAttribute(`data-forced-${state}`, '');
    });
};
```

Because this uses the same `data-forced-<state>` attribute the shared helper applies, the child still satisfies any `:not([class])` guard on its default styles. This stays component-specific for now — which slotted element carries the pseudo-state rule differs per component — rather than being generalized into the shared helper on a single case.

Pseudo-state rules with nested rules — such as an `::after` focus ring or a nested `&:hover` — are mirrored in full, so their nested appearance renders correctly in the forced snapshot with no extra authoring.

A pseudo-state rule inside a media query that only asks for a hover-capable, fine pointer, such as `@media (hover: hover) and (pointer: fine)`, is mirrored without that query. A forced state stands in for a mouse user, and headless CI browsers can report `hover: none`, which would otherwise drop the forced rule from the snapshot. Other media queries, such as `forced-colors`, stay in place.

### Positioned overlay components

Components that position a surface with `PlacementController` use Floating UI's `shift` middleware. The controller does not expose a custom overflow boundary, so `shift` uses clipping ancestors capped by the visual viewport, and `autoUpdate` recomputes on scroll. That is correct production behavior (a popover pinned near a screen edge should slide rather than clip off-screen), but a trigger outside the viewport at open time gets clamped to the current viewport, not to its off-screen position.

A dense VRT matrix that opens many instances at once on a page taller than one viewport can collapse those off-screen triggers onto the same spot. Only the cross-axis is affected: `top`/`bottom` is horizontal, so it is safe on a vertically scrolling page; `start`/`end` is vertical, so it is not. Disable `shouldFlip` in the play function so leftover viewport space cannot flip a surface to the other side.

To keep snapshots deterministic:

- Keep every trigger in the viewport at open time. Put `start`/`end` first, pin the Chromatic viewport so the story fits, or split the story. Growing the page without growing the viewport is what clamps bubbles off their triggers.
- Do not use the shared `row()` helper. Open surfaces paint in the top layer and overlap at its default gaps. Stack in a column, or use a grid whose cells reserve enough room that adjacent bubbles cannot collide.

See popover's `test/vrt/popover.vrt.ts` and `test/vrt/vrt-helpers.ts` (`stack`, `vrtPage`, `openManyPopoversForVrt`) for a worked example.

### Layout contexts

Components that size or align their own host are checked in the flex and grid contexts an app is likely to place them in, so a parent can't accidentally change their size or position. Add a `<component>-layout.vrt.ts` file with one `LayoutContexts` story built with [`layoutContexts()`](../../../gen2/packages/swc/.storybook/helpers/README.md#layoutcontexts), which documents the contexts and options. A cell is correct when the magenta host outline matches the rendered component, or when its description names an intentional exception: layout the consumer owns (`flex: 1`, narrow tracks), a host that fills its container, or a minimum width. The [host layout rules](../01_css/01_component-css.md#host-layout-rules) define both.

- Validate any used attribute, slot, and enum value against `custom-elements.json`. A wrong attribute renders silently with defaults and measures the wrong thing.
- Pass `blockSize` and `siblingBlockSize` for components taller than the defaults. The sibling must be taller than the component, or stretch can't show.
- Use `descriptions` to state intentional results, such as a minimum width or a content-sized width, so reviewers don't read them as bugs.
- Add a row for each anatomy that changes the host box, such as label and icon-only, or sized and unsized media.
- Skip components with no host box in the layout, such as `display: contents` or top-layer surfaces (popover, tooltip, menu). Cover their trigger instead.
- Skip components that position themselves with `position: absolute` and are placed by their parent, such as color handle and color loupe, and components with no host CSS, such as link, typography, and opacity checkerboard.
- Skip composite patterns that are validated in context, such as the AI toolkit conversation, response status, and prompt field patterns. A leaf pattern that consumers place on its own, such as `ai-button`, gets a layout VRT like a component, because it ends up in layouts the pattern doesn't control.

#### What the contexts do and don't cover

The contexts exist to answer one question: under centering, stretch, shrink pressure, grow pressure, and content-sized tracks, does the host box match the rendered component? Consumers own the final dimensions and can override any of them on the host, so the suite checks the component's own defaults, not every layout an app could build.

Some cases are left to the consumer by design, and the component behaves like the native element it wraps:

- Shrink-to-fit parents, such as `inline-flex`, floats, absolute positioning, and table cells.
- `flex-wrap` and vertical writing modes.
- Narrow, content-sized, or `1fr` grid tracks that push the container or siblings. A `minmax(0, 1fr)` track gives the host a definite width, so it behaves like block flow or the narrow-track cell. A `1fr` track that adapts to the host's minimum size behaves like the shrink-pressure cell. Neither needs its own context.

Right-to-left layout is covered by the directional stories, not by a layout context.

## Chromatic labels

Chromatic runs VRT for pull requests only when the PR has a label (`.github/workflows/chromatic-vrt.yml`):

| Label | Effect | When to use |
| --- | --- | --- |
| `run_vrt` | Builds Storybook and runs Chromatic. | Any gen2 PR that can change visuals: component CSS, `render()` templates, tokens, stories, or `*.vrt.ts` files. |
| `skip_vrt` | Skips the build and marks the Chromatic checks as passed. | PRs with no visual change, such as docs-only or tooling-only PRs. |

If a PR has both labels, `run_vrt` wins. With neither label, the job doesn't run. Pushes to `main` always run Chromatic and accept the new baselines automatically, so review visual changes on the PR before merge. Agents that open a PR add `run_vrt` when the diff touches CSS, templates, tokens, or stories, and `skip_vrt` otherwise.

## Tips for reliable VRT

- Use deterministic content (no random data, no timestamps)
- Use checked-in local image assets from the component package rather than third-party image services
- Disable animations in test mode (Playwright config sets `reducedMotion: 'reduce'`)
- Keep stories focused by concern; split large files into permutations, global styles, and custom properties
- For custom properties, compare covered cases against the Custom Elements Manifest (`gen2/packages/swc/dist/custom-elements.json`) so API-table docs and VRT coverage do not drift
- For custom properties, choose an override value that renders obviously different from the default (e.g. `magenta`, `0px`, an exaggerated size). The reference and override cells must look clearly different, so that a property silently ceasing to apply — which would make the override cell match the reference — is caught in visual review
- Render each override in the context that makes its effect visible — some custom properties only apply in a specific state (e.g. a padding token that is live only at a given density, or a property that needs its slot populated to show)
