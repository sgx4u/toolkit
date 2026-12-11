<div align="center">
<h1 align="center">⚙️ How @sgx4u/chunk Works ⚙️</h1>

<h3 align="center">The rules the package follows, and where each part lives.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/CHAPTER_2/2-2563eb?style=for-the-badge&labelColor=353535" alt="Chapter 2 of 2" />
    <img src="https://img.shields.io/badge/DESIGN-7c3aed?style=for-the-badge&labelColor=353535" alt="Design" />
</p>
</div>

<br />

<h2 id="behaviour">🧭 How it behaves</h2>

- `chunkText` and `chunkMarkdown` return chunks under `maxTokens`, each with UTF-16 source offsets and, for Markdown, the heading path at that chunk's start.
- The caller passes the tokenizer as `countTokens`; the package bundles none, and `estimateTokenCount` is the toolkit's one rough estimate.
- `truncateMarkdownToTokens` trims a document to a budget and is the toolkit's single home for that job (`@sgx4u/to-markdown` imports it).
- `createChunker` binds defaults; a `preset` and an explicit `maxTokens` follow the precedence fixed in #194.

<br />

<h2 id="entry-points">📦 What you can import</h2>

| Import         | What is there                                                                                   |
| -------------- | ----------------------------------------------------------------------------------------------- |
| `@sgx4u/chunk` | `chunkText`, `chunkMarkdown`, `createChunker`, `estimateTokenCount`, `truncateMarkdownToTokens` |

The full list of functions, with what each takes and returns, is in the package's [README](../../../packages/chunk/README.md) and `FUNCTIONS.md`. Every function also has its own short guide next to its code.

<br />

<h2 id="house-rules">🏠 The toolkit's house rules</h2>

- **Universal runtime.** The package avoids Node-only APIs unless it says otherwise, so it runs in browsers, Workers, Deno, Bun and Node.
- **Names.** An abbreviation is written as a word: `parseJson`, `isPan`, `baseUrl`.
- **Small root bundle.** The package has one entry point. Its functions are separate exports with no side effects, so a bundler keeps only the ones a caller imports.

<br />

<p align="center">
    <a href="./01-what-it-is.md">← Previous: What it is</a>
    &nbsp;&middot;&nbsp;
    <a href="./README.md">↑ Contents</a>
</p>
