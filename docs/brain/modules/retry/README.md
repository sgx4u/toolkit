---
id: retry
type: module
code: [packages/retry/]
graph: [dir:packages/retry]
updated: 2026-12-10
---

<div align="center">
<h1 align="center">🔁 Retry 🔁</h1>

<h3 align="center">Retries async work with backoff, honors Retry-After, and limits call rate.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/MODULE-2563eb?style=for-the-badge&labelColor=353535" alt="Module" />
</p>
</div>

<br />

> [!NOTE]
> **Written from the code, the README and `FUNCTIONS.md` on 2026-12-10.** Published as a library; nothing is released yet (version 0.0.0). The package's own README and `FUNCTIONS.md` list every function; this page says what the package is for, where its code is and what an agent must know before editing it. The reader's version is the manual in [`project/retry`](../../../project/retry/README.md).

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

Callers retry async work with exponential backoff, honour `Retry-After`, bound each attempt and the whole call, and limit how many calls start, with `AbortSignal` honoured throughout.

1. `retry({ run, … })` calls `run({ attempt, signal })`; `retries` counts the extra attempts, a returned `Response` is retried when its status is in the preset's list or `shouldRetry` says so, and a thrown `TypeError` or `TimeoutError` is retried.
2. `getBackoffDelay` is pure: exponential with a factor and a cap, `"full"` jitter by default, and a `Retry-After` value is a floor that jitter cannot shorten.
3. `timeout` and `maximumElapsedTime` bound an attempt and the whole call; `withTimeout` is the same behaviour on its own.
4. `createLimiter` is a concurrency cap plus a rolling interval, with a bounded queue.
5. `./rate-limit-headers` reads provider headers (`getRateLimitReset`, `getGeminiRetryDelay`) and `createLLMRetry` wraps `retry` with the LLM preset.

**Out of scope:** A token bucket or a priority queue: the limiter is a concurrency cap plus a rolling interval.
**Done when:** [T-001](./T-001-verify-retry.md) is `done`: the package passes every check in the [verification checklist](../verification/README.md#checklist), and the manual in [`project/retry`](../../../project/retry/README.md) still matches the code.

<br />

<h2 id="code">🧩 Code</h2>

```text
packages/retry/package.json      name @sgx4u/retry, exports, scripts
packages/retry/src/              one folder per function: <name>.ts, <name>.type.ts, <name>.test.ts, <name>.md
packages/retry/FUNCTIONS.md      one row per export, with a link to its guide
packages/retry/README.md         what it is, install, usage and the full list of exports
packages/retry/vitest.config.ts  tests and the coverage threshold
packages/retry/tsdown.config.ts  the build
```

Entry points (`exports` in `package.json`):

- `@sgx4u/retry` — `retry`, `createRetry`, `withTimeout`, `getBackoffDelay`, `getRetryAfter`, `isRetryableStatus`, `createLimiter`.
- `@sgx4u/retry/rate-limit-headers` — provider rate-limit headers and `createLLMRetry`.

Areas of the code, as they appear in the README: Retrying, Backoff, Timeouts, The limiter, Rate-limit headers.

<br />

<h2 id="rules">📏 Rules</h2>

- Follow the toolkit's package rules in [AGENTS.md](../../../../AGENTS.md#project-rules) and the `sgx4u-package-development` skill: universal runtime, one folder per function with `.ts`, `.type.ts`, `.test.ts` and `.md`, a row in `FUNCTIONS.md`, declarations in top-down order.
- Names and types follow [verification/D-001](../verification/README.md#d-001) and [D-002](../verification/README.md#d-002): abbreviations are ordinary words, public shapes are `type`.
- Do not add a changeset, bump the version or edit `release.yml`: changesets start with the first public release.
- Reuses `@sgx4u/date-time` rather than copying its code (V-12 in the [checklist](../verification/README.md#checklist)).
- Invariants that apply here: I-12, I-13 → [product](../../product.md#invariants).

<br />

<h2 id="decisions">⚖️ Decisions</h2>

None are recorded for this package alone. The decisions that govern it are repo-wide and live in [verification](../verification/README.md#decisions): [D-001](../verification/README.md#d-001) names, [D-002](../verification/README.md#d-002) types, [D-003](../verification/README.md#d-003) the stop rule and [D-004](../verification/README.md#d-004) CI. Design facts the code already shows (for example the behaviours in the Goal) are not written as decisions here, because the sources do not show that the Owner decided them; the Owner may accept them later.

<br />

<h2 id="verification">🔍 Verification status</h2>

⬜ **Not verified yet.** [T-001](./T-001-verify-retry.md) holds the checklist for this package and cannot start before [verification/T-003](../verification/T-003-behaviour-checks.md).

Known gaps from the static scan of 2026-12-10:

- coverage threshold is lines 95, branches 90, functions 95, statements 95; it must be 100 on all four
- 1 exported name with a capital-letter run (for example `createLLMRetry`); see [D-001](../verification/README.md#d-001)

<br />

<h2 id="history">📜 History</h2>

What merged into `develop` for this package, from the pull request titles (7 pull requests). Read it for the story; the code and the decisions above are the truth.

| Date       | Pull request                                      | Title                                                                                   |
| ---------- | ------------------------------------------------- | --------------------------------------------------------------------------------------- |
| 2026-11-30 | [#63](https://github.com/sgx4u/toolkit/pull/63)   | feat(retry): add @sgx4u/retry                                                           |
| 2026-11-30 | [#93](https://github.com/sgx4u/toolkit/pull/93)   | Treat a string spend-cap body as non-retryable in createLLMRetry                        |
| 2026-11-30 | [#103](https://github.com/sgx4u/toolkit/pull/103) | fix(array,retry): throw errors in one expected-received shape                           |
| 2026-11-30 | [#105](https://github.com/sgx4u/toolkit/pull/105) | fix(retry): use full options paths in thrown errors                                     |
| 2026-12-03 | [#164](https://github.com/sgx4u/toolkit/pull/164) | fix(retry): second review pass (timer range, limiter queue, discarded bodies, readBody) |
| 2026-12-03 | [#165](https://github.com/sgx4u/toolkit/pull/165) | refactor(retry): order helpers after the functions that call them                       |
| 2026-12-03 | [#183](https://github.com/sgx4u/toolkit/pull/183) | refactor(retry): define retry.ts helpers after the functions that call them             |

<br />

<h2 id="tasks">✅ Tasks</h2>

<!-- BEGIN GENERATED tasks: do not edit by hand, run `pnpm codemap` -->

> 🤖 Generated from the task files by `pnpm codemap`. Do not edit by hand.

| ID                                     | Task                | Depends on         | Status  |
| -------------------------------------- | ------------------- | ------------------ | ------- |
| [retry/T-001](./T-001-verify-retry.md) | Verify @sgx4u/retry | verification/T-003 | ⬜ todo |

<!-- END GENERATED tasks -->

<br />

<h2 id="zoom">🔭 Zoom</h2>

- Up: [brain](../../README.md) · [product](../../product.md)
- Manual: the chapters of [`project/`](../../../project/README.md) that describe this module
- Graph: the `dir:` node of this module's folder in `docs/graph/` once codemap maps it
