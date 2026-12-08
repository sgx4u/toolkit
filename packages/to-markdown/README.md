<div align="center">
    <a href="https://github.com/sgx4u/toolkit">
        <img src="https://github.com/sgx4u/toolkit/blob/develop/logo.svg?raw=true" width="75" alt="SGX4U" />
    </a>

<h1 align="center">🌟 @sgx4u/to-markdown 🌟</h1>

<h3 align="center">Converts HTML to clean Markdown for LLM prompts and RAG, synchronously, without a DOM, on every runtime.</h3>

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

`@sgx4u/to-markdown` turns HTML into Markdown that reads well in a prompt. It is pure TypeScript with no DOM, no native or WebAssembly build, and no async setup, so the same call gives the same output in Node, browsers, Deno, Bun, and Workers.

Parsing comes from the shared `@sgx4u/string/html-parser` subpath, which decodes the full HTML5 character-reference table. That table is most of this package's size: importing `toMarkdown` costs about 22.9 kB brotli, of which about 14.9 kB is the parser and about 3.1 kB is the token-budget trimming from `@sgx4u/chunk`.

Text is escaped only where a character could start Markdown syntax, so `snake_case` and `2 * 3` stay as written. This differs on purpose from `escapeMarkdown` in `@sgx4u/string`, which escapes every ASCII punctuation character.

Experimental (`0.x`). Breaking changes may land in minor versions until 1.0.0.

The parameter list for every export is in [FUNCTIONS.md](./FUNCTIONS.md).

<br />

<h2 id="installation">📥 Installation</h2>

```sh
pnpm add @sgx4u/to-markdown       # pnpm
npm install @sgx4u/to-markdown    # npm
yarn add @sgx4u/to-markdown       # yarn
```

Requires Node `>=22.12`. The package publishes ESM (`import`) and CommonJS (`require`). Its runtime dependencies are `@sgx4u/string` and `@sgx4u/chunk`.

<br />

<h2 id="usage">💡 Usage</h2>

```ts
import { createMarkdownConverter, toMarkdown } from "@sgx4u/to-markdown";

toMarkdown("<h1>Hi</h1><p>A <b>bold</b> move.</p>");
// "# Hi\n\nA **bold** move."

toMarkdown({
    html: '<nav>Menu</nav><p>See <a href="/docs">the docs</a>.</p>',
    baseUrl: "https://example.com/",
    dropElements: ["nav"],
}).markdown;
// "See [the docs](https://example.com/docs)."

toMarkdown({
    html: '<nav>Menu</nav><p>Hi <a href="javascript:void(0)">there</a>.</p><footer>© Acme</footer>',
    preset: "llm",
}).markdown;
// "Hi there."

toMarkdown({
    html: "<h1>Guide</h1><p>One.</p><p>Two.</p><p>Three.</p>",
    maxTokens: 6,
    truncationMarker: null,
});
// { markdown: "# Guide\n\nOne.\n\nTwo.", truncated: true, omittedBlocks: 1, estimatedTokens: 5 }

const toPrompt = createMarkdownConverter({ preset: "llm", maxTokens: 2000 });
toPrompt.toMarkdown("<nav>Menu</nav><p>Hi</p>");
// "Hi"
```

<br />

<h2 id="functions">📘 Functions</h2>

- [`toMarkdown`](./src/to-markdown/to-markdown.md) converts HTML to Markdown without a DOM. It handles headings, paragraphs, line breaks, rules, bold, italic, strikethrough, inline code, links, images, lists, blockquotes, fenced code, definition lists, and GFM tables, and it always removes scripts, styles, embedded documents, and comments. The `llm` preset also removes page chrome, hidden content, empty links, and tracking images, and `maxTokens` cuts the result to a token budget at a block, row, or sentence boundary.
- [`createMarkdownConverter`](./src/create-markdown-converter/create-markdown-converter.md) returns `toMarkdown` with defaults for every option bound in, for a pipeline that converts many pages the same way.

<br />

<h2 id="conventions">📐 API conventions</h2>

`toMarkdown` takes the HTML string directly, or one flat options object with an `html` field. It never throws for any HTML, including malformed HTML. It throws a built-in error only for a programming mistake, such as a first argument that is not a string or an object, a `baseUrl` that is not an absolute URL, or a `maxTokens` that is not a positive integer. The same applies to the options in `createMarkdownConverter`, with paths such as `config.maxTokens`. The message names the argument and the received value. An option set to `undefined` uses its default.

<br />

<h2 id="runtime-support">🌐 Runtime support</h2>

Runtime: `universal`. Universal code uses web standards and runs in browsers, workers, and Node. Edge code may use web standards and the Workers `nodejs_compat` modules that have an implementation. Node code may use Node built-ins.

<br />

<h2 id="contributing">🤝 Contributing</h2>

Repository rules are in [CONTRIBUTING.md](../../CONTRIBUTING.md).

Owner: `@sgx4u`

<br />

<h2 id="license">📄 License</h2>

[MIT](../../LICENSE) © 2026 Subhajit Ghosh
