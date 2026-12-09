---
id: CM-T-010
title: "`check`: drift, missing, stale and orphan"
type: task
status: todo
plan: CM-P-001
depends_on: [CM-T-009]
links:
    - packages/codemap/decisions/003-notes-are-yaml-keyed-by-id-with-hashes.md
    - brain/open-questions.md
    - packages/codemap/decisions/006-two-pnpm-scripts-chain-the-subcommands.md
graph: []
branch: null
pr: null
created: 2026-12-10
updated: 2026-12-10
---

<div align="center">
<h1 align="center">🚦 check: Drift, Missing, Stale and Orphan 🚦</h1>

<h3 align="center">`codemap check` fails a pull request when the committed facts differ from the code, or a note is missing, stale or orphaned, and says exactly why.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/CM--T--010-0d9488?style=for-the-badge&labelColor=353535" alt="CM-T-010" />
    <img src="https://img.shields.io/badge/PLAN_CM--P--001-db2777?style=for-the-badge&labelColor=353535" alt="Plan CM-P-001" />
    <img src="https://img.shields.io/badge/STATUS_-_TODO-6b7280?style=for-the-badge&labelColor=353535" alt="Status: todo" />
</p>
</div>

<br />

<h2 id="goal">🎯 Goal</h2>

[CM-P-001 behaviour](../plans/001-codemap-package.md#behaviour) 9. Add the `check` command CI runs. It regenerates facts in memory and compares them with the committed files, then reports every finding with an id, a reason and a severity, and exits `1` when any error remains.

<br />

<h2 id="scope">📦 Scope</h2>

- **In:**
    - **Drift:** a facts file that differs from freshly generated facts, or is missing, or has no source file.
    - **Missing, stale, orphan:** from `classifyNotes`. A stale entry whose signature (`factsHash`) changed is an error; one whose `bodyHash` changed is a warning; both follow `staleness.facts` and `staleness.body` from the config. A stale file note uses the `staleness.body` setting (see [Q-004](../../../brain/open-questions.md#answered)).
    - Rename hints: a missing id and an orphan id with the same `bodyHash` are reported as a likely rename.
    - `--format text` (default) and `--format markdown` (a table, also appended to the file named by `GITHUB_STEP_SUMMARY` when that variable is set), and `--strict` to turn warnings into errors. `check` is a subcommand only: agents reach it through `pnpm codemap` (local) and CI through `pnpm codemap:ci`, which runs `check --strict` first; there is no `codemap:check` script ([CM-D-006](../decisions/006-two-pnpm-scripts-chain-the-subcommands.md)).
- **Out:** Prose rules (CM-T-011) and the stale `graph.json` finding (CM-T-015).

<br />

<h2 id="files">📂 Files</h2>

Expected files and folders. Names may change inside the source layout settled in [Q-001](../../../brain/open-questions.md#answered); the scope may not.

- `packages/codemap/src/check/` (`check-map`, `find-drift`, `suggest-renames`, `format-findings`) with tests
- `packages/codemap/src/cli/` (`check-command`)

<br />

<h2 id="acceptance">☑️ Acceptance</h2>

Tick each box only when a test or check proves it.

- [ ] A clean fixture exits `0` with no output beyond a one-line summary.
- [ ] Each of drift, missing, stale-by-signature, stale-by-body and orphan has a test showing its message and exit code; a body-only change is a warning that exits `0` unless `--strict`.
- [ ] Renaming a function in the fixture reports one likely rename pair instead of an unexplained missing and orphan.
- [ ] `--format markdown` output is a valid table with one row per finding and is written to `GITHUB_STEP_SUMMARY` when set.
- [ ] `check` never writes to `facts/` or `notes/`.
- [ ] Full checks pass ([definition](../../../../AGENTS.md#commands)).

<br />

<h2 id="docs-to-update">📝 Docs to update</h2>

- [ ] Status set to `done` in this task's own pull request, with every proven acceptance box ticked
- [ ] Board row and brain state
- [ ] Package README: `check` and the CI job it feeds
- [ ] Glossary: Drift
- [ ] Graph notes for every id `pnpm codemap` lists (from CM-T-027 on; skip before then)
- [ ] Glossary, plans or decisions, if this task touched them

<br />

<h2 id="progress">📈 Progress</h2>

Not started yet.
