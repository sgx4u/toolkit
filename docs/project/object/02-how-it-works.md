<div align="center">
<h1 align="center">⚙️ How @sgx4u/object Works ⚙️</h1>

<h3 align="center">The rules the package follows, and where each part lives.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/CHAPTER_2/2-2563eb?style=for-the-badge&labelColor=353535" alt="Chapter 2 of 2" />
    <img src="https://img.shields.io/badge/DESIGN-7c3aed?style=for-the-badge&labelColor=353535" alt="Design" />
</p>
</div>

<br />

<h2 id="behaviour">🧭 How it behaves</h2>

- Writers return a new value and share unchanged nested references.
- `__proto__`, `prototype` and `constructor` are skipped on write unless a call sets `prototypeKeys` to `"keep"` or `"throw"`; `parseJson` drops them even when a reviver returns them.
- A function takes one value or one flat object; `createObject(config)` binds defaults into the root functions, and there is no module-level mutable state.
- `./json-patch` has JSON Patch and Merge Patch; `./hash` has canonical JSON and stable object hashes.

<br />

<h2 id="entry-points">📦 What you can import</h2>

| Import                     | What is there                                                                                      |
| -------------------------- | -------------------------------------------------------------------------------------------------- |
| `@sgx4u/object`            | paths, merge, clone, equality, keys and values, freezing, safe JSON and the `createObject` factory |
| `@sgx4u/object/json-patch` | RFC 6902 JSON Patch and RFC 7386 Merge Patch helpers                                               |
| `@sgx4u/object/hash`       | `canonicalizeJSON`, `hashObject`, `createObjectHash`                                               |

The full list of functions, with what each takes and returns, is in the package's [README](../../../packages/object/README.md) and `FUNCTIONS.md`. Every function also has its own short guide next to its code.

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
