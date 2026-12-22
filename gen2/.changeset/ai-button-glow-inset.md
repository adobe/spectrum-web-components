---
'@adobe/spectrum-wc': patch
---

**fix(ai-button):** The stronger glow under `swc-ai-button` shows on hover again. Its inset read a private custom property that nothing set, so the strip collapsed to zero width.
