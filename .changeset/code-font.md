---
"@sgx4u/code": minor
---

Added: `loadCodeTheme` shows code in Fira Code, which the reader's browser loads from Google Fonts, and takes a `font` field for another font, such as `font: "JetBrains Mono"`. With `font` nothing is loaded from Google. Without it, a content security policy has to allow `https://fonts.gstatic.com` in `font-src`. Code takes the text size of the page, where browsers made it smaller before, unless your CSS sets a size.
