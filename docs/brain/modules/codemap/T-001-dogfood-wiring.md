---
id: codemap/T-001
title: "Dogfood: the toolkit maps and checks itself"
type: task
status: todo
depends_on: [codemap/viewer/T-005, codemap/docs/T-005, codemap/cli/T-003]
links:
    - brain/modules/codemap/README.md
    - brain/product.md
    - brain/modules/codemap/cli/README.md
graph: []
branch: null
pr: null
created: 2026-12-10
updated: 2026-12-10
---

<div align="center">
<h1 align="center">🐕 Dogfood: the Toolkit Maps and Checks Itself 🐕</h1>

<h3 align="center">The toolkit runs `pnpm codemap` locally and `pnpm codemap:ci` on its own code and docs in CI, so the first real user is us.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/T--001-0d9488?style=for-the-badge&labelColor=353535" alt="T-001" />
    <img src="https://img.shields.io/badge/CODEMAP-db2777?style=for-the-badge&labelColor=353535" alt="Module codemap" />
    <img src="https://img.shields.io/badge/STATUS_-_TODO-6b7280?style=for-the-badge&labelColor=353535" alt="Status: todo" />
</p>
</div>

<br />

<h2 id="goal">🎯 Goal</h2>

[codemap Goal](./README.md#goal) 1, the wiring half. Turn the tool on for `packages/codemap` and for this `docs/` folder, with structural notes only; codemap/T-002 adds notes for every exported declaration.

<br />

<h2 id="scope">📦 Scope</h2>

- **In:**
    - `docs/graph/codemap.config.json` created with `codemap init`, mapping `packages/codemap` only, with `require.summary` limited to `file` and `folder` for now.
    - Two root scripts, each a visible chain of subcommands ([codemap/cli/D-001](cli/README.md#d-001)): `"codemap": "codemap update && codemap ack --all-edited && codemap tasks && codemap build && codemap check && codemap docs-check"` and `"codemap:ci": "codemap check --strict && codemap docs-check && codemap build --check"`. Both work on Windows and Linux and build the package first when needed. No other codemap script is added. `@sgx4u/codemap` is a root dev dependency (`workspace:*`).
    - `pnpm check` runs `codemap:ci`.
    - A CI job named `codemap` running `pnpm codemap:ci` on every pull request. The Owner decides whether to add it to the required checks.
    - `docs/graph/` committed: facts, notes for the project, folders and files, and the built `view/`, plus a short `docs/graph/README.md` for this repository.
    - `AGENTS.md` and the brain: replace the "until codemap/T-001" notes with the real commands, and say that the generated blocks are now maintained by `pnpm codemap`.
    - The `docs/` folder passes the docs check, with the generated blocks (the **Next up** list and every module's task table) refreshed by `pnpm codemap`.
- **Out:** Notes for exported declarations (codemap/T-002), the other packages (each is a later migration of its own).

<br />

<h2 id="files">📁 Files</h2>

Expected files and folders. Names may change inside the source layout settled in [codemap/Q-001](README.md#open-questions); the scope may not.

- `docs/graph/` (config, facts, notes, view, README), and the generated blocks in `docs/brain/README.md` and the module READMEs
- `package.json` (root scripts), `.prettierignore` (the generated `docs/graph/facts` and `docs/graph/view`), `.github/workflows/ci.yml`, `AGENTS.md`, `docs/brain/README.md`, `pnpm-lock.yaml`

<br />

<h2 id="acceptance">☑️ Acceptance</h2>

Tick each box only when a test or check proves it.

- [ ] `pnpm codemap:ci` passes from a clean checkout on Linux CI, and on Windows when run by the Owner, and writes no file (a clean `git status` after it).
- [ ] `pnpm codemap` run twice on a clean checkout is green, and its `package.json` entry shows the six subcommands in order.
- [ ] `pnpm codemap` rewrites the **Next up** list and every module's task table from the task files, and a second run changes nothing.
- [ ] With one note left empty, `pnpm codemap` still rebuilds the view and ends by listing that note, exiting non-zero.
- [ ] The CI job fails when a note is made stale (shown once in a throwaway pull request, linked in the Handoff).
- [ ] `pnpm check` still finishes in a time the Owner accepts; record the before and after.
- [ ] `docs/graph/view/index.html` opens from disk and the Owner can drill from the project to a file.
- [ ] Nothing under `packages/` other than `packages/codemap` is mapped, and no other package's files change.
- [ ] Full checks pass ([definition](../../../../AGENTS.md#commands)).

<br />

<h2 id="docs-to-update">📝 Docs to update</h2>

- [ ] Task status set to `done` in this task's own pull request, with every proven acceptance box ticked, and the module README if its goal, rules or decisions changed
- [ ] Generated blocks refreshed with `pnpm codemap`, never edited by hand (skip until codemap/T-001 wires it)
- [ ] `docs/graph/README.md`, `AGENTS.md` commands table (the two scripts only), the codemap module README's **Code** section
- [ ] Package README: using it in CI
- [ ] Graph notes for every id `pnpm codemap` lists (from codemap/T-001 on; skip before then)
- [ ] Glossary, or a decision written as `proposed`, if this task touched them

<br />

<h2 id="progress">📈 Progress</h2>

Not started yet.

<br />

<h2 id="handoff">🤝 Handoff</h2>

Nothing yet.
