---
id: codemap/T-003
title: "Ready to publish: README, packaging and a clean install"
type: task
status: todo
depends_on: [codemap/T-002]
links:
    - brain/modules/codemap/README.md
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
    <img src="https://img.shields.io/badge/T--003-0d9488?style=for-the-badge&labelColor=353535" alt="T-003" />
    <img src="https://img.shields.io/badge/CODEMAP-db2777?style=for-the-badge&labelColor=353535" alt="Module codemap" />
    <img src="https://img.shields.io/badge/STATUS_-_TODO-6b7280?style=for-the-badge&labelColor=353535" alt="Status: todo" />
</p>
</div>

<br />

<h2 id="goal">🎯 Goal</h2>

[codemap Goal](./README.md#goal) 2. Everything short of the publish itself. The first publish of `1.0.0` is done by the Owner from a laptop, as the toolkit's release rules say; this task does not publish and does not add a changeset (changesets start with the first public release).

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

<h2 id="files">📁 Files</h2>

Expected files and folders. Names may change inside the source layout settled in [codemap/Q-001](README.md#open-questions); the scope may not.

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
- [ ] `pnpm check` and every full check pass, and the pull request lists the Owner steps for `1.0.0`.
- [ ] Full checks pass ([definition](../../../../AGENTS.md#commands)).

<br />

<h2 id="docs-to-update">📝 Docs to update</h2>

- [ ] Task status set to `done` in this task's own pull request, with every proven acceptance box ticked, and the module README if its goal, rules or decisions changed
- [ ] Generated blocks refreshed with `pnpm codemap`, never edited by hand
- [ ] Package README and the root `README.md`
- [ ] Manual: the chapters of `docs/project/codemap/` that describe what shipped (the manual starts empty and the first chapters are written here)
- [ ] Follow-up note for the templates repository: update its `docs/graph/README.md`, its `AGENTS.md` command table and its docs checks to match what shipped
- [ ] Graph notes for every id `pnpm codemap` lists (from codemap/T-001 on; skip before then)
- [ ] Glossary, or a decision written as `proposed`, if this task touched them

<br />

<h2 id="progress">📈 Progress</h2>

Not started yet.

<br />

<h2 id="handoff">🤝 Handoff</h2>

Nothing yet.
