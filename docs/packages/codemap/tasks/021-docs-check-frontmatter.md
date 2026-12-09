---
id: CM-T-021
title: "`docs-check`: files, frontmatter and ids"
type: task
status: todo
plan: CM-P-001
depends_on: [CM-T-002]
links:
    - packages/codemap/decisions/005-docs-check-lives-in-the-codemap-package.md
    - brain/areas/codemap.md
    - packages/codemap/decisions/006-two-pnpm-scripts-chain-the-subcommands.md
graph: []
branch: null
pr: null
created: 2026-12-10
updated: 2026-12-10
---

<div align="center">
<h1 align="center">🧾 docs-check: Files, Frontmatter and Ids 🧾</h1>

<h3 align="center">`codemap docs-check` reads the docs folder and fails when a plan, decision, task or area note has bad frontmatter or a wrong id.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/CM--T--021-0d9488?style=for-the-badge&labelColor=353535" alt="CM-T-021" />
    <img src="https://img.shields.io/badge/PLAN_CM--P--001-db2777?style=for-the-badge&labelColor=353535" alt="Plan CM-P-001" />
    <img src="https://img.shields.io/badge/STATUS_-_TODO-6b7280?style=for-the-badge&labelColor=353535" alt="Status: todo" />
</p>
</div>

<br />

<h2 id="goal">🎯 Goal</h2>

[CM-P-001 behaviour](../plans/001-codemap-package.md#behaviour) 18, the first half. Add the second command of the package. It validates the structure of `docs/` against the docs standard's guide: file names, ids, frontmatter keys and statuses.

<br />

<h2 id="scope">📦 Scope</h2>

- **In:**
    - Discovery of `plans/`, `decisions/`, `tasks/` and `brain/areas/` files, skipping `README.md` and `_template.md`.
    - File name `<nnn>-<slug>.md` with a lowercase kebab-case slug; the number matches the id (`CM-P-001`, `CM-D-001`, `CM-T-001`, area id `area:<file name>`); ids unique per kind.
    - Frontmatter keys, types and allowed values for each kind: task statuses `todo | done | cancelled`, plan statuses `proposed | agreed | done | superseded | cancelled`, decision statuses `proposed | accepted | superseded`; dates are `YYYY-MM-DD`; `decided` may be `null` only while a decision is `proposed`; a `done` task has a `pr`.
    - `--docs <folder>` (default `docs`), the same exit codes as the other commands, and findings as `path: message`.
    - `docs-check` is a subcommand only. It runs as the last step of `pnpm codemap` and as the middle step of `pnpm codemap:ci`; there is no `docs:check` script ([CM-D-006](../decisions/006-two-pnpm-scripts-chain-the-subcommands.md)).
- **Out:** Cross-file references and badges (CM-T-022), the board and indexes (CM-T-023), links and the brain map (CM-T-024).

<br />

<h2 id="files">📂 Files</h2>

Expected files and folders. Names may change inside the source layout settled in [Q-001](../../../brain/open-questions.md#answered); the scope may not.

- `packages/codemap/src/docs/` (`find-doc-files`, `read-frontmatter`, `validate-frontmatter`, `docs-rules`) with tests
- `packages/codemap/test/fixtures/docs-ok/` and `docs-bad/` (small docs folders)
- `packages/codemap/src/cli/` (`docs-check-command`)

<br />

<h2 id="acceptance">☑️ Acceptance</h2>

Tick each box only when a test or check proves it.

- [ ] A small valid docs folder exits `0`.
- [ ] Each of these has a test that names the file and the problem: a missing key, an unknown status, a task `done` without `pr`, a file number that differs from its id, two files with one id, a bad date, and `decided: null` on an accepted decision.
- [ ] A `_template.md` and a `README.md` in a folder are skipped.
- [ ] `docs-check` never loads ts-morph or Cytoscape; a test inspects the modules the command imports, so a docs-only repository gets a fast check.
- [ ] The frontmatter parser reads tab or space indentation and rejects a file with no frontmatter where one is required.
- [ ] `pnpm exec codemap docs-check --docs <a path with no docs>` exits `2` with a clear message.
- [ ] Full checks pass ([definition](../../../../AGENTS.md#commands)).

<br />

<h2 id="docs-to-update">📝 Docs to update</h2>

- [ ] Status set to `done` in this task's own pull request, with every proven acceptance box ticked
- [ ] Board row and brain state
- [ ] Package README: `docs-check`
- [ ] `docs/brain/areas/codemap.md`
- [ ] Glossary: Docs check
- [ ] Graph notes for every id `pnpm codemap` lists (from CM-T-027 on; skip before then)
- [ ] Glossary, plans or decisions, if this task touched them

<br />

<h2 id="progress">📈 Progress</h2>

Not started yet.
