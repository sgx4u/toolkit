---
id: module-name/T-000
title: What this task delivers
type: task
status: todo
depends_on: []
links: []
graph: []
branch: null
pr: null
created: YYYY-MM-DD
updated: YYYY-MM-DD
---

<div align="center">
<h1 align="center">✅ What This Task Delivers ✅</h1>

<h3 align="center">One sentence: the behaviour that exists once this is merged.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/T--000-0d9488?style=for-the-badge&labelColor=353535" alt="T-000" />
    <img src="https://img.shields.io/badge/MODULE_NAME-db2777?style=for-the-badge&labelColor=353535" alt="Module module-name" />
    <img src="https://img.shields.io/badge/STATUS_-_TODO-6b7280?style=for-the-badge&labelColor=353535" alt="Status: todo" />
</p>
</div>

<br />

> [!NOTE]
> **Template file.** Copy it to `T-<next number>-<slug>.md` in the module's folder. Size a task for one session of a medium agent: if it needs more, split it. Number tasks in build order, because the lowest number goes first when two are ready.

<br />

<h2 id="goal">🎯 Goal</h2>

What to build, as behaviour a caller can observe. Cite the module's Goal numbers.

<br />

<h2 id="scope">📦 Scope</h2>

- **In:** what this task covers.
- **Out:** what it leaves to other tasks, with their full ids.

<br />

<h2 id="files">📁 Files</h2>

Paths this task is expected to create or change. Anything outside this list needs a line in **Handoff**.

- `src/module-name/module-name.service.ts`

<br />

<h2 id="acceptance">☑️ Acceptance</h2>

Tick each box only when a test or check proves it.

Tick a done item as `- [✔]` (U+2714, a heavy check mark), and leave an open one as `- [ ]`. Never write `- [x]` or `- [X]`.

- [ ] Behaviour statement one.
- [ ] Behaviour statement two.
- [ ] `pnpm check` passes.

<br />

<h2 id="docs-to-update">📝 Docs to update</h2>

- [ ] Task status set to `done` in this task's own pull request, with every proven acceptance box ticked, and the module README if its goal, rules or decisions changed
- [ ] Generated blocks refreshed with `pnpm codemap`, never edited by hand
- [ ] Graph notes for every id `pnpm codemap` lists
- [ ] Manual chapters whose story changed (name them)
- [ ] Glossary, or a decision written as `proposed`, if this task touched them

<br />

<h2 id="progress">📈 Progress</h2>

Newest last. One line per meaningful step: date, what happened, and links.

- YYYY-MM-DD — Started on `task/module-name-T-000`.

<br />

<h2 id="handoff">🤝 Handoff</h2>

Anything the next agent or the reviewer must know that is not obvious from the diff: a surprise, a shortcut, a follow-up task to create.
