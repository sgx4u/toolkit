# @sgx4u/color

## 1.1.1

### Patch Changes

- b60d689: Published from GitHub with provenance. The code does not change.

## 1.1.0

### Major Changes

- First release. The package ships ESM and CommonJS with types and needs Node 22.12 or newer.
    - Colors: 24 functions that read, write and convert CSS colors, make a color from HSV, HSL or OK values, keep colors inside sRGB, lighten, darken, saturate and mix them, make scales, shades, harmonies and chart palettes, also color-blind safe ones, name a color, find the main colors of an image, measure how different two colors are, and check a palette for color-blind eyes.
    - Contrast: 9 functions that measure the relative luminance of a color and the WCAG 2.2 contrast of two colors, check it against the AA and AAA thresholds, name the strongest level it meets, list the contrast of every pair of two color lists, find the lowest contrast of text over a gradient, find the nearest color that passes, make shades at given contrast ratios, and choose the most readable of several colors for a background.
    - Coming from `@sgx4u/contrast-toolkit`: every function is here under the same name.
