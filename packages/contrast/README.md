<div align="center">
<h1 align="center">🌟 @sgx4u/contrast 🌟</h1>

<h3 align="center">Reads CSS colors, measures the WCAG 2.2 contrast of two colors, checks it against the AA and AAA thresholds, and finds the nearest color that passes.</h3>

<p align="center">
    <a href="https://github.com/sgx4u/toolkit/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/sgx4u/toolkit/ci.yml?branch=production&style=for-the-badge&label=ci&labelColor=353535" alt="ci" /></a>
    <a href="https://github.com/sgx4u/toolkit/blob/develop/LICENSE"><img src="https://img.shields.io/github/license/sgx4u/toolkit?style=for-the-badge&labelColor=353535&color=4f46e5" alt="License: MIT" /></a>
    <a href="https://github.com/sgx4u/toolkit/blob/release/contrast/v1/packages/contrast/package.json"><img src="https://img.shields.io/badge/node-%3E%3D22.12-339933?style=for-the-badge&logo=nodedotjs&logoColor=white&labelColor=353535" alt="Node &gt;=22.12" /></a>
    <img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
</p>

<p align="center">Part of <a href="https://github.com/sgx4u/toolkit#readme">@sgx4u/toolkit</a>.</p>
</div>

<br />

<h2 id="about">💫 About</h2>

`@sgx4u/contrast` is 6 functions for checking that two colors are readable together: read a CSS color, measure its luminance, measure the WCAG 2.2 contrast ratio of a foreground on a background, check the ratio against the AA and AAA thresholds, and find the nearest foreground that passes. Colors are CSS strings, including the `oklch()` colors Tailwind CSS v4 writes, or channel numbers. Every function is a named export of one entry point, so a bundler keeps only the ones you import. There are no dependencies.

Every function is documented by the JSDoc above it in its source file. Your editor shows it on hover, and the arguments are described on the fields of the type in the function's `.type.ts` file.

Versions follow [semantic versioning](https://semver.org): a breaking change needs a new major version.

<br />

<h2 id="installation">📥 Installation</h2>

```sh
pnpm add @sgx4u/contrast       # pnpm
npm install @sgx4u/contrast    # npm
yarn add @sgx4u/contrast       # yarn
```

Requires Node `>=22.12`. The package publishes ESM (`import`) and CommonJS (`require`).

<br />

<h2 id="usage">💡 Usage</h2>

```ts
import {
    getContrastRatio,
    getNearestPassingColor,
    getWcagContrastLevel,
    meetsWcagContrast,
    parseColor,
} from "@sgx4u/contrast";

getContrastRatio({ foreground: "black", background: "white" });
// 21

meetsWcagContrast({ foreground: "red", background: "white" });
// false
meetsWcagContrast({
    foreground: "red",
    background: "white",
    usage: "large-text",
});
// true

getWcagContrastLevel({ foreground: "#595959", background: "#fff" });
// "AAA"

getNearestPassingColor({ foreground: "red", background: "white" });
// "#ee0000"

parseColor("rgb(0 0 255 / 50%)");
// { red: 0, green: 0, blue: 255, alpha: 0.5 }
```

<br />

<h2 id="conventions">📏 Conventions</h2>

- **Nothing is mutated.** No function changes an input.
- **The types are the contract.** A function takes what its types say and returns the plain result. It does not check a typed argument at run time, and no function throws.
- **Argument shape.** `parseColor` and `getRelativeLuminance` take the bare color. The other four take one flat object with `foreground`, `background` and their options.
- **Colors.** A color is a CSS string or an object `{ red, green, blue, alpha? }` with channels from 0 to 255 and an alpha from 0 to 1. A string is read by `parseColor`: `#rgb`, `#rgba`, `#rrggbb`, `#rrggbbaa`, `rgb()`, `rgba()`, `hsl()`, `hsla()`, `oklch()`, `oklab()`, the 148 CSS color names and `transparent`. Other notations are not read: `hwb()`, `lab()`, `lch()`, `color()`, `currentcolor`, system colors and the keyword `none`.
- **No answer is `undefined`.** A string that is not a color gives `undefined` from every function. So does a background that is not fully opaque, because what shows through it is unknown. `meetsWcagContrast` gives `undefined` then, not `false`.
- **See-through foreground.** A foreground with an alpha below 1 is first blended over the background, and the blended color is the one measured.
- **Colors outside sRGB.** WCAG contrast is defined on sRGB. An `oklch()` or `oklab()` color outside the sRGB range has each channel clipped to 0 or 255, which is what a browser shows on an sRGB screen.
- **Nothing is rounded.** Channels, luminance and the contrast ratio are not rounded, so a ratio of 4.499 fails a threshold of 4.5. Only `getNearestPassingColor` rounds, to the 8-bit channels of its `#rrggbb` result, and that result itself passes.
- **Thresholds.** `level` is `"AA"` unless given, and `usage` is `"normal-text"`. Large text is at least 18pt, or at least 14pt and bold; the caller says which usage applies. Non-text contrast has no AAA criterion in WCAG 2.2, so `AAA` uses 3 there, and a non-text pair that reaches 3 is rated `"AAA"`.

| Usage         | AA  | AAA |
| ------------- | --- | --- |
| `normal-text` | 4.5 | 7   |
| `large-text`  | 3   | 4.5 |
| `non-text`    | 3   | 3   |

<br />

<h2 id="functions">📘 Functions</h2>

Every function links to its source file, where its JSDoc holds the description, the arguments, the examples and the edge cases. [FUNCTIONS.md](https://github.com/sgx4u/toolkit/blob/release/contrast/v1/packages/contrast/FUNCTIONS.md) lists all 6 in one table; `pnpm functions` writes it and these lines.

<h3 id="colors">Colors</h3>

Read a color and measure how bright it is.

- [`parseColor`](https://github.com/sgx4u/toolkit/blob/release/contrast/v1/packages/contrast/src/parse-color/parse-color.ts) — Parses a CSS color into sRGB channels from 0 to 255 and an alpha from 0 to 1.
- [`getRelativeLuminance`](https://github.com/sgx4u/toolkit/blob/release/contrast/v1/packages/contrast/src/get-relative-luminance/get-relative-luminance.ts) — Returns the WCAG 2.2 relative luminance of a color.

<h3 id="contrast">Contrast</h3>

Measure a foreground on a background and rate it against WCAG 2.2.

- [`getContrastRatio`](https://github.com/sgx4u/toolkit/blob/release/contrast/v1/packages/contrast/src/get-contrast-ratio/get-contrast-ratio.ts) — Returns the WCAG 2.2 contrast ratio of a foreground color on a background color.
- [`meetsWcagContrast`](https://github.com/sgx4u/toolkit/blob/release/contrast/v1/packages/contrast/src/meets-wcag-contrast/meets-wcag-contrast.ts) — Tells whether two colors have enough contrast for a WCAG 2.2 level and usage.
- [`getWcagContrastLevel`](https://github.com/sgx4u/toolkit/blob/release/contrast/v1/packages/contrast/src/get-wcag-contrast-level/get-wcag-contrast-level.ts) — Gives the strongest WCAG 2.2 level the contrast of two colors meets for a usage.

<h3 id="fixes">Fixes</h3>

Turn a failing foreground into one that passes.

- [`getNearestPassingColor`](https://github.com/sgx4u/toolkit/blob/release/contrast/v1/packages/contrast/src/get-nearest-passing-color/get-nearest-passing-color.ts) — Returns the color nearest to a foreground whose contrast on a background meets a WCAG 2.2 threshold.

<br />

<h2 id="runtime-support">🌐 Runtime support</h2>

Runtime: `universal`. Universal code uses web standards and runs in browsers, workers, and Node. Node code may use Node built-ins. The package uses arithmetic and `Math` only.

<br />

<h2 id="contributing">🤝 Contributing</h2>

Repository rules are in [CONTRIBUTING.md](https://github.com/sgx4u/toolkit/blob/develop/CONTRIBUTING.md).

Owner: `@sgx4u`

<br />

<h2 id="license">📄 License</h2>

[MIT](https://github.com/sgx4u/toolkit/blob/develop/LICENSE) © 2026 Subhajit Ghosh
