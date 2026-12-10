---
id: array
type: module
code: [packages/array/]
graph: [dir:packages/array]
updated: 2026-12-11
---

<div align="center">
<h1 align="center">🧺 Array 🧺</h1>

<h3 align="center">Immutable array helpers for everyday data work.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/MODULE-2563eb?style=for-the-badge&labelColor=353535" alt="Module" />
</p>
</div>

<br />

> [!NOTE]
> **Written from the code, the README and `FUNCTIONS.md` on 2026-12-10.** Published as a library; nothing is released yet (version 0.0.0). The package's own README and `FUNCTIONS.md` list every function; this page says what the package is for, where its code is and what an agent must know before editing it. The reader's version is the manual in [`project/array`](../../../project/array/README.md).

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

Callers copy, group, sort, diff and sample arrays without ever mutating the input.

1. Every function that returns an array returns a new one; holes read as `undefined`.
2. A function takes one value directly, or one flat object when it needs several; some also accept the bare array when the other fields have defaults.
3. A value that is not an array where one is required returns `undefined`; `is*` and `has*` return `false` and never throw; the README's throw list names every function that does throw.
4. Equality is SameValueZero unless the caller passes `equals`; `by` is one property key or a function, and dotted paths are not paths.
5. `createArray(config)` binds defaults into every root function; the root entry, `./async` and `./combinatorics` keep async iteration and combinatorics out of the bundle of a caller who does not use them.

**Out of scope:** Deep paths such as `"address.city"`: they are one property name.
**Done when:** [T-001](./T-001-verify-array.md) is `done`: the package passes every check in the [verification checklist](../verification/README.md#checklist), and the manual in [`project/array`](../../../project/array/README.md) still matches the code.

<br />

<h2 id="code">🧩 Code</h2>

```text
packages/array/package.json      name @sgx4u/array, exports, scripts
packages/array/src/              one folder per function: <name>.ts, <name>.type.ts, <name>.test.ts, <name>.md
packages/array/FUNCTIONS.md      one row per export, with a link to its guide
packages/array/README.md         what it is, install, usage and the full list of exports
packages/array/vitest.config.ts  tests and the coverage threshold
packages/array/tsdown.config.ts  the build
```

Entry points (`exports` in `package.json`):

- `@sgx4u/array` — the synchronous helpers: guards, grouping, sets, sorting, diff, windows, ranges and the `createArray` factory.
- `@sgx4u/array/async` — `mapAsync`, `filterAsync`, `reduceAsync` and the other async iteration helpers.
- `@sgx4u/array/combinatorics` — combinations, permutations, power set, pairs and Cartesian product.

Areas of the code, as they appear in the README: Guards and checks, Grouping, counting and windows, Sets, intersections and differences, Sorting and searching, Diffs and patches between arrays, Async iteration, Combinatorics.

<br />

<h2 id="rules">📏 Rules</h2>

- Follow the toolkit's package rules in [AGENTS.md](../../../../AGENTS.md#project-rules) and the `sgx4u-package-development` skill: universal runtime, one folder per function with `.ts`, `.type.ts`, `.test.ts` and `.md`, a row in `FUNCTIONS.md`, declarations in top-down order.
- Names and types follow [verification/D-001](../verification/README.md#d-001) and [D-002](../verification/README.md#d-002): abbreviations are ordinary words, public shapes are `type`.
- Do not add a changeset, bump the version or edit `release.yml`: changesets start with the first public release.
- ⚠️ Its README says standard abbreviations stay in ALL CAPS; the naming decision of 2026-12-03 says the opposite. The static scan found no exported name that breaks the new rule, so only the README sentence needs correcting during verification.
- Invariants that apply here: I-12, I-13 → [product](../../product.md#invariants).

<br />

<h2 id="decisions">⚖️ Decisions</h2>

None are recorded for this package alone. The decisions that govern it are repo-wide and live in [verification](../verification/README.md#decisions): [D-001](../verification/README.md#d-001) names, [D-002](../verification/README.md#d-002) types, [D-003](../verification/README.md#d-003) the stop rule and [D-004](../verification/README.md#d-004) CI. Design facts the code already shows (for example the behaviours in the Goal) are not written as decisions here, because the sources do not show that the Owner decided them; the Owner may accept them later.

<br />

<h2 id="verification">🔍 Verification status</h2>

⬜ **Not verified yet.** [T-001](./T-001-verify-array.md) holds the checklist for this package and cannot start before [verification/T-003](../verification/T-003-behaviour-checks.md).

Known gaps from the static scan of 2026-12-10, updated by the review of 2026-12-11 (branch `review/array`):

- ~~coverage threshold is lines 90, branches 84~~: the threshold is now 100 on lines, branches, functions and statements, and coverage meets it
- the rest of the checklist (`pnpm verify:package`, the options contract test, the large fuzz run, the browser smoke) still waits on [verification/T-001](../verification/T-001-verify-package-command.md) and [T-003](../verification/T-003-behaviour-checks.md)

<br />

<h2 id="history">📜 History</h2>

What merged into `develop` for this package, from the pull request titles (10 pull requests). Read it for the story; the code and the decisions above are the truth.

| Date       | Pull request                                      | Title                                                                                                  |
| ---------- | ------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| 2026-11-28 | [#35](https://github.com/sgx4u/toolkit/pull/35)   | feat(array): add the immutable @sgx4u/array library                                                    |
| 2026-11-28 | [#41](https://github.com/sgx4u/toolkit/pull/41)   | Make drop and dropLast return the input unchanged for a count of 0                                     |
| 2026-11-30 | [#48](https://github.com/sgx4u/toolkit/pull/48)   | refactor(array): bring @sgx4u/array up to package standards                                            |
| 2026-11-30 | [#61](https://github.com/sgx4u/toolkit/pull/61)   | refactor(array): improve @sgx4u/array code quality                                                     |
| 2026-11-30 | [#75](https://github.com/sgx4u/toolkit/pull/75)   | Correct the async helpers’ rejection and visitation docs                                               |
| 2026-11-30 | [#82](https://github.com/sgx4u/toolkit/pull/82)   | Add property tests for array helper identities                                                         |
| 2026-11-30 | [#103](https://github.com/sgx4u/toolkit/pull/103) | fix(array,retry): throw errors in one expected-received shape                                          |
| 2026-12-03 | [#136](https://github.com/sgx4u/toolkit/pull/136) | Skip the shared prefix before the LCS table in @sgx4u/array, and name every thrown error in its guides |
| 2026-12-03 | [#137](https://github.com/sgx4u/toolkit/pull/137) | Order @sgx4u/array declarations caller first, then callees (move-only)                                 |
| 2026-12-03 | [#178](https://github.com/sgx4u/toolkit/pull/178) | refactor(array): define keyed helpers and sequence helpers after their callers                         |

<br />

<h2 id="tasks">✅ Tasks</h2>

<!-- BEGIN GENERATED tasks: do not edit by hand, run `pnpm codemap` -->

> 🤖 Generated from the task files by `pnpm codemap`. Do not edit by hand.

| ID                                     | Task                | Depends on         | Status  |
| -------------------------------------- | ------------------- | ------------------ | ------- |
| [array/T-001](./T-001-verify-array.md) | Verify @sgx4u/array | verification/T-003 | ⬜ todo |

<!-- END GENERATED tasks -->

<br />

<h2 id="zoom">🔭 Zoom</h2>

- Up: [brain](../../README.md) · [product](../../product.md)
- Manual: the chapters of [`project/`](../../../project/README.md) that describe this module
- Graph: the `dir:` node of this module's folder in `docs/graph/` once codemap maps it
