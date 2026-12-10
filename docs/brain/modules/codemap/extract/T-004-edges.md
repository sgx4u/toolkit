---
id: codemap/extract/T-004
title: Import and call edges
type: task
status: done
depends_on: [codemap/extract/T-003]
links:
    - brain/modules/codemap/extract/README.md
graph: []
branch: task/codemap-extract-T-004
pr: https://github.com/sgx4u/toolkit/pull/233
created: 2026-12-10
updated: 2026-12-10
---

<div align="center">
<h1 align="center">🔗 Import and Call Edges 🔗</h1>

<h3 align="center">Facts also say which files import which, and which declaration calls which, so the graph has lines to draw.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/T--004-0d9488?style=for-the-badge&labelColor=353535" alt="T-004" />
    <img src="https://img.shields.io/badge/CODEMAP_EXTRACT-db2777?style=for-the-badge&labelColor=353535" alt="Module codemap/extract" />
    <img src="https://img.shields.io/badge/STATUS_-_DONE-16a34a?style=for-the-badge&labelColor=353535" alt="Status: done" />
</p>
</div>

<br />

<h2 id="goal">🎯 Goal</h2>

[codemap/extract Goal](./README.md#goal) 4. Add `edges` to each facts file: import edges between in-repo files, re-export edges, and static call edges between in-repo declarations, each call tagged with how sure the tool is.

<br />

<h2 id="scope">📦 Scope</h2>

- **In:**
    - Import edges `rel: imports` with `typeOnly`; re-export edges `rel: reexports`; edges to files outside the repo or in `node_modules` are dropped.
    - Call edges `rel: calls` resolved by the type checker, owned by the file of the caller, with `confidence: static`. A call that cannot be resolved (a dynamic call, a call through an `any` value, a DI token) is not guessed; it is counted in the file's `unresolvedCalls`.
    - Edges sorted and de-duplicated so the files stay deterministic.
- **Out:** Dependency-injection aware edges and call edges through interfaces; both stay unresolved and counted.

<br />

<h2 id="files">📁 Files</h2>

Expected files and folders. Names may change inside the source layout settled in [codemap/Q-001](../README.md#open-questions); the scope may not.

- `packages/codemap/src/extract/` (`extract-import-edges`, `extract-call-edges`, `sort-edges`, `to-mapped-file-path`) with tests
- `packages/codemap/src/facts/` writer updated for `edges` and `unresolvedCalls`

<br />

<h2 id="acceptance">☑️ Acceptance</h2>

Tick each box only when a test or check proves it.

- [✔] The fixture controller has `calls` edges to the matching service methods, resolved through the injected property's type.
- [✔] A type-only import carries `typeOnly: true`; a barrel produces `reexports` edges and a consumer's import edge points at the barrel.
- [✔] An import of a package from `node_modules` and a call into it produce no edge; a call on an `any` value raises `unresolvedCalls` instead.
- [✔] Edge lists are identical across two runs and across file processing order.
- [✔] Running `update` on the fixture changes only the facts files that gained `edges`; all hashes are unchanged.
- [✔] Full checks pass ([definition](../../../../../AGENTS.md#commands)).

<br />

<h2 id="docs-to-update">📝 Docs to update</h2>

- [✔] Task status set to `done` in this task's own pull request, with every proven acceptance box ticked, and the module README if its goal, rules or decisions changed
- [ ] Generated blocks refreshed with `pnpm codemap`, never edited by hand (skip until codemap/T-001 wires it)
- [✔] The module README's **Code** section
- [✔] Glossary: Edge, Confidence (Edge already defined; Confidence and Unresolved call added)
- [ ] Graph notes for every id `pnpm codemap` lists (from codemap/T-001 on; skip before then)
- [✔] Glossary, or a decision written as `proposed`, if this task touched them (no decision touched)

<br />

<h2 id="progress">📈 Progress</h2>

- 2026-12-10 — Started on `task/codemap-extract-T-004`. The linked [extract D-001](README.md#d-001) is accepted.
- 2026-12-10 — Added `src/bookmarks/bookmark-summary.ts` to the Shelf fixture: it imports through the barrel and from the `react` package, and calls `toWords` through the barrel.
- 2026-12-10 — Import, re-export and call edges built test-first; `update` now lists every package's files before extracting, so edges point only at listed files.
- 2026-12-10 — Ran develop's `update` and this branch's on the Shelf: exactly the 10 files that gained edges changed, only in `edges` and `unresolvedCalls`; the other 3 are byte-identical. A test now pins a digest of every Shelf hash.
- 2026-12-10 — Full checks pass; status set to `done`.

<br />

<h2 id="handoff">🤝 Handoff</h2>

- `extractFileFacts` takes an optional `sourcePaths`. With it, edges to files the config excludes are left out; `update` passes every listed path.
- **What counts as unresolved:** a call whose resolved declaration is on the map but has no node. That covers an interface method, a callback parameter or prop, an `any` value, a missing package, and an `export =` function.
- **Dropped without counting:**
    - calls into packages, TypeScript's lib, `.d.ts` files and excluded files;
    - calls to a helper with a body declared inside the caller;
    - recursion;
    - dynamic `import()`.
- **Callers:** a call belongs to the nearest enclosing mapped declaration. A class property initializer or a decorator on the class belongs to the class, a method's decorators to the method, and a top-level call to the file. Nest decorators therefore show up as call edges, such as `BookmarksController.create → nest.ts#Post`; extract/T-005 may want to treat them as framework facts instead.
- **`new X()` is not a call edge yet.** Only `CallExpression`s are read, and an implicit constructor has no declaration to point at.
- **Imports:** an `import x = require()`, a dynamic `import()` and a `require()` give no import edge.
- **typeOnly:** an import edge is `typeOnly` when the whole statement imports types (`import type`, or only `type` names). Two imports of the same file merge, and stay `typeOnly` only when both were.
- `unresolvedCalls` is written only when above zero, so files with no edges keep their exact bytes from extract/T-003.
- The edge code adds about 0.85 kB to the lazily loaded `update` chunk, which size-limit counts in `runCli` and the root. Their budgets rose by 1 kB each, to 28.5 kB and 29 kB.
- Generated blocks were not refreshed: `pnpm codemap` does not exist until codemap/T-001.
