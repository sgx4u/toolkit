---
id: verification/T-003
title: "Shared behaviour checks: options contract, fuzz runs, browser smoke"
type: task
status: todo
depends_on: [verification/T-002]
links:
    - brain/modules/verification/README.md
graph: []
branch: null
pr: null
created: 2026-12-10
updated: 2026-12-11
---

<div align="center">
<h1 align="center">🧬 Shared behaviour checks: options contract, fuzz runs, browser smoke 🧬</h1>

<h3 align="center">One helper or script each for the options contract, the large property run and the browser run.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/T--003-0d9488?style=for-the-badge&labelColor=353535" alt="T-003" />
    <img src="https://img.shields.io/badge/VERIFICATION-db2777?style=for-the-badge&labelColor=353535" alt="Module verification" />
    <img src="https://img.shields.io/badge/STATUS_-_TODO-6b7280?style=for-the-badge&labelColor=353535" alt="Status: todo" />
</p>
</div>

<br />

<h2 id="goal">🎯 Goal</h2>

[verification Goal](./README.md#goal) 3. Three checks were done by hand, package by package. Give each one shared code so a verify task only fills in the package's own facts.

<br />

<h2 id="scope">📦 Scope</h2>

- **In:**
    - **Options contract (V-6).** A helper in `packages/config/vitest-config` ([Q-002](./README.md#open-questions)) that takes a list of functions that accept an options object and asserts that each rejects arrays, `null`, strings, numbers and functions with the shared expected-received error from `@sgx4u/internal`. Used first by the three packages that wrote it by hand, to prove it matches their existing tests.
    - **Fuzz runs (V-8).** One `FUZZ_RUNS` multiplier that the property tests of every package read (as `llm-json` does today with `LLM_JSON_FUZZ_RUNS`), and `pnpm verify:package <name> --fuzz` that runs the package's tests at 100 times with the committed seed and a fresh one, and prints the fresh seed.
    - **Browser smoke (V-11).** `scripts/browser-smoke.mjs` builds the package, serves the built ESM of each entry in `exports`, loads it in headless Chrome and runs a one-line call per entry from a small per-package list in `scripts/browser-smoke.json`. It skips with a message when no Chrome is found ([Q-004](./README.md#open-questions)).
    - Then the calibration run: `pnpm verify:package` on boolean, india, contrast, to-markdown, llm-json and redact. Raising the coverage threshold from 95 to 100 in `india` (its measured coverage is already 100%) is part of this run and needs no new task. Boolean's gate is already 100 on all four. Any other failure opens a new task in that module.
- **Out:** A CI job for the browser run (a protected file; [Q-004](./README.md#open-questions)), and the per-package function lists for V-6 (each verify task adds its own).

<br />

<h2 id="files">📁 Files</h2>

Protected paths are marked. The author is exempt from the check, and the pull request names each one.

- `packages/config/vitest-config/src/…` and its `FUNCTIONS.md` (protected)
- `scripts/browser-smoke.mjs`, `scripts/browser-smoke.json`, tests (protected)
- `packages/{boolean,contrast,redact}/src/…` — only the test files that adopt the helper

<br />

<h2 id="acceptance">☑️ Acceptance</h2>

Tick each box only when a test or check proves it.

- [ ] The options contract helper, applied to boolean, contrast and redact, passes and fails the same way as their hand-written tests (a mutation test breaks it).
- [ ] `FUZZ_RUNS=100` multiplies the runs in every package that has a property test, and the default is unchanged.
- [ ] `pnpm verify:package llm-json --fuzz` runs both seeds and passes.
- [ ] `pnpm browser:smoke contrast` loads the built entry in headless Chrome on the Owner's laptop and passes; without Chrome it skips and says so.
- [ ] The calibration run's result for each of the six verified packages is written in Progress.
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

State which package each calibration failure belongs to, and open the new tasks. Do not reopen the six verified tasks.
