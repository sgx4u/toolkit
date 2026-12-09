---
id: codemap/viewer/T-004
title: 'Left sidebar: search, legend and "needs attention"'
type: task
status: todo
depends_on: [codemap/viewer/T-003]
links:
    - brain/modules/codemap/viewer/README.md
graph: []
branch: null
pr: null
created: 2026-12-10
updated: 2026-12-10
---

<div align="center">
<h1 align="center">🔍 Left sidebar: Search, Legend and "needs Attention" 🔍</h1>

<h3 align="center">Find any node by words, filter the web by colour group, and show only the nodes that still need a note.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/T--004-0d9488?style=for-the-badge&labelColor=353535" alt="T-004" />
    <img src="https://img.shields.io/badge/CODEMAP_VIEWER-db2777?style=for-the-badge&labelColor=353535" alt="Module codemap/viewer" />
    <img src="https://img.shields.io/badge/STATUS_-_TODO-6b7280?style=for-the-badge&labelColor=353535" alt="Status: todo" />
</p>
</div>

<br />

<h2 id="goal">🎯 Goal</h2>

[codemap/viewer Goal](./README.md#goal) 4. Fill the left sidebar below the breadcrumb.

<br />

<h2 id="scope">📦 Scope</h2>

- **In:**
    - Search over node id, label, summary and rules, run in the browser over an index built at page load; Enter opens the best match, switching to its layer, and the list shows each result with its path.
    - The legend: one row per group with its colour and a checkbox that hides or shows that group in the current layer.
    - A **Needs attention** switch that shows only `missing` and `stale` nodes and their neighbours, with a count.
    - Layer stats: node and edge counts, and how many nodes need attention.
- **Out:** Dialogs (codemap/viewer/T-005).

<br />

<h2 id="files">📁 Files</h2>

Expected files and folders. Names may change inside the source layout settled in [codemap/Q-001](../README.md#open-questions); the scope may not.

- `packages/codemap/src/viewer/` (`search-index`, `legend`, `attention-filter`, `render-left-sidebar`) with tests (index and filters are pure)

<br />

<h2 id="acceptance">☑️ Acceptance</h2>

Tick each box only when a test or check proves it.

- [ ] Searching a word that appears only in one rule finds that node on the fixture, from any layer, and Enter navigates to it.
- [ ] Unchecking a group hides its nodes and their edges and checking it restores them; the count in the legend matches.
- [ ] The **Needs attention** switch on a fixture with one missing note shows exactly that node and its neighbours.
- [ ] A query with no match shows an explicit empty state.
- [ ] Search over 5,000 generated nodes returns in under 100 ms in the test.
- [ ] Full checks pass ([definition](../../../../../AGENTS.md#commands)).

<br />

<h2 id="docs-to-update">📝 Docs to update</h2>

- [ ] Task status set to `done` in this task's own pull request, with every proven acceptance box ticked, and the module README if its goal, rules or decisions changed
- [ ] Generated blocks refreshed with `pnpm codemap`, never edited by hand (skip until codemap/T-001 wires it)
- [ ] Package README: search and filters
- [ ] Graph notes for every id `pnpm codemap` lists (from codemap/T-001 on; skip before then)
- [ ] Glossary, or a decision written as `proposed`, if this task touched them

<br />

<h2 id="progress">📈 Progress</h2>

Not started yet.

<br />

<h2 id="handoff">🤝 Handoff</h2>

Nothing yet.
