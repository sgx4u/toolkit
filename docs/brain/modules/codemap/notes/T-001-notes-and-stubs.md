---
id: codemap/notes/T-001
title: "Notes files and stubs in `update`"
type: task
status: done
depends_on: [codemap/extract/T-003]
links:
    - brain/modules/codemap/notes/README.md
    - brain/product.md
graph: []
branch: task/codemap-notes-T-001
pr: https://github.com/sgx4u/toolkit/pull/240
created: 2026-12-10
updated: 2026-12-10
---

<div align="center">
<h1 align="center">📒 Notes Files and Stubs in Update 📒</h1>

<h3 align="center">Agents get a YAML note to fill in for every file, folder and declaration that needs one, and `update` lists what is missing, stale or orphaned.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/T--001-0d9488?style=for-the-badge&labelColor=353535" alt="T-001" />
    <img src="https://img.shields.io/badge/CODEMAP_NOTES-db2777?style=for-the-badge&labelColor=353535" alt="Module codemap/notes" />
    <img src="https://img.shields.io/badge/STATUS_-_DONE-16a34a?style=for-the-badge&labelColor=353535" alt="Status: done" />
</p>
</div>

<br />

<h2 id="goal">🎯 Goal</h2>

[codemap/notes Goal](./README.md#goal) 1. Define the notes files and make `update` create stubs for the nodes that need one, without ever overwriting or deleting what an agent wrote. `update` ends by printing three lists, **missing**, **stale** and **orphan**; the failing exit code for them belongs to `check` (codemap/notes/T-002).

<br />

<h2 id="scope">📦 Scope</h2>

- **In:**
    - The notes model (see the [data contract](../README.md#data-contract)): `notes/<path>.yml` per source file with a `file:` entry and a `nodes:` map keyed by node id, `notes/_folders/<dir>.yml` per folder, and `notes/_project.yml`.
    - Reading and writing with the `yaml` library in a form Prettier does not change: sorted keys, four-space indent, single quotes, and `reviewed` as a flow mapping.
    - Stubs for every node whose kind the config requires (and the file and folder nodes): an empty `summary`, plus empty `inputs`, `outputs` and `rules` for declarations. Nodes of an optional kind get no stub but keep a note if one exists.
    - A classifier `classifyNotes` that returns missing (entry absent or `summary` empty), stale (a stored hash differs from the facts) and orphan (an entry or a whole notes file whose id or source no longer exists).
- **Out:** The failing exit code (codemap/notes/T-002), prose rules (codemap/notes/T-003) and stamping hashes (codemap/notes/T-004).

<br />

<h2 id="files">📁 Files</h2>

Expected files and folders. Names may change inside the source layout settled in [codemap/Q-001](../README.md#open-questions); the scope may not.

- `packages/codemap/src/notes/` (`read-notes-file`, `write-notes-file`, `build-stubs`, `classify-notes`, `notes-path`) with tests
- `packages/codemap/src/cli/` (`update-command` extended)
- `packages/codemap/test/fixtures/shelf-notes/` (hand-written notes, one stale and one orphan)

<br />

<h2 id="acceptance">☑️ Acceptance</h2>

Tick each box only when a test or check proves it.

- [✔] `update` on the fixture creates exactly the stubs the config requires, and a second run changes no file.
- [✔] A note an agent edited is never overwritten, reordered into a different key order or deleted, even when its node vanished (it becomes an orphan).
- [✔] Writing a notes file and running Prettier with the docs config over it changes nothing (a test calls Prettier's API).
- [✔] The three lists come from one function the later `check` reuses, and each entry says why (`facts changed`, `body changed`, `file changed`, `source file deleted`, `node removed`).
- [✔] A node added to a source file appears as missing on the next `update`; a node removed from a source file turns its note into an orphan.
- [✔] Full checks pass ([definition](../../../../../AGENTS.md#commands)).

<br />

<h2 id="docs-to-update">📝 Docs to update</h2>

- [✔] Task status set to `done` in this task's own pull request, with every proven acceptance box ticked, and the module README if its goal, rules or decisions changed
- [ ] Generated blocks refreshed with `pnpm codemap`, never edited by hand (skip until codemap/T-001 wires it)
- [✔] Package README: notes files
- [✔] Glossary: Note, Stub, Missing, Stale, Orphan
- [ ] Graph notes for every id `pnpm codemap` lists (from codemap/T-001 on; skip before then)
- [✔] Glossary, or a decision written as `proposed`, if this task touched them

<br />

<h2 id="progress">📈 Progress</h2>

- 2026-12-10 — Started on `task/codemap-notes-T-001`. The linked [notes D-001](README.md#d-001) is accepted and [notes Q-001](README.md#open-questions) is answered.
- 2026-12-10 — Notes paths, reading, stubs, `classifyNotes` and `updateNotes` written and wired into `update`, with the `shelf-notes` fixture. Full checks pass; the pull request is open.

<br />

<h2 id="handoff">🤝 Handoff</h2>

- The code is in `packages/codemap/src/notes/`: `to-notes-file-path`, `read-notes-file`, `add-note-stubs`, `is-note-required`, `list-folders`, `classify-notes` and `update-notes`. The scope's `write-notes-file` and `build-stubs` became `add-note-stubs`, and `notes-path` became `to-notes-file-path`.
- Stubs are spliced into the file's text rather than written by re-serialising the YAML: re-serialising moved an agent's comments and rewrapped long lines. Each new id goes before the first existing id that sorts after it (above that entry's comments), or at the end, so the agent's lines keep their bytes and order. Ids already out of order are left as they are.
- Quotes are double, not single as the scope says: the repository's Prettier config has `singleQuote: false`, and the data contract's example uses double quotes. Keys are written in contract order (`schema`, `file`, `nodes`; `summary`, `inputs`, `outputs`, `rules`), with node ids sorted. An empty value is written as `summary:`.
- Stubs are written with LF line endings. In a repository that checks notes files out with CRLF, a stub's lines would end differently from the agent's until Prettier runs; this repository's `.gitattributes` sets `eol=lf`, so it does not happen here.
- Files are parsed with the YAML failsafe schema, so a hash such as `012345678901` keeps its leading zero.
- `exported` covers every exported declaration, class members included (a member follows its class). `internal-function` covers a `function` node that is not exported. The project note is always required; file and folder notes follow `require.summary`.
- A note without `reviewed` is never stale, and only notes/T-004's `ack` writes `reviewed`. Orphans are reported and never deleted.
- `update` still exits `0` with the lists; the failing exit code is notes/T-002, which can call `classifyNotes` directly. A notes file that is not YAML or not a notes file throws `CodemapNotesError`, which exits `2`.
- `yaml` joins ts-morph in size-limit's ignore list, since only the lazily loaded `update` chunk imports it. The runCli and root budgets went up by 3.5 kB for the notes code in that chunk.
- Generated blocks were not refreshed: `pnpm codemap` does not exist until codemap/T-001.
