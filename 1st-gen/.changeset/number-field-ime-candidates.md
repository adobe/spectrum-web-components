---
'@spectrum-web-components/number-field': patch
---

- **Fixed**: `<sp-number-field>` no longer closes the IME or restores the previous value when a candidate written in non-Arabic numerals (for example, `八〇〇`) is highlighted. The value is now validated once the composition ends.
