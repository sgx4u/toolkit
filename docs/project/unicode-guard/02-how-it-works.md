<div align="center">
<h1 align="center">⚙️ How @sgx4u/unicode-guard Works ⚙️</h1>

<h3 align="center">The rules the package follows, and where each part lives.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/CHAPTER_2/2-2563eb?style=for-the-badge&labelColor=353535" alt="Chapter 2 of 2" />
    <img src="https://img.shields.io/badge/DESIGN-7c3aed?style=for-the-badge&labelColor=353535" alt="Design" />
</p>
</div>

<br />

<h2 id="behaviour">🧭 How it behaves</h2>

- `findHiddenCharacters`, `hasHiddenCharacters`, `stripHiddenCharacters` and `revealHiddenText` (visible `<U+XXXX>` markers); `guardText` combines them and `createUnicodeGuard` binds defaults.
- The default strip does not break emoji or ordinary right-to-left text: ZWJ in an emoji sequence, the England, Scotland and Wales flags, and the ZWJ and ZWNJ that Arabic, Persian and Indic words need stay.
- `./confusables` has skeletons and script checks; `./ideographic-variation` has exact Ideographic Variation Database checks, so a caller who only strips hidden characters downloads neither table.

<br />

<h2 id="entry-points">📦 What you can import</h2>

| Import                                       | What is there                                                                |
| -------------------------------------------- | ---------------------------------------------------------------------------- |
| `@sgx4u/unicode-guard`                       | hidden-character find, reveal, strip and the guard                           |
| `@sgx4u/unicode-guard/confusables`           | `toConfusableSkeleton`, `areConfusable`, `isMixedScript`, `getScripts`       |
| `@sgx4u/unicode-guard/ideographic-variation` | `isRegisteredIdeographicVariation`, `stripUnregisteredIdeographicVariations` |

The full list of functions, with what each takes and returns, is in the package's [README](../../../packages/unicode-guard/README.md) and `FUNCTIONS.md`. Every function also has its own short guide next to its code.

<br />

<h2 id="house-rules">🏠 The toolkit's house rules</h2>

- **Universal runtime.** The package avoids Node-only APIs unless it says otherwise, so it runs in browsers, Workers, Deno, Bun and Node.
- **Names.** An abbreviation is written as a word: `parseJson`, `isPan`, `baseUrl`.
- **Small root bundle.** Rarely used parts sit on subpaths, so a caller pays only for what they import.
- Unicode data is under the Unicode License v3; see the package's `THIRD-PARTY-NOTICES.md`.

<br />

<p align="center">
    <a href="./01-what-it-is.md">← Previous: What it is</a>
    &nbsp;&middot;&nbsp;
    <a href="./README.md">↑ Contents</a>
</p>
