---
id: CM-T-009
title: "Notes files and stubs in `update`"
type: task
status: todo
plan: CM-P-001
depends_on: [CM-T-005]
links:
    - packages/codemap/decisions/003-notes-are-yaml-keyed-by-id-with-hashes.md
    - decisions/006-one-map-per-repo-with-required-notes.md
graph: []
branch: null
pr: null
created: 2026-12-10
updated: 2026-12-10
---

<div align="center">
<h1 align="center">📒 Notes Files and Stubs in Update 📒</h1>

<h3 align="center">Agents get a YAML note to fill in for every file, folder and declaration that needs one, and `update` lists what is missing, stale or orphaned.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/CM--T--009-0d9488?style=for-the-badge&labelColor=353535" alt="CM-T-009" />
    <img src="https://img.shields.io/badge/PLAN_CM--P--001-db2777?style=for-the-badge&labelColor=353535" alt="Plan CM-P-001" />
    <img src="https://img.shields.io/badge/STATUS_-_TODO-6b7280?style=for-the-badge&labelColor=353535" alt="Status: todo" />
</p>
</div>

<br />

<h2 id="goal">🎯 Goal</h2>

[CM-P-001 behaviour](../plans/001-codemap-package.md#behaviour) 8. Define the notes files and make `update` create stubs for the nodes that need one, without ever overwriting or deleting what an agent wrote. `update` ends by printing three lists, **missing**, **stale** and **orphan**; the failing exit code for them belongs to `check` (CM-T-010).

<br />

<h2 id="scope">📦 Scope</h2>

- **In:**
    - The notes model (see the plan's data contract): `notes/<path>.yml` per source file with a `file:` entry and a `nodes:` map keyed by node id, `notes/_folders/<dir>.yml` per folder, and `notes/_project.yml`.
    - Reading and writing with the `yaml` library in a form Prettier does not change: sorted keys, four-space indent, single quotes, and `reviewed` as a flow mapping.
    - Stubs for every node whose kind the config requires (and the file and folder nodes): an empty `summary`, plus empty `inputs`, `outputs` and `rules` for declarations. Nodes of an optional kind get no stub but keep a note if one exists.
    - A classifier `classifyNotes` that returns missing (entry absent or `summary` empty), stale (a stored hash differs from the facts) and orphan (an entry or a whole notes file whose id or source no longer exists).
- **Out:** The failing exit code (CM-T-010), prose rules (CM-T-011) and stamping hashes (CM-T-012).

<br />

<h2 id="files">📂 Files</h2>

Expected files and folders. Names may change inside the source layout settled in [Q-001](../../../brain/open-questions.md#answered); the scope may not.

- `packages/codemap/src/notes/` (`read-notes-file`, `write-notes-file`, `build-stubs`, `classify-notes`, `notes-path`) with tests
- `packages/codemap/src/cli/` (`update-command` extended)
- `packages/codemap/test/fixtures/shelf-notes/` (hand-written notes, one stale and one orphan)

<br />

<h2 id="acceptance">☑️ Acceptance</h2>

Tick each box only when a test or check proves it.

- [ ] `update` on the fixture creates exactly the stubs the config requires, and a second run changes no file.
- [ ] A note an agent edited is never overwritten, reordered into a different key order or deleted, even when its node vanished (it becomes an orphan).
- [ ] Writing a notes file and running Prettier with the docs config over it changes nothing (a test calls Prettier's API).
- [ ] The three lists come from one function the later `check` reuses, and each entry says why (`facts changed`, `body changed`, `file changed`, `source file deleted`, `node removed`).
- [ ] A node added to a source file appears as missing on the next `update`; a node removed from a source file turns its note into an orphan.
- [ ] Full checks pass ([definition](../../../../AGENTS.md#commands)).

<br />

<h2 id="docs-to-update">📝 Docs to update</h2>

- [ ] Status set to `done` in this task's own pull request, with every proven acceptance box ticked
- [ ] Board row and brain state
- [ ] Package README: notes files
- [ ] Glossary: Note, Stub, Missing, Stale, Orphan
- [ ] Graph notes for every id `pnpm codemap:update` lists (from CM-T-027 on; skip before then)
- [ ] Glossary, plans or decisions, if this task touched them

<br />

<h2 id="progress">📈 Progress</h2>

Not started yet.
