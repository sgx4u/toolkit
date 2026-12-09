---
id: CM-T-011
title: Prose rules for notes
type: task
status: todo
plan: CM-P-001
depends_on: [CM-T-010]
links:
    - packages/codemap/decisions/003-notes-are-yaml-keyed-by-id-with-hashes.md
graph: []
branch: null
pr: null
created: 2026-12-10
updated: 2026-12-10
---

<div align="center">
<h1 align="center">✍️ Prose Rules for Notes ✍️</h1>

<h3 align="center">Notes stay short, plain sentences about behaviour; the check rejects anything that looks like code.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/CM--T--011-0d9488?style=for-the-badge&labelColor=353535" alt="CM-T-011" />
    <img src="https://img.shields.io/badge/PLAN_CM--P--001-db2777?style=for-the-badge&labelColor=353535" alt="Plan CM-P-001" />
    <img src="https://img.shields.io/badge/STATUS_-_TODO-6b7280?style=for-the-badge&labelColor=353535" alt="Status: todo" />
</p>
</div>

<br />

<h2 id="goal">🎯 Goal</h2>

[CM-P-001 behaviour](../plans/001-codemap-package.md#behaviour) 10. Add the prose rules to `check` so a note can never become a place to paste code or a paragraph.

<br />

<h2 id="scope">📦 Scope</h2>

- **In:**
    - For every `summary`, input description, `outputs` and `rules` item: one sentence, at most `prose.maxSentenceLength` characters (140 by default), no token from `prose.forbid` (backtick, `=>`, `;`, braces, `if (` by default).
    - One sentence per rule: a full stop followed by a capital letter inside the text is a second sentence, except after common abbreviations (`e.g.`, `i.e.`, `vs.`) and inside numbers.
    - Findings use the id of the note and the field, for example `…#BookmarksController.create rules[1]`.
    - Rules apply only to non-empty text; an empty summary stays a missing finding, not a prose finding.
- **Out:** Checking that a note is true; only a person reviewing the pull request can do that.

<br />

<h2 id="files">📂 Files</h2>

Expected files and folders. Names may change inside the source layout settled in [Q-001](../../../brain/open-questions.md#answered); the scope may not.

- `packages/codemap/src/check/` (`lint-prose`, `split-sentences`) with tests
- `packages/codemap/src/check/check-map/` (extended)

<br />

<h2 id="acceptance">☑️ Acceptance</h2>

Tick each box only when a test or check proves it.

- [ ] A 141-character rule, a rule containing a backtick, one containing `;` and one with two sentences each fail with a message that names the field and the rule broken.
- [ ] `e.g.` and a decimal such as `2.5` do not count as sentence ends.
- [ ] A custom `prose.forbid` list in the config replaces the default list.
- [ ] The notes in the docs template's Shelf example pass the rules.
- [ ] Prose findings are always errors and make `check` exit `1`.
- [ ] Full checks pass ([definition](../../../../AGENTS.md#commands)).

<br />

<h2 id="docs-to-update">📝 Docs to update</h2>

- [ ] Status set to `done` in this task's own pull request, with every proven acceptance box ticked
- [ ] Board row and brain state
- [ ] Package README: note-writing rules
- [ ] Graph notes for every id `pnpm codemap:update` lists (from CM-T-027 on; skip before then)
- [ ] Glossary, plans or decisions, if this task touched them

<br />

<h2 id="progress">📈 Progress</h2>

Not started yet.
