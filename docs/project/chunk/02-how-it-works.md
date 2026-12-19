<div align="center">
<h1 align="center">⚙️ How @sgx4u/chunk Works ⚙️</h1>

<h3 align="center">The rules every function follows, with an example of each.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/CHAPTER_2/2-2563eb?style=for-the-badge&labelColor=353535" alt="Chapter 2 of 2" />
    <img src="https://img.shields.io/badge/DESIGN-7c3aed?style=for-the-badge&labelColor=353535" alt="Design" />
</p>
</div>

<br />

<h2 id="table-of-contents">📑 Table of contents</h2>

- [Your input is never changed](#immutable)
- [The types are the contract](#types)
- [A size it cannot use throws](#range-errors)
- [How you pass arguments](#arguments)
- [Counting tokens](#tokens)
- [Splitting text](#text)
- [Overlap](#overlap)
- [Splitting Markdown](#markdown)
- [Cutting a document down](#truncation)
- [What you can import](#import)

<br />

<h2 id="immutable">🧊 Your input is never changed</h2>

No function changes a text or an object you pass in.

<br />

<h2 id="types">📐 The types are the contract</h2>

A function takes what its types say and returns the plain result. TypeScript tells you about a wrong call; the function does not check at run time. That includes the functions you pass: `countTokens` must return a number of at least 0, and a longer text must never count fewer tokens than a text it starts or ends with.

<br />

<h2 id="range-errors">🚫 A size it cannot use throws</h2>

`maxTokens` must be a positive integer, and `overlapTokens` a non-negative integer below it. Anything else throws `RangeError`:

```ts
import { chunkText } from "@sgx4u/chunk";

chunkText({ text: "One two.", maxTokens: 0 });
// RangeError: chunkText: maxTokens must be a positive integer, received 0
```

The same error tells you when `maxTokens` is too small to hold a single character, or the marker of a truncated document. A `locale` the engine does not accept throws the engine's own `RangeError` when a text has to be cut into sentences, words or characters; a text that fits whole is not cut.

<br />

<h2 id="arguments">🧾 How you pass arguments</h2>

- `estimateTokenCount` takes the bare text.
- `chunkText` and `chunkMarkdown` take the bare text, or one flat object when you set an option: `chunkText(text)` and `chunkText({ text, maxTokens: 400 })`.
- `truncateMarkdownToTokens` takes one flat object, because `maxTokens` is required.

<br />

<h2 id="tokens">🔢 Counting tokens</h2>

Pass your model's tokenizer as `countTokens` for exact sizes. Without it the package uses `estimateTokenCount`: a quarter token for each ASCII character and one for every other character, rounded up. That is on the high side for English and for code, so a limit checked with it is safe:

```ts
import { estimateTokenCount } from "@sgx4u/chunk";

estimateTokenCount("hello"); // 2
estimateTokenCount(""); // 0
```

`maxTokens` defaults to 800, and `overlapTokens` to 15% of `maxTokens`, rounded down, which is 120 at 800.

<br />

<h2 id="text">📄 Splitting text</h2>

`chunkText` returns the chunks in order. A text that fits is one chunk, and an empty text gives `[]`. A chunk ends at the largest natural boundary that fits: a blank line, a line break, the end of a sentence, a word, then a single character. Sentences, words and characters are found for the `locale` you pass, `"en"` by default.

```ts
import { chunkText } from "@sgx4u/chunk";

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
```

`start` and `end` are offsets into your text, and `text` is `input.slice(start, end)`. A chunk has no blank line at its start and no whitespace at its end.

<br />

<h2 id="overlap">🔁 Overlap</h2>

With `overlapTokens` above 0, a chunk starts by repeating the end of the chunk before it, so a passage cut in two is still found whole in one of them. The repeated part is at most `overlapTokens` tokens and starts at the start of a sentence, a line or a paragraph. It is shorter when the chunk would not fit otherwise, and a long run of words without a sentence end repeats nothing. Nothing is repeated into or out of the parts of a code fence or a table that `chunkMarkdown` had to split. Pass `overlapTokens: 0` for chunks that share nothing.

<br />

<h2 id="markdown">📝 Splitting Markdown</h2>

`chunkMarkdown` takes the same options and tells four kinds of top-level block apart: a heading (`#`, or a line underlined with `=` or `-`), a fenced code block, a table, and text up to the next blank line.

- A chunk prefers to start at a heading, and a higher-level heading is a better place than a lower-level one.
- A heading stays with the block after it. Text under a heading is cut so its start fits beside the heading; a code fence or a table that fits is not cut, so a heading can stand alone before one.
- A code fence or a table that fits is never cut.
- Every chunk has a `headingPath`: the titles of the headings it starts under, outermost first.

```ts
import { chunkMarkdown } from "@sgx4u/chunk";

chunkMarkdown({
    markdown: "# Guide\n\nOne two.\n\n## Setup\n\nThree four.",
    maxTokens: 4,
    overlapTokens: 0,
    countTokens: countWords,
});
// [
//     { text: "# Guide\n\nOne two.", start: 0, end: 17, tokenCount: 4, headingPath: ["Guide"] },
//     { text: "## Setup\n\nThree four.", start: 19, end: 40, tokenCount: 4, headingPath: ["Guide", "Setup"] },
// ]
```

A code fence or a table too big for one chunk becomes chunks of its own. Each part of a fence is written as a complete fence, and each part of a table starts with the header rows, so every chunk can be read alone. For these chunks `text` is longer than `input.slice(start, end)`; `start` and `end` mark the lines or rows the chunk holds. The headings right before such a block are a chunk of their own.

A code fence or a table inside a list item or a quote is not treated as a block: it is part of that item's text.

<br />

<h2 id="truncation">🪚 Cutting a document down</h2>

`truncateMarkdownToTokens` keeps the start of a document within `maxTokens`. A document that fits comes back unchanged. Otherwise it keeps as many whole blocks as fit, then the sentences that fit of the next block when that block is text, and adds a marker that says what was left out. A code fence or a table that does not fit is left out whole.

```ts
import { truncateMarkdownToTokens } from "@sgx4u/chunk";

truncateMarkdownToTokens({
    markdown: "# A\n\nOne two.\n\nThree four.",
    maxTokens: 5,
    countTokens: countWords,
    marker: () => "[cut]",
});
// { markdown: "# A\n\nOne two.\n\n[cut]", truncated: true, omittedBlocks: 1, tokenCount: 5 }
```

The default marker is a comment such as `<!-- truncated: 3 blocks, ~120 tokens omitted -->`. Pass `marker` to write your own from the two numbers, or return `""` to add nothing. The marker's tokens count towards `maxTokens`.

<br />

<h2 id="import">📦 What you can import</h2>

One entry point, `@sgx4u/chunk`. Every function is a named export, and the package has no side effects, so a bundler keeps only what you import. The package has no dependencies. Every function is listed in the [Functions section of the package README](../../../packages/chunk/README.md#functions); the JSDoc above each one documents it, and the arguments are described on the fields of its `.type.ts`.

<br />

<p align="center">
    <a href="./01-what-it-is.md">← Previous: What it is</a>
    &nbsp;&middot;&nbsp;
    <a href="./README.md">↑ Contents</a>
</p>
