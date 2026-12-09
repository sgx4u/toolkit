---
id: CM-T-013
title: "Graph model: layers, groups and ghost nodes"
type: task
status: todo
plan: CM-P-001
depends_on: [CM-T-012, CM-T-007, CM-T-008]
links:
    - packages/codemap/decisions/004-static-cytoscape-viewer-with-precomputed-layout.md
    - decisions/006-one-map-per-repo-with-required-notes.md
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
    <img src="https://img.shields.io/badge/CM--T--013-0d9488?style=for-the-badge&labelColor=353535" alt="CM-T-013" />
    <img src="https://img.shields.io/badge/PLAN_CM--P--001-db2777?style=for-the-badge&labelColor=353535" alt="Plan CM-P-001" />
    <img src="https://img.shields.io/badge/STATUS_-_TODO-6b7280?style=for-the-badge&labelColor=353535" alt="Status: todo" />
</p>
</div>

<br />

<h2 id="goal">🎯 Goal</h2>

[CM-P-001 behaviour](../plans/001-codemap-package.md#behaviour) 12, the first third. Build `buildGraph`, a pure function from config, facts and notes to a graph value: a set of layers, each a small web. No files are written and no positions exist yet.

<br />

<h2 id="scope">📦 Scope</h2>

- **In:**
    - Layers keyed by the id of the node that opens them: `project:root` (its packages, or the folders of the one package when there is only one), `pkg:<name>`, `dir:<path>`, a file path (its declarations), and a class or function id (itself plus what it calls and what calls it).
    - Nodes carry id, kind, label, group (the colour: the top-level folder in file layers, the file in symbol layers, or the named layer from `_project.yml`), summary, rules, inputs, outputs, params or props, returns, and an `attention` value (`missing`, `stale` or none).
    - Edges between folders and between files are aggregated from import edges with a `count`; edges that leave the layer become **ghost nodes** at its border.
    - Route nodes `route:<METHOD> <path>`, placed in the same layer as their handler and linked to it.
    - A layer larger than `layout.maxNodesPerLayer` folds its smallest members into a single `+N more` node that opens its own layer.
    - A node with nothing inside it (a constant or a type) has no layer, so it has no "go inside".
- **Out:** Positions (CM-T-014), writing `graph.json` (CM-T-015) and any drawing.

<br />

<h2 id="files">📂 Files</h2>

Expected files and folders. Names may change inside the source layout settled in [Q-001](../../../brain/open-questions.md#answered); the scope may not.

- `packages/codemap/src/graph/` (`build-graph`, `build-layer`, `aggregate-edges`, `fold-large-layer`, `derive-routes`) and the `.type.ts` for the graph model, with tests

<br />

<h2 id="acceptance">☑️ Acceptance</h2>

Tick each box only when a test or check proves it.

- [ ] On the fixture, `project:root` lists the package's folders, each folder layer lists its files and sub-folders, and a file layer lists its declarations, with the ids from the plan's data contract.
- [ ] Every non-ghost node appears in exactly one layer as a member and every layer's opener node exists.
- [ ] A cross-folder import appears as one aggregated edge with the right `count`, and a call to another file appears as a ghost node.
- [ ] A layer over the limit folds into a `+N more` node whose layer lists the folded nodes.
- [ ] `attention` is `missing` for a node whose note is absent or empty and `stale` for one whose hashes differ.
- [ ] The output is identical across two runs.
- [ ] Full checks pass ([definition](../../../../AGENTS.md#commands)).

<br />

<h2 id="docs-to-update">📝 Docs to update</h2>

- [ ] Status set to `done` in this task's own pull request, with every proven acceptance box ticked
- [ ] Board row and brain state
- [ ] `docs/brain/areas/codemap.md`
- [ ] Glossary: Layer, Ghost node, Needs attention, Group
- [ ] Graph notes for every id `pnpm codemap:update` lists (from CM-T-027 on; skip before then)
- [ ] Glossary, plans or decisions, if this task touched them

<br />

<h2 id="progress">📈 Progress</h2>

Not started yet.
