---
id: codemap/viewer/T-005
title: "Dialogs: callers, props and why a note is stale"
type: task
status: todo
depends_on: [codemap/viewer/T-004]
links:
    - brain/modules/codemap/viewer/README.md
graph: []
branch: null
pr: null
created: 2026-12-10
updated: 2026-12-10
---

<div align="center">
<h1 align="center">🪟 Dialogs: Callers, Props and Why a Note Is Stale 🪟</h1>

<h3 align="center">Long lists and explanations open in a dialog you can read, search and close with the keyboard.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/T--005-0d9488?style=for-the-badge&labelColor=353535" alt="T-005" />
    <img src="https://img.shields.io/badge/CODEMAP_VIEWER-db2777?style=for-the-badge&labelColor=353535" alt="Module codemap/viewer" />
    <img src="https://img.shields.io/badge/STATUS_-_TODO-6b7280?style=for-the-badge&labelColor=353535" alt="Status: todo" />
</p>
</div>

<br />

<h2 id="goal">🎯 Goal</h2>

[codemap/viewer Goal](./README.md#goal) 5. Add three dialogs, and the small modal component they share.

<br />

<h2 id="scope">📦 Scope</h2>

- **In:**
    - **All callers:** every declaration that calls the selected node, each with its summary, opened from the `used by` list.
    - **Full props table:** every prop or parameter with type, `optional`, default and constraint, when there are more than a few.
    - **Why this note is stale:** which hash changed (signature, body or file), the old and new short hashes, and the next command to run.
    - The modal: focus moves in and is restored on close, Escape closes, Tab stays inside, and it has `role="dialog"` with a label.
- **Out:** A browser test of the dialogs (codemap/viewer/T-006).

<br />

<h2 id="files">📁 Files</h2>

Expected files and folders. Names may change inside the source layout settled in [codemap/Q-001](../README.md#open-questions); the scope may not.

- `packages/codemap/src/viewer/` (`modal`, `callers-dialog`, `props-dialog`, `stale-dialog`) with tests (view models pure; the modal tested with a DOM test environment)
- `packages/codemap/package.json` (a DOM test environment as a dev dependency only, if needed)

<br />

<h2 id="acceptance">☑️ Acceptance</h2>

Tick each box only when a test or check proves it.

- [ ] The callers view model for a fixture service method lists every caller with its summary.
- [ ] The stale dialog for a body-only change names `bodyHash`, shows both short hashes and the commands `update`, `ack` and `check`.
- [ ] The modal returns focus to the element that opened it, closes on Escape and traps Tab (DOM test).
- [ ] Dialog text is set as text, never as markup.
- [ ] No dependency was added to the shipped bundle other than Cytoscape.
- [ ] Full checks pass ([definition](../../../../../AGENTS.md#commands)).

<br />

<h2 id="docs-to-update">📝 Docs to update</h2>

- [ ] Task status set to `done` in this task's own pull request, with every proven acceptance box ticked, and the module README if its goal, rules or decisions changed
- [ ] Generated blocks refreshed with `pnpm codemap`, never edited by hand (skip until codemap/T-001 wires it)
- [ ] Package README: dialogs
- [ ] Graph notes for every id `pnpm codemap` lists (from codemap/T-001 on; skip before then)
- [ ] Glossary, or a decision written as `proposed`, if this task touched them

<br />

<h2 id="progress">📈 Progress</h2>

Not started yet.

<br />

<h2 id="handoff">🤝 Handoff</h2>

Nothing yet.
