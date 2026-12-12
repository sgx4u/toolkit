---
id: tool-schema
type: module
code: [packages/tool-schema/]
graph: [dir:packages/tool-schema]
updated: 2026-12-10
---

<div align="center">
<h1 align="center">🧰 Tool Schema 🧰</h1>

<h3 align="center">Turns one JSON Schema into one a model provider will accept for tools.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/MODULE-2563eb?style=for-the-badge&labelColor=353535" alt="Module" />
</p>
</div>

<br />

> [!NOTE]
> **Written from the code, the README and `FUNCTIONS.md` on 2026-12-10.** Published as a library; nothing is released yet (version 1.0.0). The package's own README and `FUNCTIONS.md` list every function; this page says what the package is for, where its code is and what an agent must know before editing it. The reader's version is the manual in [`project/tool-schema`](../../../project/tool-schema/README.md).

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

Callers hand one schema to `toToolSchema` or `toTool` and get JSON Schema a provider accepts for tools or structured output, plus a list of every keyword the package had to drop or rewrite.

1. Input is a Standard JSON Schema (Zod 4, Zod Mini, ArkType, Valibot through `toStandardJsonSchema()`) or a plain JSON Schema object.
2. Each provider entry (`./openai`, `./anthropic`, `./gemini`, `./mcp`) has `to*Tool`, `to*ToolSchema` and `check*ToolSchema`, and the result lists every lossy change.
3. `createToolSchema(config)` binds defaults; `rulesCheckedAt` states when the provider rules were last checked.

**Out of scope:** Calling a provider; validating a model reply; generating TypeScript.
**Done when:** [T-001](./T-001-verify-tool-schema.md) is `done`: the package passes every check in the [verification checklist](../verification/README.md#checklist), and the manual in [`project/tool-schema`](../../../project/tool-schema/README.md) still matches the code.

<br />

<h2 id="code">🧩 Code</h2>

```text
packages/tool-schema/package.json      name @sgx4u/tool-schema, exports, scripts
packages/tool-schema/src/              one folder per function: <name>.ts, <name>.type.ts, <name>.test.ts, <name>.md
packages/tool-schema/FUNCTIONS.md      one row per export, with a link to its guide
packages/tool-schema/README.md         what it is, install, usage and the full list of exports
packages/tool-schema/vitest.config.ts  tests and the coverage threshold
packages/tool-schema/tsdown.config.ts  the build
```

Entry points (`exports` in `package.json`):

- `@sgx4u/tool-schema` — provider-neutral `toToolSchema`, `toTool`, `checkToolSchema`, `createToolSchema`.
- `@sgx4u/tool-schema/openai` — OpenAI tools and structured output.
- `@sgx4u/tool-schema/anthropic` — Anthropic tools.
- `@sgx4u/tool-schema/gemini` — Gemini function declarations.
- `@sgx4u/tool-schema/mcp` — MCP tools.

Areas of the code, as they appear in the README: Conversion, Tools, Providers and lossy changes.

<br />

<h2 id="rules">📏 Rules</h2>

- Follow the toolkit's package rules in [AGENTS.md](../../../../AGENTS.md#project-rules) and the `sgx4u-package-development` skill: universal runtime, one folder per function with `.ts`, `.type.ts`, `.test.ts` and `.md`, a row in `FUNCTIONS.md`, declarations in top-down order.
- Names and types follow [verification/D-001](../verification/README.md#d-001) and [D-002](../verification/README.md#d-002): abbreviations are ordinary words, public shapes are `type`.
- Do not add a changeset, bump the version or edit `release.yml`: changesets start with the first public release.
- Reuses `@sgx4u/object` rather than copying its code (V-12 in the [checklist](../verification/README.md#checklist)).
- Invariants that apply here: I-12, I-13 → [product](../../product.md#invariants).

<br />

<h2 id="decisions">⚖️ Decisions</h2>

None are recorded for this package alone. The decisions that govern it are repo-wide and live in [verification](../verification/README.md#decisions): [D-001](../verification/README.md#d-001) names, [D-002](../verification/README.md#d-002) types, [D-003](../verification/README.md#d-003) the stop rule and [D-004](../verification/README.md#d-004) CI. Design facts the code already shows (for example the behaviours in the Goal) are not written as decisions here, because the sources do not show that the Owner decided them; the Owner may accept them later.

<br />

<h2 id="verification">🔍 Verification status</h2>

⬜ **Not verified yet.** [T-001](./T-001-verify-tool-schema.md) holds the checklist for this package and cannot start before [verification/T-003](../verification/T-003-behaviour-checks.md).

Known gaps from the static scan of 2026-12-10:

- coverage threshold is lines 95, branches 90, functions 95, statements 95; it must be 100 on all four
- 6 exported names with a capital-letter run (for example `checkOpenAIToolSchema`, `toOpenAITool`, `toOpenAIToolSchema`); see [D-001](../verification/README.md#d-001)
- 23 `interface` declarations in `src`; see [D-002](../verification/README.md#d-002)
- `createToolSchema` is exported but has no row in `FUNCTIONS.md`

<br />

<h2 id="history">📜 History</h2>

What merged into `develop` for this package, from the pull request titles (4 pull requests). Read it for the story; the code and the decisions above are the truth.

| Date       | Pull request                                      | Title                                                                  |
| ---------- | ------------------------------------------------- | ---------------------------------------------------------------------- |
| 2026-11-30 | [#64](https://github.com/sgx4u/toolkit/pull/64)   | feat(tool-schema): add @sgx4u/tool-schema                              |
| 2026-12-03 | [#166](https://github.com/sgx4u/toolkit/pull/166) | fix(tool-schema): second review pass                                   |
| 2026-12-03 | [#167](https://github.com/sgx4u/toolkit/pull/167) | refactor(tool-schema): order schema-limits helpers callers first       |
| 2026-12-03 | [#184](https://github.com/sgx4u/toolkit/pull/184) | refactor(tool-schema): define helpers after their callers in two utils |

<br />

<h2 id="tasks">✅ Tasks</h2>

<!-- BEGIN GENERATED tasks: do not edit by hand, run `pnpm codemap` -->

> 🤖 Generated from the task files by `pnpm codemap`. Do not edit by hand.

| ID                                                 | Task                      | Depends on         | Status  |
| -------------------------------------------------- | ------------------------- | ------------------ | ------- |
| [tool-schema/T-001](./T-001-verify-tool-schema.md) | Verify @sgx4u/tool-schema | verification/T-003 | ⬜ todo |

<!-- END GENERATED tasks -->

<br />

<h2 id="zoom">🔭 Zoom</h2>

- Up: [brain](../../README.md) · [product](../../product.md)
- Manual: the chapters of [`project/`](../../../project/README.md) that describe this module
- Graph: the `dir:` node of this module's folder in `docs/graph/` once codemap maps it
