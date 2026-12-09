---
id: codemap/docs/T-005
title: "`docs-check`: links"
type: task
status: todo
depends_on: [codemap/docs/T-004]
links:
    - brain/modules/codemap/docs/README.md
graph: []
branch: null
pr: null
created: 2026-12-10
updated: 2026-12-10
---

<div align="center">
<h1 align="center">🧭 docs-check: Links 🧭</h1>

<h3 align="center">A broken link or anchor in the docs fails CI.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/T--005-0d9488?style=for-the-badge&labelColor=353535" alt="T-005" />
    <img src="https://img.shields.io/badge/CODEMAP_DOCS-db2777?style=for-the-badge&labelColor=353535" alt="Module codemap/docs" />
    <img src="https://img.shields.io/badge/STATUS_-_TODO-6b7280?style=for-the-badge&labelColor=353535" alt="Status: todo" />
</p>
</div>

<br />

<h2 id="goal">🎯 Goal</h2>

[codemap/docs Goal](./README.md#goal) 5. Finish `docs-check` with the link checker, and prove the whole command against the docs standard's own template.

<br />

<h2 id="scope">📦 Scope</h2>

- **In:**
    - Links: every relative Markdown link and every `src`/`href` in HTML inside `docs/`; the target file must exist and, when the link has `#anchor`, an `id="…"` or heading with that anchor must exist. Links inside code fences and inline code, and external URLs, are ignored.
    - A trial run against `docs/` of `sgx4u/templates`, whose only expected findings are the links and graph ids that point into the invented example code; record the exact output in the task's Handoff.
- **Out:** Fixing the templates repository; any change there is a follow-up pull request in that repository.

<br />

<h2 id="files">📁 Files</h2>

Expected files and folders. Names may change inside the source layout settled in [codemap/Q-001](../README.md#open-questions); the scope may not.

- `packages/codemap/src/docs/` (`extract-links`, `check-links`) with tests
- `packages/codemap/src/cli/` (`docs-check-command`, final wiring)
- `packages/codemap/test/fixtures/docs-ok/` and `docs-bad/` (extended)

<br />

<h2 id="acceptance">☑️ Acceptance</h2>

Tick each box only when a test or check proves it.

- [ ] A link to a missing file, a link to a missing anchor, a broken image and a broken `<a href>` each fail with file and line; the same text inside a code fence passes.
- [ ] The trial run on the templates docs is recorded, with each finding explained.
- [ ] Running on this repository's own `docs/` passes in this same task's pull request.
- [ ] Every other `docs-check` finding still passes on the valid fixture, which exits `0`.
- [ ] Full checks pass ([definition](../../../../../AGENTS.md#commands)).

<br />

<h2 id="docs-to-update">📝 Docs to update</h2>

- [ ] Task status set to `done` in this task's own pull request, with every proven acceptance box ticked, and the module README if its goal, rules or decisions changed
- [ ] Generated blocks refreshed with `pnpm codemap`, never edited by hand (skip until codemap/T-001 wires it)
- [ ] Package README: the full `docs-check` reference
- [ ] The module README's **Code** section
- [ ] Graph notes for every id `pnpm codemap` lists (from codemap/T-001 on; skip before then)
- [ ] Glossary, or a decision written as `proposed`, if this task touched them

<br />

<h2 id="progress">📈 Progress</h2>

Not started yet.

<br />

<h2 id="handoff">🤝 Handoff</h2>

Nothing yet.
