---
id: llm-json
type: module
code: [packages/llm-json/]
graph: [dir:packages/llm-json]
updated: 2026-12-10
---

<div align="center">
<h1 align="center">🧾 Llm Json 🧾</h1>

<h3 align="center">Pulls JSON out of LLM output, repairs it, parses truncated JSON, and validates it.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/MODULE-2563eb?style=for-the-badge&labelColor=353535" alt="Module" />
    <img src="https://img.shields.io/badge/VERIFIED-16a34a?style=for-the-badge&labelColor=353535" alt="Verified" />
</p>
</div>

<br />

> [!NOTE]
> **Written from the code, the README and `FUNCTIONS.md` on 2026-12-10.** Published as a library; nothing is released yet (version 1.0.0). The package's own README and `FUNCTIONS.md` list every function; this page says what the package is for, where its code is and what an agent must know before editing it. The reader's version is the manual in [`project/llm-json`](../../../project/llm-json/README.md).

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

Callers get a usable JSON value out of model text, even when it is wrapped in prose, slightly broken or cut off mid-stream.

1. `extractJson` finds the first JSON object or array in text; `repairJson` fixes the usual model mistakes; `parsePartialJson` parses a value cut off mid-stream and reports where it was cut; `parseLlmJson` does all three and checks the result against any Standard Schema.
2. Invalid model output returns `undefined` or a partial value and never throws; when the whole text is already valid JSON it is parsed directly.
3. `./stream` reads JSON and NDJSON from streams, including text split in the middle of a multi-byte character.
4. `createLlmJson(config)` binds defaults.

**Out of scope:** Calling a model.
**Done when:** the checklist in [verification](../verification/README.md#checklist) passed on 2026-12-03, and the manual in [`project/llm-json`](../../../project/llm-json/README.md) matches the code.

<br />

<h2 id="code">🧩 Code</h2>

```text
packages/llm-json/package.json      name @sgx4u/llm-json, exports, scripts
packages/llm-json/src/              one folder per function: <name>.ts, <name>.type.ts, <name>.test.ts, <name>.md
packages/llm-json/FUNCTIONS.md      one row per export, with a link to its guide
packages/llm-json/README.md         what it is, install, usage and the full list of exports
packages/llm-json/vitest.config.ts  tests and the coverage threshold
packages/llm-json/tsdown.config.ts  the build
```

Entry points (`exports` in `package.json`):

- `@sgx4u/llm-json` — `extractJson`, `repairJson`, `parsePartialJson`, `parseLlmJson`, `createLlmJson`.
- `@sgx4u/llm-json/stream` — `createJsonStream` and `parseNdjsonStream`.

Areas of the code, as they appear in the README: Reading text, The factory, Streams.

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

✅ **Verified on 2026-12-03** ([#199](https://github.com/sgx4u/toolkit/pull/199), [#200](https://github.com/sgx4u/toolkit/pull/200), [#205](https://github.com/sgx4u/toolkit/pull/205)), by the Owner's seven review phases and the final gate on `develop`: 161 tests, 100% coverage. The full record is in [T-001](./T-001-verify-llm-json.md). Do not review this package again from the start: the verification harness ([verification/T-003](../verification/T-003-behaviour-checks.md)) re-runs the checks that exist now, and a failure there opens a **new** task in this module.

Known gaps from the static scan of 2026-12-10:

- 1 `interface` declaration in `src`; see [D-002](../verification/README.md#d-002)

<br />

<h2 id="history">📜 History</h2>

What merged into `develop` for this package, from the pull request titles (7 pull requests). Read it for the story; the code and the decisions above are the truth.

| Date       | Pull request                                      | Title                                                                   |
| ---------- | ------------------------------------------------- | ----------------------------------------------------------------------- |
| 2026-11-30 | [#68](https://github.com/sgx4u/toolkit/pull/68)   | feat(llm-json): add @sgx4u/llm-json                                     |
| 2026-12-03 | [#159](https://github.com/sgx4u/toolkit/pull/159) | fix(llm-json): short \u escape, nested truncatedAt, callable schema     |
| 2026-12-03 | [#160](https://github.com/sgx4u/toolkit/pull/160) | refactor(llm-json): put joinJSONPointer before escapeJSONPointerSegment |
| 2026-12-03 | [#181](https://github.com/sgx4u/toolkit/pull/181) | refactor(llm-json): define read-json-value helpers after their callers  |
| 2026-12-03 | [#199](https://github.com/sgx4u/toolkit/pull/199) | Reach 100% llm-json coverage, and reorder four helper files             |
| 2026-12-03 | [#200](https://github.com/sgx4u/toolkit/pull/200) | Keep a complete JSON string that contains a brace                       |
| 2026-12-03 | [#205](https://github.com/sgx4u/toolkit/pull/205) | Write abbreviations as ordinary words in @sgx4u/llm-json names          |

<br />

<h2 id="tasks">✅ Tasks</h2>

<!-- BEGIN GENERATED tasks: do not edit by hand, run `pnpm codemap` -->

> 🤖 Generated from the task files by `pnpm codemap`. Do not edit by hand.

| ID                                           | Task                   | Depends on | Status  |
| -------------------------------------------- | ---------------------- | ---------- | ------- |
| [llm-json/T-001](./T-001-verify-llm-json.md) | Verify @sgx4u/llm-json | —          | ✅ done |

<!-- END GENERATED tasks -->

<br />

<h2 id="zoom">🔭 Zoom</h2>

- Up: [brain](../../README.md) · [product](../../product.md)
- Manual: the chapters of [`project/`](../../../project/README.md) that describe this module
- Graph: the `dir:` node of this module's folder in `docs/graph/` once codemap maps it
