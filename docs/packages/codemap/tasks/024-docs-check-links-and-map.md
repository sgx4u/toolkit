---
id: CM-T-024
title: "`docs-check`: links and the brain map"
type: task
status: todo
plan: CM-P-001
depends_on: [CM-T-023]
links:
    - packages/codemap/decisions/005-docs-check-lives-in-the-codemap-package.md
    - brain/map.md
graph: []
branch: null
pr: null
created: 2026-12-10
updated: 2026-12-10
---

<div align="center">
<h1 align="center">🧭 docs-check: Links and the Brain Map 🧭</h1>

<h3 align="center">A broken link fails CI, and the brain's map of every edge between docs is generated, not typed.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/CM--T--024-0d9488?style=for-the-badge&labelColor=353535" alt="CM-T-024" />
    <img src="https://img.shields.io/badge/PLAN_CM--P--001-db2777?style=for-the-badge&labelColor=353535" alt="Plan CM-P-001" />
    <img src="https://img.shields.io/badge/STATUS_-_TODO-6b7280?style=for-the-badge&labelColor=353535" alt="Status: todo" />
</p>
</div>

<br />

<h2 id="goal">🎯 Goal</h2>

[CM-P-001 behaviour](../plans/001-codemap-package.md#behaviour) 20. Finish `docs-check` with the link checker and the map generator, and prove it against the docs standard's own template.

<br />

<h2 id="scope">📦 Scope</h2>

- **In:**
    - Links: every relative Markdown link and every `src`/`href` in HTML inside `docs/`; the target file must exist and, when the link has `#anchor`, an `id="…"` or heading with that anchor must exist. Links inside code fences and inline code, and external URLs, are ignored.
    - The brain map: `docs-check --write` regenerates the **Edges** and **Backlinks** blocks in `brain/map.md` from frontmatter (`plan`, `tasks`, `depends_on`, `links`, `graph`, `supersedes`) in the format of the standard's example; without `--write` the command fails when the blocks are out of date and prints a unified diff.
    - The generated blocks sit between two HTML comment markers so people can write around them.
    - A trial run against `docs/` of `sgx4u/templates`, whose only expected findings are the links and graph ids that point into the invented Shelf code; record the exact output in the task's Handoff.
- **Out:** Fixing the templates repository; any change there is a follow-up pull request in that repository.

<br />

<h2 id="files">📂 Files</h2>

Expected files and folders. Names may change inside the source layout settled in [Q-001](../../../brain/open-questions.md#answered); the scope may not.

- `packages/codemap/src/docs/` (`extract-links`, `check-links`, `build-map`, `write-map`) with tests
- `packages/codemap/src/cli/` (`docs-check-command` extended with `--write`)
- `packages/codemap/test/fixtures/docs-ok/` (a `brain/map.md` with markers)

<br />

<h2 id="acceptance">☑️ Acceptance</h2>

Tick each box only when a test or check proves it.

- [ ] A link to a missing file, a link to a missing anchor, a broken image and a broken `<a href>` each fail with file and line; the same text inside a code fence passes.
- [ ] On the valid fixture, `docs-check --write` is a no-op and a hand edit to a generated edge makes `docs-check` fail with a diff.
- [ ] The generated map lists every task, plan and decision with its edges and every backlink, in a stable order.
- [ ] The trial run on the templates docs is recorded, with each finding explained.
- [ ] Running on this repository's own `docs/` passes after the map is regenerated with `--write` in this same task's pull request.
- [ ] Full checks pass ([definition](../../../../AGENTS.md#commands)).

<br />

<h2 id="docs-to-update">📝 Docs to update</h2>

- [ ] Status set to `done` in this task's own pull request, with every proven acceptance box ticked
- [ ] Board row and brain state, and `docs/brain/map.md` regenerated
- [ ] Package README: the full `docs-check` reference
- [ ] `docs/brain/areas/codemap.md`
- [ ] Graph notes for every id `pnpm codemap:update` lists (from CM-T-027 on; skip before then)
- [ ] Glossary, plans or decisions, if this task touched them

<br />

<h2 id="progress">📈 Progress</h2>

Not started yet.
