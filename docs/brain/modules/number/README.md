---
id: number
type: module
code: [packages/number/]
graph: [dir:packages/number]
updated: 2026-12-10
---

<div align="center">
<h1 align="center">🔢 Number 🔢</h1>

<h3 align="center">Checks, parses, rounds, formats, and compares numbers.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/MODULE-2563eb?style=for-the-badge&labelColor=353535" alt="Module" />
</p>
</div>

<br />

> [!NOTE]
> **Written from the code, the README and `FUNCTIONS.md` on 2026-12-10.** Published as a library; nothing is released yet (version 1.0.0). The package's own README and `FUNCTIONS.md` list every function; this page says what the package is for, where its code is and what an agent must know before editing it. The reader's version is the manual in [`project/number`](../../../project/number/README.md).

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

Callers check, parse, round, format and compare numbers, do everyday decimal arithmetic without float artefacts, and get statistics, seeded random values, base conversion and Roman numerals.

1. A function takes one value, or one flat object using the same argument names everywhere (`value`, `values`, `first`/`second`, `lower`/`upper`, `locale`, `currency`, `roundingMode`, `precision`).
2. Functions take `number` or, when the name says so, `bigint`; strings are never coerced, so callers parse first with `parseNumber` or `parseLocaleNumber`.
3. Invalid input returns `undefined`, `is*` returns `false`, and the functions that throw (for example the random and range helpers) say so in the README and name the argument and the value received.
4. `addPrecise` and its siblings scale decimal text to integers and back for everyday values such as money; `roundNumber` uses the `Intl.NumberFormat` rounding mode names.
5. `createNumber(config)` returns a frozen object with every root function; number-to-words lives on the `./words/en` and `./words/en-IN` subpaths.

**Out of scope:** A decimal type: the precise helpers are for everyday values such as money to a few places.
**Done when:** [T-001](./T-001-verify-number.md) is `done`: the package passes every check in the [verification checklist](../verification/README.md#checklist), and the manual in [`project/number`](../../../project/number/README.md) still matches the code.

<br />

<h2 id="code">🧩 Code</h2>

```text
packages/number/package.json      name @sgx4u/number, exports, scripts
packages/number/src/              one folder per function: <name>.ts, <name>.type.ts, <name>.test.ts, <name>.md
packages/number/FUNCTIONS.md      one row per export, with a link to its guide
packages/number/README.md         what it is, install, usage and the full list of exports
packages/number/vitest.config.ts  tests and the coverage threshold
packages/number/tsdown.config.ts  the build
```

Entry points (`exports` in `package.json`):

- `@sgx4u/number` — checks, parsing, rounding, precise arithmetic, formatting, statistics, random, bases, Roman numerals, BigInt helpers and the `createNumber` factory.
- `@sgx4u/number/words/en` — number, ordinal and currency words in English.
- `@sgx4u/number/words/en-IN` — the same in Indian English (lakh and crore).

Areas of the code, as they appear in the README: Checks and parsing, Rounding, Precise arithmetic, Formatting, Statistics, Random values, Bases and Roman numerals.

<br />

<h2 id="rules">📏 Rules</h2>

- Follow the toolkit's package rules in [AGENTS.md](../../../../AGENTS.md#project-rules) and the `sgx4u-package-development` skill: universal runtime, one folder per function with `.ts`, `.type.ts`, `.test.ts` and `.md`, a row in `FUNCTIONS.md`, declarations in top-down order.
- Names and types follow [verification/D-001](../verification/README.md#d-001) and [D-002](../verification/README.md#d-002): abbreviations are ordinary words, public shapes are `type`.
- Do not add a changeset, bump the version or edit `release.yml`: changesets start with the first public release.
- Invariants that apply here: I-12, I-13 → [product](../../product.md#invariants).

<br />

<h2 id="decisions">⚖️ Decisions</h2>

None are recorded for this package alone. The decisions that govern it are repo-wide and live in [verification](../verification/README.md#decisions): [D-001](../verification/README.md#d-001) names, [D-002](../verification/README.md#d-002) types, [D-003](../verification/README.md#d-003) the stop rule and [D-004](../verification/README.md#d-004) CI. Design facts the code already shows (for example the behaviours in the Goal) are not written as decisions here, because the sources do not show that the Owner decided them; the Owner may accept them later.

<br />

<h2 id="verification">🔍 Verification status</h2>

⬜ **Not verified yet.** [T-001](./T-001-verify-number.md) holds the checklist for this package and cannot start before [verification/T-003](../verification/T-003-behaviour-checks.md).

Known gaps from the static scan of 2026-12-10:

- coverage threshold is lines 90, branches 84 (functions and statements not set); it must be 100 on all four
- 2 exported names with a capital-letter run (for example `getZScore`, `isNaNNumber`); see [D-001](../verification/README.md#d-001)
- two properties fail at 100 times their usual number of runs (2026-12-12, committed seeds): `interpolateLinear({ start: 0, end: -0, amount: 1 })` returns `0` and not `-0`, and "recovers a fraction close to the original finite number" fails for `-0.000005`, where the nearest fraction with a denominator up to 1000 is 0 and the test allows less than 0.000005

<br />

<h2 id="history">📜 History</h2>

What merged into `develop` for this package, from the pull request titles (10 pull requests). Read it for the story; the code and the decisions above are the truth.

| Date       | Pull request                                      | Title                                                                                              |
| ---------- | ------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| 2026-11-28 | [#34](https://github.com/sgx4u/toolkit/pull/34)   | Add @sgx4u/number                                                                                  |
| 2026-11-30 | [#53](https://github.com/sgx4u/toolkit/pull/53)   | refactor(number): bring @sgx4u/number up to package standards                                      |
| 2026-11-30 | [#58](https://github.com/sgx4u/toolkit/pull/58)   | refactor(number): improve @sgx4u/number code quality                                               |
| 2026-11-30 | [#72](https://github.com/sgx4u/toolkit/pull/72)   | List every RangeError the number random and range functions throw                                  |
| 2026-11-30 | [#89](https://github.com/sgx4u/toolkit/pull/89)   | Tighten number tests by dropping duplicates and covering thin helpers                              |
| 2026-12-01 | [#107](https://github.com/sgx4u/toolkit/pull/107) | fix(number): throw errors in one expected-received shape                                           |
| 2026-12-03 | [#146](https://github.com/sgx4u/toolkit/pull/146) | Fix @sgx4u/number rounding, mean, byte sizes, and currency signs (review 1/2)                      |
| 2026-12-03 | [#147](https://github.com/sgx4u/toolkit/pull/147) | Fix @sgx4u/number interpolation, random, quantile, base, and Roman numeral edge cases (review 2/2) |
| 2026-12-03 | [#148](https://github.com/sgx4u/toolkit/pull/148) | refactor(number): order function declarations callers first (move-only)                            |
| 2026-12-03 | [#176](https://github.com/sgx4u/toolkit/pull/176) | refactor(number): define parse-text and random-source helpers after their callers                  |

<br />

<h2 id="tasks">✅ Tasks</h2>

<!-- BEGIN GENERATED tasks: do not edit by hand, run `pnpm codemap` -->

> 🤖 Generated from the task files by `pnpm codemap`. Do not edit by hand.

| ID                                       | Task                 | Depends on         | Status  |
| ---------------------------------------- | -------------------- | ------------------ | ------- |
| [number/T-001](./T-001-verify-number.md) | Verify @sgx4u/number | verification/T-003 | ⬜ todo |

<!-- END GENERATED tasks -->

<br />

<h2 id="zoom">🔭 Zoom</h2>

- Up: [brain](../../README.md) · [product](../../product.md)
- Manual: the chapters of [`project/`](../../../project/README.md) that describe this module
- Graph: the `dir:` node of this module's folder in `docs/graph/` once codemap maps it
