---
id: verification/T-001
title: "One command runs every automatic check on one package"
type: task
status: done
depends_on: []
links:
    - brain/modules/verification/README.md
graph: []
branch: task/verification-T-001
pr: https://github.com/sgx4u/toolkit/pull/266
created: 2026-12-10
updated: 2026-12-12
---

<div align="center">
<h1 align="center">🧪 One command runs every automatic check on one package 🧪</h1>

<h3 align="center">A script runs every automatic check on one package and reports a verdict per checklist item.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/T--001-0d9488?style=for-the-badge&labelColor=353535" alt="T-001" />
    <img src="https://img.shields.io/badge/VERIFICATION-db2777?style=for-the-badge&labelColor=353535" alt="Module verification" />
    <img src="https://img.shields.io/badge/STATUS_-_DONE-16a34a?style=for-the-badge&labelColor=353535" alt="Status: done" />
</p>
</div>

<br />

<h2 id="goal">🎯 Goal</h2>

[verification Goal](./README.md#goal) 1. Today the checks live in several CI jobs and in the reviewing agent's memory. Make one command, `pnpm verify:package <name>`, run them for one package and show which checklist item each belongs to, so a verify task has a single instruction to follow.

<br />

<h2 id="scope">📦 Scope</h2>

- **In:**
    - `scripts/verify-package.mjs`, started through `scripts/pnpm-process.mjs`, with a root script `verify:package`. It runs, for the named package and in order: lint with `--max-warnings 0`, typecheck, test with coverage, build, `check:package` (publint, attw, size-limit), and `test:zones` for `date-time`. It prints one line per checklist item (V-7, V-9, V-10) and exits non-zero if any group fails, after printing all of them.
    - A report, not a failure, for the things that cannot fail yet: the package's coverage threshold, and the size-limit headroom per entry (the limit minus the built size, as a percentage), so each verify task knows what to raise.
    - `<name>` accepts `array` or `@sgx4u/array`, and no name runs every package.
    - A test for the script's argument handling and report format, in `scripts/verify-package.test.mjs`.
- **Out:** New checks (T-002, T-003), CI changes, and raising any threshold.

<br />

<h2 id="files">📁 Files</h2>

Protected paths are marked. The author is exempt from the check, and the pull request names each one.

- `scripts/verify-package.mjs`, `scripts/verify-package.test.mjs` (protected)
- `package.json` — one script (protected)
- `AGENTS.md` — the Commands table (protected)

<br />

<h2 id="acceptance">☑️ Acceptance</h2>

Tick each box only when a test or check proves it.

- [✔] `pnpm verify:package boolean` prints a pass line for V-7, V-9 and V-10 and exits 0 on a clean checkout.
- [✔] A deliberately broken package (a failing test in a throwaway branch) makes it exit non-zero and name the failing item.
- [✔] It prints the coverage threshold and size headroom for every package with `pnpm verify:package`, and the output is the source of the "now:" values in each package task.
- [✔] It works the same on Windows and Linux (the test does not depend on a Unix shell).
- [✔] The existing lint, tests and build still pass, and no package's runtime code or public API changed.
- [✔] Full checks pass ([definition](../../../../AGENTS.md#commands)).

<br />

<h2 id="docs-to-update">📝 Docs to update</h2>

- [✔] Task status set to `done` in this task's own pull request, with every proven acceptance box ticked, and the module README's **What is automated** list moved from missing to automated
- [ ] Generated blocks refreshed with `pnpm codemap`, never edited by hand (skip until codemap/T-001 wires it)
- [✔] AGENTS.md **Commands** table gets the new command, if one was added

<br />

<h2 id="progress">📈 Progress</h2>

- 2026-12-10 — Written from the checklist; not started.
- 2026-12-12 — Added `pnpm verify:package`. A run over all 18 packages passes every check in about ten minutes on a laptop, and gave this first measurement. Each package run prints every size entry; the table keeps the tightest one.

| Package         | Threshold (lines / branches / functions / statements) | Tightest size entry              | Entries below 2% |
| --------------- | ----------------------------------------------------- | -------------------------------- | ---------------- |
| `array`         | 100 on all four                                       | 1.8% (`combinatorics`)           | 1                |
| `boolean`       | 100 on all four                                       | 0.4% (`createBoolean`)           | 3                |
| `chunk`         | 100 on all four                                       | 1.1% (`createChunker`)           | 3                |
| `codemap`       | 90 / 84 / - / -                                       | 1.1% (`root`)                    | 3                |
| `contrast`      | 100 on all four                                       | 2.3% (`root`)                    | 0                |
| `date-time`     | 100 on all four                                       | 1.7% (`createDateTime`)          | 4                |
| `india`         | 95 / 90 / 95 / 95                                     | 2.0% (`root`)                    | 0                |
| `internal`      | 100 on all four                                       | no budget                        | —                |
| `llm-json`      | 100 on all four                                       | 4.4% (`stream`)                  | 0                |
| `number`        | 90 / 84 / - / -                                       | 1.6% (`parseCurrency`)           | 1                |
| `object`        | 100 on all four                                       | 2.7% (`json-patch`)              | 0                |
| `redact`        | 100 on all four                                       | 1.9% (`redact`)                  | 3                |
| `retry`         | 95 / 90 / 95 / 95                                     | 0.4% (`root`)                    | 4                |
| `sanitize`      | 95 / 90 / 95 / 95                                     | 1.7% (`sanitizeHTML`)            | 2                |
| `string`        | 90 / 84 / - / -                                       | 1.8% (`html entities`)           | 1                |
| `to-markdown`   | 100 on all four                                       | 0.6% (`createMarkdownConverter`) | 3                |
| `tool-schema`   | 95 / 90 / 95 / 95                                     | 2.5% (`openai`)                  | 0                |
| `unicode-guard` | 95 / 90 / 95 / 95                                     | 1.2% (`createUnicodeGuard`)      | 1                |

<br />

<h2 id="handoff">🤝 Handoff</h2>

The table in Progress is the first real measurement of the repository, and each verify task cites it.

- Every check runs with `--force`, so a pass comes from the Node version in use and not from the turbo cache.
- V-10 on a laptop covers the current Node, and the seven time zones for `date-time`. The oldest supported Node, 22.12.0, stays with the CI job `test-node-22-12`.
- T-002 and T-003 add their checks to the `checks` list in `scripts/verify-package.mjs`.
- Twelve packages have an entry with less than 2% headroom. The command reports them and does not fail, and each verify task decides about its own.
