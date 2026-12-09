---
id: CM-T-029
title: "Ready to publish: README, packaging and a clean install"
type: task
status: todo
plan: CM-P-001
depends_on: [CM-T-028]
links:
    - packages/codemap/decisions/001-build-our-own-typescript-codemap.md
    - brain/areas/codemap.md
graph: []
branch: null
pr: null
created: 2026-12-10
updated: 2026-12-10
---

<div align="center">
<h1 align="center">🚀 Ready to publish: README, Packaging and a Clean Install 🚀</h1>

<h3 align="center">A stranger can install `@sgx4u/codemap` from the packed tarball and follow the README to a working map.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/CM--T--029-0d9488?style=for-the-badge&labelColor=353535" alt="CM-T-029" />
    <img src="https://img.shields.io/badge/PLAN_CM--P--001-db2777?style=for-the-badge&labelColor=353535" alt="Plan CM-P-001" />
    <img src="https://img.shields.io/badge/STATUS_-_TODO-6b7280?style=for-the-badge&labelColor=353535" alt="Status: todo" />
</p>
</div>

<br />

<h2 id="goal">🎯 Goal</h2>

[CM-P-001 behaviour](../plans/001-codemap-package.md#behaviour) 24. Everything short of the publish itself. The first publish of `0.1.0` is done by the Owner from a laptop, as the toolkit's release rules say; this task does not publish and does not add a changeset (changesets start with the first public release).

<br />

<h2 id="scope">📦 Scope</h2>

- **In:**
    - The package README: what it is, install, the two pnpm scripts `codemap` and `codemap:ci` with the steps each runs, the advanced subcommands and their options, the config reference, the note format and prose rules, the CI job, the agent loop to paste into `AGENTS.md`, and a screenshot of the viewer.
    - Function guides and `FUNCTIONS.md` for the public programmatic API, following the toolkit's conventions.
    - A script that packs the package, installs the tarball into a temporary project outside the repository, and runs `codemap init`, `update`, `check`, `build` and `docs-check` there.
    - `publint` and `attw` clean, the pack list reviewed (`dist`, `schema`, licences, README), and `engines`, `repository`, `homepage` and `bugs` set like the other packages.
    - A short "Owner steps" list in the pull request for the first publish.
- **Out:** Publishing, tagging and changesets.

<br />

<h2 id="files">📂 Files</h2>

Expected files and folders. Names may change inside the source layout settled in [Q-001](../../../brain/open-questions.md#answered); the scope may not.

- `packages/codemap/README.md`, `FUNCTIONS.md`, public function guides under `packages/codemap/src/`
- `packages/codemap/scripts/smoke-pack.mjs`, `packages/codemap/package.json`, `scripts/check-pack.mjs` (only if the pack check needs the new files)
- root `README.md` (package list and the description line)

<br />

<h2 id="acceptance">☑️ Acceptance</h2>

Tick each box only when a test or check proves it.

- [ ] The pack smoke script passes locally and runs in CI inside `check:package`.
- [ ] A new project outside the repository goes from `pnpm add -D` of the tarball to an opened `index.html` by following only the README.
- [ ] `npm pack --dry-run` shows no source maps of tests, no fixtures and no `docs/`.
- [ ] The guide summary, JSDoc summary and `FUNCTIONS.md` description are the same sentence for every public function.
- [ ] `pnpm check` and every full check pass, and the pull request lists the Owner steps for `0.1.0`.
- [ ] Full checks pass ([definition](../../../../AGENTS.md#commands)).

<br />

<h2 id="docs-to-update">📝 Docs to update</h2>

- [ ] Status set to `done` in this task's own pull request, with every proven acceptance box ticked
- [ ] Board row and brain state, plan set to `done` in this pull request if every other task is `done`
- [ ] Package README and the root `README.md`
- [ ] Follow-up note for the templates repository: update its `docs/graph/README.md` and `brain/map.md` notes to match what shipped
- [ ] Graph notes for every id `pnpm codemap` lists (from CM-T-027 on; skip before then)
- [ ] Glossary, plans or decisions, if this task touched them

<br />

<h2 id="progress">📈 Progress</h2>

Not started yet.
