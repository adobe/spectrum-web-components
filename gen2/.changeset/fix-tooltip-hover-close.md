---
'@adobe/spectrum-wc-core': patch
'@adobe/spectrum-wc': patch
---

Fix a tooltip staying open when the pointer briefly crosses another tooltip's trigger after leaving its own. Each tooltip now closes on its own timer without changing the shared hover warm-up behavior.
