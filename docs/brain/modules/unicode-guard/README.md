---
id: unicode-guard
type: module
code: [packages/unicode-guard/]
graph: [dir:packages/unicode-guard]
updated: 2026-12-10
---

<div align="center">
<h1 align="center">🛡️ Unicode Guard 🛡️</h1>

<h3 align="center">Finds, reveals, and strips hidden Unicode, and detects confusable and mixed-script text.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/MODULE-2563eb?style=for-the-badge&labelColor=353535" alt="Module" />
</p>
</div>

<br />

> [!NOTE]
> **Written from the code, the README and `FUNCTIONS.md` on 2026-12-10.** Published as a library; nothing is released yet (version 0.0.0). The package's own README and `FUNCTIONS.md` list every function; this page says what the package is for, where its code is and what an agent must know before editing it. The reader's version is the manual in [`project/unicode-guard`](../../../project/unicode-guard/README.md).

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

Callers find characters that hide text from people (tag smuggling, bidi overrides, default-ignorables, controls, private use, noncharacters), strip or reveal them, and detect look-alike and mixed-script text.

1. `findHiddenCharacters`, `hasHiddenCharacters`, `stripHiddenCharacters` and `revealHiddenText` (visible `<U+XXXX>` markers); `guardText` combines them and `createUnicodeGuard` binds defaults.
2. The default strip does not break emoji or ordinary right-to-left text: ZWJ in an emoji sequence, the England, Scotland and Wales flags, and the ZWJ and ZWNJ that Arabic, Persian and Indic words need stay.
3. `./confusables` has skeletons and script checks; `./ideographic-variation` has exact Ideographic Variation Database checks, so a caller who only strips hidden characters downloads neither table.

**Done when:** [T-001](./T-001-verify-unicode-guard.md) is `done`: the package passes every check in the [verification checklist](../verification/README.md#checklist), and the manual in [`project/unicode-guard`](../../../project/unicode-guard/README.md) still matches the code.

<br />

<h2 id="code">🧩 Code</h2>

```text
packages/unicode-guard/package.json      name @sgx4u/unicode-guard, exports, scripts
packages/unicode-guard/src/              one folder per function: <name>.ts, <name>.type.ts, <name>.test.ts, <name>.md
packages/unicode-guard/FUNCTIONS.md      one row per export, with a link to its guide
packages/unicode-guard/README.md         what it is, install, usage and the full list of exports
packages/unicode-guard/vitest.config.ts  tests and the coverage threshold
packages/unicode-guard/tsdown.config.ts  the build
```

Entry points (`exports` in `package.json`):

- `@sgx4u/unicode-guard` — hidden-character find, reveal, strip and the guard.
- `@sgx4u/unicode-guard/confusables` — `toConfusableSkeleton`, `areConfusable`, `isMixedScript`, `getScripts`.
- `@sgx4u/unicode-guard/ideographic-variation` — `isRegisteredIdeographicVariation`, `stripUnregisteredIdeographicVariations`.

Areas of the code, as they appear in the README: Hidden characters, Confusables, Ideographic variation.

<br />

<h2 id="rules">📏 Rules</h2>

- Follow the toolkit's package rules in [AGENTS.md](../../../../AGENTS.md#project-rules) and the `sgx4u-package-development` skill: universal runtime, one folder per function with `.ts`, `.type.ts`, `.test.ts` and `.md`, a row in `FUNCTIONS.md`, declarations in top-down order.
- Names and types follow [verification/D-001](../verification/README.md#d-001) and [D-002](../verification/README.md#d-002): abbreviations are ordinary words, public shapes are `type`.
- Do not add a changeset, bump the version or edit `release.yml`: changesets start with the first public release.
- Unicode data is under the Unicode License v3; see the package's `THIRD-PARTY-NOTICES.md`.
- Invariants that apply here: I-12, I-13 → [product](../../product.md#invariants).

<br />

<h2 id="decisions">⚖️ Decisions</h2>

None are recorded for this package alone. The decisions that govern it are repo-wide and live in [verification](../verification/README.md#decisions): [D-001](../verification/README.md#d-001) names, [D-002](../verification/README.md#d-002) types, [D-003](../verification/README.md#d-003) the stop rule and [D-004](../verification/README.md#d-004) CI. Design facts the code already shows (for example the behaviours in the Goal) are not written as decisions here, because the sources do not show that the Owner decided them; the Owner may accept them later.

<br />

<h2 id="verification">🔍 Verification status</h2>

⬜ **Not verified yet.** [T-001](./T-001-verify-unicode-guard.md) holds the checklist for this package and cannot start before [verification/T-003](../verification/T-003-behaviour-checks.md).

Known gaps from the static scan of 2026-12-10:

- coverage threshold is lines 95, branches 90, functions 95, statements 95; it must be 100 on all four
- 14 `interface` declarations in `src`; see [D-002](../verification/README.md#d-002)

<br />

<h2 id="history">📜 History</h2>

What merged into `develop` for this package, from the pull request titles (4 pull requests). Read it for the story; the code and the decisions above are the truth.

| Date       | Pull request                                      | Title                                                                                |
| ---------- | ------------------------------------------------- | ------------------------------------------------------------------------------------ |
| 2026-11-30 | [#66](https://github.com/sgx4u/toolkit/pull/66)   | feat(unicode-guard): add @sgx4u/unicode-guard                                        |
| 2026-12-03 | [#155](https://github.com/sgx4u/toolkit/pull/155) | fix(unicode-guard): second review pass (confusable skeleton, Node 22.12 script data) |
| 2026-12-03 | [#156](https://github.com/sgx4u/toolkit/pull/156) | refactor(unicode-guard): declare callers before the helpers they call (move-only)    |
| 2026-12-03 | [#182](https://github.com/sgx4u/toolkit/pull/182) | refactor(unicode-guard): define script-of helpers after their callers                |

<br />

<h2 id="tasks">✅ Tasks</h2>

<!-- BEGIN GENERATED tasks: do not edit by hand, run `pnpm codemap` -->

> 🤖 Generated from the task files by `pnpm codemap`. Do not edit by hand.

| ID                                                     | Task                        | Depends on         | Status  |
| ------------------------------------------------------ | --------------------------- | ------------------ | ------- |
| [unicode-guard/T-001](./T-001-verify-unicode-guard.md) | Verify @sgx4u/unicode-guard | verification/T-003 | ⬜ todo |

<!-- END GENERATED tasks -->

<br />

<h2 id="zoom">🔭 Zoom</h2>

- Up: [brain](../../README.md) · [product](../../product.md)
- Manual: the chapters of [`project/`](../../../project/README.md) that describe this module
- Graph: the `dir:` node of this module's folder in `docs/graph/` once codemap maps it
