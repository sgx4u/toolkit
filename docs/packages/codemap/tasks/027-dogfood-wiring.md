---
id: CM-T-027
title: "Dogfood: the toolkit maps and checks itself"
type: task
status: todo
plan: CM-P-001
depends_on: [CM-T-020, CM-T-024, CM-T-025]
links:
    - decisions/006-one-map-per-repo-with-required-notes.md
    - brain/areas/codemap.md
graph: []
branch: null
pr: null
created: 2026-12-10
updated: 2026-12-10
---

<div align="center">
<h1 align="center">🐕 Dogfood: the Toolkit Maps and Checks Itself 🐕</h1>

<h3 align="center">The toolkit runs `codemap` and `docs:check` on its own code and docs in CI, so the first real user is us.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/CM--T--027-0d9488?style=for-the-badge&labelColor=353535" alt="CM-T-027" />
    <img src="https://img.shields.io/badge/PLAN_CM--P--001-db2777?style=for-the-badge&labelColor=353535" alt="Plan CM-P-001" />
    <img src="https://img.shields.io/badge/STATUS_-_TODO-6b7280?style=for-the-badge&labelColor=353535" alt="Status: todo" />
</p>
</div>

<br />

<h2 id="goal">🎯 Goal</h2>

[CM-P-001 behaviour](../plans/001-codemap-package.md#behaviour) 23, the wiring half. Turn the tool on for `packages/codemap` and for this `docs/` folder, with structural notes only; CM-T-028 adds notes for every exported declaration.

<br />

<h2 id="scope">📦 Scope</h2>

- **In:**
    - `docs/graph/codemap.config.json` created with `codemap init`, mapping `packages/codemap` only, with `require.summary` limited to `file` and `folder` for now.
    - Root scripts `codemap:update`, `codemap:ack`, `codemap:check`, `codemap:build` and `docs:check`, working on Windows and Linux, building the package first when needed. `@sgx4u/codemap` is a root dev dependency (`workspace:*`).
    - `pnpm check` runs `codemap:check` and `docs:check`.
    - A CI job named `codemap` running both commands on every pull request. The Owner decides whether to add it to the required checks.
    - `docs/graph/` committed: facts, notes for the project, folders and files, and the built `view/`, plus a short `docs/graph/README.md` for this repository.
    - `AGENTS.md` and the brain: replace the "until CM-T-027" notes with the real commands.
    - The `docs/` folder passes `docs:check`, with `brain/map.md` regenerated.
- **Out:** Notes for exported declarations (CM-T-028), the other packages (a later migration plan).

<br />

<h2 id="files">📂 Files</h2>

Expected files and folders. Names may change inside the source layout settled in [Q-001](../../../brain/open-questions.md#answered); the scope may not.

- `docs/graph/` (config, facts, notes, view, README), `docs/brain/map.md`
- `package.json` (root scripts), `.prettierignore` (the generated `docs/graph/facts` and `docs/graph/view`), `.github/workflows/ci.yml`, `AGENTS.md`, `docs/brain/README.md`, `pnpm-lock.yaml`

<br />

<h2 id="acceptance">☑️ Acceptance</h2>

Tick each box only when a test or check proves it.

- [ ] `pnpm codemap:check` and `pnpm docs:check` pass from a clean checkout on Linux CI, and on Windows when run by the Owner.
- [ ] The CI job fails when a note is made stale (shown once in a throwaway pull request, linked in the Handoff).
- [ ] `pnpm check` still finishes in a time the Owner accepts; record the before and after.
- [ ] `docs/graph/view/index.html` opens from disk and the Owner can drill from the project to a file.
- [ ] Nothing under `packages/` other than `packages/codemap` is mapped, and no other package's files change.
- [ ] Full checks pass ([definition](../../../../AGENTS.md#commands)).

<br />

<h2 id="docs-to-update">📝 Docs to update</h2>

- [ ] Status set to `done` in this task's own pull request, with every proven acceptance box ticked
- [ ] Board row and brain state
- [ ] `docs/graph/README.md`, `AGENTS.md` commands table, brain **State**
- [ ] Package README: using it in CI
- [ ] Graph notes for every id `pnpm codemap:update` lists (from CM-T-027 on; skip before then)
- [ ] Glossary, plans or decisions, if this task touched them

<br />

<h2 id="progress">📈 Progress</h2>

Not started yet.
