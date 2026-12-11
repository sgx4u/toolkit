<div align="center">
<h1 align="center">🌟 @sgx4u/contrast 🌟</h1>

<h3 align="center">Computes WCAG 2.2 contrast ratios between two CSS colors, checks them against the AA and AAA thresholds, and finds the nearest passing color.</h3>

<p align="center">
    <a href="../../.github/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/sgx4u/toolkit/ci.yml?branch=develop&style=for-the-badge&label=ci&labelColor=353535" alt="ci" /></a>
    <a href="../../LICENSE"><img src="https://img.shields.io/github/license/sgx4u/toolkit?style=for-the-badge&labelColor=353535&color=4f46e5" alt="License: MIT" /></a>
    <a href="./package.json"><img src="https://img.shields.io/badge/node-%3E%3D22.12-339933?style=for-the-badge&logo=nodedotjs&logoColor=white&labelColor=353535" alt="Node &gt;=22.12" /></a>
    <img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
</p>

<p align="center">Part of <a href="../../README.md">@sgx4u/toolkit</a>.</p>
</div>

<br />

<h2 id="about">💫 About</h2>

`@sgx4u/contrast` parses an sRGB CSS color, computes its WCAG 2.2 relative luminance and contrast ratio, and checks that ratio against the AA and AAA thresholds. `getNearestPassingColor` moves the foreground in OKLCH lightness until the pair passes.

The contrast ratio is not rounded. WCAG forbids rounding up, so 4.499 fails AA normal text.

APCA is intentionally not included. The reference implementation is under the Limited W3 License, and APCA is not part of any published WCAG standard. The WCAG 3 Working Draft of 10 September 2026 says the contrast algorithm is yet to be determined.

Experimental (`0.x`). Breaking changes may land in minor versions until 1.0.0.

The parameter list for every export is in [FUNCTIONS.md](./FUNCTIONS.md).

<br />

<h2 id="installation">📥 Installation</h2>

```sh
pnpm add @sgx4u/contrast       # pnpm
npm install @sgx4u/contrast    # npm
yarn add @sgx4u/contrast       # yarn
```

Requires Node `>=22.12`. The package publishes ESM (`import`) and CommonJS (`require`). It has no runtime dependencies.

<br />

<h2 id="usage">💡 Usage</h2>

```ts
import {
    getContrastRatio,
    getNearestPassingColor,
    meetsWcagContrast,
} from "@sgx4u/contrast";

getContrastRatio({ foreground: "black", background: "white" }); // 21

meetsWcagContrast({ foreground: "red", background: "white" }); // false
meetsWcagContrast({
    foreground: "red",
    background: "white",
    usage: "large-text",
}); // true

getNearestPassingColor({ foreground: "red", background: "white" }); // "#ee0000"
```

<br />

<h2 id="colors">🎨 Colors</h2>

`parseColor` accepts `#rgb`, `#rgba`, `#rrggbb`, and `#rrggbbaa`, `rgb()` / `rgba()` in comma or space syntax, `hsl()` / `hsla()` with a `deg`, `turn`, `rad`, `grad`, or unitless hue, the 148 CSS named colors, and `transparent`. Channels are 0 to 255 and are not rounded. Alpha is 0 to 1.

Whitespace means the five CSS whitespace characters. A string with U+00A0 or another Unicode space is not a color. Anything else returns `undefined`, including `currentcolor`, system colors, `hwb()`, `lab()`, `lch()`, `oklch()`, and `color()`. The keyword `none` is not accepted.

A decimal point in a number must be followed by a digit, so `5.` and `5.e1` are not colors. A component outside the sRGB range is clamped to the color CSS displays. A number past the JavaScript number range, such as `1e309`, returns `undefined`. Hue wraps. In comma syntax, the three `rgb()` channels must all be numbers or all be percentages. Space syntax may mix them. Legacy `hsl()` requires percentages for saturation and lightness. Space syntax also accepts a number on the same 0 to 100 scale, so `50` and `50%` match.

<br />

<h2 id="contrast">🌗 Contrast</h2>

Relative luminance uses the sRGB threshold 0.04045 from IEC 61966-2-1. WCAG 2.2 Note 2 says the older 0.03928 has no practical effect on 8-bit channels. Alpha does not change luminance.

The contrast ratio is `(lighter + 0.05) / (darker + 0.05)`. For opaque colors it is symmetric and runs from 1 to 21. Black on white is 21. A color on itself is 1.

A translucent foreground is composited over the background first. A translucent background returns `undefined`, because the backdrop behind it is unknown.

| Usage         | AA  | AAA |
| ------------- | --- | --- |
| `normal-text` | 4.5 | 7   |
| `large-text`  | 3   | 4.5 |
| `non-text`    | 3   | 3   |

Large text is at least 18pt, or at least 14pt and bold. The caller passes `usage`. This package does not read font size. Non-text contrast has no AAA success criterion, so `level: "AAA"` with `usage: "non-text"` uses 3:1, and a passing non-text pair is reported as `"AAA"`.

`getNearestPassingColor` returns a lowercase `#rrggbb`. When the foreground already passes, that is the normalized color. Otherwise it binary-searches OKLCH lightness toward black or white, keeping the hue, and reduces chroma until the color is inside sRGB. If neither black nor white can reach the threshold, the result is `undefined` and the background has to change.

<br />

<h2 id="functions">📘 Functions</h2>

### Parsing

- [`parseColor`](./src/parse-color/parse-color.md) parses a CSS sRGB color into channels and alpha.

### Luminance and contrast

- [`getRelativeLuminance`](./src/get-relative-luminance/get-relative-luminance.md) returns WCAG 2.2 relative luminance.
- [`getContrastRatio`](./src/get-contrast-ratio/get-contrast-ratio.md) returns the contrast ratio of a foreground and a background.

### WCAG checks

- [`meetsWcagContrast`](./src/meets-wcag-contrast/meets-wcag-contrast.md) reports whether the pair meets a threshold.
- [`getWcagContrastLevel`](./src/get-wcag-contrast-level/get-wcag-contrast-level.md) returns the strongest level the pair meets.
- [`getNearestPassingColor`](./src/get-nearest-passing-color/get-nearest-passing-color.md) returns the nearest foreground that passes.

<br />

<h2 id="errors">🚧 Errors</h2>

An unrecognized color returns `undefined`. `meetsWcagContrast` returns `undefined` in that case too, not `false`.

These functions throw. The message names the argument and the value received.

| Function                 | Error       | Why                                                                                                             |
| ------------------------ | ----------- | --------------------------------------------------------------------------------------------------------------- |
| `parseColor`             | `TypeError` | `value` is not a string.                                                                                        |
| `getRelativeLuminance`   | `TypeError` | `color` is not a string or an RGB color, or a channel or `alpha` is not a number.                               |
| `getContrastRatio`       | `TypeError` | The argument is not a non-array object, or a color has the wrong type.                                          |
| `meetsWcagContrast`      | `TypeError` | The argument is not a non-array object, a color has the wrong type, or `level` or `usage` is not a known value. |
| `getNearestPassingColor` | `TypeError` | The argument is not a non-array object, a color has the wrong type, or `level` or `usage` is not a known value. |
| `getWcagContrastLevel`   | `TypeError` | The argument is not a non-array object, a color has the wrong type, or `usage` is not a known value.            |

A color string never throws. A channel outside 0 to 255, or an alpha outside 0 to 1, on a color object returns `undefined` rather than throwing. CSS strings outside that range are clamped.

<br />

<h2 id="runtime-support">🌐 Runtime support</h2>

Runtime: `universal`. The same source runs in browsers, workers, and Node. It uses arithmetic and `Math` only, and has no runtime dependencies.

<br />

<h2 id="contributing">🤝 Contributing</h2>

Repository rules are in [CONTRIBUTING.md](../../CONTRIBUTING.md).

Owner: `@sgx4u`

<br />

<h2 id="license">📄 License</h2>

[MIT](../../LICENSE) © 2026 Subhajit Ghosh
