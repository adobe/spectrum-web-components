---
'@adobe/spectrum-wc': patch
'@adobe/spectrum-wc-core': patch
---

`Menu` and `MenuItem` — Made `hidden` work on menu rows. A hidden `swc-menu-item` no longer renders, doesn't receive focus when the menu opens, and is skipped by arrow keys. Typing to find a row now skips rows hidden while the menu is open and finds rows revealed while it's open. Hiding the focused row while the menu is open moves focus to the nearest available row, or closes the menu and returns focus to its trigger when no rows are left. Typing to find a row in a long menu now scrolls the match into view.
