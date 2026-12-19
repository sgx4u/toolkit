<div align="center">
<h1 align="center">🌟 @sgx4u/chunk 🌟</h1>

<h3 align="center">Splits text and Markdown into chunks that fit a token limit, and cuts a Markdown document down to one.</h3>

<p align="center">
    <a href="https://github.com/sgx4u/toolkit/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/sgx4u/toolkit/ci.yml?branch=production&style=for-the-badge&label=ci&labelColor=353535" alt="ci" /></a>
    <a href="https://github.com/sgx4u/toolkit/blob/develop/LICENSE"><img src="https://img.shields.io/github/license/sgx4u/toolkit?style=for-the-badge&labelColor=353535&color=4f46e5" alt="License: MIT" /></a>
    <a href="https://github.com/sgx4u/toolkit/blob/release/chunk/v1/packages/chunk/package.json"><img src="https://img.shields.io/badge/node-%3E%3D22.12-339933?style=for-the-badge&logo=nodedotjs&logoColor=white&labelColor=353535" alt="Node &gt;=22.12" /></a>
    <img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
</p>

<p align="center">Part of <a href="https://github.com/sgx4u/toolkit#readme">@sgx4u/toolkit</a>.</p>
</div>

<br />

<h2 id="about">💫 About</h2>

`@sgx4u/chunk` is 4 functions for fitting text into the token limit of a language model: split plain text or Markdown into chunks for search and retrieval, cut a Markdown document down to a limit, and estimate a token count. You pass the tokenizer of your model, or use the built-in estimate. Every function is a named export of one entry point, so a bundler keeps only the ones you import. There are no dependencies.

Every function is documented by the JSDoc above it in its source file. Your editor shows it on hover, and the arguments are described on the fields of the type in the function's `.type.ts` file.

Versions follow [semantic versioning](https://semver.org): a breaking change needs a new major version.

<br />

<h2 id="installation">📥 Installation</h2>

```sh
pnpm add @sgx4u/chunk       # pnpm
npm install @sgx4u/chunk    # npm
yarn add @sgx4u/chunk       # yarn
```

Requires Node `>=22.12`. The package publishes ESM (`import`) and CommonJS (`require`).

<br />

<h2 id="usage">💡 Usage</h2>

```ts
import {
    chunkMarkdown,
    chunkText,
    estimateTokenCount,
    truncateMarkdownToTokens,
} from "@sgx4u/chunk";

estimateTokenCount("hello");
// 2

const countWords = (text: string) => text.trim().split(/\s+/).length;

chunkText({
    text: "One two three. Four five six.",
    maxTokens: 4,
    overlapTokens: 0,
    countTokens: countWords,
});
// [
//     { text: "One two three.", start: 0, end: 14, tokenCount: 3 },
//     { text: "Four five six.", start: 15, end: 29, tokenCount: 3 },
// ]

chunkMarkdown({
    markdown: "# Guide\n\nOne two.\n\n## Setup\n\nThree four.",
    maxTokens: 4,
    overlapTokens: 0,
    countTokens: countWords,
}).map((chunk) => chunk.headingPath);
// [["Guide"], ["Guide", "Setup"]]

truncateMarkdownToTokens({
    markdown: "# A\n\nOne two.\n\nThree four.",
    maxTokens: 5,
    countTokens: countWords,
    marker: () => "[cut]",
}).markdown;
// "# A\n\nOne two.\n\n[cut]"
```

<br />

<h2 id="conventions">📏 Conventions</h2>

- **Nothing is mutated.** No function changes an input.
- **The types are the contract.** A function takes what its types say and returns the plain result. It does not check a typed argument at run time.
- **A size it cannot use throws.** `maxTokens` must be a positive integer and `overlapTokens` a non-negative integer below it. Anything else throws `RangeError` with the message `<functionName>: <argument> must be <requirement>, received <value>`, for example `chunkText: maxTokens must be a positive integer, received 0`. So does a `maxTokens` too small to hold one character, or the marker of `truncateMarkdownToTokens`.
- **Argument shape.** `estimateTokenCount` takes the bare text. `chunkText` and `chunkMarkdown` take the bare text or one flat object with options. `truncateMarkdownToTokens` takes one flat object, because `maxTokens` is required.
- **Tokens.** `countTokens` is any function from a text to a number; pass your model's tokenizer for exact sizes. The default is `estimateTokenCount`: a quarter token for each ASCII character and one for every other character, rounded up, which is on the high side for English and for code. A longer text must never count fewer tokens than a text it starts or ends with.
- **Defaults.** `maxTokens` is 800 and `overlapTokens` is 15% of `maxTokens`, rounded down, so 120 at 800. `locale` is `"en"`; it is the language `Intl.Segmenter` uses to find sentences, words and characters, and a tag the engine does not accept throws the engine's own `RangeError` when a text has to be cut into sentences, words or characters.
- **Where a chunk ends.** At the largest natural boundary that fits: a blank line, a line break, the end of a sentence, a word, then a single character. `chunkMarkdown` also prefers to start a chunk at a heading, and keeps a heading with the start of the text after it.
- **Overlap.** A chunk starts by repeating the end of the chunk before it: at most `overlapTokens` tokens, from the start of a sentence or a larger piece, and less when the chunk would not fit. Nothing is repeated into or out of the parts of a code fence or a table that `chunkMarkdown` had to split. Pass `overlapTokens: 0` for chunks that share nothing.
- **Offsets.** `start` and `end` are offsets into the input, as `String#slice` counts them, and `text` is `input.slice(start, end)`. The one exception is a code fence or a table too big for one chunk: `chunkMarkdown` writes each part as a complete fence, or with the table's header rows, so `text` is longer than the slice.
- **Markdown blocks.** `chunkMarkdown` and `truncateMarkdownToTokens` tell four kinds of top-level block apart: a heading, a fenced code block, a table, and text up to the next blank line. A fence or a table inside a list item or a quote is part of that item's text.

<br />

<h2 id="functions">📘 Functions</h2>

Every function links to its source file, where its JSDoc holds the description, the arguments, the examples and the edge cases. [FUNCTIONS.md](https://github.com/sgx4u/toolkit/blob/release/chunk/v1/packages/chunk/FUNCTIONS.md) lists all 4 in one table; `pnpm functions` writes it and these lines.

<h3 id="chunks">Chunks</h3>

Split a text into pieces that each fit a token limit.

- [`chunkText`](https://github.com/sgx4u/toolkit/blob/release/chunk/v1/packages/chunk/src/chunk-text/chunk-text.ts) — Splits a text into chunks of at most `maxTokens` tokens, in order.
- [`chunkMarkdown`](https://github.com/sgx4u/toolkit/blob/release/chunk/v1/packages/chunk/src/chunk-markdown/chunk-markdown.ts) — Splits a Markdown document into chunks of at most `maxTokens` tokens, in order, cutting between blocks where it can.

<h3 id="truncation">Truncation</h3>

Keep the start of a document within a token limit.

- [`truncateMarkdownToTokens`](https://github.com/sgx4u/toolkit/blob/release/chunk/v1/packages/chunk/src/truncate-markdown-to-tokens/truncate-markdown-to-tokens.ts) — Shortens a Markdown document to a token limit by keeping its start and adding a note.

<h3 id="tokens">Tokens</h3>

Count tokens without a tokenizer.

- [`estimateTokenCount`](https://github.com/sgx4u/toolkit/blob/release/chunk/v1/packages/chunk/src/estimate-token-count/estimate-token-count.ts) — Estimates how many tokens a language model would count for `text`, without a tokenizer.

<br />

<h2 id="runtime-support">🌐 Runtime support</h2>

Runtime: `universal`. Universal code uses web standards and runs in browsers, workers, and Node. Node code may use Node built-ins. The package uses `Intl.Segmenter`, which every supported runtime has.

<br />

<h2 id="contributing">🤝 Contributing</h2>

Repository rules are in [CONTRIBUTING.md](https://github.com/sgx4u/toolkit/blob/develop/CONTRIBUTING.md).

Owner: `@sgx4u`

<br />

<h2 id="license">📄 License</h2>

[MIT](https://github.com/sgx4u/toolkit/blob/develop/LICENSE) © 2026 Subhajit Ghosh
