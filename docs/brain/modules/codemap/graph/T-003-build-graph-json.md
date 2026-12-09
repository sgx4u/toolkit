---
id: codemap/graph/T-003
title: "`build`: graph.json and a view that notices when it is old"
type: task
status: todo
depends_on: [codemap/graph/T-002]
links:
    - brain/modules/codemap/graph/README.md
    - brain/modules/codemap/viewer/README.md
    - brain/modules/codemap/cli/README.md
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
    <img src="https://img.shields.io/badge/T--003-0d9488?style=for-the-badge&labelColor=353535" alt="T-003" />
    <img src="https://img.shields.io/badge/CODEMAP_GRAPH-db2777?style=for-the-badge&labelColor=353535" alt="Module codemap/graph" />
    <img src="https://img.shields.io/badge/STATUS_-_TODO-6b7280?style=for-the-badge&labelColor=353535" alt="Status: todo" />
</p>
</div>

<br />

<h2 id="goal">🎯 Goal</h2>

[codemap/graph Goal](./README.md#goal) 1, the last third. Register `build`, which writes `view/graph.json` (the whole graph with positions, plus `inputsHash`), and teach `check` to compare that hash with the inputs.

<br />

<h2 id="scope">📦 Scope</h2>

- **In:**
    - `graph.json`: `{ schema: 1, inputsHash, generatedBy, project, layers }` with sorted keys and tabs, no timestamps.
    - `build` runs the same steps as `update` for facts in memory (it never edits notes) and writes the view even when notes are missing or stale, so the local chain `pnpm codemap` always reaches `check`, which reports those notes. `build` still stops on a bad config.
    - `check` gains the **view** finding: `graph.json` missing, or its `inputsHash` differs from the current inputs.
    - `build --check`: read-only. It computes the view in memory, writes nothing, and exits `1` when the committed `view/` differs from it. It is the last step of `pnpm codemap:ci`.
    - In the local chain `pnpm codemap`, `build` runs before `check`. There it still writes the view when notes are missing or stale, so the chain reaches `check` and ends with the list of notes to write or fix. A bad config still stops it ([codemap/cli/D-001](../cli/README.md#d-001)).
- **Out:** `index.html` (codemap/viewer/T-001).

<br />

<h2 id="files">📁 Files</h2>

Expected files and folders. Names may change inside the source layout settled in [codemap/Q-001](../README.md#open-questions); the scope may not.

- `packages/codemap/src/graph/` (`write-graph-json`), `packages/codemap/src/check/` (`find-view-drift`)
- `packages/codemap/src/cli/` (`build-command`) with tests

<br />

<h2 id="acceptance">☑️ Acceptance</h2>

Tick each box only when a test or check proves it.

- [ ] `build` on a clean fixture writes `view/graph.json` and `check` then exits `0`; editing one note makes `check` report the view as out of date until `build` runs again.
- [ ] `build` on a fixture with a missing note writes `view/graph.json`, and the following `check` lists the missing note.
- [ ] Two builds produce identical bytes.
- [ ] `build --check` on a current view exits `0`; after editing one note and running `update`, it exits `1` and leaves `view/` byte-identical.
- [ ] In the chain `update && ack --all-edited && build && check && docs-check`, a fixture with a missing note still gets a fresh `view/`, and `check` lists the missing note.
- [ ] `graph.json` contains no source code: the same no-code assertion as codemap/extract/T-002 passes over it.
- [ ] `graph.json` for the fixture is under 500 KB.
- [ ] Full checks pass ([definition](../../../../../AGENTS.md#commands)).

<br />

<h2 id="docs-to-update">📝 Docs to update</h2>

- [ ] Task status set to `done` in this task's own pull request, with every proven acceptance box ticked, and the module README if its goal, rules or decisions changed
- [ ] Generated blocks refreshed with `pnpm codemap`, never edited by hand (skip until codemap/T-001 wires it)
- [ ] Package README: `build`
- [ ] Graph notes for every id `pnpm codemap` lists (from codemap/T-001 on; skip before then)
- [ ] Glossary, or a decision written as `proposed`, if this task touched them

<br />

<h2 id="progress">📈 Progress</h2>

Not started yet.

<br />

<h2 id="handoff">🤝 Handoff</h2>

Nothing yet.
