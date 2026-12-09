---
id: codemap/graph/T-001
title: "Graph model: layers, groups and ghost nodes"
type: task
status: todo
depends_on: [codemap/notes/T-004, codemap/extract/T-005, codemap/extract/T-006]
links:
    - brain/modules/codemap/graph/README.md
    - brain/modules/codemap/viewer/README.md
    - brain/product.md
graph: []
branch: null
pr: null
created: 2026-12-10
updated: 2026-12-10
---

<div align="center">
<h1 align="center">🕸️ Graph model: Layers, Groups and Ghost Nodes 🕸️</h1>

<h3 align="center">Facts and notes merge into small webs, one per layer, from the whole project down to a single function.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/T--001-0d9488?style=for-the-badge&labelColor=353535" alt="T-001" />
    <img src="https://img.shields.io/badge/CODEMAP_GRAPH-db2777?style=for-the-badge&labelColor=353535" alt="Module codemap/graph" />
    <img src="https://img.shields.io/badge/STATUS_-_TODO-6b7280?style=for-the-badge&labelColor=353535" alt="Status: todo" />
</p>
</div>

<br />

<h2 id="goal">🎯 Goal</h2>

[codemap/graph Goal](./README.md#goal) 1, the first third. Build `buildGraph`, a pure function from config, facts and notes to a graph value: a set of layers, each a small web. No files are written and no positions exist yet.

<br />

<h2 id="scope">📦 Scope</h2>

- **In:**
    - Layers keyed by the id of the node that opens them: `project:root` (its packages, or the folders of the one package when there is only one), `pkg:<name>`, `dir:<path>`, a file path (its declarations), and a class or function id (itself plus what it calls and what calls it).
    - Nodes carry id, kind, label, group (the colour: the top-level folder in file layers, the file in symbol layers, or the named layer from `_project.yml`), summary, rules, inputs, outputs, params or props, returns, and an `attention` value (`missing`, `stale` or none).
    - Edges between folders and between files are aggregated from import edges with a `count`; edges that leave the layer become **ghost nodes** at its border.
    - Route nodes `route:<METHOD> <path>`, placed in the same layer as their handler and linked to it.
    - A layer larger than `layout.maxNodesPerLayer` folds its smallest members into a single `+N more` node that opens its own layer.
    - A node with nothing inside it (a constant or a type) has no layer, so it has no "go inside".
- **Out:** Positions (codemap/graph/T-002), writing `graph.json` (codemap/graph/T-003) and any drawing.

<br />

<h2 id="files">📁 Files</h2>

Expected files and folders. Names may change inside the source layout settled in [codemap/Q-001](../README.md#open-questions); the scope may not.

- `packages/codemap/src/graph/` (`build-graph`, `build-layer`, `aggregate-edges`, `fold-large-layer`, `derive-routes`) and the `.type.ts` for the graph model, with tests

<br />

<h2 id="acceptance">☑️ Acceptance</h2>

Tick each box only when a test or check proves it.

- [ ] On the fixture, `project:root` lists the package's folders, each folder layer lists its files and sub-folders, and a file layer lists its declarations, with the [node ids](../README.md#data-contract).
- [ ] Every non-ghost node appears in exactly one layer as a member and every layer's opener node exists.
- [ ] A cross-folder import appears as one aggregated edge with the right `count`, and a call to another file appears as a ghost node.
- [ ] A layer over the limit folds into a `+N more` node whose layer lists the folded nodes.
- [ ] `attention` is `missing` for a node whose note is absent or empty and `stale` for one whose hashes differ.
- [ ] The output is identical across two runs.
- [ ] Full checks pass ([definition](../../../../../AGENTS.md#commands)).

<br />

<h2 id="docs-to-update">📝 Docs to update</h2>

- [ ] Task status set to `done` in this task's own pull request, with every proven acceptance box ticked, and the module README if its goal, rules or decisions changed
- [ ] Generated blocks refreshed with `pnpm codemap`, never edited by hand (skip until codemap/T-001 wires it)
- [ ] The module README's **Code** section
- [ ] Glossary: Layer, Ghost node, Needs attention, Group
- [ ] Graph notes for every id `pnpm codemap` lists (from codemap/T-001 on; skip before then)
- [ ] Glossary, or a decision written as `proposed`, if this task touched them

<br />

<h2 id="progress">📈 Progress</h2>

Not started yet.

<br />

<h2 id="handoff">🤝 Handoff</h2>

Nothing yet.
