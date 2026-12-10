<div align="center">
<h1 align="center">⚙️ How @sgx4u/contrast Works ⚙️</h1>

<h3 align="center">The rules the package follows, and where each part lives.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/CHAPTER_2/2-2563eb?style=for-the-badge&labelColor=353535" alt="Chapter 2 of 2" />
    <img src="https://img.shields.io/badge/DESIGN-7c3aed?style=for-the-badge&labelColor=353535" alt="Design" />
</p>
</div>

<br />

<h2 id="behaviour">🧭 How it behaves</h2>

- `parseColor` reads an sRGB CSS colour; `getRelativeLuminance` and `getContrastRatio` follow WCAG 2.2, and the ratio is never rounded (4.499 fails AA normal text).
- `meetsWcagContrast` and `getWcagContrastLevel` check a pair against the AA and AAA thresholds for normal and large text.
- `getNearestPassingColor` moves the foreground in OKLCH lightness until the pair passes.

<br />

<h2 id="entry-points">📦 What you can import</h2>

| Import            | What is there                                                               |
| ----------------- | --------------------------------------------------------------------------- |
| `@sgx4u/contrast` | parsing, luminance and contrast, WCAG checks and the nearest passing colour |

The full list of functions, with what each takes and returns, is in the package's [README](../../../packages/contrast/README.md) and `FUNCTIONS.md`. Every function also has its own short guide next to its code.

<br />

<h2 id="house-rules">🏠 The toolkit's house rules</h2>

- **Universal runtime.** The package avoids Node-only APIs unless it says otherwise, so it runs in browsers, Workers, Deno, Bun and Node.
- **Names.** An abbreviation is written as a word: `parseJson`, `isPan`, `baseUrl`.
- **Small root bundle.** Rarely used parts sit on subpaths, so a caller pays only for what they import.

<br />

<p align="center">
    <a href="./01-what-it-is.md">← Previous: What it is</a>
    &nbsp;&middot;&nbsp;
    <a href="./README.md">↑ Contents</a>
</p>
