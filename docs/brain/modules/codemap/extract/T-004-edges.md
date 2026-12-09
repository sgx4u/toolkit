---
id: codemap/extract/T-004
title: Import and call edges
type: task
status: todo
depends_on: [codemap/extract/T-003]
links:
    - brain/modules/codemap/extract/README.md
graph: []
branch: null
pr: null
created: 2026-12-10
updated: 2026-12-10
---

<div align="center">
<h1 align="center">🔗 Import and Call Edges 🔗</h1>

<h3 align="center">Facts also say which files import which, and which declaration calls which, so the graph has lines to draw.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/T--004-0d9488?style=for-the-badge&labelColor=353535" alt="T-004" />
    <img src="https://img.shields.io/badge/CODEMAP_EXTRACT-db2777?style=for-the-badge&labelColor=353535" alt="Module codemap/extract" />
    <img src="https://img.shields.io/badge/STATUS_-_TODO-6b7280?style=for-the-badge&labelColor=353535" alt="Status: todo" />
</p>
</div>

<br />

<h2 id="goal">🎯 Goal</h2>

[codemap/extract Goal](./README.md#goal) 4. Add `edges` to each facts file: import edges between in-repo files, re-export edges, and static call edges between in-repo declarations, each call tagged with how sure the tool is.

<br />

<h2 id="scope">📦 Scope</h2>

- **In:**
    - Import edges `rel: imports` with `typeOnly`; re-export edges `rel: reexports`; edges to files outside the repo or in `node_modules` are dropped.
    - Call edges `rel: calls` resolved by the type checker, owned by the file of the caller, with `confidence: static`. A call that cannot be resolved (a dynamic call, a call through an `any` value, a DI token) is not guessed; it is counted in the file's `unresolvedCalls`.
    - Edges sorted and de-duplicated so the files stay deterministic.
- **Out:** Dependency-injection aware edges and call edges through interfaces; both stay unresolved and counted.

<br />

<h2 id="files">📁 Files</h2>

Expected files and folders. Names may change inside the source layout settled in [codemap/Q-001](../README.md#open-questions); the scope may not.

- `packages/codemap/src/extract/` (`extract-import-edges`, `extract-call-edges`, `sort-edges`) with tests
- `packages/codemap/src/facts/` writer updated for `edges` and `unresolvedCalls`

<br />

<h2 id="acceptance">☑️ Acceptance</h2>

Tick each box only when a test or check proves it.

- [ ] The fixture controller has `calls` edges to the matching service methods, resolved through the injected property's type.
- [ ] A type-only import carries `typeOnly: true`; a barrel produces `reexports` edges and a consumer's import edge points at the barrel.
- [ ] An import of a package from `node_modules` and a call into it produce no edge; a call on an `any` value raises `unresolvedCalls` instead.
- [ ] Edge lists are identical across two runs and across file processing order.
- [ ] Running `update` on the fixture changes only the facts files that gained `edges`; all hashes are unchanged.
- [ ] Full checks pass ([definition](../../../../../AGENTS.md#commands)).

<br />

<h2 id="docs-to-update">📝 Docs to update</h2>

- [ ] Task status set to `done` in this task's own pull request, with every proven acceptance box ticked, and the module README if its goal, rules or decisions changed
- [ ] Generated blocks refreshed with `pnpm codemap`, never edited by hand (skip until codemap/T-001 wires it)
- [ ] The module README's **Code** section
- [ ] Glossary: Edge, Confidence
- [ ] Graph notes for every id `pnpm codemap` lists (from codemap/T-001 on; skip before then)
- [ ] Glossary, or a decision written as `proposed`, if this task touched them

<br />

<h2 id="progress">📈 Progress</h2>

Not started yet.

<br />

<h2 id="handoff">🤝 Handoff</h2>

Nothing yet.
