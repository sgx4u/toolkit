---
id: codemap/notes/T-004
title: "`ack`: stamp reviewed notes"
type: task
status: todo
depends_on: [codemap/notes/T-002]
links:
    - brain/modules/codemap/notes/README.md
    - brain/modules/codemap/cli/README.md
graph: []
branch: null
pr: null
created: 2026-12-10
updated: 2026-12-10
---

<div align="center">
<h1 align="center">✅ ack: Stamp Reviewed Notes ✅</h1>

<h3 align="center">After an agent edits a note, `codemap ack` records the hashes it was written against, and refuses to bless notes nobody touched.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/T--004-0d9488?style=for-the-badge&labelColor=353535" alt="T-004" />
    <img src="https://img.shields.io/badge/CODEMAP_NOTES-db2777?style=for-the-badge&labelColor=353535" alt="Module codemap/notes" />
    <img src="https://img.shields.io/badge/STATUS_-_TODO-6b7280?style=for-the-badge&labelColor=353535" alt="Status: todo" />
</p>
</div>

<br />

<h2 id="goal">🎯 Goal</h2>

[codemap/notes Goal](./README.md#goal) 4. Add `ack`, the step between writing a note and `check`. It sets `reviewed` on entries whose text changed in the working tree compared with git `HEAD`, so an agent cannot silently re-stamp notes it never read.

<br />

<h2 id="scope">📦 Scope</h2>

- **In:**
    - `codemap ack --all-edited`: find note entries whose `summary`, `inputs`, `outputs` or `rules` differ from `HEAD` (or are new), including staged, unstaged and untracked notes files, and stamp `reviewed` with the current `factsHash` and `bodyHash` (and `fileHash` for a file entry).
    - `codemap ack <id> …`: stamp the named ids even when unedited, and print `acknowledged without edit` for each, so a reviewer sees it.
    - Refusal: an entry with an empty `summary` is never stamped; unknown ids exit `2`.
    - Outside a git repository, `--all-edited` exits `2` with a clear message.
    - `ack` is a subcommand only. `pnpm codemap` runs `ack --all-edited` as its second step, after `update` and before `build` and `check`. `ack <id> …` stays an advanced call through `pnpm exec codemap ack <id>`. There is no `codemap:ack` script ([codemap/cli/D-001](../cli/README.md#d-001)).
- **Out:** Deciding whether a note is true.

<br />

<h2 id="files">📁 Files</h2>

Expected files and folders. Names may change inside the source layout settled in [codemap/Q-001](../README.md#open-questions); the scope may not.

- `packages/codemap/src/notes/` (`find-edited-entries`, `stamp-reviewed`) with tests that run against a temporary git repository
- `packages/codemap/src/cli/` (`ack-command`)

<br />

<h2 id="acceptance">☑️ Acceptance</h2>

Tick each box only when a test or check proves it.

- [ ] After editing one note in a temporary repository, `ack --all-edited` stamps that entry only and leaves a stale entry nobody edited untouched.
- [ ] An entry with an empty summary is reported and not stamped.
- [ ] `ack <id>` stamps an unedited entry and says it did so.
- [ ] After `update`, an edit and `ack --all-edited`, `check` passes on the fixture.
- [ ] Stamping rewrites only the `reviewed` value, never reorders or reformats the rest of the file.
- [ ] Full checks pass ([definition](../../../../../AGENTS.md#commands)).

<br />

<h2 id="docs-to-update">📝 Docs to update</h2>

- [ ] Task status set to `done` in this task's own pull request, with every proven acceptance box ticked, and the module README if its goal, rules or decisions changed
- [ ] Generated blocks refreshed with `pnpm codemap`, never edited by hand (skip until codemap/T-001 wires it)
- [ ] Package README: the update, edit, ack, check loop
- [ ] Graph notes for every id `pnpm codemap` lists (from codemap/T-001 on; skip before then)
- [ ] Glossary, or a decision written as `proposed`, if this task touched them

<br />

<h2 id="progress">📈 Progress</h2>

Not started yet.

<br />

<h2 id="handoff">🤝 Handoff</h2>

Nothing yet.
