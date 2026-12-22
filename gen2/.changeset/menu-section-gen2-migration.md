---
'@adobe/spectrum-wc-core': minor
'@adobe/spectrum-wc': minor
---

Add `<swc-menu-section>` (`MenuSection` / `MenuSectionBase`) in `components/menu-section/`, migrating 1st-gen `<sp-menu-group>` to gen2 as a plain `role="group"` section primitive with optional `label` and `description` slots, headerless `aria-label` support, `size` propagation, and `MenuBase` integration for cross-section roving focus, hidden-section focus repair, typeahead, and mixed selection kinds across separate sections.
