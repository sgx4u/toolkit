---
id: codemap/docs/T-001
title: "`docs-check`: files, frontmatter and ids"
type: task
status: todo
depends_on: [codemap/cli/T-002]
links:
    - brain/modules/codemap/docs/README.md
    - brain/modules/codemap/cli/README.md
graph: []
branch: null
pr: null
created: 2026-12-10
updated: 2026-12-10
---

<div align="center">
<h1 align="center">🧾 docs-check: Files, Frontmatter and Ids 🧾</h1>

<h3 align="center">`codemap docs-check` reads the docs folder and fails when a task or module README has the wrong name, bad frontmatter or a wrong id.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/T--001-0d9488?style=for-the-badge&labelColor=353535" alt="T-001" />
    <img src="https://img.shields.io/badge/CODEMAP_DOCS-db2777?style=for-the-badge&labelColor=353535" alt="Module codemap/docs" />
    <img src="https://img.shields.io/badge/STATUS_-_TODO-6b7280?style=for-the-badge&labelColor=353535" alt="Status: todo" />
</p>
</div>

<br />

<h2 id="goal">🎯 Goal</h2>

[codemap/docs Goal](./README.md#goal) 1. Add the first half of `docs-check`: it finds the docs files of the module layout and checks that every file is named, shaped and numbered the way the guide says.

<br />

<h2 id="scope">📦 Scope</h2>

- **In:**
    - Discovery under `docs/brain/`: `README.md`, `product.md`, every module `README.md` and every `T-nnn-<slug>.md` under `brain/modules/`. Any folder whose name starts with `_` (the `_template` module) is skipped.
    - File names: a task is `T-<nnn>-<slug>.md` with three digits and a lowercase kebab-case slug; a module folder name is lowercase kebab-case.
    - Ids: a task's `id` is `<module path>/T-<nnn>` and the number matches its file name; a module README's `id` is its path under `brain/modules/`; `brain/README.md` has `id: brain`, `type: brain-entry` and `brain/product.md` has `id: product`, `type: product`. Ids are unique.
    - Frontmatter keys, types and allowed values for each kind: task statuses `todo | done | cancelled`; dates are `YYYY-MM-DD`; a `done` task has a `pr`; a task that is not `done` has `pr: null` or an open pull request number, and `branch` is `null` or follows `task/<module path with - for />-T-nnn`.
    - Decision sections in `product.md` and module READMEs: each is an `<h3 id="d-nnn">` with three digits, numbers unique within the file and never reused (gaps are allowed). Open questions are bullets that start with `Q-nnn` and a 🟠 or ✅ marker, unique within the file.
    - `--docs <folder>` (default `docs`), the same exit codes as the other commands, and findings as `path: message`.
    - `docs-check` is a subcommand only. It runs as the last step of `pnpm codemap` and as the middle step of `pnpm codemap:ci`; there is no `docs:check` script ([codemap/cli/D-001](../cli/README.md#d-001)).
- **Out:** Cross-file references and badges (codemap/docs/T-002), the generated blocks and the module lists (codemap/docs/T-004), links (codemap/docs/T-005).

<br />

<h2 id="files">📁 Files</h2>

Expected files and folders. Names may change inside the source layout settled in [codemap/Q-001](../README.md#open-questions); the scope may not.

- `packages/codemap/src/docs/` (`find-doc-files`, `read-frontmatter`, `validate-frontmatter`, `docs-rules`) with tests
- `packages/codemap/test/fixtures/docs-ok/` and `docs-bad/` (small docs folders in the module layout)
- `packages/codemap/src/cli/` (`docs-check-command`)

<br />

<h2 id="acceptance">☑️ Acceptance</h2>

Tick each box only when a test or check proves it.

- [ ] A small valid docs folder exits `0`.
- [ ] Each of these has a test that names the file and the problem: a missing key, an unknown status, a task `done` without `pr`, a file number that differs from its id, an id that does not match the folder, two files with one id, a bad date, a decision heading with a malformed id, and a repeated decision number.
- [ ] A module folder whose name starts with `_` is skipped.
- [ ] `docs-check` never loads ts-morph or Cytoscape; a test inspects the modules the command imports, so a docs-only repository gets a fast check.
- [ ] The frontmatter parser reads tab or space indentation and rejects a file with no frontmatter where one is required.
- [ ] `pnpm exec codemap docs-check --docs <a path with no docs>` exits `2` with a clear message.
- [ ] Full checks pass ([definition](../../../../../AGENTS.md#commands)).

<br />

<h2 id="docs-to-update">📝 Docs to update</h2>

- [ ] Task status set to `done` in this task's own pull request, with every proven acceptance box ticked, and the module README if its goal, rules or decisions changed
- [ ] Generated blocks refreshed with `pnpm codemap`, never edited by hand (skip until codemap/T-001 wires it)
- [ ] Package README: `docs-check`
- [ ] The module README's **Code** section
- [ ] Glossary: Docs check
- [ ] Graph notes for every id `pnpm codemap` lists (from codemap/T-001 on; skip before then)
- [ ] Glossary, or a decision written as `proposed`, if this task touched them

<br />

<h2 id="progress">📈 Progress</h2>

Not started yet.

<br />

<h2 id="handoff">🤝 Handoff</h2>

Nothing yet.
