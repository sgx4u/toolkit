---
id: CM-T-014
title: Layout positions that stay put
type: task
status: todo
plan: CM-P-001
depends_on: [CM-T-013]
links:
    - packages/codemap/decisions/004-static-cytoscape-viewer-with-precomputed-layout.md
graph: []
branch: null
pr: null
created: 2026-12-10
updated: 2026-12-10
---

<div align="center">
<h1 align="center">📍 Layout Positions That Stay Put 📍</h1>

<h3 align="center">Every layer gets stored node positions, so the map looks the same every time and a diff shows only what really moved.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/CM--T--014-0d9488?style=for-the-badge&labelColor=353535" alt="CM-T-014" />
    <img src="https://img.shields.io/badge/PLAN_CM--P--001-db2777?style=for-the-badge&labelColor=353535" alt="Plan CM-P-001" />
    <img src="https://img.shields.io/badge/STATUS_-_TODO-6b7280?style=for-the-badge&labelColor=353535" alt="Status: todo" />
</p>
</div>

<br />

<h2 id="goal">🎯 Goal</h2>

[CM-P-001 behaviour](../plans/001-codemap-package.md#behaviour) 12, the second third. Run Cytoscape's fcose layout headlessly in Node for each layer and store `x` and `y` on every node, so the browser never has to lay anything out.

<br />

<h2 id="scope">📦 Scope</h2>

- **In:**
    - `layoutGraph`: for each layer, a deterministic start (nodes placed on a ring in sorted id order), then fcose with `randomize: false`, `quality` `default` up to 300 nodes and `draft` above that, positions rounded to whole numbers.
    - `cytoscape` and `cytoscape-fcose` as runtime dependencies, loaded only by the build step.
    - An `inputsHash`: the SHA-256 (12 characters) of the config, the facts files and the notes files, in a fixed order. Positions do not feed it, so a different floating-point result on another machine can never make CI fail.
- **Out:** Writing files (CM-T-015) and the browser (CM-T-016).

<br />

<h2 id="files">📂 Files</h2>

Expected files and folders. Names may change inside the source layout settled in [Q-001](../../../brain/open-questions.md#answered); the scope may not.

- `packages/codemap/src/graph/` (`layout-graph`, `compute-inputs-hash`) with tests
- `packages/codemap/package.json`, `pnpm-workspace.yaml`, `pnpm-lock.yaml`

<br />

<h2 id="acceptance">☑️ Acceptance</h2>

Tick each box only when a test or check proves it.

- [ ] Two runs of `layoutGraph` on the fixture return the same positions to the digit.
- [ ] Every node of every layer has integer `x` and `y`, and no two nodes in a layer share a position.
- [ ] Changing one note changes `inputsHash`; changing only a position, a timestamp or the order the files were read does not.
- [ ] A layer of 300 generated nodes lays out in under 10 seconds on the CI runner (measured, and recorded in the task's Handoff).
- [ ] `cytoscape` runs only in the build step: a test imports the `check` command and proves it does not load Cytoscape.
- [ ] Full checks pass ([definition](../../../../AGENTS.md#commands)).

<br />

<h2 id="docs-to-update">📝 Docs to update</h2>

- [ ] Status set to `done` in this task's own pull request, with every proven acceptance box ticked
- [ ] Board row and brain state
- [ ] `docs/brain/areas/codemap.md`
- [ ] Graph notes for every id `pnpm codemap:update` lists (from CM-T-027 on; skip before then)
- [ ] Glossary, plans or decisions, if this task touched them

<br />

<h2 id="progress">📈 Progress</h2>

Not started yet.
