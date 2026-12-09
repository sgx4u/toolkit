---
id: codemap/extract/T-001
title: Shelf fixture project and source discovery
type: task
status: todo
depends_on: [codemap/cli/T-002]
links:
    - brain/modules/codemap/extract/README.md
graph: []
branch: null
pr: null
created: 2026-12-10
updated: 2026-12-10
---

<div align="center">
<h1 align="center">🧪 Shelf Fixture Project and Source Discovery 🧪</h1>

<h3 align="center">Tests get a small but realistic TypeScript project, and the tool can list exactly the source files a package contributes.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/T--001-0d9488?style=for-the-badge&labelColor=353535" alt="T-001" />
    <img src="https://img.shields.io/badge/CODEMAP_EXTRACT-db2777?style=for-the-badge&labelColor=353535" alt="Module codemap/extract" />
    <img src="https://img.shields.io/badge/STATUS_-_TODO-6b7280?style=for-the-badge&labelColor=353535" alt="Status: todo" />
</p>
</div>

<br />

<h2 id="goal">🎯 Goal</h2>

[codemap/extract Goal](./README.md#goal) 1, first half. Build the fixture every later task tests against, and the code that turns a config package into a ts-morph project and a sorted list of source files. Paths and ids use `/` on every operating system.

<br />

<h2 id="scope">📦 Scope</h2>

- **In:**
    - `test/fixtures/shelf/`: a miniature of the docs template's invented Shelf API: a NestJS-style controller, service and schema (with local stub declarations for the decorators, so Nest is not installed), a React component with props, a Next.js App Router page and a route handler, a barrel `index.ts`, a test file and a generated file that must be excluded.
    - `createProject` (ts-morph project from the package's tsconfig) and `listSourceFiles` (apply `include` and `exclude`, drop `.d.ts` and files outside the repo root, sort).
    - A path helper that turns any path into a repo-relative `/` path.
- **Out:** Reading declarations (codemap/extract/T-002).

<br />

<h2 id="files">📁 Files</h2>

Expected files and folders. Names may change inside the source layout settled in [codemap/Q-001](../README.md#open-questions); the scope may not.

- `packages/codemap/test/fixtures/shelf/` (source files, `tsconfig.json`, stubs)
- `packages/codemap/src/extract/` (`create-project`, `list-source-files`, `to-repo-path`) with tests
- `packages/codemap/package.json` (ts-morph pinned to an exact version, `@types/react` for the fixture), `pnpm-workspace.yaml`, `pnpm-lock.yaml`

<br />

<h2 id="acceptance">☑️ Acceptance</h2>

Tick each box only when a test or check proves it.

- [ ] `listSourceFiles` on the fixture returns exactly the expected sorted list and none of the test, generated or `.d.ts` files.
- [ ] A package whose tsconfig is missing fails with a message naming the path, exit `2`.
- [ ] A backslash path, a path with `..` segments and an absolute path inside the root all become the same repo-relative `/` path; a path outside the root is rejected.
- [ ] `ts-morph` is pinned to an exact version in `package.json` (decision codemap/extract/D-001) and the fixture type-checks with `tsc --noEmit` in its own folder.
- [ ] The fixture is excluded from the package's own lint and typecheck, but its code compiles.
- [ ] Full checks pass ([definition](../../../../../AGENTS.md#commands)).

<br />

<h2 id="docs-to-update">📝 Docs to update</h2>

- [ ] Task status set to `done` in this task's own pull request, with every proven acceptance box ticked, and the module README if its goal, rules or decisions changed
- [ ] Generated blocks refreshed with `pnpm codemap`, never edited by hand (skip until codemap/T-001 wires it)
- [ ] The module README's **Code** section
- [ ] Glossary: Source file
- [ ] Graph notes for every id `pnpm codemap` lists (from codemap/T-001 on; skip before then)
- [ ] Glossary, or a decision written as `proposed`, if this task touched them

<br />

<h2 id="progress">📈 Progress</h2>

Not started yet.

<br />

<h2 id="handoff">🤝 Handoff</h2>

Nothing yet.
