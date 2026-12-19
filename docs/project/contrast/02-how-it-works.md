<div align="center">
<h1 align="center">⚙️ How @sgx4u/contrast Works ⚙️</h1>

<h3 align="center">How a color is read, how contrast is measured, and what each function answers, with an example of each.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/CHAPTER_2/2-2563eb?style=for-the-badge&labelColor=353535" alt="Chapter 2 of 2" />
    <img src="https://img.shields.io/badge/DESIGN-7c3aed?style=for-the-badge&labelColor=353535" alt="Design" />
</p>
</div>

<br />

<h2 id="table-of-contents">📑 Table of contents</h2>

- [Your input is never changed, and nothing throws](#immutable)
- [How a color string is read](#parsing)
- [Colors outside sRGB](#gamut)
- [What a color object is](#color-object)
- [Relative luminance](#luminance)
- [The contrast ratio](#ratio)
- [A see-through foreground](#see-through)
- [A see-through background has no answer](#no-answer)
- [Thresholds](#thresholds)
- [Checking a pair](#checking)
- [Finding a passing color](#nearest)
- [Rounding](#rounding)
- [What you can import](#import)

<br />

<h2 id="immutable">🧊 Your input is never changed, and nothing throws</h2>

No function changes a string or an object you pass in. No function throws either. When there is no answer, the function returns `undefined`. The types are the contract: a function takes what its types say, and TypeScript reports a wrong call. It does not check a typed argument at run time.

<br />

<h2 id="parsing">🔤 How a color string is read</h2>

`parseColor` reads these notations, in any letter case:

- `#rgb`, `#rgba`, `#rrggbb` and `#rrggbbaa`
- `rgb()` and `rgba()`
- `hsl()` and `hsla()`
- `oklch()` and `oklab()`
- the 148 CSS color names, and `transparent`

The result is the red, green and blue channels from 0 to 255 and an alpha from 0 to 1:

```ts
import { parseColor } from "@sgx4u/contrast";

parseColor("rgb(0 0 255 / 50%)");
// { red: 0, green: 0, blue: 255, alpha: 0.5 }

parseColor("hsl(210 50% 40%)");
// { red: 51, green: 102, blue: 153.00000000000003, alpha: 1 }

parseColor("hwb(0 0% 0%)");
// undefined
```

The rules it follows:

- **Space or comma.** `rgb()` and `hsl()` take both `rgb(0 0 255 / 50%)` and `rgb(0, 0, 255, 0.5)`. `oklch()` and `oklab()` take the space form only.
- **Percentages and units.** A percentage is read as CSS reads it: `100%` is 255 for an `rgb()` channel, 1 for an alpha or an OK lightness, and 0.4 for an OK chroma, `a` or `b`. A hue takes a plain number or `deg`, `rad`, `grad` or `turn`, and wraps around.
- **Out of range is clamped.** A value past its range is moved to the nearest end, as CSS does. `rgb(300 -5 0)` is `{ red: 255, green: 0, blue: 0, alpha: 1 }`, and an alpha of 2 becomes 1. An `hsl()` saturation or lightness is clamped to 0% to 100%, so `hsl(0 200% 25%)` is the same color as `hsl(0 100% 25%)`, and an OK lightness is clamped to 0 to 1. A negative `oklch()` chroma counts as 0.
- **Plain ASCII only.** Only the five CSS whitespace characters (space, tab, line feed, carriage return and form feed) count as whitespace. A string with any other character outside printable ASCII is not a color. That includes a no-break space, so `"rgb(0 0 0)\u00a0"` gives `undefined`.
- **Strict numbers.** `5.` is not a number, and a number past the JavaScript number range, such as `1e309`, is not a color.
- **Not read.** `hwb()`, `lab()`, `lch()`, `color()`, `currentcolor`, system colors and the keyword `none` give `undefined`, and so does any string that is not a color.

`transparent` is black with an alpha of 0.

<br />

<h2 id="gamut">🌈 Colors outside sRGB</h2>

WCAG contrast is defined on sRGB. An `oklch()` or `oklab()` color can name a color that an sRGB screen cannot show. Each of its channels is then clipped to 0 or 255, which is what a browser shows on an sRGB screen. Nothing is mapped or searched:

```ts
parseColor("oklch(0.7 0.4 150)");
// { red: 0, green: 213.85679358480087, blue: 0, alpha: 1 }
```

<br />

<h2 id="color-object">🧱 What a color object is</h2>

Every function that takes a color takes a string or an object `{ red, green, blue, alpha? }`. The channels are from 0 to 255 and may be fractions. The `alpha` is from 0 to 1 and is 1 when you leave it out. An object is used as it is, with no check, so a channel outside 0 to 255 gives a number that means nothing, not an error.

```ts
import { getRelativeLuminance } from "@sgx4u/contrast";

getRelativeLuminance({ red: 255, green: 0, blue: 0 });
// 0.2126
```

<br />

<h2 id="luminance">💡 Relative luminance</h2>

Relative luminance says how bright a color looks, from 0 for black to 1 for white. Each channel is turned from its screen value into linear light, and the three are added with weights: green counts most, then red, then blue, because the eye sees green best. `getRelativeLuminance` returns it, not rounded. The alpha plays no part, so `transparent` gives 0. A string that is not a color gives `undefined`.

```ts
getRelativeLuminance("#fff"); // 1
getRelativeLuminance("black"); // 0
getRelativeLuminance("red"); // 0.2126
getRelativeLuminance("not a color"); // undefined
```

<br />

<h2 id="ratio">📏 The contrast ratio</h2>

The contrast ratio compares the luminance of the lighter color with the luminance of the darker one:

```text
(lighter + 0.05) / (darker + 0.05)
```

The 0.05 stops the number from blowing up near black. Black on white gives the largest ratio, 21, and two equal colors give the smallest, 1. For two fully opaque colors it does not matter which one is the foreground: the lighter one is always on top of the fraction. A see-through color is different, because it has a ratio only as the foreground.

```ts
import { getContrastRatio } from "@sgx4u/contrast";

getContrastRatio({ foreground: "black", background: "white" }); // 21
getContrastRatio({ foreground: "white", background: "black" }); // 21
getContrastRatio({ foreground: "#767676", background: "white" }); // 4.542224959605253
```

<br />

<h2 id="see-through">🪟 A see-through foreground</h2>

A foreground with an alpha below 1 lets the background show through. The package first blends it over the background, one channel at a time, and measures the color you would actually see:

```text
blended = foreground × alpha + background × (1 − alpha)
```

So a half see-through black on white is measured as a mid gray:

```ts
getContrastRatio({ foreground: "rgb(0 0 0 / 50%)", background: "white" });
// 3.976653024912438
```

<br />

<h2 id="no-answer">❔ A see-through background has no answer</h2>

If the background has an alpha below 1, what shows through it is unknown: it could be a white page or a black one. So there is no contrast ratio, and every function returns `undefined`. This is not the same as a failing pair. Put a fully opaque color under it first, or use the color you know shows there.

<br />

<h2 id="thresholds">📐 Thresholds</h2>

A threshold is the lowest contrast ratio that meets a level for a usage. There are two levels, `AA` (the minimum) and `AAA` (the enhanced one), and three usages:

| Usage         | AA  | AAA |
| ------------- | --- | --- |
| `normal-text` | 4.5 | 7   |
| `large-text`  | 3   | 4.5 |
| `non-text`    | 3   | 3   |

The level is `"AA"` and the usage is `"normal-text"` when you leave them out.

- **Large text** is at least 18pt, or at least 14pt and bold. The package cannot see your font, so you choose `large-text` yourself.
- **Non-text** is for interface parts such as an icon or the border of an input.
- WCAG 2.2 has no enhanced criterion for non-text contrast, so `AAA` uses 3 there, the same as `AA`.

<br />

<h2 id="checking">✅ Checking a pair</h2>

`meetsWcagContrast` compares the ratio with the threshold as it is, and has three results:

- `true` — the ratio is at least the threshold.
- `false` — the ratio is lower.
- `undefined` — the pair has no ratio: a string is not a color, or the background is not fully opaque.

```ts
import { meetsWcagContrast } from "@sgx4u/contrast";

meetsWcagContrast({ foreground: "#767676", background: "#fff" }); // true
meetsWcagContrast({ foreground: "#777", background: "#fff" }); // false
meetsWcagContrast({
    foreground: "#777",
    background: "#fff",
    usage: "large-text",
}); // true
meetsWcagContrast({ foreground: "nope", background: "#fff" }); // undefined
```

Take care with `undefined`: it means "could not tell", not "fails". If you treat it as `false`, you report a pair you could not read as failing.

`getWcagContrastLevel` gives the strongest level the pair reaches for a usage: `"AAA"`, `"AA"` or `"fail"`, or `undefined` when there is no ratio.

```ts
import { getWcagContrastLevel } from "@sgx4u/contrast";

getWcagContrastLevel({ foreground: "#595959", background: "#fff" }); // "AAA"
getWcagContrastLevel({ foreground: "#767676", background: "#fff" }); // "AA"
getWcagContrastLevel({ foreground: "#959595", background: "#fff" }); // "fail"
```

<br />

<h2 id="nearest">🔍 Finding a passing color</h2>

`getNearestPassingColor` takes a pair that fails and returns a foreground that passes, as a lowercase `#rrggbb`. It stays as close to your color as it can:

1. It reads the foreground (blended over the background when it is see-through). If that color already passes, it comes back as its own `#rrggbb`.
2. Otherwise it changes the color in OKLCH, a space where lightness is one of the three axes. It searches in two directions: toward black and toward white.
3. In each direction it moves only the lightness. The hue is kept. The chroma, which is how colorful the color is, is kept too, and is lowered only as far as needed to stay inside sRGB. A gray stays gray.
4. The search stops at the smallest lightness change that passes.
5. If both directions pass, the one with the smaller lightness change wins. On a tie, the lighter color wins.
6. If neither end passes, the result is `undefined`.

```ts
import { getNearestPassingColor } from "@sgx4u/contrast";

getNearestPassingColor({ foreground: "red", background: "white" }); // "#ee0000"
getNearestPassingColor({ foreground: "#202020", background: "black" }); // "#757575"
getNearestPassingColor({
    foreground: "#c8c8c8",
    background: "white",
    level: "AAA",
}); // "#595959"
getNearestPassingColor({
    foreground: "#808080",
    background: "#808080",
    level: "AAA",
}); // undefined
```

The last pair has no answer because neither black nor white reaches 7 on a mid gray. The returned color is rounded to 8-bit channels, and the package tests that rounded color, so the color you get passes.

<br />

<h2 id="rounding">🔢 Rounding</h2>

Nothing is rounded: not the channels, not the luminance, not the contrast ratio. A ratio of 4.499 fails a threshold of 4.5. The only rounding is the `#rrggbb` result of `getNearestPassingColor`, described above.

<br />

<h2 id="import">📦 What you can import</h2>

One entry point, `@sgx4u/contrast`. Every function is a named export, and the package has no side effects, so a bundler keeps only what you import. The package has no dependencies. Every function is listed in the [Functions section of the package README](../../../packages/contrast/README.md#functions); the JSDoc above each one documents it, and the arguments are described on the fields of its `.type.ts`.

<br />

<p align="center">
    <a href="./01-what-it-is.md">← Previous: What it is</a>
    &nbsp;&middot;&nbsp;
    <a href="./README.md">↑ Contents</a>
</p>
