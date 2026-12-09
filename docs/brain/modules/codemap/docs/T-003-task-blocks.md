---
id: codemap/docs/T-003
title: "`codemap tasks`: generated blocks"
type: task
status: todo
depends_on: [codemap/docs/T-001]
links:
    - brain/modules/codemap/docs/README.md
graph: []
branch: null
pr: null
created: 2026-12-10
updated: 2026-12-10
---

<div align="center">
<h1 align="center">🧮 codemap tasks: Generated Blocks 🧮</h1>

<h3 align="center">`codemap tasks` rewrites the **Next up** list and every module's task table from the task files, so nobody types status by hand.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/T--003-0d9488?style=for-the-badge&labelColor=353535" alt="T-003" />
    <img src="https://img.shields.io/badge/CODEMAP_DOCS-db2777?style=for-the-badge&labelColor=353535" alt="Module codemap/docs" />
    <img src="https://img.shields.io/badge/STATUS_-_TODO-6b7280?style=for-the-badge&labelColor=353535" alt="Status: todo" />
</p>
</div>

<br />

<h2 id="goal">🎯 Goal</h2>

[codemap/docs Goal](./README.md#goal) 3. Add the subcommand that keeps the generated blocks in `brain/README.md` and the module READMEs true.

<br />

<h2 id="scope">📦 Scope</h2>

- **In:**
    - `codemap tasks [--docs <folder>]` reads every task file and the module lists, and rewrites only the text between `<!-- BEGIN GENERATED next-up … -->` / `<!-- END GENERATED next-up -->` in `brain/README.md`, and between the `tasks` markers in each module README (never `_`-prefixed folders).
    - The module task table has one row per task in number order with its id (linked), title, `depends_on` (as ids, `—` when none) and a status icon (⬜ todo, 🟢 ready, ✅ done, ⛔️ cancelled). The **Next up** table has an order, the task, its title, `depends_on` and status, and a counts line above it (`done 4 · todo 3 · cancelled 0 · ready 3`).
    - **Next up** lists every ready task (todo, every dependency `done`) in the order of the next-task rule: modules in the order of the **Modules** list, a module's own tasks first, then its sub-modules in the order its README lists them; the first row is marked `· **next**`. When nothing is ready it says so. It does not know about open pull requests, which stay a human or agent check.
    - A done task with a `pr` links to it using the `repository` URL of the root `package.json`.
    - Tables are padded the way Prettier formats Markdown tables, so `pnpm format:check` stays green after a run.
    - Output is stable, uses `\n` line endings, and a second run changes nothing. A missing marker pair exits `1` naming the file; nothing outside the markers is ever touched.
    - `tasks` is a subcommand only. It is the third step of `pnpm codemap` ([codemap/cli/D-001](../cli/README.md#d-001)); there is no `codemap:tasks` script.
- **Out:** Checking that a block is current (codemap/docs/T-004); open pull requests and `in progress` or `in review` states, which need the network.

<br />

<h2 id="files">📁 Files</h2>

Expected files and folders. Names may change inside the source layout settled in [codemap/Q-001](../README.md#open-questions); the scope may not.

- `packages/codemap/src/docs/` (`collect-tasks`, `order-modules`, `find-ready-tasks`, `render-next-up`, `render-task-table`, `write-blocks`) with tests
- `packages/codemap/src/cli/` (`tasks-command`)
- `packages/codemap/test/fixtures/docs-ok/` (a module tree with markers)

<br />

<h2 id="acceptance">☑️ Acceptance</h2>

Tick each box only when a test or check proves it.

- [ ] On the valid fixture, `codemap tasks` is a no-op, and after one task is made `done` it moves the right rows, counts and the `next` marker and nothing else.
- [ ] **Next up** skips a task whose dependency is not `done`, follows the module order and the sub-module order, and says so when nothing is ready.
- [ ] A hand edit inside a generated block is overwritten; text outside the markers is byte-identical.
- [ ] A module README with no marker pair exits `1` and names the file.
- [ ] Running it twice gives byte-identical output on Windows and Linux.
- [ ] Full checks pass ([definition](../../../../../AGENTS.md#commands)).

<br />

<h2 id="docs-to-update">📝 Docs to update</h2>

- [ ] Task status set to `done` in this task's own pull request, with every proven acceptance box ticked, and the module README if its goal, rules or decisions changed
- [ ] Package README: `codemap tasks`
- [ ] The module README's **Code** section
- [ ] Glossary: Generated block
- [ ] Graph notes for every id `pnpm codemap` lists (from codemap/T-001 on; skip before then)
- [ ] Glossary, or a decision written as `proposed`, if this task touched them

<br />

<h2 id="progress">📈 Progress</h2>

Not started yet.

<br />

<h2 id="handoff">🤝 Handoff</h2>

Nothing yet.
