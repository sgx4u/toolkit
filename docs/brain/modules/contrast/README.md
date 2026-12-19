---
id: contrast
type: module
code: [packages/contrast/]
updated: 2026-12-19
---

<div align="center">
<h1 align="center">📦 Contrast 📦</h1>

<h3 align="center">Reads CSS colors, measures the WCAG 2.2 contrast of two colors, checks it against the AA and AAA thresholds, and finds the nearest color that passes.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/MODULE-2563eb?style=for-the-badge&labelColor=353535" alt="Module" />
</p>
</div>

<br />

> [!NOTE]
> **6 functions, version 1.0.0, not published.** The package's own README lists every function, and its `FUNCTIONS.md` lists them with their summaries; this page says what the package is for, where its code is and what an agent must know before editing it. The reader's version is the manual in [`project/contrast`](../../../project/contrast/README.md).

<br />

<h2 id="table-of-contents">📑 Table of contents</h2>

- [Goal](#goal)
- [Code](#code)
- [Rules](#rules)
- [Decisions](#decisions)
- [Open questions](#open-questions)
- [Tasks](#tasks)
- [Zoom](#zoom)

<br />

<h2 id="goal">🎯 Goal</h2>

Callers check that a foreground color is readable on a background color by the WCAG 2.2 contrast rules, with the color strings they already have in their stylesheets, and get a passing color when the pair fails.

1. `parseColor` reads a CSS color string into sRGB channels from 0 to 255 and an alpha from 0 to 1, not rounded: the hex forms, `rgb()`, `rgba()`, `hsl()`, `hsla()`, `oklch()`, `oklab()`, the 148 color names and `transparent` ([D-003](#d-003)). Any other string gives `undefined`.
2. `getRelativeLuminance` returns the WCAG 2.2 relative luminance of a color, from 0 to 1. Alpha plays no part.
3. `getContrastRatio` returns the WCAG 2.2 contrast ratio of a foreground on a background, from 1 to 21 and not rounded. A foreground that is partly see-through is first blended over the background.
4. `meetsWcagContrast` says whether the ratio reaches the threshold of a level and a usage, and `getWcagContrastLevel` names the strongest level the ratio reaches: `"AAA"`, `"AA"` or `"fail"`. The thresholds are 4.5 and 7 for normal text, 3 and 4.5 for large text, and 3 for non-text at both levels.
5. `getNearestPassingColor` returns, as a lowercase `#rrggbb`, the color nearest to the foreground in OKLCH lightness that meets the threshold on the background. The hue is kept, the chroma is lowered only as far as sRGB needs, and the returned color itself passes.
6. A color is a CSS string or an object `{ red, green, blue, alpha? }`. A string that is not a color, and a background that is not fully opaque, have no answer: every function returns `undefined` for them ([D-002](#d-002)).
7. No function mutates an input, and no function throws.
8. One entry point, `@sgx4u/contrast`, with tree-shakeable named exports that take their options on each call, and no dependencies.

**Out of scope:** APCA and any contrast method outside WCAG 2.2; `hwb()`, `lab()`, `lch()`, `color()`, `currentcolor`, system colors and the keyword `none` ([D-003](#d-003)); gamut mapping of a color outside sRGB; reading a font size to decide what large text is; a background that is partly see-through.
**Done when:** the package passes `pnpm check` and its docs match the code.

<br />

<h2 id="code">🧩 Code</h2>

```text
packages/contrast/package.json      name @sgx4u/contrast, one export ".", scripts
packages/contrast/src/              one folder per function: <name>.ts, <name>.test.ts, and <name>.type.ts when it has a public type
packages/contrast/src/parse-color/named-colors.ts   the 148 color names as 0xRRGGBB numbers
packages/contrast/src/types/        RgbColorType, ColorInputType, ColorPairType and the three WCAG word types
packages/contrast/src/utils/srgb.util.ts            linearizeChannel and encodeChannel move one channel between sRGB and linear light; clamp
packages/contrast/src/utils/oklab.util.ts           the OKLab matrices: oklabToSrgb, oklabToLinearSrgb, srgbToOklab
packages/contrast/src/utils/luminance.util.ts       relativeLuminance
packages/contrast/src/utils/read-color.util.ts      readColor turns a color argument into channels with an alpha
packages/contrast/src/utils/contrast-ratio.util.ts  readVisiblePair reads and blends a pair; contrastRatio; readContrastRatio joins the two
packages/contrast/src/utils/wcag-threshold.util.ts  the table of thresholds and its two defaults
packages/contrast/src/input-sweep.test.ts   the input sweep: every export called with awkward in-type values
packages/contrast/FUNCTIONS.md      one row per export: the name linked to its source and the JSDoc summary
packages/contrast/README.md         what it is, install, usage, conventions and the list of exports
```

<br />

<h2 id="rules">📏 Rules</h2>

- Follow the toolkit's package rules in [AGENTS.md](../../../../AGENTS.md#project-rules) and the `sgx4u-package-development` skill: one folder per function with its `.ts` and `.test.ts`, and `.type.ts` when it has a public type, JSDoc on every function written to the [Function documentation](../../../../CONTRIBUTING.md#function-documentation) standard, a row in `FUNCTIONS.md` (`pnpm functions` writes it), declarations in top-down order.
- Names and types follow [verification/D-001](../verification/README.md#d-001) and [D-002](../verification/README.md#d-002): abbreviations are ordinary words, public shapes are `type`. Size limits are fitted under [verification/D-005](../verification/README.md#d-005).
- The package is not published. Until its first release a change carries no changeset. Do not bump the version, publish, tag or edit `release.yml`.
- A function trusts its types ([D-001](#d-001)): no `typeof` guard on a typed argument, no check that `level` or `usage` is a known word, and no range check on the channels or the alpha of a color object. A color object is used as it is; channels outside 0 to 255 give a number that means nothing, not an error. The only place a function looks at the kind of its argument is `readColor`, which tells a string from an object.
- No function throws. A value with no answer is `undefined` ([D-002](#d-002)), and it passes through: `meetsWcagContrast` and `getWcagContrastLevel` return `undefined`, never `false` or `"fail"`, for a pair with no ratio.
- A color string is data, so `parseColor` is exact about it. It reads only what CSS reads for the notations it supports: only the five CSS whitespace characters are whitespace, a string with any character outside printable ASCII is not a color, `5.` is not a number, and a number past the JavaScript number range is not a color. A value outside its range is clamped to the range, as a browser paints it.
- Every pair goes through `readVisiblePair`: it reads both colors, refuses a background with an alpha below 1, and blends the foreground over the background by its alpha. Nothing else blends or refuses.
- Every threshold comes from `wcagThreshold`, which also holds the defaults `"AA"` and `"normal-text"`.
- Nothing is rounded except the `#rrggbb` result of `getNearestPassingColor`, and that function tests the rounded color, so what it returns passes.
- sRGB linear light uses the IEC 61966-2-1 threshold 0.04045, which WCAG 2.2 allows in place of the older 0.03928.
- No function handles exotic input: `NaN` or an infinity in a color object, or an alpha outside 0 to 1 there.
- Every export has one ordinary argument in `src/input-sweep.test.ts`. The sweep calls it with strings that are not colors, colors cut short, numbers far outside their range, a color outside sRGB, a fully see-through color and channels outside 0 to 255, on frozen input, and accepts only a returned result. Every review runs this same sweep, so two reviews probe the same inputs.
- A choice about one function is a `@decision` line in that function's JSDoc ([Function documentation](../../../../CONTRIBUTING.md#function-documentation)), not a Rule here. A Rule and a `@decision` line are decided: only the Owner changes one.

<br />

<h2 id="decisions">⚖️ Decisions</h2>

The repo-wide decisions that govern this package live in [verification](../verification/README.md#decisions).

<h3 id="d-001">⚖️ contrast/D-001 · The package follows the same rules as array</h3>

<img src="https://img.shields.io/badge/STATUS_-_ACCEPTED-16a34a?style=for-the-badge&labelColor=353535" alt="Status: accepted" /> decided 2026-12-19, accepted by the Owner: "Do the contrast package now. Same as the array and boolean and chunk."

**Source.** The Owner asked for the contrast package to be rebuilt the way the array, boolean and chunk packages were.

**Context.** The array package settled four things: a function takes what its types say and returns the plain result ([array/D-001](../array/README.md#d-001)), a function belongs only when it adds something over the language ([array/D-002](../array/README.md#d-002)), there is one entry point with plain named functions and no configuration factory ([array/D-003](../array/README.md#d-003)), and a behaviour stays only when an ordinary caller relies on it ([array/D-004](../array/README.md#d-004)).

**Decision.** Those four decisions govern `@sgx4u/contrast` too. A function does not check a typed argument at run time.

**Options.**

- **The array rules** — chosen. One set of rules across the toolkit.
- **Check every argument at run time** — rejected: the types and the runtime would be two sets of rules.

**Consequences.**

- A color object with a channel outside 0 to 255 gives a result that means nothing, not an error.

<h3 id="d-002">⚖️ contrast/D-002 · A value with no answer is undefined</h3>

<img src="https://img.shields.io/badge/STATUS_-_ACCEPTED-16a34a?style=for-the-badge&labelColor=353535" alt="Status: accepted" /> decided 2026-12-19, accepted by the Owner: "Return undefined"

**Source.** The Owner chose "Return undefined" when asked what the functions should return for a string that is not a color and for a see-through background.

**Context.** A color string often comes from user input or from a stylesheet, so a string that is not a color is ordinary data. A background that is partly see-through has no contrast ratio, because what shows through it is unknown.

**Decision.** Every function returns `undefined` for a string `parseColor` cannot read and for a background whose alpha is below 1. No function throws. A color is a CSS string or an object `{ red, green, blue, alpha? }`; the Owner chose "String or object".

**Options.**

- **`undefined`** — chosen.
- **Throw an error** — rejected by the Owner: a bad color string is data, not a bug in the caller's code.
- **Strings only** — rejected by the Owner: a caller that holds channel numbers would have to build a string first.

**Consequences.**

- `meetsWcagContrast` has three results: `true`, `false` and `undefined`. A caller that treats `undefined` as `false` reports a pair it could not read as failing.

<h3 id="d-003">⚖️ contrast/D-003 · parseColor reads the sRGB notations, oklch() and oklab()</h3>

<img src="https://img.shields.io/badge/STATUS_-_ACCEPTED-16a34a?style=for-the-badge&labelColor=353535" alt="Status: accepted" /> decided 2026-12-19, accepted by the Owner: "I want to add oklch and oklab as well because tailwind v4 is very common right now and we need the extended reach."

**Source.** The Owner answered the question of which notations `parseColor` should read, and added: "Find a way to extend formats while still making it efficient."

**Context.** Tailwind CSS v4 writes its colors as `oklch()`, so a package that reads only the sRGB notations cannot check the colors of a large share of projects. The OKLab matrices are in the package already, because `getNearestPassingColor` searches in OKLCH.

**Decision.** `parseColor` reads the hex forms, `rgb()`, `rgba()`, `hsl()`, `hsla()`, `oklch()`, `oklab()`, the 148 color names and `transparent`. `oklch()` and `oklab()` share one reader and the matrices in `utils/oklab.util.ts`.

**Options.**

- **The sRGB notations, `oklch()` and `oklab()`** — chosen.
- **The sRGB notations only** — rejected by the Owner: it leaves Tailwind CSS v4 colors out.
- **Also `hwb()`** — not chosen: the Owner named `oklch()` and `oklab()`.

**Consequences.**

- An `oklch()` or `oklab()` color can lie outside sRGB, so the package has a rule for it ([Q-001](#open-questions)).

<br />

<h2 id="open-questions">❓ Open questions</h2>

- ✅ **Q-001 — What should a color outside sRGB become?** Raised 2026-12-19. `oklch()` and `oklab()` can name a color no sRGB screen shows, and WCAG contrast is defined on sRGB. Answered by the Owner on 2026-12-19: "Keep all the defaults you applied". Applied: each channel is clipped to 0 or 255, which is what a browser shows on an sRGB screen and costs nothing; the other choice is to lower the chroma until the color fits, which keeps the hue but runs a search on every such color. Recorded as a `@decision` line on `oklabToSrgb`.
- ✅ **Q-002 — How much of the `oklch()` and `oklab()` syntax should be read?** Raised 2026-12-19. Answered by the Owner on 2026-12-19: "Keep all the defaults you applied". Applied: the space syntax with an optional `/ alpha`, numbers and percentages (100% is 1 for lightness and 0.4 for chroma, `a` and `b`), and a hue with or without a unit. Lightness is clamped to 0 to 1 and a negative chroma counts as 0. The keyword `none`, `calc()` and relative colors are not read, as in the other notations.
- ✅ **Q-003 — Should a color object be checked?** Raised 2026-12-19. The choice is between checking the channels at run time and using the object as typed. Answered by the Owner on 2026-12-19: "Keep all the defaults you applied". Applied: no check, under [D-001](#d-001); the object is used as typed and a missing `alpha` is 1.
- ✅ **Q-004 — What is the AAA threshold for non-text?** Raised 2026-12-19. WCAG 2.2 has no enhanced criterion for non-text contrast. Answered by the Owner on 2026-12-19: "Keep all the defaults you applied". Applied: 3, so `level: "AAA"` with `usage: "non-text"` checks 3, and a non-text pair that reaches 3 is rated `"AAA"`. Recorded as a `@decision` line on `wcagThreshold`.
- ✅ **Q-005 — How should `getNearestPassingColor` search?** Raised 2026-12-19. Answered by the Owner on 2026-12-19: "Keep all the defaults you applied". Applied: toward black and toward white in OKLCH lightness with 24 halvings each, the hue kept and the chroma lowered only to stay inside sRGB, the smaller lightness change wins and the lighter color wins a tie. Fewer halvings change some results, so the count is 24.
- ✅ **Q-006 — Which names should the public types have?** Raised 2026-12-19. Answered by the Owner on 2026-12-19: "Keep all the defaults you applied". Applied: `RgbColorType`, `ColorInputType` (a string or an `RgbColorType`) and `ColorPairType` (`foreground` and `background`). `getContrastRatio` takes a `ColorPairType`, and the three functions with options take it joined with their options.
- ✅ **Q-007 — What should an `hsl()` saturation or lightness above 100% become?** Raised 2026-12-19. Converting the value as written and clipping each channel gives one color; clamping the value to 100% first gives another, and Chrome and Edge paint the second. `hsl(0 150% 40%)` on white fails `AA` the first way with a ratio of 4.0 and passes the second way with 5.9. Answered by the Owner on 2026-12-19: "Clamp like the browsers". Applied: saturation and lightness are clamped to 0% to 100% before the conversion. Recorded as a `@decision` line on `readHslChannels`.

<br />

<h2 id="tasks">✅ Tasks</h2>

<!-- BEGIN GENERATED tasks: do not edit by hand, run `pnpm tasks` -->

> 🤖 Generated from the task files by `pnpm tasks`. Do not edit by hand.

No tasks yet.

<!-- END GENERATED tasks -->

<br />

<h2 id="zoom">🔭 Zoom</h2>

- Up: [brain](../../README.md) · [product](../../product.md)
- Manual: the chapters of [`project/contrast`](../../../project/contrast/README.md) that describe this module
