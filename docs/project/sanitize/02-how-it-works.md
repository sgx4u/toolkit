<div align="center">
<h1 align="center">⚙️ How @sgx4u/sanitize Works ⚙️</h1>

<h3 align="center">The rules the package follows, and where each part lives.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/CHAPTER_2/2-2563eb?style=for-the-badge&labelColor=353535" alt="Chapter 2 of 2" />
    <img src="https://img.shields.io/badge/DESIGN-7c3aed?style=for-the-badge&labelColor=353535" alt="Design" />
</p>
</div>

<br />

<h2 id="behaviour">🧭 How it behaves</h2>

- `sanitizeHTML` parses with `@sgx4u/string/html-parser` and writes the output from the parsed tree, so the input is never echoed; the output sanitises to itself.
- The default policy keeps a small set of typographic and structural elements and no `class`, `id`, `style`, `on*` or `data-*`; unknown elements are dropped with their subtree unless listed in `replaceWithChildrenElements`.
- Dangerous elements (`script`, `style`, `iframe`, `object`, `embed`, `svg`, `math` and others) are always removed; URL attributes are checked against `allowedURLSchemes`; `id` and `name` get a `user-content-` prefix by default; NUL and lone surrogates become U+FFFD.
- `createSanitizer(config)` accepts config names that follow the native Sanitizer API.

<br />

<h2 id="entry-points">📦 What you can import</h2>

| Import            | What is there                                               |
| ----------------- | ----------------------------------------------------------- |
| `@sgx4u/sanitize` | `sanitizeHTML`, `createSanitizer`, `defaultSanitizerConfig` |

The full list of functions, with what each takes and returns, is in the package's [README](../../../packages/sanitize/README.md) and `FUNCTIONS.md`. Every function also has its own short guide next to its code.

<br />

<h2 id="house-rules">🏠 The toolkit's house rules</h2>

- **Universal runtime.** The package avoids Node-only APIs unless it says otherwise, so it runs in browsers, Workers, Deno, Bun and Node.
- **Names.** An abbreviation is written as a word: `parseJson`, `isPan`, `baseUrl`.
- **Small root bundle.** Rarely used parts sit on subpaths, so a caller pays only for what they import.
- **Built from its siblings.** It reuses `@sgx4u/string` instead of copying their code.

<br />

<p align="center">
    <a href="./01-what-it-is.md">← Previous: What it is</a>
    &nbsp;&middot;&nbsp;
    <a href="./README.md">↑ Contents</a>
</p>
