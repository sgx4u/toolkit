---
id: boolean
type: module
code: [packages/boolean/]
graph: [dir:packages/boolean]
updated: 2026-12-12
---

<div align="center">
<h1 align="center">✅ Boolean ✅</h1>

<h3 align="center">Parses, formats, and combines boolean values.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/MODULE-2563eb?style=for-the-badge&labelColor=353535" alt="Module" />
    <img src="https://img.shields.io/badge/VERIFIED-16a34a?style=for-the-badge&labelColor=353535" alt="Verified" />
</p>
</div>

<br />

> [!NOTE]
> **Written from the code, the README and `FUNCTIONS.md` on 2026-12-10.** Published as a library; nothing is released yet (version 1.0.0). The package's own README and `FUNCTIONS.md` list every function; this page says what the package is for, where its code is and what an agent must know before editing it. The reader's version is the manual in [`project/boolean`](../../../project/boolean/README.md).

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

Callers read yes/no style input as a real boolean, write a boolean back as a word in their language, and combine booleans and predicates.

1. `parseBoolean` recognises boolean tokens in 36 locales (35 languages plus English); text that is not a token stays `undefined`, and nothing is coerced with `!!` or mapped to `false` by default.
2. `formatBoolean` writes `true` or `false` as a word in a chosen style and capitalisation, using the same word lists in reverse.
3. Logic helpers combine values and predicates: `all`, `any`, `none`, `xor`, `nand`, `nor`, `xnor`, `implies`, `exactlyOne`, `isMajorityTrue`, `countTrue`, `toggle` and their `*Pass` forms for predicates.
4. `createBoolean({ locale, truthyWords, falsyWords, … })` binds one project-wide setting without changing the global functions; `wordListMode` extends or replaces the built-in words.

**Out of scope:** Registering a whole new language by name (custom words cover that need); coercion of unknown strings.
**Done when:** the checklist in [verification](../verification/README.md#checklist) passed on 2026-12-03, and the manual in [`project/boolean`](../../../project/boolean/README.md) matches the code.

<br />

<h2 id="code">🧩 Code</h2>

```text
packages/boolean/package.json      name @sgx4u/boolean, exports, scripts
packages/boolean/src/              one folder per function: <name>.ts, <name>.type.ts, <name>.test.ts, <name>.md
packages/boolean/FUNCTIONS.md      one row per export, with a link to its guide
packages/boolean/README.md         what it is, install, usage and the full list of exports
packages/boolean/vitest.config.ts  tests and the coverage threshold
packages/boolean/tsdown.config.ts  the build
```

Entry points (`exports` in `package.json`):

- `@sgx4u/boolean` — everything: parsing, formatting, logic, predicates and the `createBoolean` factory.

Areas of the code, as they appear in the README: Checks and parsing, Formatting, Logic, Predicates, The factory and its configuration.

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

✅ **Verified on 2026-12-03** ([#195](https://github.com/sgx4u/toolkit/pull/195), [#196](https://github.com/sgx4u/toolkit/pull/196)), by the Owner's seven review phases and the final gate on `develop`: 169 tests, 100% coverage. The full record is in [T-001](./T-001-verify-boolean.md). Do not review this package again from the start: the verification harness ([verification/T-003](../verification/T-003-behaviour-checks.md)) re-runs the checks that exist now, and a failure there opens a **new** task in this module.

The Owner asked for another review on 2026-12-12. It is recorded in [T-002](./T-002-review-boolean.md): a `null` locale in `createBoolean` and a word-overlap clash under Turkish case rules were fixed, and the overlap error now names the custom list.

The static scan of 2026-12-10 found one gap: the coverage threshold was lines 95, branches 90, functions 95, statements 95. It is now 100 on all four, the same as the measured coverage.

<br />

<h2 id="history">📜 History</h2>

What merged into `develop` for this package, from the pull request titles (10 pull requests). Read it for the story; the code and the decisions above are the truth.

| Date       | Pull request                                      | Title                                                                                        |
| ---------- | ------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| 2026-11-28 | [#33](https://github.com/sgx4u/toolkit/pull/33)   | Add @sgx4u/boolean                                                                           |
| 2026-11-30 | [#47](https://github.com/sgx4u/toolkit/pull/47)   | refactor(boolean): bring @sgx4u/boolean up to package standards                              |
| 2026-11-30 | [#59](https://github.com/sgx4u/toolkit/pull/59)   | refactor(boolean): improve @sgx4u/boolean code quality                                       |
| 2026-11-30 | [#74](https://github.com/sgx4u/toolkit/pull/74)   | Point boolean @throws tags at the error class with a link                                    |
| 2026-11-30 | [#88](https://github.com/sgx4u/toolkit/pull/88)   | Seed @sgx4u/boolean properties and add combinator invariants                                 |
| 2026-12-03 | [#149](https://github.com/sgx4u/toolkit/pull/149) | Fix @sgx4u/boolean impliesPass result and reuse parse settings across calls (review 2)       |
| 2026-12-03 | [#150](https://github.com/sgx4u/toolkit/pull/150) | refactor(boolean): order function declarations callers first (move-only)                     |
| 2026-12-03 | [#175](https://github.com/sgx4u/toolkit/pull/175) | fix(boolean): share one choice reader so the root bundle fits its 4.45 kB budget             |
| 2026-12-03 | [#195](https://github.com/sgx4u/toolkit/pull/195) | Link boolean function guides, align error wording, reject array options, and reorder helpers |
| 2026-12-03 | [#196](https://github.com/sgx4u/toolkit/pull/196) | Add property tests that boolean options objects reject every array                           |

<br />

<h2 id="tasks">✅ Tasks</h2>

<!-- BEGIN GENERATED tasks: do not edit by hand, run `pnpm codemap` -->

> 🤖 Generated from the task files by `pnpm codemap`. Do not edit by hand.

| ID                                         | Task                  | Depends on | Status  |
| ------------------------------------------ | --------------------- | ---------- | ------- |
| [boolean/T-001](./T-001-verify-boolean.md) | Verify @sgx4u/boolean | —          | ✅ done |

<!-- END GENERATED tasks -->

<br />

<h2 id="zoom">🔭 Zoom</h2>

- Up: [brain](../../README.md) · [product](../../product.md)
- Manual: the chapters of [`project/`](../../../project/README.md) that describe this module
- Graph: the `dir:` node of this module's folder in `docs/graph/` once codemap maps it
