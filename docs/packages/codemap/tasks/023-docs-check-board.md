---
id: CM-T-023
title: "`docs-check`: the task board, indexes and manual chapters"
type: task
status: todo
plan: CM-P-001
depends_on: [CM-T-022]
links:
    - packages/codemap/decisions/005-docs-check-lives-in-the-codemap-package.md
    - packages/codemap/tasks/README.md
graph: []
branch: null
pr: null
created: 2026-12-10
updated: 2026-12-10
---

<div align="center">
<h1 align="center">📋 docs-check: the Task Board, Indexes and Manual Chapters 📋</h1>

<h3 align="center">The task board, the plan and decision indexes and the manual's reading list have to say what the files say.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/CM--T--023-0d9488?style=for-the-badge&labelColor=353535" alt="CM-T-023" />
    <img src="https://img.shields.io/badge/PLAN_CM--P--001-db2777?style=for-the-badge&labelColor=353535" alt="Plan CM-P-001" />
    <img src="https://img.shields.io/badge/STATUS_-_TODO-6b7280?style=for-the-badge&labelColor=353535" alt="Status: todo" />
</p>
</div>

<br />

<h2 id="goal">🎯 Goal</h2>

[CM-P-001 behaviour](../plans/001-codemap-package.md#behaviour) 19. The board is a mirror of task frontmatter; this check keeps the mirror honest, so an agent that changes a status and forgets the board is caught in CI.

<br />

<h2 id="scope">📦 Scope</h2>

- **In:**
    - The board table in `tasks/README.md`: one row per task in id order, with matching title, plan, `depends_on` (as ids, `—` when none) and status icon (`todo` shows ⬜, `done` shows ✅, `cancelled` shows ⛔️; a trailing `· **next**` marks the next ready task and a `· #12` link is allowed).
    - The **Next** badge in the board header equals the lowest-id ready task (todo, dependencies done, plan `agreed`), or says nothing is ready.
    - The plan index (`plans/README.md`) and decision index (`decisions/README.md`): one row per file, matching title and status icon.
    - If `project/` exists: chapter files numbered without gaps, and each listed in `project/README.md`'s reading list in order.
- **Out:** Links and the brain map (CM-T-024). Rewriting the board automatically is out of scope.

<br />

<h2 id="files">📂 Files</h2>

Expected files and folders. Names may change inside the source layout settled in [Q-001](../../../brain/open-questions.md#answered); the scope may not.

- `packages/codemap/src/docs/` (`parse-markdown-table`, `check-board`, `check-indexes`, `check-chapters`, `find-next-task`) with tests
- `packages/codemap/test/fixtures/docs-bad/` (extended)

<br />

<h2 id="acceptance">☑️ Acceptance</h2>

Tick each box only when a test or check proves it.

- [ ] A status icon that differs from the frontmatter, a missing row, an extra row, a wrong dependency list and an out-of-order row each fail with the row's task id.
- [ ] The `next` marker moves correctly in tests: it is the lowest-id ready task, skips a task whose dependency is not `done`, and skips a task whose plan is not `agreed`.
- [ ] A plan or decision row with the wrong status icon fails.
- [ ] A chapter numbered 01, 02, 04 fails; a chapter missing from the reading list fails; a docs folder with no `project/` is fine.
- [ ] The valid fixture still exits `0`.
- [ ] Full checks pass ([definition](../../../../AGENTS.md#commands)).

<br />

<h2 id="docs-to-update">📝 Docs to update</h2>

- [ ] Status set to `done` in this task's own pull request, with every proven acceptance box ticked
- [ ] Board row and brain state
- [ ] `docs/brain/areas/codemap.md`
- [ ] Graph notes for every id `pnpm codemap:update` lists (from CM-T-027 on; skip before then)
- [ ] Glossary, plans or decisions, if this task touched them

<br />

<h2 id="progress">📈 Progress</h2>

Not started yet.
