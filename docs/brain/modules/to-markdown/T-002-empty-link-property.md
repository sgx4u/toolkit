---
id: to-markdown/T-002
title: "Fix the empty-link property test"
type: task
status: todo
depends_on: [verification/T-003]
links:
    - brain/modules/to-markdown/README.md
    - brain/modules/verification/T-003-behaviour-checks.md
graph: []
branch: null
pr: null
created: 2026-12-12
updated: 2026-12-12
---

<div align="center">
<h1 align="center">🔗 Fix the empty-link property test 🔗</h1>

<h3 align="center">The large fuzz run fails on a test that misreads correct output.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/T--002-0d9488?style=for-the-badge&labelColor=353535" alt="T-002" />
    <img src="https://img.shields.io/badge/TO--MARKDOWN-db2777?style=for-the-badge&labelColor=353535" alt="Module to-markdown" />
    <img src="https://img.shields.io/badge/STATUS_-_TODO-6b7280?style=for-the-badge&labelColor=353535" alt="Status: todo" />
</p>
</div>

<br />

<h2 id="goal">🎯 Goal</h2>

The property "never writes a javascript: link or an empty link with the llm preset" holds at 100 times its usual number of runs. Today it fails there, and the output it fails on is correct.

<br />

<h2 id="scope">📦 Scope</h2>

- **In:** the check for an empty link in `invariants.property.test.ts`. The input `<a href="/x (y">[` gives `[\[](/x%20\(y)`, a link whose text is an escaped `[`. The test looks for the text `[](` anywhere, and finds it there. It must tell an escaped bracket from the start of a link.
- **Out:** any change to the output of `toMarkdown`, and removing the check.

<br />

<h2 id="files">📁 Files</h2>

- `packages/to-markdown/src/invariants.property.test.ts`

<br />

<h2 id="acceptance">☑️ Acceptance</h2>

Tick each box only when a test or check proves it.

- [ ] The input above is a fixed test case, and passes.
- [ ] The property still fails when an empty link is written on purpose, shown with a temporary change.
- [ ] `pnpm verify:package to-markdown --fuzz` passes with both seeds (V-8).
- [ ] Full checks pass ([definition](../../../../AGENTS.md#commands)).

<br />

<h2 id="docs-to-update">📝 Docs to update</h2>

- [ ] Task status set to `done` in this task's own pull request, with every proven acceptance box ticked
- [ ] The module README's verification status no longer lists this gap

<br />

<h2 id="progress">📈 Progress</h2>

- 2026-12-12 — Found by the calibration run of [verification/T-003](../verification/T-003-behaviour-checks.md), with the committed seed and with seed 2036159404. Not started.
- 2026-12-12 — The Owner deferred this to the finalizing of the package. Do not start it before that.

<br />

<h2 id="handoff">🤝 Handoff</h2>

The same property also runs in CI at its usual number of runs, where it passes.
