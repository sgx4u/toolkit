<div align="center">
<h1 align="center">✂️ What @sgx4u/chunk Is ✂️</h1>

<h3 align="center">Splits text and Markdown into chunks that fit a token limit, and cuts a Markdown document down to one.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/CHAPTER_1/2-2563eb?style=for-the-badge&labelColor=353535" alt="Chapter 1 of 2" />
    <img src="https://img.shields.io/badge/PACKAGE-16a34a?style=for-the-badge&labelColor=353535" alt="Package" />
</p>
</div>

<br />

<h2 id="in-one-paragraph">💡 In one paragraph</h2>

A language model reads a limited number of tokens at a time. `@sgx4u/chunk` is a set of 4 functions for fitting text into that limit: split a long text or a Markdown document into chunks you can embed and search, keep only the start of a document when it must fit one prompt, and estimate a token count when you have no tokenizer at hand. It never changes the text you give it, and it has no dependencies.

<br />

<h2 id="what-you-can-do">🧩 What you can do with it</h2>

- Split plain text into chunks that end at paragraphs, lines, sentences or words
- Split Markdown so a chunk starts at a heading where it can, and a code block or a table stays whole
- Know where each chunk came from: its offsets in the input, and the headings it sits under
- Repeat the end of one chunk at the start of the next, so a search hit keeps its context
- Cut a Markdown document down to a token limit and note what was left out
- Count tokens with your model's tokenizer, or estimate them

Each function has its own line in the [Functions section of the package README](../../../packages/chunk/README.md#functions).

<br />

<h2 id="design">🚧 What it is built on</h2>

- You bring the tokenizer. The package holds none; it calls the `countTokens` you pass, and estimates when you pass nothing.
- The limit is a promise. No chunk and no truncated document counts more than the `maxTokens` you passed.
- It trusts your types. A function takes what its types say, and TypeScript reports a wrong call. See [How it works](./02-how-it-works.md#types).
- It reads Markdown at the top level: headings, code fences, tables and blocks of text. A code block inside a list item is part of that item's text.
- Every option goes on the call. If you want the same sizes everywhere, write a small wrapper function.

<br />

<h2 id="where-it-stands">📍 Where it stands</h2>

The package is version 1.0.0 and is not on npm.

<br />

<p align="center">
    <a href="./README.md">↑ Contents</a>
    &nbsp;&middot;&nbsp;
    <a href="./02-how-it-works.md"><b>Next: How it works →</b></a>
</p>
