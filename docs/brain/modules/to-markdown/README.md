---
id: to-markdown
type: module
code: [packages/to-markdown/]
graph: [dir:packages/to-markdown]
updated: 2026-12-10
---

<div align="center">
<h1 align="center">📝 To Markdown 📝</h1>

<h3 align="center">Converts HTML to clean Markdown for LLM prompts and RAG.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/MODULE-2563eb?style=for-the-badge&labelColor=353535" alt="Module" />
    <img src="https://img.shields.io/badge/VERIFIED-16a34a?style=for-the-badge&labelColor=353535" alt="Verified" />
</p>
</div>

<br />

> [!NOTE]
> **Written from the code, the README and `FUNCTIONS.md` on 2026-12-10.** Published as a library; nothing is released yet (version 0.0.0). The package's own README and `FUNCTIONS.md` list every function; this page says what the package is for, where its code is and what an agent must know before editing it. The reader's version is the manual in [`project/to-markdown`](../../../project/to-markdown/README.md).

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

Callers turn HTML into Markdown that reads well in a prompt, with the same output in Node, browsers, Deno, Bun and Workers.

1. `toMarkdown` is pure TypeScript with no DOM, no native or WebAssembly build and no async setup.
2. Text is escaped only where a character could start Markdown syntax, so `snake_case` and `2 * 3` stay as written.
3. Lists, blockquotes, fenced code, definition lists and GFM tables convert; an `llm` preset and a token-budget trim (from `@sgx4u/chunk`) are built in.
4. `createMarkdownConverter(config)` binds defaults.

**Done when:** the checklist in [verification](../verification/README.md#checklist) passed on 2026-12-03, and the manual in [`project/to-markdown`](../../../project/to-markdown/README.md) matches the code.

<br />

<h2 id="code">🧩 Code</h2>

```text
packages/to-markdown/package.json      name @sgx4u/to-markdown, exports, scripts
packages/to-markdown/src/              one folder per function: <name>.ts, <name>.type.ts, <name>.test.ts, <name>.md
packages/to-markdown/FUNCTIONS.md      one row per export, with a link to its guide
packages/to-markdown/README.md         what it is, install, usage and the full list of exports
packages/to-markdown/vitest.config.ts  tests and the coverage threshold
packages/to-markdown/tsdown.config.ts  the build
```

Entry points (`exports` in `package.json`):

- `@sgx4u/to-markdown` — `toMarkdown` and `createMarkdownConverter`.

Areas of the code, as they appear in the README: Conversion, Presets and token budget, Conventions.

<br />

<h2 id="rules">📏 Rules</h2>

- Follow the toolkit's package rules in [AGENTS.md](../../../../AGENTS.md#project-rules) and the `sgx4u-package-development` skill: universal runtime, one folder per function with `.ts`, `.type.ts`, `.test.ts` and `.md`, a row in `FUNCTIONS.md`, declarations in top-down order.
- Names and types follow [verification/D-001](../verification/README.md#d-001) and [D-002](../verification/README.md#d-002): abbreviations are ordinary words, public shapes are `type`.
- Do not add a changeset, bump the version or edit `release.yml`: changesets start with the first public release.
- Reuses `@sgx4u/chunk`, `@sgx4u/string` rather than copying its code (V-12 in the [checklist](../verification/README.md#checklist)).
- Invariants that apply here: I-12, I-13 → [product](../../product.md#invariants).

<br />

<h2 id="decisions">⚖️ Decisions</h2>

None are recorded for this package alone. The decisions that govern it are repo-wide and live in [verification](../verification/README.md#decisions): [D-001](../verification/README.md#d-001) names, [D-002](../verification/README.md#d-002) types, [D-003](../verification/README.md#d-003) the stop rule and [D-004](../verification/README.md#d-004) CI. Design facts the code already shows (for example the behaviours in the Goal) are not written as decisions here, because the sources do not show that the Owner decided them; the Owner may accept them later.

<br />

<h2 id="verification">🔍 Verification status</h2>

✅ **Verified on 2026-12-03** ([#198](https://github.com/sgx4u/toolkit/pull/198), [#204](https://github.com/sgx4u/toolkit/pull/204)), by the Owner's seven review phases and the final gate on `develop`: 467 tests, 100% coverage. The full record is in [T-001](./T-001-verify-to-markdown.md). Do not review this package again from the start: the verification harness ([verification/T-003](../verification/T-003-behaviour-checks.md)) re-runs the checks that exist now, and a failure there opens a **new** task in this module.

Known gaps:

- the empty-link property fails at 100 times its usual number of runs, because the test misreads correct output ([T-002](./T-002-empty-link-property.md))

<br />

<h2 id="history">📜 History</h2>

What merged into `develop` for this package, from the pull request titles (11 pull requests). Read it for the story; the code and the decisions above are the truth.

| Date       | Pull request                                      | Title                                                                        |
| ---------- | ------------------------------------------------- | ---------------------------------------------------------------------------- |
| 2026-12-02 | [#111](https://github.com/sgx4u/toolkit/pull/111) | feat(to-markdown): add core HTML-to-Markdown conversion                      |
| 2026-12-02 | [#112](https://github.com/sgx4u/toolkit/pull/112) | feat(to-markdown): add lists, blockquotes, fenced code, and definition lists |
| 2026-12-02 | [#113](https://github.com/sgx4u/toolkit/pull/113) | feat(to-markdown): convert GFM tables                                        |
| 2026-12-02 | [#114](https://github.com/sgx4u/toolkit/pull/114) | feat(to-markdown): add the llm preset                                        |
| 2026-12-02 | [#116](https://github.com/sgx4u/toolkit/pull/116) | feat(to-markdown): trim to a token budget and add createMarkdownConverter    |
| 2026-12-02 | [#120](https://github.com/sgx4u/toolkit/pull/120) | refactor(to-markdown): read link schemes with the shared string helper       |
| 2026-12-02 | [#132](https://github.com/sgx4u/toolkit/pull/132) | Add a locale option to truncateMarkdownToTokens                              |
| 2026-12-03 | [#168](https://github.com/sgx4u/toolkit/pull/168) | fix(to-markdown): second review pass, nine Markdown round-trip defects       |
| 2026-12-03 | [#169](https://github.com/sgx4u/toolkit/pull/169) | refactor(to-markdown): move-only reorder of render-table.ts                  |
| 2026-12-03 | [#198](https://github.com/sgx4u/toolkit/pull/198) | Reach 100% to-markdown coverage, and reorder two helper files                |
| 2026-12-03 | [#204](https://github.com/sgx4u/toolkit/pull/204) | Write abbreviations as ordinary words in @sgx4u/to-markdown names            |

<br />

<h2 id="tasks">✅ Tasks</h2>

<!-- BEGIN GENERATED tasks: do not edit by hand, run `pnpm codemap` -->

> 🤖 Generated from the task files by `pnpm codemap`. Do not edit by hand.

| ID                                                 | Task                      | Depends on | Status  |
| -------------------------------------------------- | ------------------------- | ---------- | ------- |
| [to-markdown/T-001](./T-001-verify-to-markdown.md) | Verify @sgx4u/to-markdown | —          | ✅ done |

<!-- END GENERATED tasks -->

<br />

<h2 id="zoom">🔭 Zoom</h2>

- Up: [brain](../../README.md) · [product](../../product.md)
- Manual: the chapters of [`project/`](../../../project/README.md) that describe this module
- Graph: the `dir:` node of this module's folder in `docs/graph/` once codemap maps it
