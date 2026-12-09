---
id: codemap/viewer/T-003
title: Node cards and the right sidebar
type: task
status: todo
depends_on: [codemap/viewer/T-002]
links:
    - brain/modules/codemap/viewer/README.md
graph: []
branch: null
pr: null
created: 2026-12-10
updated: 2026-12-10
---

<div align="center">
<h1 align="center">🗂️ Node Cards and the Right Sidebar 🗂️</h1>

<h3 align="center">Selecting a node shows what it does and how to call it: summary, inputs and outputs, types, business rules and who uses it, never raw code.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/T--003-0d9488?style=for-the-badge&labelColor=353535" alt="T-003" />
    <img src="https://img.shields.io/badge/CODEMAP_VIEWER-db2777?style=for-the-badge&labelColor=353535" alt="Module codemap/viewer" />
    <img src="https://img.shields.io/badge/STATUS_-_TODO-6b7280?style=for-the-badge&labelColor=353535" alt="Status: todo" />
</p>
</div>

<br />

<h2 id="goal">🎯 Goal</h2>

[codemap/viewer Goal](./README.md#goal) 3. Give nodes enough on the canvas to read at a glance, and give the right sidebar the full detail for the selected node.

<br />

<h2 id="scope">📦 Scope</h2>

- **In:**
    - **On the canvas:** the node's name, a kind chip, the first line of its summary, and a one-line signature chip (parameter count and return type, or prop count).
    - **Right sidebar:** kind, path and line, summary, inputs and outputs (each description beside its type from the facts), params or props table with types and `optional`, return type, business rules as one-line sentences, `uses` and `used by` lists that move to the clicked node, and the **Go inside** button.
    - A missing or stale note shows a notice in the sidebar saying what is wrong, not an empty field.
    - Everything is built with text nodes, never with `innerHTML` from notes, so a note cannot inject markup.
- **Out:** Dialogs for long lists (codemap/viewer/T-005) and search (codemap/viewer/T-004).

<br />

<h2 id="files">📁 Files</h2>

Expected files and folders. Names may change inside the source layout settled in [codemap/Q-001](../README.md#open-questions); the scope may not.

- `packages/codemap/src/viewer/` (`node-card`, `details-model`, `render-details`, `uses-lists`) with tests; the view model is a pure function from node to display lines

<br />

<h2 id="acceptance">☑️ Acceptance</h2>

Tick each box only when a test or check proves it.

- [ ] For the fixture's controller route, the details model lists summary, both inputs with their types, the return type, each rule on its own line, and the services it uses.
- [ ] A component node lists its props with types and `optional`; a node with a stale note shows the stale notice and the reason.
- [ ] No string reaches the DOM through `innerHTML`; a test feeds a note containing `<img onerror>` and the output holds it as text.
- [ ] Clicking a `uses` entry selects that node, switching layers when it is not in the current one.
- [ ] Raw code never appears: the details model fails a test if any displayed line comes from a source file body.
- [ ] Full checks pass ([definition](../../../../../AGENTS.md#commands)).

<br />

<h2 id="docs-to-update">📝 Docs to update</h2>

- [ ] Task status set to `done` in this task's own pull request, with every proven acceptance box ticked, and the module README if its goal, rules or decisions changed
- [ ] Generated blocks refreshed with `pnpm codemap`, never edited by hand (skip until codemap/T-001 wires it)
- [ ] The module README's **Code** section
- [ ] Graph notes for every id `pnpm codemap` lists (from codemap/T-001 on; skip before then)
- [ ] Glossary, or a decision written as `proposed`, if this task touched them

<br />

<h2 id="progress">📈 Progress</h2>

Not started yet.

<br />

<h2 id="handoff">🤝 Handoff</h2>

Nothing yet.
