---
'@adobe/spectrum-wc': patch
---

**fix(ai-button):** The hover glow under `swc-ai-button` is inset from the edges again. It read a private custom property that nothing set, so the strip ran the full width of the button.
