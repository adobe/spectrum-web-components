<!-- Generated breadcrumbs - DO NOT EDIT -->

[CONTRIBUTOR-DOCS](../../../README.md) / [Project planning](../../README.md) / [Components](../README.md) / [Tabs](README.md) / Tabs component accessibility specification

<!-- Document title (editable) -->

# Tabs component accessibility specification

<!-- Generated TOC - DO NOT EDIT -->

<details open>
<summary><strong>In this doc</strong></summary>

- [Overview](#overview)
    - [Also read](#also-read)
- [ARIA and WCAG context](#aria-and-wcag-context)
    - [Pattern in the APG](#pattern-in-the-apg)
    - [First-gen (`sp-tabs`) activation and keyboard](#first-gen-sp-tabs-activation-and-keyboard)
    - [Cross-root design context](#cross-root-design-context)
    - [Focus infrastructure rationale](#focus-infrastructure-rationale)
- [References](#references)

</details>

<!-- Document content (editable) -->

## Overview

The [Tabs DSDS specification](../../../../gen2/specs/components/tabs.dsds.yaml) maintains public guidelines for what `swc-tabs`, `swc-tab`, and `swc-tab-panel` are, when to use them or an alternative, and what they are not, together with accessibility requirements and the contributor test plan targeting WCAG 2.2 Level AA. Purpose is recorded in each entry's `component-purpose` guideline, not only its description. This document retains supporting context and legacy history, not a second requirements contract or test checklist.

The [pre-extraction accessibility document](https://github.com/adobe/spectrum-web-components/blob/0ae93850da/CONTRIBUTOR-DOCS/03_project-planning/03_components/tabs/component-accessibility-specification.md) preserves the original recommendations and historical verification marks. DSDS provenance links refer to that revision; those marks do not establish current test results.

### Also read

[Tabs context index](./README.md) for implementation and evidence, and [component decisions](./decisions.md) for rationale and open questions.

---

## ARIA and WCAG context

### Pattern in the APG

The original analysis used the APG tabs pattern and Inclusive Components as supporting sources. The extracted pattern identity and guidance on alternatives, including many-tab and responsive-layout considerations, are maintained in the public guidelines rather than as recommendations on this context page.

### First-gen (`sp-tabs`) activation and keyboard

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

### Cross-root design context

The cross-root accessibility outcome is maintained in DSDS as `resolvable-tab-panel-references`. The original analysis did not settle an implementation strategy; it listed ElementInternals, light-DOM slots, and synchronized light-child IDs as candidates. That historical discussion is not evidence that every candidate is supported or verified.

### Focus infrastructure rationale

When implementation gaps appear, classify missing behavior:

| If the behavior is… | Prefer… |
| --- | --- |
| **Shared broadly** (Home/End, wrap, orientation for most roving tabindex / focus groups) | Extend `FocusgroupNavigationController` (or a shared core utility) so menus, toolbars, tabs, etc. stay consistent. |
| **Shared narrowly** (e.g. tabs + toolbar, but not every group) | Add a small composable helper or optional controller mode rather than duplicating in each component. |

---

## References

- [WAI-ARIA APG: Tabs pattern](https://www.w3.org/WAI/ARIA/apg/patterns/tabs/)
- [WAI-ARIA APG: Example of tabs with automatic activation](https://www.w3.org/WAI/ARIA/apg/patterns/tabs/examples/tabs-automatic/)
- [WAI-ARIA APG: Example of tabs with manual activation](https://www.w3.org/WAI/ARIA/apg/patterns/tabs/examples/tabs-manual/)
- [Deque University: Tabpanel](https://dequeuniversity.com/library/aria/tabpanel)
- [Inclusive Components: Tabbed interfaces](https://inclusive-components.design/tabbed-interfaces/)
- [spectrum-web-components PR #6129 — Focusgroup navigation controller](https://github.com/adobe/spectrum-web-components/pull/6129)
- [WCAG 2.2](https://www.w3.org/TR/WCAG22/)
- [Info and relationships (WCAG 1.3.1)](https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships.html)
- [Keyboard (WCAG 2.1.1)](https://www.w3.org/WAI/WCAG22/Understanding/keyboard.html)
- [Focus order (WCAG 2.4.3)](https://www.w3.org/WAI/WCAG22/Understanding/focus-order.html)
- [Name, role, value (WCAG 4.1.2)](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value.html)
- [Tabs migration roadmap](./rendering-and-styling-migration-analysis.md)
