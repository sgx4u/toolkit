---
id: codemap/docs/T-004
title: "`docs-check`: generated blocks, module lists and manual chapters"
type: task
status: todo
depends_on: [codemap/docs/T-002, codemap/docs/T-003]
links:
    - brain/modules/codemap/docs/README.md
graph: []
branch: null
pr: null
created: 2026-12-10
updated: 2026-12-10
---

<div align="center">
<h1 align="center">📋 docs-check: Generated Blocks, Module Lists and Manual Chapters 📋</h1>

<h3 align="center">The generated **Next up** list and task tables, the module lists and the manual's reading order have to say what the files say.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/T--004-0d9488?style=for-the-badge&labelColor=353535" alt="T-004" />
    <img src="https://img.shields.io/badge/CODEMAP_DOCS-db2777?style=for-the-badge&labelColor=353535" alt="Module codemap/docs" />
    <img src="https://img.shields.io/badge/STATUS_-_TODO-6b7280?style=for-the-badge&labelColor=353535" alt="Status: todo" />
</p>
</div>

<br />

<h2 id="goal">🎯 Goal</h2>

[codemap/docs Goal](./README.md#goal) 4. Finish the structural checks: a generated block that is out of date fails, and so does a module that is missing from its list.

<br />

<h2 id="scope">📦 Scope</h2>

- **In:**
    - Generated blocks: for `next-up` in `brain/README.md` and `tasks` in every module README, both markers must exist exactly once and in order, and the text between them must equal what `codemap tasks` ([codemap/docs/T-003](./T-003-task-blocks.md)) would write. A difference fails with a unified diff naming the file and the block.
    - Module lists: every top-level module folder is in the **Modules** list of `brain/README.md`, every sub-module folder is in its parent's **Sub-modules** list, and every listed module has a folder with a README. A module's `id` matches its path (see codemap/docs/T-001).
    - If `project/` exists: chapter files are numbered without gaps, each is listed in its folder's `README.md` reading order, and each `project/<pkg>/` folder is listed in `project/README.md`; a docs folder with no `project/` is fine.
- **Out:** Links (codemap/docs/T-005). Rewriting the blocks is `codemap tasks` (codemap/docs/T-003).

<br />

<h2 id="files">📁 Files</h2>

Expected files and folders. Names may change inside the source layout settled in [codemap/Q-001](../README.md#open-questions); the scope may not.

- `packages/codemap/src/docs/` (`check-generated-blocks`, `check-module-lists`, `check-chapters`) with tests, reusing the rendering functions of codemap/docs/T-003
- `packages/codemap/test/fixtures/docs-bad/` (extended)

<br />

<h2 id="acceptance">☑️ Acceptance</h2>

Tick each box only when a test or check proves it.

- [ ] A status icon that differs from the task file, a missing row, an extra row, a wrong dependency list and an out-of-order row in a module's task table each fail with the row's task id.
- [ ] A **Next up** list that names a task whose dependency is not `done`, or skips the first ready task, fails.
- [ ] A missing or duplicated marker fails with the file name; text written outside the markers is never examined.
- [ ] A module folder missing from its parent's list fails, and so does a listed module with no folder.
- [ ] A chapter numbered 01, 02, 04 fails; a chapter missing from the reading list fails; a docs folder with no `project/` is fine.
- [ ] The valid fixture still exits `0`.
- [ ] Full checks pass ([definition](../../../../../AGENTS.md#commands)).

<br />

<h2 id="docs-to-update">📝 Docs to update</h2>

- [ ] Task status set to `done` in this task's own pull request, with every proven acceptance box ticked, and the module README if its goal, rules or decisions changed
- [ ] Generated blocks refreshed with `pnpm codemap`, never edited by hand (skip until codemap/T-001 wires it)
- [ ] The module README's **Code** section
- [ ] Graph notes for every id `pnpm codemap` lists (from codemap/T-001 on; skip before then)
- [ ] Glossary, or a decision written as `proposed`, if this task touched them

<br />

<h2 id="progress">📈 Progress</h2>

Not started yet.

<br />

<h2 id="handoff">🤝 Handoff</h2>

Nothing yet.
