---
'@adobe/spectrum-wc': minor
'@adobe/spectrum-wc-core': minor
---

`<swc-badge>`: added `accessible-label` to name icon-only badges. An icon-only badge with a name now also sets `role="img"` on itself, which replaces any name on its icon. An icon-only badge without a name keeps its icon's name, and logs a dev-mode warning when the icon has no name either. A `role`, `aria-label`, or `aria-labelledby` you set on the badge takes precedence, and badges with visible text are unchanged.
