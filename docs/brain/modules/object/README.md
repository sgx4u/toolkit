---
id: object
type: module
code: [packages/object/]
graph: [dir:packages/object]
updated: 2026-12-10
---

<div align="center">
<h1 align="center">🧱 Object 🧱</h1>

<h3 align="center">Immutable object utilities for paths, merge, clone, equality, and safe JSON.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/MODULE-2563eb?style=for-the-badge&labelColor=353535" alt="Module" />
</p>
</div>

<br />

> [!NOTE]
> **Written from the code, the README and `FUNCTIONS.md` on 2026-12-10.** Published as a library; nothing is released yet (version 1.0.0). The package's own README and `FUNCTIONS.md` list every function; this page says what the package is for, where its code is and what an agent must know before editing it. The reader's version is the manual in [`project/object`](../../../project/object/README.md).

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

Callers read and update objects without mutating the input: paths, merge, clone, equality, JSON Patch, hashing and safe JSON parsing.

1. Writers return a new value and share unchanged nested references.
2. `__proto__`, `prototype` and `constructor` are skipped on write unless a call sets `prototypeKeys` to `"keep"` or `"throw"`; `parseJson` drops them even when a reviver returns them.
3. A function takes one value or one flat object; `createObject(config)` binds defaults into the root functions, and there is no module-level mutable state.
4. `./json-patch` has JSON Patch and Merge Patch; `./hash` has canonical JSON and stable object hashes.

**Done when:** [T-001](./T-001-verify-object.md) is `done`: the package passes every check in the [verification checklist](../verification/README.md#checklist), and the manual in [`project/object`](../../../project/object/README.md) still matches the code.

<br />

<h2 id="code">🧩 Code</h2>

```text
packages/object/package.json      name @sgx4u/object, exports, scripts
packages/object/src/              one folder per function: <name>.ts, <name>.type.ts, <name>.test.ts, <name>.md
packages/object/FUNCTIONS.md      one row per export, with a link to its guide
packages/object/README.md         what it is, install, usage and the full list of exports
packages/object/vitest.config.ts  tests and the coverage threshold
packages/object/tsdown.config.ts  the build
```

Entry points (`exports` in `package.json`):

- `@sgx4u/object` — paths, merge, clone, equality, keys and values, freezing, safe JSON and the `createObject` factory.
- `@sgx4u/object/json-patch` — RFC 6902 JSON Patch and RFC 7386 Merge Patch helpers.
- `@sgx4u/object/hash` — `canonicalizeJSON`, `hashObject`, `createObjectHash`.

Areas of the code, as they appear in the README: Paths, Merge and defaults, Clone and equality, Keys, values and entries, JSON Patch, Hashing.

<br />

<h2 id="rules">📏 Rules</h2>

- Follow the toolkit's package rules in [AGENTS.md](../../../../AGENTS.md#project-rules) and the `sgx4u-package-development` skill: universal runtime, one folder per function with `.ts`, `.type.ts`, `.test.ts` and `.md`, a row in `FUNCTIONS.md`, declarations in top-down order.
- Names and types follow [verification/D-001](../verification/README.md#d-001) and [D-002](../verification/README.md#d-002): abbreviations are ordinary words, public shapes are `type`.
- Do not add a changeset, bump the version or edit `release.yml`: changesets start with the first public release.
- ⚠️ `@sgx4u/tool-schema` depends on this package. Run their tests as well when a function here changes.
- Invariants that apply here: I-12, I-13 → [product](../../product.md#invariants).

<br />

<h2 id="decisions">⚖️ Decisions</h2>

None are recorded for this package alone. The decisions that govern it are repo-wide and live in [verification](../verification/README.md#decisions): [D-001](../verification/README.md#d-001) names, [D-002](../verification/README.md#d-002) types, [D-003](../verification/README.md#d-003) the stop rule and [D-004](../verification/README.md#d-004) CI. Design facts the code already shows (for example the behaviours in the Goal) are not written as decisions here, because the sources do not show that the Owner decided them; the Owner may accept them later.

<br />

<h2 id="verification">🔍 Verification status</h2>

⬜ **Not verified yet.** [T-001](./T-001-verify-object.md) holds the checklist for this package and cannot start before [verification/T-003](../verification/T-003-behaviour-checks.md).

Known gaps from the static scan of 2026-12-10:

- 15 exported names with a capital-letter run (for example `isJSONArray`, `isJSONObject`, `isJSONValue`); see [D-001](../verification/README.md#d-001)

<br />

<h2 id="history">📜 History</h2>

What merged into `develop` for this package, from the pull request titles (13 pull requests). Read it for the story; the code and the decisions above are the truth.

| Date       | Pull request                                      | Title                                                                                         |
| ---------- | ------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| 2026-11-28 | [#32](https://github.com/sgx4u/toolkit/pull/32)   | Add the @sgx4u/object library                                                                 |
| 2026-11-30 | [#51](https://github.com/sgx4u/toolkit/pull/51)   | refactor(object): bring @sgx4u/object up to package standards                                 |
| 2026-11-30 | [#60](https://github.com/sgx4u/toolkit/pull/60)   | refactor(object): improve @sgx4u/object code quality                                          |
| 2026-11-30 | [#76](https://github.com/sgx4u/toolkit/pull/76)   | Complete object @throws tags and link the error class                                         |
| 2026-11-30 | [#87](https://github.com/sgx4u/toolkit/pull/87)   | Cover reachable clone, equality, and merge test branches                                      |
| 2026-11-30 | [#90](https://github.com/sgx4u/toolkit/pull/90)   | refactor(object): drop unreachable fill and rebind branches                                   |
| 2026-11-30 | [#96](https://github.com/sgx4u/toolkit/pull/96)   | Format the string and object guides with Prettier                                             |
| 2026-12-01 | [#106](https://github.com/sgx4u/toolkit/pull/106) | fix(object): throw errors in one expected-received shape                                      |
| 2026-12-03 | [#142](https://github.com/sgx4u/toolkit/pull/142) | Review @sgx4u/object: empty-key paths, pickPaths containers, linear batches and shared graphs |
| 2026-12-03 | [#143](https://github.com/sgx4u/toolkit/pull/143) | Order @sgx4u/object JSON Patch and diff declarations caller first (move-only, 1/3)            |
| 2026-12-03 | [#144](https://github.com/sgx4u/toolkit/pull/144) | Order the core @sgx4u/object utils caller first (move-only, 2/3)                              |
| 2026-12-03 | [#145](https://github.com/sgx4u/toolkit/pull/145) | Order @sgx4u/object function-folder declarations caller first (move-only, 3/3)                |
| 2026-12-03 | [#180](https://github.com/sgx4u/toolkit/pull/180) | refactor(object): define helpers after their callers in seven files                           |

<br />

<h2 id="tasks">✅ Tasks</h2>

<!-- BEGIN GENERATED tasks: do not edit by hand, run `pnpm codemap` -->

> 🤖 Generated from the task files by `pnpm codemap`. Do not edit by hand.

| ID                                       | Task                 | Depends on         | Status  |
| ---------------------------------------- | -------------------- | ------------------ | ------- |
| [object/T-001](./T-001-verify-object.md) | Verify @sgx4u/object | verification/T-003 | ⬜ todo |

<!-- END GENERATED tasks -->

<br />

<h2 id="zoom">🔭 Zoom</h2>

- Up: [brain](../../README.md) · [product](../../product.md)
- Manual: the chapters of [`project/`](../../../project/README.md) that describe this module
- Graph: the `dir:` node of this module's folder in `docs/graph/` once codemap maps it
