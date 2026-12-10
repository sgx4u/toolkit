<div align="center">
<h1 align="center">⚙️ How @sgx4u/llm-json Works ⚙️</h1>

<h3 align="center">The rules the package follows, and where each part lives.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/CHAPTER_2/2-2563eb?style=for-the-badge&labelColor=353535" alt="Chapter 2 of 2" />
    <img src="https://img.shields.io/badge/DESIGN-7c3aed?style=for-the-badge&labelColor=353535" alt="Design" />
</p>
</div>

<br />

<h2 id="behaviour">🧭 How it behaves</h2>

- `extractJson` finds the first JSON object or array in text; `repairJson` fixes the usual model mistakes; `parsePartialJson` parses a value cut off mid-stream and reports where it was cut; `parseLlmJson` does all three and checks the result against any Standard Schema.
- Invalid model output returns `undefined` or a partial value and never throws; when the whole text is already valid JSON it is parsed directly.
- `./stream` reads JSON and NDJSON from streams, including text split in the middle of a multi-byte character.
- `createLlmJson(config)` binds defaults.

<br />

<h2 id="entry-points">📦 What you can import</h2>

| Import                   | What is there                                                                    |
| ------------------------ | -------------------------------------------------------------------------------- |
| `@sgx4u/llm-json`        | `extractJson`, `repairJson`, `parsePartialJson`, `parseLlmJson`, `createLlmJson` |
| `@sgx4u/llm-json/stream` | `createJsonStream` and `parseNdjsonStream`                                       |

The full list of functions, with what each takes and returns, is in the package's [README](../../../packages/llm-json/README.md) and `FUNCTIONS.md`. Every function also has its own short guide next to its code.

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
