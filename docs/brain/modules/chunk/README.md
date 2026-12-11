---
id: chunk
type: module
code: [packages/chunk/]
graph: [dir:packages/chunk]
updated: 2026-12-12
---

<div align="center">
<h1 align="center">✂️ Chunk ✂️</h1>

<h3 align="center">Splits text and Markdown into token-bounded chunks and trims Markdown to a token budget.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/MODULE-2563eb?style=for-the-badge&labelColor=353535" alt="Module" />
</p>
</div>

<br />

> [!NOTE]
> **Written from the code, the README and `FUNCTIONS.md` on 2026-12-10.** Published as a library; nothing is released yet (version 0.0.0). The package's own README and `FUNCTIONS.md` list every function; this page says what the package is for, where its code is and what an agent must know before editing it. The reader's version is the manual in [`project/chunk`](../../../project/chunk/README.md).

<br />

<h2 id="table-of-contents">📑 Table of contents</h2>

- [Goal](#goal)
- [Code](#code)
- [Rules](#rules)
- [Decisions](#decisions)
- [Verification status](#verification)
- [History](#history)
- [Tasks](#tasks)
- [Zoom](#zoom)

<br />

<h2 id="goal">🎯 Goal</h2>

Callers split text or Markdown into pieces that stay under a token ceiling, or trim a Markdown document to a token budget, with the tokenizer of their choice.

1. `chunkText` and `chunkMarkdown` return chunks under `maxTokens`, each with UTF-16 source offsets and, for Markdown, the heading path.
2. The caller passes the tokenizer as `countTokens`; the package bundles none, and `estimateTokenCount` is the toolkit's one rough estimate.
3. `truncateMarkdownToTokens` trims a document to a budget and is the toolkit's single home for that job (`@sgx4u/to-markdown` imports it).
4. `createChunker` binds defaults; a `preset` and an explicit `maxTokens` follow the precedence fixed in #194.

**Out of scope:** Bundling a tokenizer.
**Done when:** [T-001](./T-001-verify-chunk.md) is `done`: the package passes every check in the [verification checklist](../verification/README.md#checklist), and the manual in [`project/chunk`](../../../project/chunk/README.md) still matches the code.

<br />

<h2 id="code">🧩 Code</h2>

```text
packages/chunk/package.json      name @sgx4u/chunk, exports, scripts
packages/chunk/src/              one folder per function: <name>.ts, <name>.type.ts, <name>.test.ts, <name>.md
packages/chunk/FUNCTIONS.md      one row per export, with a link to its guide
packages/chunk/README.md         what it is, install, usage and the full list of exports
packages/chunk/vitest.config.ts  tests and the coverage threshold
packages/chunk/tsdown.config.ts  the build
```

Entry points (`exports` in `package.json`):

- `@sgx4u/chunk` — `chunkText`, `chunkMarkdown`, `createChunker`, `estimateTokenCount`, `truncateMarkdownToTokens`.

Areas of the code, as they appear in the README: Token estimate, Chunks, Truncation, The factory.

<br />

<h2 id="rules">📏 Rules</h2>

- Follow the toolkit's package rules in [AGENTS.md](../../../../AGENTS.md#project-rules) and the `sgx4u-package-development` skill: universal runtime, one folder per function with `.ts`, `.type.ts`, `.test.ts` and `.md`, a row in `FUNCTIONS.md`, declarations in top-down order.
- Names and types follow [verification/D-001](../verification/README.md#d-001) and [D-002](../verification/README.md#d-002): abbreviations are ordinary words, public shapes are `type`.
- Do not add a changeset, bump the version or edit `release.yml`: changesets start with the first public release.
- ⚠️ `@sgx4u/to-markdown` depends on this package. Run their tests as well when a function here changes.
- Invariants that apply here: I-12, I-13 → [product](../../product.md#invariants).

<br />

<h2 id="decisions">⚖️ Decisions</h2>

None are recorded for this package alone. The decisions that govern it are repo-wide and live in [verification](../verification/README.md#decisions): [D-001](../verification/README.md#d-001) names, [D-002](../verification/README.md#d-002) types, [D-003](../verification/README.md#d-003) the stop rule and [D-004](../verification/README.md#d-004) CI. Design facts the code already shows (for example the behaviours in the Goal) are not written as decisions here, because the sources do not show that the Owner decided them; the Owner may accept them later.

<br />

<h2 id="verification">🔍 Verification status</h2>

⬜ **Not verified yet.** [T-001](./T-001-verify-chunk.md) holds the checklist for this package and cannot start before [verification/T-003](../verification/T-003-behaviour-checks.md).

Known gaps from the static scan of 2026-12-10, updated after the package review:

- Coverage is 100 on lines, branches, functions and statements, and `packages/chunk/vitest.config.ts` requires 100 on all four. The defensive checks that normal documents could not reach were removed. The 19 `interface` declarations are now `type` aliases.
- A review on 2026-12-12 fixed the Markdown parser and the chunkers: a list item no longer swallows the blocks after a blank line, a GFM delimiter row with one hyphen per cell is a table, a heading is never cut after other content, a fence inside a list item or blockquote is reopened and re-closed with its prefix (and truncation never leaves it open), chunks that are only whitespace are dropped, and the overlap search stops at the first boundary over its limit. A follow-up pass found fences in nested quotes, measured tabs at column stops of 4, applied the CommonMark rule for five or more spaces after a list marker, and stopped `\\|` from escaping a table pipe.
- Two quotes separated only by a blank line are read as one blockquote, where CommonMark reads two. A fence that opens in the first is then closed in the second. Fences stay balanced, so chunking and truncation are not affected.

<br />

<h2 id="history">📜 History</h2>

What merged into `develop` for this package, from the pull request titles (8 pull requests). Read it for the story; the code and the decisions above are the truth.

| Date       | Pull request                                      | Title                                                                          |
| ---------- | ------------------------------------------------- | ------------------------------------------------------------------------------ |
| 2026-11-30 | [#67](https://github.com/sgx4u/toolkit/pull/67)   | feat(chunk): add @sgx4u/chunk                                                  |
| 2026-12-02 | [#118](https://github.com/sgx4u/toolkit/pull/118) | fix(chunk): trim to a token budget in linear time                              |
| 2026-12-02 | [#131](https://github.com/sgx4u/toolkit/pull/131) | Pack chunk pieces by bisection so a large maxTokens stays fast                 |
| 2026-12-02 | [#132](https://github.com/sgx4u/toolkit/pull/132) | Add a locale option to truncateMarkdownToTokens                                |
| 2026-12-03 | [#161](https://github.com/sgx4u/toolkit/pull/161) | fix(chunk): keep words and CRLF fences intact, make packing near-linear        |
| 2026-12-03 | [#162](https://github.com/sgx4u/toolkit/pull/162) | refactor(chunk): order resolve-chunk-options helpers callers first (move-only) |
| 2026-12-03 | [#192](https://github.com/sgx4u/toolkit/pull/192) | refactor(chunk): define helpers after their callers in three markdown files    |
| 2026-12-03 | [#194](https://github.com/sgx4u/toolkit/pull/194) | fix(chunk): keep an explicit token budget when a later preset is set           |

<br />

<h2 id="tasks">✅ Tasks</h2>

<!-- BEGIN GENERATED tasks: do not edit by hand, run `pnpm codemap` -->

> 🤖 Generated from the task files by `pnpm codemap`. Do not edit by hand.

| ID                                     | Task                | Depends on         | Status  |
| -------------------------------------- | ------------------- | ------------------ | ------- |
| [chunk/T-001](./T-001-verify-chunk.md) | Verify @sgx4u/chunk | verification/T-003 | ⬜ todo |

<!-- END GENERATED tasks -->

<br />

<h2 id="zoom">🔭 Zoom</h2>

- Up: [brain](../../README.md) · [product](../../product.md)
- Manual: the chapters of [`project/`](../../../project/README.md) that describe this module
- Graph: the `dir:` node of this module's folder in `docs/graph/` once codemap maps it
