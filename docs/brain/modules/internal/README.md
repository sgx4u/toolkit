---
id: internal
type: module
code: [packages/internal/]
graph: [dir:packages/internal]
updated: 2026-12-10
---

<div align="center">
<h1 align="center">🔧 Internal 🔧</h1>

<h3 align="center">Private helpers that published packages inline instead of depending on.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/MODULE-2563eb?style=for-the-badge&labelColor=353535" alt="Module" />
</p>
</div>

<br />

> [!NOTE]
> **Written from the code and the README on 2026-12-10.** `@sgx4u/internal` is private and is never published. Its code is bundled into the packages that use it, so a published package never has a runtime dependency on it.

<br />

<h2 id="table-of-contents">📑 Table of contents</h2>

- [Goal](#goal)
- [Code](#code)
- [Rules](#rules)
- [History](#history)
- [Tasks](#tasks)
- [Zoom](#zoom)

<br />

<h2 id="goal">🎯 Goal</h2>

Packages share a few small helpers without publishing a package for them. The helpers keep error messages identical across packages.

1. `describeReceived` writes what a function received, in the shared wording.
2. `formatExpectedError` writes the shared expected-received error message.

**Out of scope:** anything a caller outside the toolkit needs. Put that in a published package.

<br />

<h2 id="code">🧩 Code</h2>

```text
packages/internal/package.json   private, exports ./src/index.ts
packages/internal/src/           the helpers and their tests
packages/internal/README.md
```

<br />

<h2 id="rules">📏 Rules</h2>

- Inline it; never add it to a published package's `dependencies`.
- Its tests run with coverage, and a helper used by a published package must be covered at 100%.
- Invariants that apply here: I-12, I-13 → [product](../../product.md#invariants).

<br />

<h2 id="history">📜 History</h2>

| Date       | Pull request                                      | Title                                                                                                 |
| ---------- | ------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| 2026-11-30 | [#98](https://github.com/sgx4u/toolkit/pull/98)   | refactor: share a plain describeReceived from a private internal package                              |
| 2026-11-30 | [#102](https://github.com/sgx4u/toolkit/pull/102) | feat(internal): add formatExpectedError for a uniform thrown message                                  |
| 2026-12-03 | [#134](https://github.com/sgx4u/toolkit/pull/134) | Label Dates by their date slot in error messages, and give @sgx4u/internal the function-folder layout |

<br />

<h2 id="tasks">✅ Tasks</h2>

<!-- BEGIN GENERATED tasks: do not edit by hand, run `pnpm codemap` -->

> 🤖 Generated from the task files by `pnpm codemap`. Do not edit by hand.

| ID                                           | Task                   | Depends on         | Status  |
| -------------------------------------------- | ---------------------- | ------------------ | ------- |
| [internal/T-001](./T-001-verify-internal.md) | Verify @sgx4u/internal | verification/T-003 | ⬜ todo |

<!-- END GENERATED tasks -->

<br />

<h2 id="zoom">🔭 Zoom</h2>

- Up: [brain](../../README.md) · [product](../../product.md)
- Manual: the chapters of [`project/`](../../../project/README.md) that describe this module
- Graph: the `dir:` node of this module's folder in `docs/graph/` once codemap maps it
