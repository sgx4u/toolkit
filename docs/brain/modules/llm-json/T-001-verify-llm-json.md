---
id: llm-json/T-001
title: "Verify @sgx4u/llm-json"
type: task
status: done
depends_on: []
links:
    - brain/modules/llm-json/README.md
    - brain/modules/verification/README.md
    - project/llm-json/README.md
graph: []
branch: null
pr: 200
created: 2026-12-10
updated: 2026-12-10
---

<div align="center">
<h1 align="center">🔍 Verify @sgx4u/llm-json 🔍</h1>

<h3 align="center">Done on 2026-12-03: the package passed the seven review phases and the final gate.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/T--001-0d9488?style=for-the-badge&labelColor=353535" alt="T-001" />
    <img src="https://img.shields.io/badge/LLM--JSON-db2777?style=for-the-badge&labelColor=353535" alt="Module llm-json" />
    <img src="https://img.shields.io/badge/STATUS_-_DONE-16a34a?style=for-the-badge&labelColor=353535" alt="Status: done" />
</p>
</div>

<br />

<h2 id="goal">🎯 Goal</h2>

Decide whether `@sgx4u/llm-json` is good to go. This is the same checklist as every other package, recorded here because it was done by hand, one package at a time, before the checklist became a task. Nothing is left to do: do **not** start this review again.

<br />

<h2 id="scope">📦 Scope</h2>

- **In:** the seven Owner review phases and the final gate on `develop`, as listed in [verification](../verification/README.md#checklist).
- **Out:** the automated harness. [verification/T-003](../verification/T-003-behaviour-checks.md) re-runs it on this package as a calibration; a failing check there opens a new task in this module and never reopens this one.

<br />

<h2 id="acceptance">☑️ Acceptance</h2>

- [✔] The seven Owner review phases ended with nothing left in the groups of [D-003](../verification/README.md#d-003).
- [✔] Tests pass with 161 tests and 100% coverage on all four metrics (V-7). The threshold itself is set to 100.
- [✔] Lint, typecheck, build, `publint`, `attw` and size limits pass (V-9), and the Node 22.12.0 job is green (V-10).
- [✔] The final gate on `develop` after the merge passed: CI green on the merge commit, merged lines reread, headless Chrome run correct (V-11, V-13).
- [✔] Names follow [D-001](../verification/README.md#d-001); types follow [D-002](../verification/README.md#d-002) where it applied.

<br />

<h2 id="docs-to-update">📝 Docs to update</h2>

- [✔] Task status set to `done`, and the module README written from the code and the pull request titles on 2026-12-10.

<br />

<h2 id="progress">📈 Progress</h2>

Newest last, from the verification review chat and the pull requests named in each line.

- 2026-12-03 — [#199](https://github.com/sgx4u/toolkit/pull/199): reached 100% coverage, set the threshold to 100 and reordered four helper files.
- 2026-12-03 — The large randomized parser test found a real bug, fixed in [#200](https://github.com/sgx4u/toolkit/pull/200): `parseLlmJson` returned an empty object for the valid JSON string `"{"`. When the whole text is already valid JSON it is now parsed directly, as `repairJson` already did. A smaller version of the randomized test now runs in CI.
- 2026-12-03 — Final check on `develop` after the merge: CI green, 161 tests, 100% coverage including all 793 branches, typecheck, lint, package checks and sizes pass; fuzz tests at about 100 times the usual runs with the committed seed and a new seed found no failing case; headless Chrome run correct. Known and left as documented: `extractJson('"{"')` on its own still returns a cut-off object, as extract always did.
- 2026-12-03 — [#205](https://github.com/sgx4u/toolkit/pull/205): wrote abbreviations as ordinary words (`parseLlmJson`, `createLlmJson`, `extractJson`, `repairJson`, `createJsonStream`, `parseNdjsonStream`) per [verification/D-001](../verification/README.md#d-001).
- 2026-12-10 — Recorded as `done` in this docs layout from the pull requests and the verification review chat. Nothing was re-run.

<br />

<h2 id="handoff">🤝 Handoff</h2>

A static scan on 2026-12-10 still shows, in this verified package:

- 1 `interface` declaration in `src`; see [D-002](../verification/README.md#d-002)

These are listed for [verification/T-002](../verification/T-002-static-rules-check.md)'s baseline. A check that fails on them is a new task here, not a reason to say the verification was wrong.
