<div align="center">
<h1 align="center">🌟 @sgx4u/chunk 🌟</h1>

<h3 align="center">Splits text and Markdown into token-bounded chunks and trims Markdown to a token budget.</h3>

<p align="center">
    <a href="../../.github/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/sgx4u/toolkit/ci.yml?branch=develop&style=for-the-badge&label=ci&labelColor=353535" alt="ci" /></a>
    <a href="../../LICENSE"><img src="https://img.shields.io/github/license/sgx4u/toolkit?style=for-the-badge&labelColor=353535&color=4f46e5" alt="License: MIT" /></a>
    <a href="./package.json"><img src="https://img.shields.io/badge/node-%3E%3D22.12-339933?style=for-the-badge&logo=nodedotjs&logoColor=white&labelColor=353535" alt="Node &gt;=22.12" /></a>
    <img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
</p>

<p align="center">Part of <a href="../../README.md">@sgx4u/toolkit</a>.</p>
</div>

<br />

<h2 id="about">💫 About</h2>

`@sgx4u/chunk` splits text and Markdown into chunks that stay under a token ceiling, and it trims a Markdown document to that ceiling. Each chunk carries UTF-16 source offsets and, for Markdown, the heading path. You pass the tokenizer. The package does not bundle one.

`estimateTokenCount` and `truncateMarkdownToTokens` are the toolkit's single home for token estimation and Markdown trimming. `@sgx4u/to-markdown` imports both from here.

Experimental (`0.x`). Breaking changes may land in minor versions until 1.0.0.

The parameter list for every export is in [FUNCTIONS.md](./FUNCTIONS.md).

<br />

<h2 id="installation">📥 Installation</h2>

```sh
pnpm add @sgx4u/chunk       # pnpm
npm install @sgx4u/chunk    # npm
yarn add @sgx4u/chunk       # yarn
```

Requires Node `>=22.12`. The package publishes ESM (`import`) and CommonJS (`require`). It has no runtime dependencies.

<br />

<h2 id="usage">💡 Usage</h2>

```ts
import {
    chunkMarkdown,
    chunkText,
    createChunker,
    estimateTokenCount,
    truncateMarkdownToTokens,
} from "@sgx4u/chunk";

estimateTokenCount("hello"); // 2

chunkText({
    text: "One two. Three four.",
    maxTokens: 4,
    overlapTokens: 0,
    countTokens: (value) => value.trim().split(/\s+/).filter(Boolean).length,
});

chunkMarkdown({
    text: "# Guide\n\nHello there.\n",
    maxTokens: 50,
    overlapTokens: 0,
});

truncateMarkdownToTokens({
    markdown: "# Guide\n\nHello there.\n",
    maxTokens: 100,
});

const chunker = createChunker({ maxTokens: 400, overlapTokens: 40 });
chunker.chunkText({ text: "hello" });
```

<br />

<h2 id="chunking">✂️ Chunking</h2>

`chunkText` splits at the largest natural boundary that fits: a blank line, a line break, a sentence, a word, then a grapheme. A document that already fits is returned as one chunk. Adjacent pieces are packed up to `maxTokens` with a doubling search and a bisection, so a custom `countTokens` must never count fewer tokens for a longer text than for a text it starts or ends with. Overlap starts on a sentence boundary, is never more than `overlapTokens`, and is shrunk so the chunk still fits. `text` is `input.slice(start, end)`. `headingPath` is empty.

`chunkMarkdown` uses the same options. It keeps an ATX or setext heading with the content that follows it, and cuts a heading only when it alone exceeds `maxTokens`. It does not split a fenced code block, a GFM table, or a list item unless that block alone exceeds `maxTokens`. A fence then splits on lines and each part is reopened with the same fence and info string and the document's own line break. A fence inside a list item or blockquote, nested quotes included, is reopened with the item's indent and every `> ` marker. Prose is cut at a sentence or a word, and inside a word only when the word alone is longer than a chunk. A table splits on rows and repeats the header and separator. Those parts set `start` and `end` to the original span, so `text` is longer than the slice. `headingPath` is the outline at the start of the chunk. When overlap moves that start backward, the path follows the new start.

`preset: "openai"` selects 800 and 400, the OpenAI file search `auto` pair. `"default"` is 800 and 120. An explicit size on the same call replaces the preset number. On a chunker, the token budget is `maxTokens` on the call, then a `maxTokens` stored at creation, then the call's `preset`, then the stored `preset`, then 800. `overlapTokens` uses the same order, so a later `preset` does not replace a size that was set explicitly.

`estimateTokenCount` is `Math.ceil(asciiCharacters / 4 + nonAsciiCodePoints)`. It counts code points, not UTF-16 units, and it is at least 1 for any non-empty string. It over-estimates English and source code so the ceiling stays safe, including for Hindi and Bengali on older tokenizers. It is an estimate. Pass `countTokens` when you have a real tokenizer.

<br />

<h2 id="functions">📘 Functions</h2>

### Estimate

- [`estimateTokenCount`](./src/estimate-token-count/estimate-token-count.md) estimates a token count from ASCII characters and non-ASCII code points.

### Chunks

- [`chunkText`](./src/chunk-text/chunk-text.md) splits text into token-bounded chunks with source offsets.
- [`chunkMarkdown`](./src/chunk-markdown/chunk-markdown.md) splits Markdown into token-bounded chunks with heading paths.

### Truncation

- [`truncateMarkdownToTokens`](./src/truncate-markdown-to-tokens/truncate-markdown-to-tokens.md) keeps a token-bounded prefix of Markdown and appends one omission marker.

### Factory

- [`createChunker`](./src/create-chunker/create-chunker.md) returns those functions with the caller's defaults bound in. See [Configuration](#configuration).

<br />

<h2 id="errors">🚧 Errors</h2>

Empty or whitespace-only text returns `[]` from the chunk functions, and no chunk is only whitespace. `truncateMarkdownToTokens` returns a document that already fits unchanged.

These functions throw. The message names the argument and the value received.

| Function                                      | Error        | Why                                                                                                                                                                                                                                                                       |
| --------------------------------------------- | ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `estimateTokenCount`                          | `TypeError`  | `text` is not a string.                                                                                                                                                                                                                                                   |
| `chunkText`, `chunkMarkdown`, `createChunker` | `TypeError`  | The options value is not an object, `text` is not a string, `countTokens` is not a function, `locale` is not a string, or `preset` is not `"default"` or `"openai"`.                                                                                                      |
| `chunkText`, `chunkMarkdown`, `createChunker` | `RangeError` | `maxTokens` is not a positive integer, `overlapTokens` is negative, not an integer, or greater than or equal to `maxTokens`, `locale` is not a tag `Intl.Segmenter` accepts, `countTokens` returns a negative or non-finite number, or one grapheme is above `maxTokens`. |
| `truncateMarkdownToTokens`                    | `TypeError`  | The options value is not an object, `markdown` is not a string, `countTokens` is not a function, `locale` is not a string, `marker` is not a function or `null`, or `marker` returns a non-string.                                                                        |
| `truncateMarkdownToTokens`                    | `RangeError` | `maxTokens` or `minimumCodeLines` is not a positive integer, `locale` is not a tag `Intl.Segmenter` accepts, `countTokens` returns a negative or non-finite number, or the marker cannot fit in `maxTokens`.                                                              |

<br />

<h2 id="configuration">⚙️ Configuration</h2>

`createChunker(config)` returns a `ChunkerType`. A value on a single call replaces the stored one. Only an omitted option, or an explicit `undefined`, keeps the stored default. `null` throws for a size, `countTokens`, `locale`, or `preset`. `marker: null` still means no omission marker. A later `preset` does not replace a `maxTokens` or `overlapTokens` that was set explicitly on the chunker; it still supplies the size that was not set explicitly. Instances do not share option objects, and creating one does not change the package functions.

### `maxTokens`

- **Default:** `800`

### `overlapTokens`

- **Default:** `120`

### `countTokens`

- **Default:** `estimateTokenCount`

A longer text must never count fewer tokens than a text it starts or ends with. Packing and fence or table splits grow text at the end, and the overlap search grows it at the front.

### `locale`

- **Default:** `"en"`

### `preset`

- **Default:** `"default"`

<br />

<h2 id="runtime-support">🌐 Runtime support</h2>

Runtime: `universal`. The same source runs in browsers, workers, and Node. It uses `Intl.Segmenter` and has no runtime dependencies.

<br />

<h2 id="contributing">🤝 Contributing</h2>

Repository rules are in [CONTRIBUTING.md](../../CONTRIBUTING.md).

Owner: `@sgx4u`

<br />

<h2 id="license">📄 License</h2>

[MIT](../../LICENSE) © 2026 Subhajit Ghosh
