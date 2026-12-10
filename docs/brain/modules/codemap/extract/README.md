---
id: codemap/extract
type: module
code: [packages/codemap/src/extract/, packages/codemap/src/facts/]
graph: [dir:packages/codemap/src/extract]
updated: 2026-12-10
---

<div align="center">
<h1 align="center">🔬 Extract 🔬</h1>

<h3 align="center">Read the TypeScript sources into facts: names, types, routes, hashes and edges, one JSON file per source file.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/SUB--MODULE-16a34a?style=for-the-badge&labelColor=353535" alt="Sub-module" />
</p>
</div>

<br />

<h2 id="goal">🎯 Goal</h2>

Everything structural comes from the code. Agents never type a type; they only write meaning in [notes](../notes/README.md).

1. **Facts files.** `codemap update` reads the TypeScript and TSX sources and writes one JSON facts file per source file. The files are identical on every run and on every operating system: sorted keys, no timestamps, no absolute paths.
2. **Declaration facts.** For each declaration the facts give kind, line, whether it is exported, parameters or props with types, return type and generics, as short readable type text. Facts never contain source code.
3. **Hashes.** Each declaration has a signature hash and a body hash, and each file a file hash. A change to a comment, blank lines or indentation changes none of them.
4. **Edges.** Facts record imports between in-repo files and static calls between in-repo declarations, each call tagged with its confidence. Calls the tool cannot resolve are counted, never guessed.
5. **NestJS.** Modules, controllers, providers, routes and DTOs are recognised, with each route's HTTP method and full path and each class's injected dependencies.
6. **React and Next.js.** Components, hooks, pages, layouts and route handlers are recognised, with props and, for Next.js, the route derived from the folder path.

**Out of scope:** languages other than TypeScript and TSX (no `.vue`, no `.svelte`, no Next.js Pages Router), call edges through dependency-injection tokens, interfaces or dynamic dispatch, and any watch or incremental mode.
**Done when:** each behaviour has a passing test on the Shelf fixture project.

<br />

<h2 id="code">🧩 Code</h2>

```text
packages/codemap/src/extract/to-repo-path/       any path to a repo-relative / path, or undefined outside the root  extract/T-001
packages/codemap/src/extract/create-project/     a ts-morph project from a package's tsconfig                       extract/T-001
packages/codemap/src/extract/list-source-files/  the sorted source files a package contributes                      extract/T-001
packages/codemap/src/extract/extract-file-facts/ one file's facts: a file node, then one node per declaration     extract/T-002
packages/codemap/src/extract/build-node-id/      the <path>#<Decl.path> id of a declaration, #default included      extract/T-002
packages/codemap/src/extract/read-type-text/     readable type text, flagged when it resolved to any                extract/T-002
packages/codemap/src/extract/format-type-text/   type text without import(), cut at 160 characters                 extract/T-002
packages/codemap/src/extract/read-parameters/    parameter names, types, optional or rest flags, and decorators     extract/T-002, extract/T-005
packages/codemap/src/extract/read-tokens/        a node's tokens without comments, whitespace or line-ending noise  extract/T-003
packages/codemap/src/extract/hash-facts/         factsHash: the facts without id and line, plus signature tokens    extract/T-003
packages/codemap/src/extract/hash-body/          bodyHash: the tokens of a declaration's body                       extract/T-003
packages/codemap/src/extract/hash-file/          fileHash: every token of the file                                  extract/T-003
packages/codemap/src/utils/                      shared helpers: code-unit sort, short hash, stable JSON            extract/T-002, extract/T-003
packages/codemap/src/extract/extract-import-edges/ imports and reexports edges to other mapped files, with typeOnly    extract/T-004
packages/codemap/src/extract/extract-call-edges/ calls edges resolved by the type checker, and unresolvedCalls     extract/T-004
packages/codemap/src/extract/to-mapped-file-path/ the repo path of a file the map covers, or undefined             extract/T-004
packages/codemap/src/extract/sort-edges/         edges sorted by from, rel, to and de-duplicated                    extract/T-004
packages/codemap/src/extract/is-mapped-declaration/ whether a declaration gets a node of its own                     extract/T-005
packages/codemap/src/extract/format-without-functions/ node text with every function replaced by a placeholder   extract/T-005
packages/codemap/src/extract/nest/read-forward-ref-target/ the class a Nest forwardRef(() => X) names       extract/T-007
packages/codemap/src/extract/nest/               Nest kinds, routes, module lists, dependencies and DTOs            extract/T-005
packages/codemap/src/extract/react/              component and hook kinds, memo and forwardRef, props               extract/T-006
packages/codemap/src/extract/next/               App Router roles and routes, use client and use server             extract/T-006
packages/codemap/src/facts/to-facts-file-path/   where a facts file goes; refuses any path outside out.facts         extract/T-003
packages/codemap/src/facts/write-facts-file/     the facts file bytes, written only when they change                extract/T-003
packages/codemap/src/facts/remove-stale-facts/   removes facts files whose source file is gone                      extract/T-003
packages/codemap/src/cli/update-command/         codemap update                                                     extract/T-003
packages/codemap/test/fixtures/shelf/            the fixture project the extractor is tested on                    extract/T-001
```

<br />

<h2 id="rules">📏 Rules</h2>

- Facts are generated. Only `update` writes them and nobody edits them by hand (I-3).
- Facts, notes, `graph.json` and the page never hold source code: only names, type text, hashes and one-line sentences (I-2). Decorator and module entry text keeps its arguments, but any function or class expression in it becomes a placeholder such as `(…) => …`.
- Output is deterministic: sorted keys, no timestamps, no absolute paths, line endings normalised before hashing (I-4).
- ts-morph is pinned to an exact version (I-7).
- Type text drops `import("…")` prefixes, is cut at 160 characters ending in `…`, and an `any` that was not written as `any` is flagged `unresolved` (or `returnsUnresolved`, `typeUnresolved`) with the written annotation kept. Only a top-level `any` is flagged; `Promise<any>` from a missing package is not.
- Hashes are read from tokens, never from text: comments, JSDoc, whitespace, a trailing comma before a closing bracket and CRLF line endings are dropped. `factsHash` covers the facts without `id` and `line` plus the declaration's tokens outside its body (default values, decorators, every overload, a type's whole shape), so moving a declaration changes no hash. `bodyHash` covers the body only: a class's members, a const's value, nothing for a type.
- Edges point only at files and declarations on the map: never at a package, TypeScript's lib, a `.d.ts` file or a file the config excludes. A call is resolved by the type checker. A call it cannot tie to a mapped declaration (an `any` value, a missing package, an interface method, a callback parameter or prop) is counted in `unresolvedCalls`, never guessed. Calls to off-map code are dropped without counting.
- NestJS is recognised only by decorators imported from `@nestjs/common`, so a project's own `Controller` never gives a Nest kind. A class with no Nest decorator is a `nest-dto` only when a controller route takes it through `@Body()`, `@Query()` or `@Param()`; `update` finds those over every file first. A Nest `forwardRef(() => SomeClass)` in a module list or an `@Inject()` resolves to that class. A route path, module entry or dependency that cannot be read is kept as text with a flag, never guessed.
- React and Next.js are recognised by shape, since a component needs no import: a PascalCase function in a `.tsx` or `.jsx` file whose own return holds JSX is a component, and a function named `use` plus a capital letter is a hook. Next.js App Router routes are read from the package folder (`app/` or `src/app/`), so a monorepo app's routes do not include its package path. The Pages Router is not read.
- A node's `line` is the line of its name; an overloaded function or method is one node at its implementation's line, with the first overload's signature and an `overloads` count.
- Invariants that apply here: I-2, I-3, I-4, I-7 → [product](../../../product.md#invariants).

<br />

<h2 id="decisions">⚖️ Decisions</h2>

Decisions only this module is affected by. A repo-wide decision goes in [`product.md`](../../../product.md#decisions). Agents write `proposed`; only the Owner accepts.

<h3 id="d-001">🔬 D-001 · Facts come from ts-morph, pinned to version 28</h3>

<img src="https://img.shields.io/badge/STATUS_-_ACCEPTED-16a34a?style=for-the-badge&labelColor=353535" alt="Status: accepted" /> decided 2026-12-10, accepted by the Owner

**Context.** Names, parameters, props, return types, decorators, constructor dependencies, imports and call edges are all in the code, so the tool should read them and agents should write only meaning. R&D's proof of concept extracted all of these from a NestJS, React and Next.js sample in 0.76 s, and from the 136-file class-validator repository in 0.6 s. Large repositories are unmeasured.

TypeScript 7.0 (released 8 July 2026) ships no programmatic API; 7.1 beta (20 October 2026) adds an IPC based one. ts-morph 28.0.0 bundles TypeScript 6.0.2 inside `@ts-morph/common`, so it works whatever TypeScript version the analysed repository uses, and its maintainer is building a native backend (ts-morph issue 1621).

**Decision.** Extract facts with ts-morph, pinned to an exact version, one JSON file per source file. The tool owns everything structural: names, kinds, parameters, props, types, decorators, imports, call edges, routes and hashes. Agents never type a type; they write only the notes in [codemap/notes/D-001](../notes/README.md#d-001). Revisit the pin when ts-morph ships a backend for the TypeScript 7.1 API.

**Options.**

- **ts-morph 28, pinned** — chosen. A friendly API over the real type checker, proven by the proof of concept, independent of the analysed repo's TypeScript.
- **The raw TypeScript compiler API** — rejected. Verbose, and version 7 has no usable API today.
- **TypeScript 7.1's new IPC API** — rejected for now. It was a beta when R&D last looked; check whether it is stable before revisiting.
- **tree-sitter (what Graphify uses)** — rejected. It gives syntax but no type information, so props and return types would be guesses.
- **scip-typescript** — not needed now. It could later be a second source for call edges.

**Consequences.**

- ts-morph is large, which is fine for a development tool and not for a runtime library; the package is a `node` runtime package.
- Call edges are static only. Dynamic calls and dependency-injection tokens are counted as unresolved, never guessed.
- Performance on a large monorepo is unknown. The first real trial (a NestJS repository such as notedale-backend) should measure it, and an incremental cache becomes a new task only if the numbers need one.
- Type text has known pitfalls from the proof of concept (`import("…")` prefixes, huge inferred types, `any` when dependencies are not installed); [codemap/extract/T-002](T-002-declaration-facts.md) handles them.

<br />

<h2 id="open-questions">❓ Open questions</h2>

- ✅ **Q-001 — Does TypeScript 7.1 now have a stable API that ts-morph supports?** Answered by the Owner on 2026-12-10: yes; pin ts-morph 28 and re-check before [extract/T-001](./T-001-fixture-and-discovery.md) starts. Raised by the R&D report on 2026-12-10. Default applied: pin ts-morph 28; if something better exists, stop and ask instead of switching. It decides whether the pin in [D-001](#d-001) is still the right base. The Owner agreed to the default on toolkit PR #216.

<br />

<h2 id="tasks">✅ Tasks</h2>

<!-- BEGIN GENERATED tasks: do not edit by hand, run `pnpm codemap` -->

> 🤖 Generated from the task files by `pnpm codemap`. Do not edit by hand.

| ID                                                         | Task                                              | Depends on            | Status  |
| ---------------------------------------------------------- | ------------------------------------------------- | --------------------- | ------- |
| [codemap/extract/T-001](./T-001-fixture-and-discovery.md)  | Shelf fixture project and source discovery        | codemap/cli/T-002     | ⬜ todo |
| [codemap/extract/T-002](./T-002-declaration-facts.md)      | Facts for functions, classes, types and constants | codemap/extract/T-001 | ⬜ todo |
| [codemap/extract/T-003](./T-003-facts-files-and-update.md) | Hashes and the facts files: `codemap update`      | codemap/extract/T-002 | ⬜ todo |
| [codemap/extract/T-004](./T-004-edges.md)                  | Import and call edges                             | codemap/extract/T-003 | ⬜ todo |
| [codemap/extract/T-005](./T-005-nestjs-facts.md)           | NestJS facts                                      | codemap/extract/T-004 | ⬜ todo |
| [codemap/extract/T-006](./T-006-react-and-next-facts.md)   | React and Next.js facts                           | codemap/extract/T-004 | ⬜ todo |

<!-- END GENERATED tasks -->

<br />

<h2 id="zoom">🔭 Zoom</h2>

- Up: [codemap](../README.md) · [brain](../../../README.md) · [product](../../../product.md)
- Manual: [`project/codemap/`](../../../../project/codemap/README.md), which stays empty until [codemap/T-003](../T-003-publish-readiness.md) writes its first chapters
- Graph: the `dir:` node of this module's folder, once [codemap/T-001](../T-001-dogfood-wiring.md) creates `docs/graph/`
