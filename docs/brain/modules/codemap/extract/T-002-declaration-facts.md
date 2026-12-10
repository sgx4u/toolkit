---
id: codemap/extract/T-002
title: Facts for functions, classes, types and constants
type: task
status: done
depends_on: [codemap/extract/T-001]
links:
    - brain/modules/codemap/extract/README.md
graph: []
branch: task/codemap-extract-T-002
pr: https://github.com/sgx4u/toolkit/pull/230
created: 2026-12-10
updated: 2026-12-10
---

<div align="center">
<h1 align="center">🔬 Facts for Functions, Classes, Types and Constants 🔬</h1>

<h3 align="center">The tool reads a file and says, in plain data, what each declaration is: its name, kind, parameters, return type and whether it is exported.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/T--002-0d9488?style=for-the-badge&labelColor=353535" alt="T-002" />
    <img src="https://img.shields.io/badge/CODEMAP_EXTRACT-db2777?style=for-the-badge&labelColor=353535" alt="Module codemap/extract" />
    <img src="https://img.shields.io/badge/STATUS_-_DONE-16a34a?style=for-the-badge&labelColor=353535" alt="Status: done" />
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

- `packages/codemap/src/extract/` (`extract-file-facts`, `build-node-id`, `format-type-text`, `read-type-text`, `read-parameters`) and `packages/codemap/src/utils/compare-code-units.util.ts` with tests and the `.type.ts` for the facts model

<br />

<h2 id="acceptance">☑️ Acceptance</h2>

Tick each box only when a test or check proves it.

- [x] For each fixture declaration kind there is a test asserting the exact id, kind, line, exported flag, parameter names with types and return type.
- [x] A generic function records its constraint, a default export gets `#default`, and an aliased re-export is keyed by its definition site.
- [x] Type text contains no `import(` and is at most 160 characters; an unresolved type is flagged instead of printed as `any` silently.
- [x] A barrel file yields a file node with its re-exports and no declaration nodes of its own.
- [x] No facts value contains source code: a test fails if any string value contains a function body (`{` plus a statement) taken from the fixture.
- [x] Full checks pass ([definition](../../../../../AGENTS.md#commands)).

<br />

<h2 id="docs-to-update">📝 Docs to update</h2>

- [x] Task status set to `done` in this task's own pull request, with every proven acceptance box ticked, and the module README if its goal, rules or decisions changed
- [ ] Generated blocks refreshed with `pnpm codemap`, never edited by hand (skip until codemap/T-001 wires it)
- [x] The module README's **Code** section
- [x] Glossary: Fact, Node id (both already defined; no change)
- [ ] Graph notes for every id `pnpm codemap` lists (from codemap/T-001 on; skip before then)
- [x] Glossary, or a decision written as `proposed`, if this task touched them (none touched)

<br />

<h2 id="progress">📈 Progress</h2>

Newest last.

- 2026-12-10 — Started on `task/codemap-extract-T-002`. The linked [extract D-001](README.md#d-001) is accepted.
- 2026-12-10 — Added `src/search/search.ts` to the Shelf fixture (an enum, arrow and function-expression consts, a generic with a constraint and a default, an overloaded function, an unexported const, and a generic class with a rest constructor, accessors, a static and a protected method) and two lines to the barrel (an aliased re-export and `export *`).
- 2026-12-10 — `extractFileFacts` and its helpers built test-first; unresolved, `import()` and default-export cases tested on in-memory ts-morph projects, since they would break the fixture's own typecheck. Moved the code-unit sort to `src/utils` now that two functions use it.
- 2026-12-10 — Full checks pass; status set to `done`.
- 2026-12-10 — CI timed out on the ts-morph tests under load. In-memory tests now share one project per worker with only the ES2022 lib (`test/in-memory-source-files.ts`), and codemap tests get a 30-second timeout.

<br />

<h2 id="handoff">🤝 Handoff</h2>

- `extractFileFacts({ root, entry })` returns `{ file, nodes }` with the `file` node first and declarations in source order. It writes nothing; extract/T-003 adds hashes, sorted keys and the files on disk.
- `line` is the line of the declaration's name. An overloaded function or method is one node at its implementation's line, with the first overload's signature.
- `#default` is resolved from the file's default-export symbol, so `export default function Page` and `const Page = …; export default Page;` both give `#default`. `export default <arrow or function expression>` is a `function` node; other default expressions and `export =` give no node.
- A `declare` function or an abstract method has no implementation, so it is read from its first signature; an `overloads` count appears only when there are two or more signatures. Abstract methods carry no `abstract` flag yet.
- A getter and setter with the same name share one node with `accessor: "get-set"`; static accessors are keyed apart. Class properties, `let` and `var`, and destructured consts have no node.
- Only a top-level `any` is flagged unresolved; a nested one such as `Promise<any>` is printed as is.
- Re-exports from `node_modules` or from outside the root are left out of `reexports`.
- Generated blocks were not refreshed: `pnpm codemap` does not exist until codemap/T-001.
