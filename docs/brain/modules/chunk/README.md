---
id: chunk
type: module
code: [packages/chunk/]
updated: 2026-12-19
---

<div align="center">
<h1 align="center">📦 Chunk 📦</h1>

<h3 align="center">Splits text and Markdown into chunks that fit a token limit, and cuts a Markdown document down to one.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/MODULE-2563eb?style=for-the-badge&labelColor=353535" alt="Module" />
</p>
</div>

<br />

> [!NOTE]
> **4 functions, version 1.0.0, not published.** The package's own README lists every function, and its `FUNCTIONS.md` lists them with their summaries; this page says what the package is for, where its code is and what an agent must know before editing it. The reader's version is the manual in [`project/chunk`](../../../project/chunk/README.md).

<br />

<h2 id="table-of-contents">📑 Table of contents</h2>

- [Goal](#goal)
- [Code](#code)
- [Rules](#rules)
- [Decisions](#decisions)
- [Open questions](#open-questions)
- [Tasks](#tasks)
- [Zoom](#zoom)

<br />

<h2 id="goal">🎯 Goal</h2>

Callers fit text into the token limit of a language model: they split plain text or Markdown into chunks, or keep the start of a Markdown document, and trust that no result is above the limit they passed.

1. `chunkText` and `chunkMarkdown` return chunks in order, each with at most `maxTokens` tokens by the caller's `countTokens`. Every part of the input that is not whitespace is in at least one chunk.
2. A chunk ends at the largest natural boundary that fits: a blank line, a line break, the end of a sentence, a word, then a single character.
3. With `overlapTokens` above 0, a chunk starts by repeating the end of the chunk before it: at most `overlapTokens` tokens, from the start of a sentence or a larger piece, and less when the chunk would not fit. Nothing is repeated into or out of the chunks of a split fence or table.
4. `chunkMarkdown` tells four kinds of top-level block apart: a heading, a fenced code block, a table, and text up to the next blank line ([D-002](#d-002)). It prefers to start a chunk at a heading, keeps a heading with the block after it by cutting text so its first piece fits beside the heading, never cuts a fence or a table that fits, so a heading can stand alone before one, and gives every chunk the titles of the headings it starts under.
5. A fence or a table too big for one chunk becomes chunks of its own, each written as a complete fence, with its blank lines, or with the table's header rows. The headings right before it are a chunk of their own.
6. `truncateMarkdownToTokens` keeps as many whole blocks from the start as fit with the marker, then the leading sentences that fit of a text block, short of the whole block ([D-003](#d-003)), and returns a result within `maxTokens`.
7. `estimateTokenCount` counts a quarter token for each ASCII character and one for every other character, rounded up.
8. No function mutates an input. A size a function cannot use throws `RangeError` as `<functionName>: <argument> must be <requirement>, received <value>`.
9. One entry point, `@sgx4u/chunk`, with tree-shakeable named exports that take their options on each call, and no dependencies.

**Out of scope:** structure nested inside a list item or a quote ([D-002](#d-002)); partial fences and tables in a truncated document ([D-003](#d-003)); size presets and a configuration factory ([D-004](#d-004)); a bundled tokenizer.
**Done when:** the package passes `pnpm check` and its docs match the code.

<br />

<h2 id="code">🧩 Code</h2>

```text
packages/chunk/package.json      name @sgx4u/chunk, one export ".", scripts
packages/chunk/src/              one folder per function: <name>.ts, <name>.test.ts, and <name>.type.ts when it has a public type
packages/chunk/src/types/        ChunkType, ChunkOptionsType, CountTokensType
packages/chunk/src/utils/atoms.util.ts            listAtoms splits a span into pieces that fit (findAtoms does the same without the error); packAtoms groups them into chunks
packages/chunk/src/utils/markdown-blocks.util.ts  parseMarkdownBlocks reads the top-level blocks
packages/chunk/src/utils/chunk-options.util.ts    the defaults and the two size checks
packages/chunk/src/utils/range.util.ts            trimRange narrows a span to its text; createFits checks a span against a token limit
packages/chunk/src/input-sweep.test.ts   the input sweep: every export called with awkward in-type values
packages/chunk/FUNCTIONS.md      one row per export: the name linked to its source and the JSDoc summary
packages/chunk/README.md         what it is, install, usage, conventions and the list of exports
```

<br />

<h2 id="rules">📏 Rules</h2>

- Follow the toolkit's package rules in [AGENTS.md](../../../../AGENTS.md#project-rules) and the `sgx4u-package-development` skill: one folder per function with its `.ts` and `.test.ts`, and `.type.ts` when it has a public type, JSDoc on every function written to the [Function documentation](../../../../CONTRIBUTING.md#function-documentation) standard, a row in `FUNCTIONS.md` (`pnpm functions` writes it), declarations in top-down order.
- Names and types follow [verification/D-001](../verification/README.md#d-001) and [D-002](../verification/README.md#d-002): abbreviations are ordinary words, public shapes are `type`. Size limits are fitted under [verification/D-005](../verification/README.md#d-005).
- The package is not published. Until its first release a change carries no changeset. Do not bump the version, publish, tag or edit `release.yml`.
- A function trusts its types ([D-001](#d-001)): no `typeof` guard on a typed argument, and no check of what `countTokens` or `marker` returns. The only place a function looks at the kind of its argument is the bare form of `chunkText` and `chunkMarkdown`.
- The checks that stay are the ones an ordinary mistake would turn into a loop or a result above the limit: `maxTokens` is a positive integer, `overlapTokens` is a non-negative integer below it (`utils/chunk-options.util.ts`), one character fits in `maxTokens` (`listAtoms`), and the marker fits (`truncateMarkdownToTokens`).
- All cutting goes through `listAtoms` and `packAtoms`. An atom is a piece that is never cut, and its `rank` says how good a place its start is to end a chunk: 4 after a blank line, 3 after a line break, 2 for a sentence, 1 for a word, 0 for a character. In Markdown a heading ranks 10 for `#` down to 5 for `######`, and a block after a heading that is not itself a heading ranks -1, which keeps the two together while a chunk can still end between two headings in a row.
- A chunk that cannot take the next atom ends at the best-ranked boundary in its second half, the last one among equals. Overlap starts only at an atom of rank 2 or more, and a chunk repeats less when it would otherwise end at a boundary of rank -1.
- Whether a span fits is asked of its trimmed text, by counting it with the caller's `countTokens`. Nothing is estimated from parts, so the limit holds for any counter.
- A chunk's text has no blank line at its start and no whitespace at its end; the indent of its first line is kept (`trimRange`).
- `parseMarkdownBlocks` reads lines at the left margin, up to three spaces in. It does not track list items or quotes. A fence, a `#` heading or a table ends the text block before it without a blank line; an underlined heading needs a blank line before its text line. A block ends where the next one starts, so the blocks cover the document without gaps.
- Sentences, words and characters come from `Intl.Segmenter` for `locale`. A tag the engine does not accept throws the engine's own `RangeError` when a segmenter is first needed, which is not wrapped in a package message; a text that fits whole needs none.
- No function handles exotic input: a `countTokens` that returns a negative number, `NaN` or fewer tokens for a longer text, or Markdown that depends on nesting.
- Every export has one ordinary argument in `src/input-sweep.test.ts`. The sweep calls it with an empty text, whitespace, one character, and a size of zero, a negative, a fraction, one and one million, on frozen input, and accepts only a result or the package's own `RangeError`. Every review runs this same sweep, so two reviews probe the same inputs.
- A choice about one function is a `@decision` line in that function's JSDoc ([Function documentation](../../../../CONTRIBUTING.md#function-documentation)), not a Rule here. A Rule and a `@decision` line are decided: only the Owner changes one.

<br />

<h2 id="decisions">⚖️ Decisions</h2>

The repo-wide decisions that govern this package live in [verification](../verification/README.md#decisions).

<h3 id="d-001">⚖️ chunk/D-001 · The package follows the same rules as array</h3>

<img src="https://img.shields.io/badge/STATUS_-_ACCEPTED-16a34a?style=for-the-badge&labelColor=353535" alt="Status: accepted" /> decided 2026-12-19, accepted by the Owner: "Do the same process with the next package - chunk"

**Source.** The Owner asked for the chunk package to be rebuilt the way the array and boolean packages were.

**Context.** The array package settled four things: a function takes what its types say and returns the plain result ([array/D-001](../array/README.md#d-001)), a function belongs only when it adds something over the language ([array/D-002](../array/README.md#d-002)), there is one entry point with plain named functions and no configuration factory ([array/D-003](../array/README.md#d-003)), and a behaviour stays only when an ordinary caller relies on it ([array/D-004](../array/README.md#d-004)).

**Decision.** Those four decisions govern `@sgx4u/chunk` too. A function does not check a typed argument at run time. There is no `createChunker` factory.

**Options.**

- **The array rules** — chosen. One set of rules across the toolkit.
- **Check every argument and every callback result at run time** — rejected: the types and the runtime would be two sets of rules.

**Consequences.**

- A `countTokens` that returns a bad number gives a bad result, not an error.

<h3 id="d-002">⚖️ chunk/D-002 · chunkMarkdown reads top-level blocks only</h3>

<img src="https://img.shields.io/badge/STATUS_-_ACCEPTED-16a34a?style=for-the-badge&labelColor=353535" alt="Status: accepted" /> decided 2026-12-19, accepted by the Owner: "Top-level blocks only"

**Source.** The Owner chose "Top-level blocks only" when asked how much Markdown structure `chunkMarkdown` should understand.

**Context.** Keeping a fence or a table intact inside a list item or a quote, at any depth, and reopening a split fence with the right indent and quote markers, needs a parser that tracks every open container.

**Decision.** `chunkMarkdown` and `truncateMarkdownToTokens` tell four kinds of block apart, at the left margin: a heading, a fenced code block, a table, and text up to the next blank line. A fence or a table inside a list item or a quote is part of that item's text.

**Options.**

- **Top-level blocks** — chosen. Short code that handles the documents people write most.
- **Full nesting** — rejected by the Owner: it keeps a large parser.
- **Headings only** — rejected by the Owner: a code block could be cut anywhere.

**Consequences.**

- A code block inside a list item can be cut in the middle, like any other text.

<h3 id="d-003">⚖️ chunk/D-003 · Truncation keeps whole blocks, then the sentences of a text block</h3>

<img src="https://img.shields.io/badge/STATUS_-_ACCEPTED-16a34a?style=for-the-badge&labelColor=353535" alt="Status: accepted" /> decided 2026-12-19, accepted by the Owner: "Whole blocks, last paragraph cut at a sentence"

**Source.** The Owner chose "Whole blocks, last paragraph cut at a sentence" when asked how `truncateMarkdownToTokens` should cut.

**Context.** A truncated document could also keep the first lines of a code block or the first rows of a table, which needs a rule for how few lines are worth keeping.

**Decision.** `truncateMarkdownToTokens` keeps every whole block that fits with the marker. When the first block that does not fit is text, it keeps the sentences of it that fit. A fence, a table or a heading that does not fit is left out whole. It takes `markdown`, `maxTokens`, `countTokens`, `locale` and `marker`.

**Options.**

- **Whole blocks, then sentences** — chosen.
- **Whole blocks only** — rejected by the Owner.
- **Partial fences with a `minimumCodeLines` option** — rejected by the Owner.

**Consequences.**

- A document that starts with a code block too big for the limit gives the marker alone.

<h3 id="d-004">⚖️ chunk/D-004 · The chunk functions take four options</h3>

<img src="https://img.shields.io/badge/STATUS_-_ACCEPTED-16a34a?style=for-the-badge&labelColor=353535" alt="Status: accepted" /> decided 2026-12-19, accepted by the Owner: "Drop preset, keep locale"

**Source.** The Owner chose "Drop preset, keep locale" when asked which options stay.

**Context.** A preset named two numbers the caller can pass, and added an order of precedence between the preset and the explicit sizes.

**Decision.** `chunkText` and `chunkMarkdown` take `maxTokens` (800), `overlapTokens` (15% of `maxTokens`, rounded down), `countTokens` (`estimateTokenCount`) and `locale` (`"en"`).

**Options.**

- **Four options** — chosen.
- **Also `preset`** — rejected by the Owner: a preset is two numbers.
- **Without `locale`** — rejected by the Owner: sentence and word boundaries depend on the language.

**Consequences.**

- A caller who wants the same sizes everywhere writes a small wrapper function.

<br />

<h2 id="open-questions">❓ Open questions</h2>

- ✅ **Q-001 — Should a chunk carry its position, and should the names of the earlier package stay?** Raised 2026-12-19. The earlier chunk had an `index` field, `chunkMarkdown` took its document as `text`, the truncation result called its count `estimatedTokens`, and `marker` could be `null`. Answered by the Owner on 2026-12-19: "Keep all the defaults you applied". Applied: a chunk has no `index`, because it is its position in the returned array; `chunkMarkdown` takes `markdown`, as `truncateMarkdownToTokens` does; the result field is `tokenCount`, as on a chunk; and a marker that returns `""` adds nothing, so there is no `null`. Recorded in the public types.
- ✅ **Q-002 — What should happen to a fence or a table too big for one chunk?** Raised 2026-12-19. Answered by the Owner on 2026-12-19: "Keep all the defaults you applied". Applied: it becomes chunks of its own, each a complete fence or a table with its header rows, joined with nothing around them and repeating nothing from the chunk before. When a single character does not fit beside its opening and closing lines or its header rows, it is cut like text. Recorded as a `@decision` line on `chunkMarkdown`.
- ✅ **Q-003 — What should a `maxTokens` too small for one character do?** Raised 2026-12-19. Answered by the Owner on 2026-12-19: "Keep all the defaults you applied". Applied: `RangeError`, because returning a chunk above the limit would break the one promise callers rely on. Recorded as a `@decision` line on `chunkText` and on `chunkMarkdown`.
- ✅ **Q-004 — Should packing save calls to `countTokens`?** Raised 2026-12-19. The earlier package searched for the longest group that fits with a doubling search and a bisection. Answered by the Owner on 2026-12-19: "Keep all the defaults you applied". Applied: no; a chunk grows one piece at a time and the growing text is counted each time, which is at most a few dozen counts for a chunk of sentences. Recorded as a `@decision` line on `packAtoms`.
- ✅ **Q-005 — How exact should the marker's token number be?** Raised 2026-12-19. Answered by the Owner on 2026-12-19: "Keep all the defaults you applied". Applied: `omitted.tokens` is the document's count minus the kept part's count, which costs no extra count of the part left out; the default marker writes it with a `~`. Recorded as a `@decision` line on `truncateMarkdownToTokens`.

<br />

<h2 id="tasks">✅ Tasks</h2>

<!-- BEGIN GENERATED tasks: do not edit by hand, run `pnpm tasks` -->

> 🤖 Generated from the task files by `pnpm tasks`. Do not edit by hand.

No tasks yet.

<!-- END GENERATED tasks -->

<br />

<h2 id="zoom">🔭 Zoom</h2>

- Up: [brain](../../README.md) · [product](../../product.md)
- Manual: the chapters of [`project/chunk`](../../../project/chunk/README.md) that describe this module
