<div align="center">
<h1 align="center">⚙️ @sgx4u/color ⚙️</h1>

<h3 align="center">Reads, converts, adjusts and mixes CSS colors, makes scales and palettes, compares colors, and checks and fixes WCAG 2.2 contrast.</h3>

<p align="center">
    <a href="https://github.com/sgx4u/toolkit/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/sgx4u/toolkit/ci.yml?branch=production&style=for-the-badge&label=ci&labelColor=353535" alt="ci" /></a>
    <a href="https://github.com/sgx4u/toolkit/blob/production/LICENSE"><img src="https://img.shields.io/github/license/sgx4u/toolkit?style=for-the-badge&labelColor=353535&color=4f46e5" alt="License: MIT" /></a>
    <a href="https://github.com/sgx4u/toolkit/blob/release/color/v1/packages/color/package.json"><img src="https://img.shields.io/badge/node-%3E%3D22.12-339933?style=for-the-badge&logo=nodedotjs&logoColor=white&labelColor=353535" alt="Node &gt;=22.12" /></a>
    <img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
</p>

<p align="center">Part of <a href="https://github.com/sgx4u/toolkit#readme">@sgx4u/toolkit</a>.</p>
</div>

<br />

<h2 id="about">💫 About</h2>

`@sgx4u/color` works with the CSS colors of a design, a theme or a chart: change them, build palettes from them, and check that text on them can be read. It has no dependencies.

- [Colors](#colors): read, write and convert a color, lighten, mix or turn its hue, make shades, scales and chart palettes, find the main colors of an image, and compare colors, also as a color-blind person sees them.
- [Contrast](#contrast): measure WCAG 2.2 contrast, check it against AA and AAA, and get a color that passes.

Every function is documented by the JSDoc above it in its source file. Your editor shows it on hover, and the arguments are described on the fields of the type in the function's `.type.ts` file.

Versions follow [semantic versioning](https://semver.org): a breaking change needs a new major version.

<br />

<h2 id="installation">📥 Installation</h2>

```sh
pnpm add @sgx4u/color       # pnpm
npm install @sgx4u/color    # npm
yarn add @sgx4u/color       # yarn
```

Requires Node `>=22.12`. The package publishes ESM (`import`) and CommonJS (`require`).

<br />

<h2 id="conventions">📏 Conventions</h2>

These hold for every function. Each topic below adds its own.

- **Nothing is mutated, and nothing throws.** No function changes its input, and every list or object it makes is a separate one.
- **A color is text or an object.** A CSS string, or `{ red, green, blue, alpha? }` with channels from 0 to 255 and an alpha from 0 to 1. The result of one function is a color for the next.
- **Notations.** `parseColor` reads every color string: `#rgb`, `#rgba`, `#rrggbb`, `#rrggbbaa`, `rgb()`, `rgba()`, `hsl()`, `hsla()`, `oklch()`, `oklab()`, the 148 CSS color names and `transparent`. `hwb()`, `lab()`, `lch()`, `color()`, `currentcolor`, system colors and the keyword `none` are not read.
- **No answer is `undefined`.** A string that is not a color gives `undefined`, and so does a number or list a function cannot use. A background that is not fully opaque gives `undefined` too, because what shows through it is unknown; `blendColors` over the solid color below it gives a background that works.
- **The types are the contract.** A function takes what its types say and does not check a typed argument at run time.

<br />

<h2 id="colors">🎨 Colors</h2>

Read, write and convert colors, adjust and mix them, make scales and palettes, name a color, find the main colors of an image, and compare colors, also as a color-blind person sees them.

<h3 id="colors-usage">💡 Usage</h3>

```ts
import {
    blendColors,
    findConfusableColors,
    formatColor,
    getColorDifference,
    parseColor,
} from "@sgx4u/color";

parseColor("rgb(0 0 255 / 50%)");
// { red: 0, green: 0, blue: 255, alpha: 0.5 }

formatColor({ color: "#336699", format: "oklch" });
// "oklch(0.49931 0.09866 250.43305)"

blendColors({ foreground: "rgb(0 0 0 / 50%)", background: "white" });
// { red: 127.5, green: 127.5, blue: 127.5, alpha: 1 }

getColorDifference({ first: "black", second: "white" });
// 100.00000386666865

findConfusableColors({
    colors: ["#ff0000", "#0000ff", "#fe0000"],
    visions: ["normal"],
});
// [
//     {
//         first: "#ff0000",
//         second: "#fe0000",
//         firstIndex: 0,
//         secondIndex: 2,
//         vision: "normal",
//         difference: 0.20785207644382367,
//     },
// ]
```

Changing colors and making palettes:

```ts
import {
    createShades,
    formatColor,
    getColorName,
    lighten,
    mixColors,
} from "@sgx4u/color";

formatColor({
    color: lighten({ color: "#336699", amount: 0.1 })!,
    format: "hex",
});
// "#5084b9"

formatColor({
    color: mixColors({ colors: ["white", "black"] })!,
    format: "hex",
});
// "#636363"

formatColor({ color: createShades("#336699")![50], format: "hex" });
// "#f2f5f9"

getColorName("#fe6347");
// "tomato"
```

<h3 id="colors-conventions">📏 Conventions</h3>

- **Channels are not rounded to whole numbers.** Only `formatColor` rounds them so, to the 8-bit channels of its text.
- **Outside sRGB.** `oklch()` and `oklab()` can name a color a screen cannot show in sRGB. `parseColor`, `formatColor`, `blendColors`, `getColorDifference`, `findConfusableColors` and `simulateColorBlindness` clip each channel of such a color to 0 or 255. The functions that change or mix colors lower the chroma instead, as CSS Color 4 does. `convertColor` keeps the values in `oklab` and `oklch`, which can hold them, and lowers the chroma for the other spaces.
- **OKLCH for changes.** Lightness, chroma, hue, mixing and scales work in OKLCH, so equal steps look equal. Results are inside sRGB.
- **Counts.** A count of colors to make is a whole number from 0 to 10,000; any other value gives `undefined`. With `colorBlindSafe`, `createCategoricalPalette` stops at 8. `getDominantColors` finds colors and makes none, so its count has no upper end.

<br />

<h2 id="contrast">👁️ Contrast</h2>

Check that a color is readable on another: measure the luminance of a color and the WCAG 2.2 contrast ratio of a foreground on a background, check the ratio against a threshold, list the contrast of every pair in two color lists, find the lowest contrast of text over a gradient, find the nearest foreground that passes, build shades of a color at given contrast ratios, and choose the most readable of several colors for a background.

<h3 id="contrast-usage">💡 Usage</h3>

```ts
import {
    createContrastScale,
    getContrastGrid,
    getContrastRatio,
    getGradientContrast,
    getMostReadableColor,
    getNearestPassingColor,
    getWcagContrastLevel,
    meetsWcagContrast,
} from "@sgx4u/color";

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

getContrastGrid({
    foregrounds: ["#767676", "#595959"],
    backgrounds: ["#ffffff"],
});
// [{ foreground: "#767676", background: "#ffffff", ratio: 4.54..., level: "AA" }, ...]

getMostReadableColor({ background: "#1e3a8a" });
// "#ffffff"
getMostReadableColor({
    background: "white",
    candidates: ["#94a3b8", "#475569", "#e2e8f0"],
});
// "#475569"

createContrastScale({
    color: "#336699",
    background: "white",
    ratios: [3, 4.5, 7],
});
// ["#6499cf", "#477aae", "#285b8e"]

getGradientContrast({
    foreground: "#777777",
    stops: ["#000000", "#ffffff"],
});
// { ratio: 1, stop: 0, fraction: 0.466... }
```

<h3 id="contrast-conventions">📏 Conventions</h3>

- **Argument shape.** `getRelativeLuminance` takes the bare color. `createContrastScale` takes `color`, `background` and `ratios`. `getMostReadableColor` takes one flat object with `background` and `candidates`. `getContrastGrid` takes one flat object with `foregrounds`, `backgrounds` and `usage`. `getGradientContrast` takes `foreground` and `stops`. The other functions take one flat object with `foreground`, `background` and their options.
- **One bad color is no answer.** One candidate of `getMostReadableColor`, one color of `getContrastGrid` or one stop of `getGradientContrast` that is not a color gives `undefined` for the whole call. A gradient stop that is not fully opaque does the same. A pair with no ratio gives `undefined` from `meetsWcagContrast`, not `false`.
- **See-through foreground.** A foreground with an alpha below 1 is first blended over the background, and the blended color is the one measured.
- **Colors outside sRGB.** WCAG contrast is defined on sRGB. An `oklch()` or `oklab()` color outside the sRGB range has each channel clipped to 0 or 255, which is what a browser shows on an sRGB screen.
- **Nothing is rounded.** Channels, luminance and the contrast ratio are not rounded, so a ratio of 4.499 fails a threshold of 4.5. `getNearestPassingColor` and `createContrastScale` round to the 8-bit channels of their `#rrggbb` results, and those results themselves pass.
- **Gradients.** `getGradientContrast` interpolates in sRGB, in a straight line between neighbouring stops, as CSS does for hex, `rgb()`, `hsl()` and named colors. A gradient with an `oklch()` or `oklab()` stop, or one that says `in oklab` or `in oklch`, runs through other colors. Stop positions are not needed for the lowest contrast.
- **Thresholds.** `level` is `"AA"` unless given, and `usage` is `"normal-text"`. Large text is at least 18pt, or at least 14pt and bold; the caller says which usage applies. Non-text contrast has no AAA criterion in WCAG 2.2, so `AAA` uses 3 there, and a non-text pair that reaches 3 is rated `"AAA"`.

| Usage         | AA  | AAA |
| ------------- | --- | --- |
| `normal-text` | 4.5 | 7   |
| `large-text`  | 3   | 4.5 |
| `non-text`    | 3   | 3   |

<br />

<h2 id="functions">📘 Functions</h2>

Every function links to its source file, where its JSDoc holds the description, the arguments, the examples and the edge cases. [FUNCTIONS.md](https://github.com/sgx4u/toolkit/blob/release/color/v1/packages/color/FUNCTIONS.md) lists all 33 in one table; `pnpm functions` writes it and these lines.

<h3 id="colors-functions">Colors</h3>

<h4 id="colors-read-and-write">Read and write</h4>

Turn a CSS color into channels and back, and make a see-through color solid.

- [`parseColor`](https://github.com/sgx4u/toolkit/blob/release/color/v1/packages/color/src/parse-color/parse-color.ts) — Parses a CSS color into sRGB channels from 0 to 255 and an alpha from 0 to 1.
- [`formatColor`](https://github.com/sgx4u/toolkit/blob/release/color/v1/packages/color/src/format-color/format-color.ts) — Writes a color as CSS text.
- [`blendColors`](https://github.com/sgx4u/toolkit/blob/release/color/v1/packages/color/src/blend-colors/blend-colors.ts) — Returns the solid color that a see-through color shows as over a background.

<h4 id="colors-convert">Convert</h4>

Turn a color into the numbers of another color space and back, and keep it inside sRGB.

- [`createColorFromValues`](https://github.com/sgx4u/toolkit/blob/release/color/v1/packages/color/src/create-color-from-values/create-color-from-values.ts) — Makes a color from the values of a color space, the reverse of `convertColor`.
- [`convertColor`](https://github.com/sgx4u/toolkit/blob/release/color/v1/packages/color/src/convert-color/convert-color.ts) — Returns the values of a color in another color space.
- [`isInGamut`](https://github.com/sgx4u/toolkit/blob/release/color/v1/packages/color/src/is-in-gamut/is-in-gamut.ts) — Tells whether a color can be shown in sRGB.
- [`clampToGamut`](https://github.com/sgx4u/toolkit/blob/release/color/v1/packages/color/src/clamp-to-gamut/clamp-to-gamut.ts) — Brings a color into sRGB by lowering its chroma, as CSS Color 4 does.

<h4 id="colors-adjust-and-mix">Adjust and mix</h4>

Change the lightness, chroma, hue or one channel of a color, and mix colors.

- [`lighten`](https://github.com/sgx4u/toolkit/blob/release/color/v1/packages/color/src/lighten/lighten.ts) — Makes a color lighter by a step of OKLCH lightness.
- [`darken`](https://github.com/sgx4u/toolkit/blob/release/color/v1/packages/color/src/darken/darken.ts) — Makes a color darker by a step of OKLCH lightness.
- [`saturate`](https://github.com/sgx4u/toolkit/blob/release/color/v1/packages/color/src/saturate/saturate.ts) — Makes a color more vivid by a step of OKLCH chroma.
- [`desaturate`](https://github.com/sgx4u/toolkit/blob/release/color/v1/packages/color/src/desaturate/desaturate.ts) — Makes a color more muted by a step of OKLCH chroma.
- [`rotateHue`](https://github.com/sgx4u/toolkit/blob/release/color/v1/packages/color/src/rotate-hue/rotate-hue.ts) — Turns the hue of a color and keeps its lightness.
- [`setColorChannel`](https://github.com/sgx4u/toolkit/blob/release/color/v1/packages/color/src/set-color-channel/set-color-channel.ts) — Returns a color with one channel of a color space set to a value.
- [`mixColors`](https://github.com/sgx4u/toolkit/blob/release/color/v1/packages/color/src/mix-colors/mix-colors.ts) — Mixes two or more colors by weight.

<h4 id="colors-scales-and-palettes">Scales and palettes</h4>

Make gradients, shades, related hues and chart colors.

- [`createColorScale`](https://github.com/sgx4u/toolkit/blob/release/color/v1/packages/color/src/create-color-scale/create-color-scale.ts) — Returns evenly spaced colors along two or more stops.
- [`getColorAtPosition`](https://github.com/sgx4u/toolkit/blob/release/color/v1/packages/color/src/get-color-at-position/get-color-at-position.ts) — Returns the color at one place of a gradient, such as a heat map scale.
- [`createShades`](https://github.com/sgx4u/toolkit/blob/release/color/v1/packages/color/src/create-shades/create-shades.ts) — Returns the eleven shades, 50 to 950, of one color, as design systems use.
- [`getHarmonyColors`](https://github.com/sgx4u/toolkit/blob/release/color/v1/packages/color/src/get-harmony-colors/get-harmony-colors.ts) — Returns a color with the colors that go with it by a harmony rule.
- [`createCategoricalPalette`](https://github.com/sgx4u/toolkit/blob/release/color/v1/packages/color/src/create-categorical-palette/create-categorical-palette.ts) — Returns clearly different colors, for chart series.

<h4 id="colors-name-and-extract">Name and extract</h4>

Name a color, and read the main colors of an image.

- [`getColorName`](https://github.com/sgx4u/toolkit/blob/release/color/v1/packages/color/src/get-color-name/get-color-name.ts) — Returns the name of the CSS named color nearest to a color.
- [`getDominantColors`](https://github.com/sgx4u/toolkit/blob/release/color/v1/packages/color/src/get-dominant-colors/get-dominant-colors.ts) — Returns the main colors of an image, the most common first.

<h4 id="colors-compare">Compare</h4>

Measure how far colors are apart, also for color-blind eyes.

- [`getColorDifference`](https://github.com/sgx4u/toolkit/blob/release/color/v1/packages/color/src/get-color-difference/get-color-difference.ts) — Returns the CIEDE2000 difference of two colors.
- [`simulateColorBlindness`](https://github.com/sgx4u/toolkit/blob/release/color/v1/packages/color/src/simulate-color-blindness/simulate-color-blindness.ts) — Returns a color as seen with protanopia, deuteranopia, tritanopia or achromatopsia.
- [`findConfusableColors`](https://github.com/sgx4u/toolkit/blob/release/color/v1/packages/color/src/find-confusable-colors/find-confusable-colors.ts) — Lists the pairs of a palette whose CIEDE2000 difference is under a threshold, for normal vision and for simulated color blindness.

<h3 id="contrast-functions">Contrast</h3>

<h4 id="contrast-contrast">Measure and check</h4>

Measure how bright a color is, and measure and rate the WCAG 2.2 contrast of a foreground on a background.

- [`getRelativeLuminance`](https://github.com/sgx4u/toolkit/blob/release/color/v1/packages/color/src/get-relative-luminance/get-relative-luminance.ts) — Returns the WCAG 2.2 relative luminance of a color.
- [`getContrastRatio`](https://github.com/sgx4u/toolkit/blob/release/color/v1/packages/color/src/get-contrast-ratio/get-contrast-ratio.ts) — Returns the WCAG 2.2 contrast ratio of a foreground color on a background color.
- [`meetsWcagContrast`](https://github.com/sgx4u/toolkit/blob/release/color/v1/packages/color/src/meets-wcag-contrast/meets-wcag-contrast.ts) — Tells whether two colors have enough contrast for a WCAG 2.2 level and usage.
- [`getWcagContrastLevel`](https://github.com/sgx4u/toolkit/blob/release/color/v1/packages/color/src/get-wcag-contrast-level/get-wcag-contrast-level.ts) — Gives the strongest WCAG 2.2 level the contrast of two colors meets for a usage.
- [`getContrastGrid`](https://github.com/sgx4u/toolkit/blob/release/color/v1/packages/color/src/get-contrast-grid/get-contrast-grid.ts) — Lists the WCAG 2.2 contrast of every foreground on every background.
- [`getGradientContrast`](https://github.com/sgx4u/toolkit/blob/release/color/v1/packages/color/src/get-gradient-contrast/get-gradient-contrast.ts) — Returns the lowest WCAG 2.2 contrast of a text color over a gradient.

<h4 id="contrast-fixes">Fixes</h4>

Turn a failing foreground into one that passes, build a ramp of shades at given contrast ratios, or choose the most readable of several colors.

- [`getMostReadableColor`](https://github.com/sgx4u/toolkit/blob/release/color/v1/packages/color/src/get-most-readable-color/get-most-readable-color.ts) — Returns the candidate color with the highest WCAG 2.2 contrast on a background.
- [`getNearestPassingColor`](https://github.com/sgx4u/toolkit/blob/release/color/v1/packages/color/src/get-nearest-passing-color/get-nearest-passing-color.ts) — Returns the color nearest to a foreground whose contrast on a background meets a WCAG 2.2 threshold.
- [`createContrastScale`](https://github.com/sgx4u/toolkit/blob/release/color/v1/packages/color/src/create-contrast-scale/create-contrast-scale.ts) — Returns shades of a color that reach given WCAG 2.2 contrast ratios on a background.

<br />

<h2 id="runtime-support">🌐 Runtime support</h2>

Runtime: `universal`. Universal code uses web standards and runs in browsers, workers, and Node. Node code may use Node built-ins.

<br />

<h2 id="contributing">🤝 Contributing</h2>

Repository rules are in [CONTRIBUTING.md](https://github.com/sgx4u/toolkit/blob/production/CONTRIBUTING.md).

Owner: `@sgx4u`

<br />

<h2 id="license">📄 License</h2>

[MIT](https://github.com/sgx4u/toolkit/blob/production/LICENSE) © 2026 Subhajit Ghosh
