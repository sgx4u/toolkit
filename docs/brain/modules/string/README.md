---
id: string
type: module
code: [packages/string/]
graph: [dir:packages/string]
updated: 2026-12-10
---

<div align="center">
<h1 align="center">🔤 String 🔤</h1>

<h3 align="center">Grapheme-safe string helpers with no runtime dependencies.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/MODULE-2563eb?style=for-the-badge&labelColor=353535" alt="Module" />
</p>
</div>

<br />

> [!NOTE]
> **Written from the code, the README and `FUNCTIONS.md` on 2026-12-10.** Published as a library; nothing is released yet (version 0.0.0). The package's own README and `FUNCTIONS.md` list every function; this page says what the package is for, where its code is and what an agent must know before editing it. The reader's version is the manual in [`project/string`](../../../project/string/README.md).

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

Callers work with strings by graphemes by default: case, width, slicing, validation, encoding and formatting, plus transliteration, HTML entities and an HTML parser on subpaths.

1. Length, slice, pad, truncate and case conversion use `Intl.Segmenter` unless a call asks for code points or code units.
2. Invalid input returns `undefined`, `is*` returns `false`, and a throw is reserved for a wrong option type or a number or enum that would make `undefined` look like a result.
3. A function takes one value or one flat object with options spread in it; `(value, options)` is never the shape.
4. The root entry stays small: transliteration tables, the named HTML entity table, the HTML tokenizer and tree builder, and country postal and VAT checks live on subpaths.

**Done when:** [T-001](./T-001-verify-string.md) is `done`: the package passes every check in the [verification checklist](../verification/README.md#checklist), and the manual in [`project/string`](../../../project/string/README.md) still matches the code.

<br />

<h2 id="code">🧩 Code</h2>

```text
packages/string/package.json      name @sgx4u/string, exports, scripts
packages/string/src/              one folder per function: <name>.ts, <name>.type.ts, <name>.test.ts, <name>.md
packages/string/FUNCTIONS.md      one row per export, with a link to its guide
packages/string/README.md         what it is, install, usage and the full list of exports
packages/string/vitest.config.ts  tests and the coverage threshold
packages/string/tsdown.config.ts  the build
```

Entry points (`exports` in `package.json`):

- `@sgx4u/string` — case, width, slicing, counting, escaping, encoding, validation, formatting and the `createString` factory.
- `@sgx4u/string/transliterate` — transliteration tables and slugs.
- `@sgx4u/string/html-entities` — HTML entity escape and unescape with the full named table.
- `@sgx4u/string/html-parser` — `tokenizeHTML`, `parseHTMLFragment` and the URL scheme helper, shared by `sanitize` and `to-markdown`.
- `@sgx4u/string/validators/locale` — postal code and VAT checks per country.

Areas of the code, as they appear in the README: Case and formatting, Width and slicing, Counting, Escaping and encoding, Validation, Similarity and comparison.

<br />

<h2 id="rules">📏 Rules</h2>

- Follow the toolkit's package rules in [AGENTS.md](../../../../AGENTS.md#project-rules) and the `sgx4u-package-development` skill: universal runtime, one folder per function with `.ts`, `.type.ts`, `.test.ts` and `.md`, a row in `FUNCTIONS.md`, declarations in top-down order.
- Names and types follow [verification/D-001](../verification/README.md#d-001) and [D-002](../verification/README.md#d-002): abbreviations are ordinary words, public shapes are `type`.
- Do not add a changeset, bump the version or edit `release.yml`: changesets start with the first public release.
- ⚠️ `@sgx4u/india`, `@sgx4u/redact`, `@sgx4u/sanitize`, `@sgx4u/to-markdown` depend on this package. Run their tests as well when a function here changes.
- Invariants that apply here: I-12, I-13 → [product](../../product.md#invariants).

<br />

<h2 id="decisions">⚖️ Decisions</h2>

None are recorded for this package alone. The decisions that govern it are repo-wide and live in [verification](../verification/README.md#decisions): [D-001](../verification/README.md#d-001) names, [D-002](../verification/README.md#d-002) types, [D-003](../verification/README.md#d-003) the stop rule and [D-004](../verification/README.md#d-004) CI. Design facts the code already shows (for example the behaviours in the Goal) are not written as decisions here, because the sources do not show that the Owner decided them; the Owner may accept them later.

<br />

<h2 id="verification">🔍 Verification status</h2>

⬜ **Not verified yet.** [T-001](./T-001-verify-string.md) holds the checklist for this package and cannot start before [verification/T-003](../verification/T-003-behaviour-checks.md).

Known gaps from the static scan of 2026-12-10:

- coverage threshold is lines 90, branches 84 (functions and statements not set); it must be 100 on all four
- 45 exported names with a capital-letter run (for example `decodeBase64URL`, `encodeBase64URL`, `escapeCSV`); see [D-001](../verification/README.md#d-001)

<br />

<h2 id="history">📜 History</h2>

What merged into `develop` for this package, from the pull request titles (19 pull requests). Read it for the story; the code and the decisions above are the truth.

| Date       | Pull request                                      | Title                                                                                                                                      |
| ---------- | ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| 2026-11-28 | [#36](https://github.com/sgx4u/toolkit/pull/36)   | feat(string): add the @sgx4u/string library                                                                                                |
| 2026-11-30 | [#52](https://github.com/sgx4u/toolkit/pull/52)   | refactor(string): bring @sgx4u/string up to package standards                                                                              |
| 2026-11-30 | [#55](https://github.com/sgx4u/toolkit/pull/55)   | refactor(string): improve @sgx4u/string code quality                                                                                       |
| 2026-11-30 | [#73](https://github.com/sgx4u/toolkit/pull/73)   | Correct string comments that contradicted the functions, and complete public @throws                                                       |
| 2026-11-30 | [#86](https://github.com/sgx4u/toolkit/pull/86)   | Assert exact @sgx4u/string test results, seed properties, and reach full coverage                                                          |
| 2026-11-30 | [#91](https://github.com/sgx4u/toolkit/pull/91)   | Encode punycode labels directly so numeric hosts stay labels                                                                               |
| 2026-11-30 | [#95](https://github.com/sgx4u/toolkit/pull/95)   | Map punycode labels with NFKC and reject overlong encoded names                                                                            |
| 2026-11-30 | [#96](https://github.com/sgx4u/toolkit/pull/96)   | Format the string and object guides with Prettier                                                                                          |
| 2026-11-30 | [#99](https://github.com/sgx4u/toolkit/pull/99)   | feat(string): add @sgx4u/string/html-parser for shared HTML tokenizing                                                                     |
| 2026-12-01 | [#108](https://github.com/sgx4u/toolkit/pull/108) | fix(string): throw errors in one expected-received shape                                                                                   |
| 2026-12-02 | [#117](https://github.com/sgx4u/toolkit/pull/117) | feat(string): add an HTML URL scheme helper                                                                                                |
| 2026-12-02 | [#120](https://github.com/sgx4u/toolkit/pull/120) | refactor(to-markdown): read link schemes with the shared string helper                                                                     |
| 2026-12-03 | [#135](https://github.com/sgx4u/toolkit/pull/135) | Return the unrestricted Damerau-Levenshtein distance, skip shared ends in edit distances, and name every thrown error in the string guides |
| 2026-12-03 | [#138](https://github.com/sgx4u/toolkit/pull/138) | Order @sgx4u/string HTML tokenizer and parser declarations caller first (move-only, 1/4)                                                   |
| 2026-12-03 | [#139](https://github.com/sgx4u/toolkit/pull/139) | Order @sgx4u/string function-folder declarations caller first (move-only, 2/4)                                                             |
| 2026-12-03 | [#140](https://github.com/sgx4u/toolkit/pull/140) | Order @sgx4u/string encoding and HTML entity utils caller first (move-only, 3/4)                                                           |
| 2026-12-03 | [#141](https://github.com/sgx4u/toolkit/pull/141) | Order the remaining @sgx4u/string utils caller first (move-only, 4/4)                                                                      |
| 2026-12-03 | [#179](https://github.com/sgx4u/toolkit/pull/179) | refactor(string): define helpers after their callers in ten files                                                                          |
| 2026-12-03 | [#193](https://github.com/sgx4u/toolkit/pull/193) | refactor(string): define helpers after their callers in two HTML files                                                                     |

<br />

<h2 id="tasks">✅ Tasks</h2>

<!-- BEGIN GENERATED tasks: do not edit by hand, run `pnpm codemap` -->

> 🤖 Generated from the task files by `pnpm codemap`. Do not edit by hand.

| ID                                       | Task                 | Depends on         | Status  |
| ---------------------------------------- | -------------------- | ------------------ | ------- |
| [string/T-001](./T-001-verify-string.md) | Verify @sgx4u/string | verification/T-003 | ⬜ todo |

<!-- END GENERATED tasks -->

<br />

<h2 id="zoom">🔭 Zoom</h2>

- Up: [brain](../../README.md) · [product](../../product.md)
- Manual: the chapters of [`project/`](../../../project/README.md) that describe this module
- Graph: the `dir:` node of this module's folder in `docs/graph/` once codemap maps it
