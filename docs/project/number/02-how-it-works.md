<div align="center">
<h1 align="center">⚙️ How @sgx4u/number Works ⚙️</h1>

<h3 align="center">The rules the package follows, and where each part lives.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/CHAPTER_2/2-2563eb?style=for-the-badge&labelColor=353535" alt="Chapter 2 of 2" />
    <img src="https://img.shields.io/badge/DESIGN-7c3aed?style=for-the-badge&labelColor=353535" alt="Design" />
</p>
</div>

<br />

<h2 id="behaviour">🧭 How it behaves</h2>

- A function takes one value, or one flat object using the same argument names everywhere (`value`, `values`, `first`/`second`, `lower`/`upper`, `locale`, `currency`, `roundingMode`, `precision`).
- Functions take `number` or, when the name says so, `bigint`; strings are never coerced, so callers parse first with `parseNumber` or `parseLocaleNumber`.
- Invalid input returns `undefined`, `is*` returns `false`, and the functions that throw (for example the random and range helpers) say so in the README and name the argument and the value received.
- `addPrecise` and its siblings scale decimal text to integers and back for everyday values such as money; `roundNumber` uses the `Intl.NumberFormat` rounding mode names.
- `createNumber(config)` returns a frozen object with every root function; number-to-words lives on the `./words/en` and `./words/en-IN` subpaths.

<br />

<h2 id="entry-points">📦 What you can import</h2>

| Import                      | What is there                                                                                                                                       |
| --------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `@sgx4u/number`             | checks, parsing, rounding, precise arithmetic, formatting, statistics, random, bases, Roman numerals, BigInt helpers and the `createNumber` factory |
| `@sgx4u/number/words/en`    | number, ordinal and currency words in English                                                                                                       |
| `@sgx4u/number/words/en-IN` | the same in Indian English (lakh and crore)                                                                                                         |

The full list of functions, with what each takes and returns, is in the package's [README](../../../packages/number/README.md) and `FUNCTIONS.md`. Every function also has its own short guide next to its code.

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
