<div align="center">
<h1 align="center">⚙️ How @sgx4u/string Works ⚙️</h1>

<h3 align="center">The rules the package follows, and where each part lives.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/CHAPTER_2/2-2563eb?style=for-the-badge&labelColor=353535" alt="Chapter 2 of 2" />
    <img src="https://img.shields.io/badge/DESIGN-7c3aed?style=for-the-badge&labelColor=353535" alt="Design" />
</p>
</div>

<br />

<h2 id="behaviour">🧭 How it behaves</h2>

- Length, slice, pad, truncate and case conversion use `Intl.Segmenter` unless a call asks for code points or code units.
- Invalid input returns `undefined`, `is*` returns `false`, and a throw is reserved for a wrong option type or a number or enum that would make `undefined` look like a result.
- A function takes one value or one flat object with options spread in it; `(value, options)` is never the shape.
- The root entry stays small: transliteration tables, the named HTML entity table, the HTML tokenizer and tree builder, and country postal and VAT checks live on subpaths.

<br />

<h2 id="entry-points">📦 What you can import</h2>

| Import                            | What is there                                                                                             |
| --------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `@sgx4u/string`                   | case, width, slicing, counting, escaping, encoding, validation, formatting and the `createString` factory |
| `@sgx4u/string/transliterate`     | transliteration tables and slugs                                                                          |
| `@sgx4u/string/html-entities`     | HTML entity escape and unescape with the full named table                                                 |
| `@sgx4u/string/html-parser`       | `tokenizeHTML`, `parseHTMLFragment` and the URL scheme helper, shared by `sanitize` and `to-markdown`     |
| `@sgx4u/string/validators/locale` | postal code and VAT checks per country                                                                    |

The full list of functions, with what each takes and returns, is in the package's [README](../../../packages/string/README.md) and `FUNCTIONS.md`. Every function also has its own short guide next to its code.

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
