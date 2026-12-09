---
id: CM-T-022
title: "`docs-check`: references and header badges"
type: task
status: todo
plan: CM-P-001
depends_on: [CM-T-021, CM-T-009]
links:
    - packages/codemap/decisions/005-docs-check-lives-in-the-codemap-package.md
    - brain/areas/codemap.md
graph: []
branch: null
pr: null
created: 2026-12-10
updated: 2026-12-10
---

<div align="center">
<h1 align="center">🔖 docs-check: References and Header Badges 🔖</h1>

<h3 align="center">Every `depends_on`, `plan`, `links` and `graph` entry has to point at something real, and a file's badge has to match its status.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/CM--T--022-0d9488?style=for-the-badge&labelColor=353535" alt="CM-T-022" />
    <img src="https://img.shields.io/badge/PLAN_CM--P--001-db2777?style=for-the-badge&labelColor=353535" alt="Plan CM-P-001" />
    <img src="https://img.shields.io/badge/STATUS_-_TODO-6b7280?style=for-the-badge&labelColor=353535" alt="Status: todo" />
</p>
</div>

<br />

<h2 id="goal">🎯 Goal</h2>

[CM-P-001 behaviour](../plans/001-codemap-package.md#behaviour) 18, the second half.

<br />

<h2 id="scope">📦 Scope</h2>

- **In:**
    - `depends_on`, `tasks`, `plan`, `supersedes` and `superseded_by` must name existing ids; `plan` and a plan's `tasks` must agree both ways; `supersedes` and `superseded_by` must agree both ways; `depends_on` has no cycles.
    - Every `links` path exists relative to `docs/`.
    - Every `graph` id in a task or area exists in the facts or the notes; when `graph/facts/` is empty or absent this check is skipped with a notice rather than failing.
    - The header badges: the `STATUS_-_…` badge text equals the frontmatter status (upper case) and the id badge (`CM--T--005`) equals the id.
- **Out:** The board and indexes (CM-T-023).

<br />

<h2 id="files">📂 Files</h2>

Expected files and folders. Names may change inside the source layout settled in [Q-001](../../../brain/open-questions.md#answered); the scope may not.

- `packages/codemap/src/docs/` (`collect-references`, `check-references`, `find-cycles`, `read-header-badges`) with tests
- `packages/codemap/test/fixtures/docs-bad/` (extended)

<br />

<h2 id="acceptance">☑️ Acceptance</h2>

Tick each box only when a test or check proves it.

- [ ] Tests name the file and the problem for: a `depends_on` pointing at a missing task, a cycle of two tasks, a plan listing a task that names a different plan, a `links` path that does not exist, a `graph` id missing from the facts, and a badge that says `DONE` on a `todo` task.
- [ ] A plan marked `superseded` without a matching `supersedes` on the newer plan is reported.
- [ ] With an empty `graph/facts/` folder, graph ids are skipped and the output says so.
- [ ] The valid fixture still exits `0`.
- [ ] Badge colours are not checked in this task.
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
