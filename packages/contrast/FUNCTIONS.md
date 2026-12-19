# Function reference

Every function `@sgx4u/contrast` exports. `pnpm functions` writes this file from the summary of each function's JSDoc; do not edit it by hand. Each name links to its source: the comment above the function gives its behaviour, errors and examples, and the type file beside it documents each argument.

| Function                                                                                 | What it does                                                                                         |
| ---------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| [`getContrastRatio`](./src/get-contrast-ratio/get-contrast-ratio.ts)                     | Returns the WCAG 2.2 contrast ratio of a foreground color on a background color.                     |
| [`getNearestPassingColor`](./src/get-nearest-passing-color/get-nearest-passing-color.ts) | Returns the color nearest to a foreground whose contrast on a background meets a WCAG 2.2 threshold. |
| [`getRelativeLuminance`](./src/get-relative-luminance/get-relative-luminance.ts)         | Returns the WCAG 2.2 relative luminance of a color.                                                  |
| [`getWcagContrastLevel`](./src/get-wcag-contrast-level/get-wcag-contrast-level.ts)       | Gives the strongest WCAG 2.2 level the contrast of two colors meets for a usage.                     |
| [`meetsWcagContrast`](./src/meets-wcag-contrast/meets-wcag-contrast.ts)                  | Tells whether two colors have enough contrast for a WCAG 2.2 level and usage.                        |
| [`parseColor`](./src/parse-color/parse-color.ts)                                         | Parses a CSS color into sRGB channels from 0 to 255 and an alpha from 0 to 1.                        |
