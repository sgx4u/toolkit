---
id: to-markdown/T-001
title: "Verify @sgx4u/to-markdown"
type: task
status: done
depends_on: []
links:
    - brain/modules/to-markdown/README.md
    - brain/modules/verification/README.md
    - project/to-markdown/README.md
graph: []
branch: null
pr: 198
created: 2026-12-10
updated: 2026-12-10
---

<div align="center">
<h1 align="center">🔍 Verify @sgx4u/to-markdown 🔍</h1>

<h3 align="center">Done on 2026-12-03: the package passed the seven review phases and the final gate.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/T--001-0d9488?style=for-the-badge&labelColor=353535" alt="T-001" />
    <img src="https://img.shields.io/badge/TO--MARKDOWN-db2777?style=for-the-badge&labelColor=353535" alt="Module to-markdown" />
    <img src="https://img.shields.io/badge/STATUS_-_DONE-16a34a?style=for-the-badge&labelColor=353535" alt="Status: done" />
</p>
</div>

<br />

<h2 id="goal">🎯 Goal</h2>

Decide whether `@sgx4u/to-markdown` is good to go. This is the same checklist as every other package, recorded here because it was done by hand, one package at a time, before the checklist became a task. Nothing is left to do: do **not** start this review again.

<br />

<h2 id="scope">📦 Scope</h2>

- **In:** the seven Owner review phases and the final gate on `develop`, as listed in [verification](../verification/README.md#checklist).
- **Out:** the automated harness. [verification/T-003](../verification/T-003-behaviour-checks.md) re-runs it on this package as a calibration; a failing check there opens a new task in this module and never reopens this one.

<br />

<h2 id="acceptance">☑️ Acceptance</h2>

- [✔] The seven Owner review phases ended with nothing left in the groups of [D-003](../verification/README.md#d-003).
- [✔] Tests pass with 467 tests and 100% coverage on all four metrics (V-7). The threshold itself is set to 100.
- [✔] Lint, typecheck, build, `publint`, `attw` and size limits pass (V-9), and the Node 22.12.0 job is green (V-10).
- [✔] The final gate on `develop` after the merge passed: CI green on the merge commit, merged lines reread, headless Chrome run correct (V-11, V-13).
- [✔] Names follow [D-001](../verification/README.md#d-001); types follow [D-002](../verification/README.md#d-002) where it applied.

<br />

<h2 id="docs-to-update">📝 Docs to update</h2>

- [✔] Task status set to `done`, and the module README written from the code and the pull request titles on 2026-12-10.

<br />

<h2 id="progress">📈 Progress</h2>

Newest last, from the verification review chat and the pull requests named in each line.

- 2026-12-03 — [#198](https://github.com/sgx4u/toolkit/pull/198): reached 100% coverage, set the threshold to 100 and reordered two helper files; every removed branch was shown unreachable from the public API.
- 2026-12-03 — Final check on `develop` after the merge: CI green, 467 tests, 100% coverage, typecheck, lint, package checks and sizes pass, merged lines reread, headless Chrome run correct.
- 2026-12-03 — [#204](https://github.com/sgx4u/toolkit/pull/204): the `baseURL` option became `baseUrl`, `applyLlmPreset` and `HtmlElementNodeType` were renamed, and ten interfaces became types, per [verification/D-001](../verification/README.md#d-001) and [D-002](../verification/README.md#d-002).
- 2026-12-10 — Recorded as `done` in this docs layout from the pull requests and the verification review chat. Nothing was re-run.

<br />

<h2 id="handoff">🤝 Handoff</h2>

A static scan on 2026-12-10 found none of the known gaps (coverage threshold, capital-run names, `interface`, rows missing from `FUNCTIONS.md`) in this package.
