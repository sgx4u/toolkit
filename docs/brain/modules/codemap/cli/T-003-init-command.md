---
id: codemap/cli/T-003
title: "`init`: set a project up in one command"
type: task
status: todo
depends_on: [codemap/notes/T-004, codemap/docs/T-005]
links:
    - brain/modules/codemap/cli/README.md
    - brain/product.md
graph: []
branch: null
pr: null
created: 2026-12-10
updated: 2026-12-10
---

<div align="center">
<h1 align="center">🌱 init: Set a Project Up in One Command 🌱</h1>

<h3 align="center">`codemap init` writes the config and tells you the scripts to add, so migrating a repo takes minutes.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/T--003-0d9488?style=for-the-badge&labelColor=353535" alt="T-003" />
    <img src="https://img.shields.io/badge/CODEMAP_CLI-db2777?style=for-the-badge&labelColor=353535" alt="Module codemap/cli" />
    <img src="https://img.shields.io/badge/STATUS_-_TODO-6b7280?style=for-the-badge&labelColor=353535" alt="Status: todo" />
</p>
</div>

<br />

<h2 id="goal">🎯 Goal</h2>

[codemap/cli Goal](./README.md#goal) 2. Add a command that every later migration of a repository uses.

<br />

<h2 id="scope">📦 Scope</h2>

- **In:**
    - Detect the packages: `pnpm-workspace.yaml` `packages` globs, else `package.json` `workspaces`, else one package at the root; a package needs a `package.json` and a `tsconfig.json`.
    - Write `docs/graph/codemap.config.json` with those packages (id `pkg:<name>`), default `include` for `src/**` and `app/**` `.ts` and `.tsx`, the default `exclude`, `require`, `staleness`, `prose` and `layout`, and `$schema`.
    - Print the two `package.json` scripts to add, each a visible chain of subcommands ([codemap/cli/D-001](README.md#d-001)): `"codemap": "codemap update && codemap ack --all-edited && codemap tasks && codemap build && codemap check && codemap docs-check"` and `"codemap:ci": "codemap check --strict && codemap docs-check && codemap build --check"`; with `--write-scripts` add them.
    - Refuse to overwrite an existing config unless `--force`; `--docs <folder>` changes the docs folder.
- **Out:** Creating the rest of the docs folder; that comes from the docs template.

<br />

<h2 id="files">📁 Files</h2>

Expected files and folders. Names may change inside the source layout settled in [codemap/Q-001](../README.md#open-questions); the scope may not.

- `packages/codemap/src/init/` (`detect-packages`, `build-config`, `write-scripts`) with tests
- `packages/codemap/src/cli/` (`init-command`)
- `packages/codemap/test/fixtures/workspace/` (a pnpm monorepo and a single package)

<br />

<h2 id="acceptance">☑️ Acceptance</h2>

Tick each box only when a test or check proves it.

- [ ] On the monorepo fixture, `init` writes a config listing each package once and the config passes `loadConfig`.
- [ ] On a single-package fixture it writes one package at `.`.
- [ ] A second run refuses with exit `2` and leaves the file untouched; `--force` overwrites it.
- [ ] `--write-scripts` adds exactly the two scripts `codemap` and `codemap:ci` without touching other scripts and keeps the file's indentation.
- [ ] After `init`, `update` and `check` run on the fixture without a configuration error.
- [ ] Full checks pass ([definition](../../../../../AGENTS.md#commands)).

<br />

<h2 id="docs-to-update">📝 Docs to update</h2>

- [ ] Task status set to `done` in this task's own pull request, with every proven acceptance box ticked, and the module README if its goal, rules or decisions changed
- [ ] Generated blocks refreshed with `pnpm codemap`, never edited by hand (skip until codemap/T-001 wires it)
- [ ] Package README: getting started
- [ ] Graph notes for every id `pnpm codemap` lists (from codemap/T-001 on; skip before then)
- [ ] Glossary, or a decision written as `proposed`, if this task touched them

<br />

<h2 id="progress">📈 Progress</h2>

Not started yet.

<br />

<h2 id="handoff">🤝 Handoff</h2>

Nothing yet.
