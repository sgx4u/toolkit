---
id: CM-T-015
title: "`build`: graph.json and a view that notices when it is old"
type: task
status: todo
plan: CM-P-001
depends_on: [CM-T-014]
links:
    - packages/codemap/decisions/004-static-cytoscape-viewer-with-precomputed-layout.md
graph: []
branch: null
pr: null
created: 2026-12-10
updated: 2026-12-10
---

<div align="center">
<h1 align="center">🏗️ build: Graph.json and a View That Notices When It Is Old 🏗️</h1>

<h3 align="center">`codemap build` writes `graph.json`, and `check` fails a pull request when the committed copy is out of date.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/CM--T--015-0d9488?style=for-the-badge&labelColor=353535" alt="CM-T-015" />
    <img src="https://img.shields.io/badge/PLAN_CM--P--001-db2777?style=for-the-badge&labelColor=353535" alt="Plan CM-P-001" />
    <img src="https://img.shields.io/badge/STATUS_-_TODO-6b7280?style=for-the-badge&labelColor=353535" alt="Status: todo" />
</p>
</div>

<br />

<h2 id="goal">🎯 Goal</h2>

[CM-P-001 behaviour](../plans/001-codemap-package.md#behaviour) 12, the last third. Register `build`, which writes `view/graph.json` (the whole graph with positions, plus `inputsHash`), and teach `check` to compare that hash with the inputs.

<br />

<h2 id="scope">📦 Scope</h2>

- **In:**
    - `graph.json`: `{ schema: 1, inputsHash, generatedBy, project, layers }` with sorted keys and tabs, no timestamps.
    - `build` runs the same steps as `update` for facts in memory (it never edits notes) and refuses to build when `check` would report errors other than a stale view, so a broken map is never published. `--force` builds anyway.
    - `check` gains the **view** finding: `graph.json` missing, or its `inputsHash` differs from the current inputs.
- **Out:** `index.html` (CM-T-016).

<br />

<h2 id="files">📂 Files</h2>

Expected files and folders. Names may change inside the source layout settled in [Q-001](../../../brain/open-questions.md#answered); the scope may not.

- `packages/codemap/src/graph/` (`write-graph-json`), `packages/codemap/src/check/` (`find-view-drift`)
- `packages/codemap/src/cli/` (`build-command`) with tests

<br />

<h2 id="acceptance">☑️ Acceptance</h2>

Tick each box only when a test or check proves it.

- [ ] `build` on a clean fixture writes `view/graph.json` and `check` then exits `0`; editing one note makes `check` report the view as out of date until `build` runs again.
- [ ] `build` on a fixture with a missing note exits `1` and writes nothing, and `--force` writes it.
- [ ] Two builds produce identical bytes.
- [ ] `graph.json` contains no source code: the same no-code assertion as CM-T-004 passes over it.
- [ ] `graph.json` for the fixture is under 500 KB.
- [ ] Full checks pass ([definition](../../../../AGENTS.md#commands)).

<br />

<h2 id="docs-to-update">📝 Docs to update</h2>

- [ ] Status set to `done` in this task's own pull request, with every proven acceptance box ticked
- [ ] Board row and brain state
- [ ] Package README: `build`
- [ ] Graph notes for every id `pnpm codemap:update` lists (from CM-T-027 on; skip before then)
- [ ] Glossary, plans or decisions, if this task touched them

<br />

<h2 id="progress">📈 Progress</h2>

Not started yet.
