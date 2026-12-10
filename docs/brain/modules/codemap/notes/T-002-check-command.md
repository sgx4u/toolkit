---
id: codemap/notes/T-002
title: "`check`: drift, missing, stale and orphan"
type: task
status: done
depends_on: [codemap/notes/T-001]
links:
    - brain/modules/codemap/notes/README.md
    - brain/modules/codemap/cli/README.md
graph: []
branch: task/codemap-notes-T-002
pr: https://github.com/sgx4u/toolkit/pull/241
created: 2026-12-10
updated: 2026-12-10
---

<div align="center">
<h1 align="center">🚦 check: Drift, Missing, Stale and Orphan 🚦</h1>

<h3 align="center">`codemap check` fails a pull request when the committed facts differ from the code, or a note is missing, stale or orphaned, and says exactly why.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/T--002-0d9488?style=for-the-badge&labelColor=353535" alt="T-002" />
    <img src="https://img.shields.io/badge/CODEMAP_NOTES-db2777?style=for-the-badge&labelColor=353535" alt="Module codemap/notes" />
    <img src="https://img.shields.io/badge/STATUS_-_DONE-16a34a?style=for-the-badge&labelColor=353535" alt="Status: done" />
</p>
</div>

<br />

<h2 id="goal">🎯 Goal</h2>

[codemap/notes Goal](./README.md#goal) 2. Add the `check` command CI runs. It regenerates facts in memory and compares them with the committed files, then reports every finding with an id, a reason and a severity, and exits `1` when any error remains.

<br />

<h2 id="scope">📦 Scope</h2>

- **In:**
    - **Drift:** a facts file that differs from freshly generated facts, or is missing, or has no source file.
    - **Missing, stale, orphan:** from `classifyNotes`. A stale entry whose signature (`factsHash`) changed is an error; one whose `bodyHash` changed is a warning; both follow `staleness.facts` and `staleness.body` from the config. A stale file note uses the `staleness.body` setting (see [codemap/notes/Q-001](README.md#open-questions)).
    - Rename hints: a missing id and an orphan id with the same `bodyHash` are reported as a likely rename.
    - `--format text` (default) and `--format markdown` (a table, also appended to the file named by `GITHUB_STEP_SUMMARY` when that variable is set), and `--strict` to turn warnings into errors. `check` is a subcommand only: agents reach it through `pnpm codemap` (local) and CI through `pnpm codemap:ci`, which runs `check --strict` first; there is no `codemap:check` script ([codemap/cli/D-001](../cli/README.md#d-001)).
- **Out:** Prose rules (codemap/notes/T-003) and the stale `graph.json` finding (codemap/graph/T-003).

<br />

<h2 id="files">📁 Files</h2>

Expected files and folders. Names may change inside the source layout settled in [codemap/Q-001](../README.md#open-questions); the scope may not.

- `packages/codemap/src/check/` (`check-map`, `find-drift`, `suggest-renames`, `format-findings`) with tests
- `packages/codemap/src/cli/` (`check-command`)

<br />

<h2 id="acceptance">☑️ Acceptance</h2>

Tick each box only when a test or check proves it.

- [✔] A clean fixture exits `0` with no output beyond a one-line summary.
- [✔] Each of drift, missing, stale-by-signature, stale-by-body and orphan has a test showing its message and exit code; a body-only change is a warning that exits `0` unless `--strict`.
- [✔] Renaming a function in the fixture reports one likely rename pair instead of an unexplained missing and orphan.
- [✔] `--format markdown` output is a valid table with one row per finding and is written to `GITHUB_STEP_SUMMARY` when set.
- [✔] `check` never writes to `facts/` or `notes/`.
- [✔] Full checks pass ([definition](../../../../../AGENTS.md#commands)).

<br />

<h2 id="docs-to-update">📝 Docs to update</h2>

- [✔] Task status set to `done` in this task's own pull request, with every proven acceptance box ticked, and the module README if its goal, rules or decisions changed
- [ ] Generated blocks refreshed with `pnpm codemap`, never edited by hand (skip until codemap/T-001 wires it)
- [✔] Package README: `check` and the CI job it feeds
- [✔] Glossary: Drift
- [ ] Graph notes for every id `pnpm codemap` lists (from codemap/T-001 on; skip before then)
- [✔] Glossary, or a decision written as `proposed`, if this task touched them

<br />

<h2 id="progress">📈 Progress</h2>

- 2026-12-10 — Started on `task/codemap-notes-T-002`. The linked [notes D-001](README.md#d-001) and [cli D-001](../cli/README.md#d-001) are accepted, and notes Q-001 and cli Q-001 are answered.
- 2026-12-10 — `check`, drift, rename hints and both output formats written with tests. Full checks pass; the pull request is open.

<br />

<h2 id="handoff">🤝 Handoff</h2>

- The code is in `packages/codemap/src/check/` (`check-map`, `find-drift`, `suggest-renames`, `format-findings`) and `packages/codemap/src/cli/check-command/`. `checkMap` returns every finding with its kind, severity, id and reason; notes/T-003 can add prose findings to it.
- `update` and `check` share `extractProjectFacts` (`src/extract/`) and `readNotesTexts` and `parseNotesTexts` (`src/notes/read-notes-directory/`). `listFactsFiles` and `isFactsFile` (`src/facts/list-facts-files/`) are shared with `removeStaleFacts`.
- Drift compares bytes with `formatFactsFile`'s output, with three reasons: `facts file missing`, `facts file differs` and `no source file`. Only JSON whose `generatedBy` is `@sgx4u/codemap` counts as a facts file.
- A rename pairs a missing node with an orphan whose `reviewed.body` equals the node's current `bodyHash` (`reviewed.file` and `fileHash` for a file note), and only when the hash is unique on both sides. Until notes/T-004's `ack` stamps `reviewed`, only hand-written hashes give hints. The pair replaces the two findings with one `rename` error.
- Severities: drift, missing, orphan and rename are always errors. A stale note follows `staleness.facts` for `facts changed` and `staleness.body` for `body changed` and `file changed`. `--strict` makes every warning an error. Findings are sorted by kind (drift, rename, missing, stale, orphan), then id and reason.
- `--format` takes `text` or `markdown`, also written `--format=markdown`. A clean Markdown report has the heading and summary but no table. `GITHUB_STEP_SUMMARY` is appended to only with `--format markdown`, resolved against the working folder. It is allowed by name in `packages/codemap/eslint.config.js` rather than added to `turbo.json`, since no turbo task reads it.
- The command registry now loads `update` and `check` through one module, `src/cli/load-commands/`. With one dynamic import per command, rolldown emitted the command chunks even when only `loadConfig` was imported, and size-limit counted them (22.7 kB became 35.4 kB). The runCli and root budgets went up by 1 kB each, for the `check` code.
- Generated blocks were not refreshed: `pnpm codemap` does not exist until codemap/T-001.
