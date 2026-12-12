---
id: verification/T-003
title: "Shared behaviour checks: options contract, fuzz runs, browser smoke"
type: task
status: done
depends_on: [verification/T-002]
links:
    - brain/modules/verification/README.md
graph: []
branch: task/verification-T-003
pr: https://github.com/sgx4u/toolkit/pull/268
created: 2026-12-10
updated: 2026-12-12
---

<div align="center">
<h1 align="center">🧬 Shared behaviour checks: options contract, fuzz runs, browser smoke 🧬</h1>

<h3 align="center">One helper or script each for the options contract, the large property run and the browser run.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/T--003-0d9488?style=for-the-badge&labelColor=353535" alt="T-003" />
    <img src="https://img.shields.io/badge/VERIFICATION-db2777?style=for-the-badge&labelColor=353535" alt="Module verification" />
    <img src="https://img.shields.io/badge/STATUS_-_DONE-16a34a?style=for-the-badge&labelColor=353535" alt="Status: done" />
</p>
</div>

<br />

<h2 id="goal">🎯 Goal</h2>

[verification Goal](./README.md#goal) 3. Three checks were done by hand, package by package. Give each one shared code so a verify task only fills in the package's own facts.

<br />

<h2 id="scope">📦 Scope</h2>

- **In:**
    - **Options contract (V-6).** A helper in `config/vitest-config` ([Q-002](./README.md#open-questions)) that takes a list of functions that accept an options object and asserts that each rejects arrays, `null`, strings, numbers and functions with the shared expected-received error from `@sgx4u/internal`. Used first by the three packages that wrote it by hand, to prove it matches their existing tests.
    - **Fuzz runs (V-8).** One `FUZZ_RUNS` multiplier that the property tests of every package read (as `llm-json` does today with `LLM_JSON_FUZZ_RUNS`), and `pnpm verify:package <name> --fuzz` that runs the package's tests at 100 times with the committed seed and a fresh one, and prints the fresh seed.
    - **Browser smoke (V-11).** `scripts/browser-smoke.mjs` builds the package, serves the built ESM of each entry in `exports`, loads it in headless Chrome and runs a one-line call per entry from a small per-package list in `scripts/browser-smoke.json`. It skips with a message when no Chrome is found ([Q-004](./README.md#open-questions)).
    - Then the calibration run: `pnpm verify:package` on boolean, india, contrast, to-markdown, llm-json and redact. Raising the coverage threshold from 95 to 100 in `india` (its measured coverage is already 100%) is part of this run and needs no new task. Boolean's gate is already 100 on all four. Any other failure opens a new task in that module.
- **Out:** A CI job for the browser run (a protected file; [Q-004](./README.md#open-questions)), and the per-package function lists for V-6 (each verify task adds its own).

<br />

<h2 id="files">📁 Files</h2>

Protected paths are marked. The author is exempt from the check, and the pull request names each one.

- `config/vitest-config/src/…` and its `FUNCTIONS.md` (protected)
- `scripts/browser-smoke.mjs`, `scripts/browser-smoke.json`, tests (protected)
- `scripts/workspace-packages.mjs` (protected): the package list, moved out of `scripts/verify-package.mjs` so both commands use it
- `scripts/verify-package.mjs` and its test (protected)
- `package.json`, `turbo.json` and `AGENTS.md`
- `packages/{boolean,contrast,redact}/src/…` — only the test files that adopt the helper
- `packages/{date-time,llm-json}` — test files and `vitest.config.ts`: the test timeout moved from each test to the config
- `packages/india/vitest.config.ts` — the coverage threshold

<br />

<h2 id="acceptance">☑️ Acceptance</h2>

Tick each box only when a test or check proves it.

- [✔] The options contract helper, applied to boolean, contrast and redact, passes and fails the same way as their hand-written tests (a mutation test breaks it).
- [✔] `FUZZ_RUNS=100` multiplies the runs in every package that has a property test, and the default is unchanged.
- [✔] `pnpm verify:package llm-json --fuzz` runs both seeds and passes.
- [✔] `pnpm browser:smoke contrast` loads the built entry in headless Chrome on the Owner's laptop and passes; without Chrome it skips and says so.
- [✔] The calibration run's result for each of the six verified packages is written in Progress.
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
- 2026-12-12 — The options contract helper replaced the hand-written tests in `boolean` and `contrast`, and `redact` got its first list. With the array check removed from each package in turn, the old tests and the new ones both fail.
- 2026-12-12 — `FUZZ_RUNS` and `FUZZ_SEED` work through the shared Vitest preset, which replaces `fc.assert` while a test runs. No test reads them, so a new property test needs nothing. `LLM_JSON_FUZZ_RUNS` and `LLM_JSON_FUZZ_STREAM_RUNS` are gone.
- 2026-12-12 — The browser smoke passes for 43 entries in 16 packages in about 9 seconds.
- 2026-12-12 — Calibration, `pnpm verify:package <name> --fuzz` on the six verified packages. Everything but V-8 passes in all six, and coverage thresholds are 100 in all six.

    | Package       | Result                                 | Fresh seed | Known in the baseline |
    | ------------- | -------------------------------------- | ---------- | --------------------- |
    | `boolean`     | pass, 3 entries under 2% size headroom | 563903401  | none                  |
    | `india`       | pass, coverage threshold raised to 100 | 1565548569 | 8 layout, 7 interface |
    | `contrast`    | pass                                   | 1603915782 | none                  |
    | `llm-json`    | pass                                   | 1194262521 | 1 layout, 7 interface |
    | `to-markdown` | V-8 fails with both seeds              | 2036159404 | none                  |
    | `redact`      | V-8 fails with both seeds              | 1949159967 | 2 layout              |

- 2026-12-12 — `FUZZ_RUNS=100` with the committed seeds on the other 11 packages: 10 pass, and `number` fails two properties. `codemap` has no property tests.

<br />

<h2 id="handoff">🤝 Handoff</h2>

The calibration failures have a task each, and the six verified tasks stay `done`:

- [to-markdown/T-002](../to-markdown/T-002-empty-link-property.md): the test misreads correct output.
- [redact/T-002](../redact/T-002-literal-placeholder.md): a text that already holds a placeholder does not survive a second turn. It needs the Owner's decision first.

For the other verify tasks:

- `number` fails two properties at 100 times the runs. The inputs are in [its README](../number/README.md#verification), and number/T-001 fixes them.
- A timeout written in a test still counts during a fuzz run. Set a longer one in `vitest.config.ts`.
- Add the package's functions to `assertOptionsContract`, and a call to `scripts/browser-smoke.json` for each new entry.
- `node scripts/verify-package.mjs` started without pnpm fails on Windows. Use `pnpm verify:package`.
