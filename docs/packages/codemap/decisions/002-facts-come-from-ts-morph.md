---
id: CM-D-002
title: Facts come from ts-morph, pinned to version 28
type: decision
status: proposed
decided: null
supersedes: []
superseded_by: null
links:
    - packages/codemap/decisions/001-build-our-own-typescript-codemap.md
    - packages/codemap/plans/001-codemap-package.md
    - packages/codemap/tasks/004-declaration-facts.md
    - packages/codemap/tasks/005-facts-files-and-update.md
---

<div align="center">
<h1 align="center">🔬 Facts Come From Ts-morph 🔬</h1>

<h3 align="center">Everything structural is read from the code by ts-morph 28, so agents never type a type.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/CM--D--002-0d9488?style=for-the-badge&labelColor=353535" alt="CM-D-002" />
    <img src="https://img.shields.io/badge/EXTRACTION-db2777?style=for-the-badge&labelColor=353535" alt="Extraction" />
    <img src="https://img.shields.io/badge/STATUS_-_PROPOSED-6b7280?style=for-the-badge&labelColor=353535" alt="Status: proposed" />
</p>
</div>

<br />

<h2 id="context">🧭 Context</h2>

Names, parameters, props, return types, decorators, constructor dependencies, imports and call edges are all in the code, so the tool should read them and agents should write only meaning. R&D's proof of concept extracted all of these from a NestJS, React and Next.js sample in 0.76 s, and from the 136-file class-validator repository in 0.6 s. Large repositories are unmeasured.

TypeScript 7.0 (released 8 July 2026) ships no programmatic API; 7.1 beta (20 October 2026) adds an IPC based one. ts-morph 28.0.0 bundles TypeScript 6.0.2 inside `@ts-morph/common`, so it works whatever TypeScript version the analysed repository uses, and its maintainer is building a native backend (ts-morph issue 1621).

<br />

<h2 id="decision">✅ Decision</h2>

Extract facts with ts-morph, pinned to an exact version, one JSON file per source file. The tool owns everything structural: names, kinds, parameters, props, types, decorators, imports, call edges, routes and hashes. Agents never type a type; they write only the notes in [CM-D-003](003-notes-are-yaml-keyed-by-id-with-hashes.md). Revisit the pin when ts-morph ships a backend for the TypeScript 7.1 API.

<br />

<h2 id="options">🔀 Options considered</h2>

- **ts-morph 28, pinned** — chosen. A friendly API over the real type checker, proven by the proof of concept, independent of the analysed repo's TypeScript.
- **The raw TypeScript compiler API** — rejected. Verbose, and version 7 has no usable API today.
- **TypeScript 7.1's new IPC API** — rejected for now. It was a beta when R&D last looked; check whether it is stable before revisiting.
- **tree-sitter (what Graphify uses)** — rejected. It gives syntax but no type information, so props and return types would be guesses.
- **scip-typescript** — not needed now. It could later be a second source for call edges.

<br />

<h2 id="consequences">🌊 Consequences</h2>

- ts-morph is large, which is fine for a development tool and not for a runtime library; the package is a `node` runtime package.
- Call edges are static only. Dynamic calls and dependency-injection tokens are counted as unresolved, never guessed.
- Performance on a large monorepo is unknown. The first real trial (a NestJS repository such as notedale-backend) should measure it, and an incremental cache becomes a new plan only if the numbers need one.
- Type text has known pitfalls from the proof of concept (`import("…")` prefixes, huge inferred types, `any` when dependencies are not installed); [CM-T-004](../tasks/004-declaration-facts.md) handles them.
