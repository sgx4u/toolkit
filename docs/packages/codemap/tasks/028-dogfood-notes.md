---
id: CM-T-028
title: "Dogfood: notes for every exported declaration"
type: task
status: todo
plan: CM-P-001
depends_on: [CM-T-027]
links:
    - brain/areas/codemap.md
graph: []
branch: null
pr: null
created: 2026-12-10
updated: 2026-12-10
---

<div align="center">
<h1 align="center">📝 Dogfood: Notes for Every Exported Declaration 📝</h1>

<h3 align="center">Every exported function, type and command of `@sgx4u/codemap` has a short, true note, and the graph shows how the tool works.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/CM--T--028-0d9488?style=for-the-badge&labelColor=353535" alt="CM-T-028" />
    <img src="https://img.shields.io/badge/PLAN_CM--P--001-db2777?style=for-the-badge&labelColor=353535" alt="Plan CM-P-001" />
    <img src="https://img.shields.io/badge/STATUS_-_TODO-6b7280?style=for-the-badge&labelColor=353535" alt="Status: todo" />
</p>
</div>

<br />

<h2 id="goal">🎯 Goal</h2>

[CM-P-001 behaviour](../plans/001-codemap-package.md#behaviour) 23, the content half. Raise the toolkit config to the standard default (`exported` required) and write the notes with the tool's own loop. This is the first full trial of the update, edit, ack and check cycle by an agent, so the task's Handoff records what was awkward.

<br />

<h2 id="scope">📦 Scope</h2>

- **In:**
    - `require.summary` set to `["exported", "file", "folder"]` in the toolkit config.
    - A note for every exported declaration in `packages/codemap/src`, written to the prose rules, each rule a real branch of the code.
    - Folder and project notes and layer names in `_project.yml` that group the graph into extract, notes, check, graph, viewer and docs.
    - Fixes to the tool for anything the trial shows is wrong, only when small; larger fixes become new `todo` tasks.
- **Out:** Review of every note's truth; the final review does that.

<br />

<h2 id="files">📂 Files</h2>

Expected files and folders. Names may change inside the source layout settled in [Q-001](../../../brain/open-questions.md#answered); the scope may not.

- `docs/graph/notes/`, `docs/graph/facts/`, `docs/graph/view/`, `docs/graph/codemap.config.json`
- small fixes in `packages/codemap/src/` if the trial needs them

<br />

<h2 id="acceptance">☑️ Acceptance</h2>

Tick each box only when a test or check proves it.

- [ ] `pnpm codemap` is green with `exported` required and no warnings left unexplained.
- [ ] Opening `docs/graph/view/index.html`, the Owner can go from the project to the `check` command's function and read its summary, inputs, outputs and rules.
- [ ] The loop was run as written in `AGENTS.md` (update, edit, ack, check, build), and the Handoff lists the steps that were slow or unclear.
- [ ] No note contains code, and the prose rules pass.
- [ ] The `view/` written by `pnpm codemap` is committed, and `pnpm codemap:ci` reports no view finding.
- [ ] Full checks pass ([definition](../../../../AGENTS.md#commands)).

<br />

<h2 id="docs-to-update">📝 Docs to update</h2>

- [ ] Status set to `done` in this task's own pull request, with every proven acceptance box ticked
- [ ] Board row and brain state
- [ ] Handoff with the lessons, and follow-up tasks if any
- [ ] Graph notes for every id `pnpm codemap` lists (from CM-T-027 on; skip before then)
- [ ] Glossary, plans or decisions, if this task touched them

<br />

<h2 id="progress">📈 Progress</h2>

Not started yet.
