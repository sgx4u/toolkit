---
id: verification/T-001
title: "One command runs every automatic check on one package"
type: task
status: todo
depends_on: []
links:
    - brain/modules/verification/README.md
graph: []
branch: null
pr: null
created: 2026-12-10
updated: 2026-12-10
---

<div align="center">
<h1 align="center">🧪 One command runs every automatic check on one package 🧪</h1>

<h3 align="center">A script runs every automatic check on one package and reports a verdict per checklist item.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/T--001-0d9488?style=for-the-badge&labelColor=353535" alt="T-001" />
    <img src="https://img.shields.io/badge/VERIFICATION-db2777?style=for-the-badge&labelColor=353535" alt="Module verification" />
    <img src="https://img.shields.io/badge/STATUS_-_TODO-6b7280?style=for-the-badge&labelColor=353535" alt="Status: todo" />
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

- [ ] `pnpm verify:package boolean` prints a pass line for V-7, V-9 and V-10 and exits 0 on a clean checkout.
- [ ] A deliberately broken package (a failing test in a throwaway branch) makes it exit non-zero and name the failing item.
- [ ] It prints the coverage threshold and size headroom for every package with `pnpm verify:package`, and the output is the source of the "now:" values in each package task.
- [ ] It works the same on Windows and Linux (the test does not depend on a Unix shell).
- [ ] The existing lint, tests and build still pass, and no package's runtime code or public API changed.
- [ ] Full checks pass ([definition](../../../../AGENTS.md#commands)).

<br />

<h2 id="docs-to-update">📝 Docs to update</h2>

- [ ] Task status set to `done` in this task's own pull request, with every proven acceptance box ticked, and the module README's **What is automated** list moved from missing to automated
- [ ] Generated blocks refreshed with `pnpm codemap`, never edited by hand (skip until codemap/T-001 wires it)
- [ ] AGENTS.md **Commands** table gets the new command, if one was added

<br />

<h2 id="progress">📈 Progress</h2>

- 2026-12-10 — Written from the checklist; not started.

<br />

<h2 id="handoff">🤝 Handoff</h2>

The report of thresholds and headroom is the first real measurement of the repository. Paste the table into this task's Progress, because each verify task cites it.
