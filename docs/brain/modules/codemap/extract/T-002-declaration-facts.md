---
id: codemap/extract/T-002
title: Facts for functions, classes, types and constants
type: task
status: todo
depends_on: [codemap/extract/T-001]
links:
    - brain/modules/codemap/extract/README.md
graph: []
branch: null
pr: null
created: 2026-12-10
updated: 2026-12-10
---

<div align="center">
<h1 align="center">🔬 Facts for Functions, Classes, Types and Constants 🔬</h1>

<h3 align="center">The tool reads a file and says, in plain data, what each declaration is: its name, kind, parameters, return type and whether it is exported.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/T--002-0d9488?style=for-the-badge&labelColor=353535" alt="T-002" />
    <img src="https://img.shields.io/badge/CODEMAP_EXTRACT-db2777?style=for-the-badge&labelColor=353535" alt="Module codemap/extract" />
    <img src="https://img.shields.io/badge/STATUS_-_TODO-6b7280?style=for-the-badge&labelColor=353535" alt="Status: todo" />
</p>
</div>

<br />

<h2 id="goal">🎯 Goal</h2>

[codemap/extract Goal](./README.md#goal) 2. Given a source file in the fixture, return its declarations as facts: ids, kinds, line, exported flag, parameters, return type and generics. Types are short readable text, never code bodies. Nothing is written to disk yet.

<br />

<h2 id="scope">📦 Scope</h2>

- **In:**
    - Declarations: functions, arrow functions and function expressions assigned to a const, classes and their methods, accessors and constructor, interfaces, type aliases, enums and constants.
    - Ids `<path>#<Decl.path>` with `#default` for a default export; a re-export (`export { Card as CatCard }`) is keyed by where it is defined, never by its export name.
    - `import("./x").Type` prefixes removed from type text, long type text cut at 160 characters with a marker, and a flag when a type resolved to `any`.
    - Generic parameters recorded with their constraint (`T extends Cat`), not instantiated.
    - Overloads produce one node using the first overload's signature and an `overloads` count.
    - The `file` node, listing barrel re-exports by id.
- **Out:** Hashes and the files on disk (codemap/extract/T-003), edges (codemap/extract/T-004), framework kinds (codemap/extract/T-005, codemap/extract/T-006).

<br />

<h2 id="files">📁 Files</h2>

Expected files and folders. Names may change inside the source layout settled in [codemap/Q-001](../README.md#open-questions); the scope may not.

- `packages/codemap/src/extract/` (`extract-file-facts`, `build-node-id`, `format-type-text`, `read-parameters`) with tests and the `.type.ts` for the facts model

<br />

<h2 id="acceptance">☑️ Acceptance</h2>

Tick each box only when a test or check proves it.

- [ ] For each fixture declaration kind there is a test asserting the exact id, kind, line, exported flag, parameter names with types and return type.
- [ ] A generic function records its constraint, a default export gets `#default`, and an aliased re-export is keyed by its definition site.
- [ ] Type text contains no `import(` and is at most 160 characters; an unresolved type is flagged instead of printed as `any` silently.
- [ ] A barrel file yields a file node with its re-exports and no declaration nodes of its own.
- [ ] No facts value contains source code: a test fails if any string value contains a function body (`{` plus a statement) taken from the fixture.
- [ ] Full checks pass ([definition](../../../../../AGENTS.md#commands)).

<br />

<h2 id="docs-to-update">📝 Docs to update</h2>

- [ ] Task status set to `done` in this task's own pull request, with every proven acceptance box ticked, and the module README if its goal, rules or decisions changed
- [ ] Generated blocks refreshed with `pnpm codemap`, never edited by hand (skip until codemap/T-001 wires it)
- [ ] The module README's **Code** section
- [ ] Glossary: Fact, Node id
- [ ] Graph notes for every id `pnpm codemap` lists (from codemap/T-001 on; skip before then)
- [ ] Glossary, or a decision written as `proposed`, if this task touched them

<br />

<h2 id="progress">📈 Progress</h2>

Not started yet.

<br />

<h2 id="handoff">🤝 Handoff</h2>

Nothing yet.
