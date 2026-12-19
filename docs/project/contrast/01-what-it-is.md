<div align="center">
<h1 align="center">🎨 What @sgx4u/contrast Is 🎨</h1>

<h3 align="center">Checks that text and interface parts are readable by the WCAG 2.2 contrast rules, with the color strings you already have.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/CHAPTER_1/2-2563eb?style=for-the-badge&labelColor=353535" alt="Chapter 1 of 2" />
    <img src="https://img.shields.io/badge/PACKAGE-16a34a?style=for-the-badge&labelColor=353535" alt="Package" />
</p>
</div>

<br />

<h2 id="in-one-paragraph">💡 In one paragraph</h2>

Text is hard to read when it is too close in brightness to the color behind it. WCAG 2.2 gives a number for this, the contrast ratio, and a minimum for each use. `@sgx4u/contrast` is a set of 6 functions that read a color, measure that number for a foreground on a background, check it against the minimum, and find a color that passes when your pair does not. It reads the color strings a project already has in its stylesheets, including the `oklch()` colors that Tailwind CSS v4 writes. It never changes what you give it, it never throws, and it has no dependencies.

<br />

<h2 id="functions">🧩 The six functions</h2>

- `parseColor` — reads a CSS color string into red, green and blue from 0 to 255, and an alpha.
- `getRelativeLuminance` — tells how bright a color is, from 0 (black) to 1 (white).
- `getContrastRatio` — gives the contrast ratio of a foreground on a background, from 1 to 21.
- `meetsWcagContrast` — says `true` or `false` for one level and usage.
- `getWcagContrastLevel` — names the strongest level a pair reaches: `"AAA"`, `"AA"` or `"fail"`.
- `getNearestPassingColor` — gives the color closest to your foreground that passes.

Each function has its own line in the [Functions section of the package README](../../../packages/contrast/README.md#functions).

<br />

<h2 id="example">🔬 A small example</h2>

Is red text readable on white?

```ts
import {
    getContrastRatio,
    getNearestPassingColor,
    meetsWcagContrast,
} from "@sgx4u/contrast";

getContrastRatio({ foreground: "red", background: "white" });
// 3.9984767707539985

meetsWcagContrast({ foreground: "red", background: "white" });
// false

meetsWcagContrast({
    foreground: "red",
    background: "white",
    usage: "large-text",
});
// true

getNearestPassingColor({ foreground: "red", background: "white" });
// "#ee0000"
```

The ratio is a little under 4.5, so normal text fails. Large text only needs 3, so it passes. And `#ee0000` is the red closest to yours that passes for normal text.

A color can also be a Tailwind CSS v4 color, or an object of channels:

```ts
getContrastRatio({
    foreground: "oklch(0.7 0.15 250)",
    background: { red: 255, green: 255, blue: 255 },
});
// 2.661572202271357
```

<br />

<h2 id="not-included">🚧 What it does not do</h2>

- **APCA.** It measures WCAG 2.2 contrast only, and no other method.
- **Other notations.** `hwb()`, `lab()`, `lch()`, `color()`, `currentcolor`, system colors and the keyword `none` are not read. The result is `undefined`.
- **Font size.** It does not look at your text to decide what large text is. You say which usage applies. See [Thresholds](./02-how-it-works.md#thresholds).
- **See-through backgrounds.** A background that is not fully opaque has no answer, because what shows through it is unknown.
- **Gamut mapping.** A color outside sRGB is clipped, not mapped into the range. See [Colors outside sRGB](./02-how-it-works.md#gamut).

<br />

<h2 id="where-it-stands">📍 Where it stands</h2>

The package is version 1.0.0 and is not on npm.

<br />

<p align="center">
    <a href="./README.md">↑ Contents</a>
    &nbsp;&middot;&nbsp;
    <a href="./02-how-it-works.md"><b>Next: How it works →</b></a>
</p>
