---
id: internal/T-001
title: "Verify @sgx4u/internal"
type: task
status: todo
depends_on: [verification/T-003]
links:
    - brain/modules/internal/README.md
    - brain/modules/verification/README.md
graph: []
branch: null
pr: null
created: 2026-12-10
updated: 2026-12-10
---

<div align="center">
<h1 align="center">🔍 Verify @sgx4u/internal 🔍</h1>

<h3 align="center">The private helpers are covered by tests at 100% and match their README.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/T--001-0d9488?style=for-the-badge&labelColor=353535" alt="T-001" />
    <img src="https://img.shields.io/badge/INTERNAL-db2777?style=for-the-badge&labelColor=353535" alt="Module internal" />
    <img src="https://img.shields.io/badge/STATUS_-_TODO-6b7280?style=for-the-badge&labelColor=353535" alt="Status: todo" />
</p>
</div>

<br />

<h2 id="goal">🎯 Goal</h2>

Decide whether `@sgx4u/internal` is good to go, using the parts of the [verification checklist](../verification/README.md#checklist) that apply to a private helper package: V-2, V-3, V-4, V-7 and V-9.

<br />

<h2 id="scope">📦 Scope</h2>

- **In:** the checks below, and fixes inside these packages only.
- **Out:** new presets or rules, publishing, and the verification of the library packages (their own tasks).

<br />

<h2 id="acceptance">☑️ Acceptance</h2>

Tick each box only when a test or check proves it.

- [ ] Coverage is 100% on all four metrics and `vitest.config.ts` says so.
- [ ] The README matches the helpers in `src`.
- [ ] No published package lists `@sgx4u/internal` in `dependencies`, and each one that uses it inlines it in the built output.
- [ ] `pnpm lint`, `pnpm typecheck` and `pnpm test` pass for the package.
- [ ] Full checks pass ([definition](../../../../AGENTS.md#commands)).

<br />

<h2 id="docs-to-update">📝 Docs to update</h2>

- [ ] Task status set to `done` in this task's own pull request, with every proven acceptance box ticked, and the module README if it changed
- [ ] Generated blocks refreshed with `pnpm codemap`, never edited by hand (skip until codemap/T-001 wires it)

<br />

<h2 id="progress">📈 Progress</h2>

- 2026-12-10 — Written from the checklist; not started.

<br />

<h2 id="handoff">🤝 Handoff</h2>

Anything left unfixed under [D-003](../verification/README.md#d-003) goes here with the reason.
