---
id: codemap/docs/T-002
title: "`docs-check`: references and header badges"
type: task
status: todo
depends_on: [codemap/docs/T-001, codemap/notes/T-001]
links:
    - brain/modules/codemap/docs/README.md
graph: []
branch: null
pr: null
created: 2026-12-10
updated: 2026-12-10
---

<div align="center">
<h1 align="center">🔖 docs-check: References and Header Badges 🔖</h1>

<h3 align="center">Every `depends_on`, `links` and `graph` entry has to point at something real, and a file's badges have to match its frontmatter.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/T--002-0d9488?style=for-the-badge&labelColor=353535" alt="T-002" />
    <img src="https://img.shields.io/badge/CODEMAP_DOCS-db2777?style=for-the-badge&labelColor=353535" alt="Module codemap/docs" />
    <img src="https://img.shields.io/badge/STATUS_-_TODO-6b7280?style=for-the-badge&labelColor=353535" alt="Status: todo" />
</p>
</div>

<br />

<h2 id="goal">🎯 Goal</h2>

[codemap/docs Goal](./README.md#goal) 2. Add the cross-file half of the frontmatter checks and the header and decision badge checks.

<br />

<h2 id="scope">📦 Scope</h2>

- **In:**
    - Every `depends_on` entry names an existing task id, and the dependencies have no cycles.
    - Every `links` path exists relative to `docs/`.
    - Every `graph` id in a task or module README exists in the facts or the notes; when `graph/facts/` is empty or absent this check is skipped with a notice rather than failing. A module's `code` paths are not checked, because planned code may not exist yet.
    - A decision that says it supersedes another, or is superseded by another, names a decision that exists and says the same back.
    - The header badges of a task: the `STATUS_-_…` badge text equals the frontmatter status (upper case), the id badge (`T--005`) equals the number in the id, and the module badge equals the module path with `_` for each `/`.
    - The status badge of every decision section equals the status written in its status line.
- **Out:** The generated blocks and the module lists (codemap/docs/T-004).

<br />

<h2 id="files">📁 Files</h2>

Expected files and folders. Names may change inside the source layout settled in [codemap/Q-001](../README.md#open-questions); the scope may not.

- `packages/codemap/src/docs/` (`collect-references`, `check-references`, `find-cycles`, `read-header-badges`, `check-decision-badges`) with tests
- `packages/codemap/test/fixtures/docs-bad/` (extended)

<br />

<h2 id="acceptance">☑️ Acceptance</h2>

Tick each box only when a test or check proves it.

- [ ] Tests name the file and the problem for: a `depends_on` pointing at a missing task, a cycle of two tasks, a `links` path that does not exist, a `graph` id missing from the facts, a badge that says `DONE` on a `todo` task, a module badge that names another module, and a decision whose badge differs from its status line.
- [ ] A decision marked `superseded` without a matching reference from the newer decision is reported.
- [ ] With an empty `graph/facts/` folder, graph ids are skipped and the output says so.
- [ ] The valid fixture still exits `0`.
- [ ] Badge colours are not checked in this task.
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
