<!-- Generated breadcrumbs - DO NOT EDIT -->

[CONTRIBUTOR-DOCS](../../../README.md) / [Project planning](../../README.md) / [Components](../README.md) / [Tabs](README.md) / Tabs component accessibility specification

<!-- Document title (editable) -->

# Tabs component accessibility specification

<!-- Generated TOC - DO NOT EDIT -->

<details open>
<summary><strong>In this doc</strong></summary>

- [Historical analysis](#historical-analysis)
- [Open questions](#open-questions)
- [Evidence limits](#evidence-limits)
- [Legacy Jira inventories](#legacy-jira-inventories)

</details>

<!-- Document content (editable) -->

## Historical analysis

The [Tabs DSDS specification](../../../../gen2/specs/components/tabs.dsds.yaml) is the editing home for component purpose, usage, accessibility requirements, and verification expectations for Tabs, Tab, and Tab Panel.

The [pre-extraction accessibility document](https://github.com/adobe/spectrum-web-components/blob/0ae93850da/CONTRIBUTOR-DOCS/03_project-planning/03_components/tabs/component-accessibility-specification.md) preserves the original recommendations and historical verification marks. DSDS provenance links refer to that revision; those marks do not establish current test results.

[Tabs context index](./README.md) links implementation and evidence. The [migration roadmap](./rendering-and-styling-migration-analysis.md) preserves navigation to the original migration record.

The original analysis used the APG tabs pattern and Inclusive Components as supporting sources. The extracted pattern identity and guidance on alternatives, including many-tab and responsive-layout considerations, are maintained in the public guidelines rather than as recommendations on this context page.

The following excerpts record 1st-gen activation and keyboard behavior, not the gen2 contract.

`<sp-tabs>` maps APG manual vs automatic activation to the boolean `auto` attribute / property (default `false`). The JSDoc points authors to [Deciding When to Make Selection Automatically Follow Focus](https://w3c.github.io/aria-practices/#kbd_selection_follows_focus) (same idea as the APG examples).

```116:125:1st-gen/packages/tabs/src/Tabs.ts
  /**
   * Whether to activate a tab on keyboard focus or not.
   *
   * By default a tab is activated via a "click" interaction. This is specifically intended for when
   * tab content cannot be displayed instantly, e.g. not all of the DOM content is available, etc.
   * To learn more about "Deciding When to Make Selection Automatically Follow Focus", visit:
   * https://w3c.github.io/aria-practices/#kbd_selection_follows_focus
   */
  @property({ type: Boolean })
  public auto = false;
```

- **Manual pattern** (`auto` omitted or `false`) — matches [tabs with manual activation](https://www.w3.org/WAI/ARIA/apg/patterns/tabs/examples/tabs-manual/): `RovingTabindexController` moves focus between `sp-tab` elements with arrow keys, but `elementEnterAction` does not change selection when `auto` is false. The user activates the focused tab with Enter or Space (or click). `onKeyDown` on the tablist calls `selectTarget` for Enter and Space only.

```206:230:1st-gen/packages/tabs/src/Tabs.ts
  rovingTabindexController = new RovingTabindexController<Tab>(this, {
    focusInIndex: (elements) => {
      let focusInIndex = 0;
      const firstFocusableElement = elements.find((el, index) => {
        const focusInElement = this.selected
          ? el.value === this.selected
          : !el.disabled;
        focusInIndex = index;
        return focusInElement;
      });
      return firstFocusableElement ? focusInIndex : -1;
    },
    direction: () => 'both',
    elementEnterAction: (el) => {
      if (!this.auto) {
        return;
      }

      this.shouldAnimate = true;
      this.selectTarget(el);
    },
    elements: () => this.tabs,
    isFocusableElement: (el) => !this.disabled && !el.disabled,
    listenerScope: () => this.tabList,
  });
```

```476:484:1st-gen/packages/tabs/src/Tabs.ts
  private onKeyDown = (event: KeyboardEvent): void => {
    if (event.code === 'Enter' || event.code === 'Space') {
      event.preventDefault();
      const target = event.target as HTMLElement;
      if (target) {
        this.selectTarget(target);
      }
    }
  };
```

- **Automatic pattern** (`auto` true) — matches [tabs with automatic activation](https://www.w3.org/WAI/ARIA/apg/patterns/tabs/examples/tabs-automatic/): when roving focus enters a tab, `elementEnterAction` runs `selectTarget(el)`, so selection (and visible panel) follows arrow navigation without a separate Enter or Space. Click still selects via `onClick`.

The original cross-root analysis listed ElementInternals, light-DOM slots, and synchronized light-child IDs as candidates without settling an implementation strategy.

The focus-infrastructure analysis, informed by [PR #6129](https://github.com/adobe/spectrum-web-components/pull/6129), distinguished broadly shared Home/End, wrapping, and orientation behavior from behavior shared only by a few widgets. It favored extending the shared controller for the former and a composable helper or optional mode for the latter, rather than duplicating behavior in every component. This is the rationale behind the extracted shared-focus guidance, not a new implementation task.

## Open questions

Current rationale and unresolved decisions remain in the [component decision record](./decisions.md). This cleanup settles no additional accessibility decisions; the original cross-root candidate list does not choose an implementation strategy.

## Evidence limits

The target remains WCAG 2.2 Level AA. Extraction and schema validation do not establish compliance or executed coverage. Original verification marks are historical, and legacy code excerpts do not prove current gen2 behavior. Listing cross-root candidates does not establish that each is supported or verified.

## Legacy Jira inventories

No component-specific Jira inventory was retained in the source document. This is not evidence that no legacy accessibility issues exist.
