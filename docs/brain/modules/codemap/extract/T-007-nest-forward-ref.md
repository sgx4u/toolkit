---
id: codemap/extract/T-007
title: Resolve forwardRef in NestJS module lists
type: task
status: todo
depends_on: [codemap/extract/T-005]
links:
    - brain/modules/codemap/extract/README.md
    - brain/modules/codemap/extract/T-005-nestjs-facts.md
graph: []
branch: null
pr: null
created: 2026-12-10
updated: 2026-12-10
---

<div align="center">
<h1 align="center">🔁 Resolve forwardRef in NestJS Module Lists 🔁</h1>

<h3 align="center">A module entry written as forwardRef(() => OtherModule) shows up as the id of OtherModule instead of flagged text.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/T--007-0d9488?style=for-the-badge&labelColor=353535" alt="T-007" />
    <img src="https://img.shields.io/badge/CODEMAP_EXTRACT-db2777?style=for-the-badge&labelColor=353535" alt="Module codemap/extract" />
    <img src="https://img.shields.io/badge/STATUS_-_TODO-6b7280?style=for-the-badge&labelColor=353535" alt="Status: todo" />
</p>
</div>

<br />

<h2 id="goal">🎯 Goal</h2>

[codemap/extract Goal](./README.md#goal) 5. Nest modules that depend on each other in a cycle use `forwardRef(() => OtherModule)` in their `imports`. Since [codemap/extract/T-005](./T-005-nestjs-facts.md), such an entry is kept as `{ text: "forwardRef((…) => …)", unresolved: true }`, which hides which module it names. Read through it so the entry is `{ id }` like any other class on the map.

<br />

<h2 id="scope">📦 Scope</h2>

- **In:**
    - A module list entry that is a call to `forwardRef` imported from `@nestjs/common`, whose only argument is an arrow function returning an identifier with no body block: the entry becomes `{ id }` of that class when it is on the map.
    - The same for `@Inject(forwardRef(() => SomeService))` on a constructor parameter: the dependency gets `from` when the class is on the map.
- **Out:** Any other function in a module list, such as `useFactory`, which stays flagged text with the function replaced by `(…) => …`; a `forwardRef` from any package other than `@nestjs/common`.

<br />

<h2 id="files">📁 Files</h2>

Expected files and folders. Names may change inside the source layout settled in [codemap/Q-001](../README.md#open-questions); the scope may not.

- `packages/codemap/src/extract/nest/read-module/` and `packages/codemap/src/extract/nest/read-dependencies/` with tests
- `packages/codemap/test/fixtures/shelf/` (extend with a `forwardRef` import if the tests need it)

<br />

<h2 id="acceptance">☑️ Acceptance</h2>

Tick each box only when a test or check proves it.

- [ ] `imports: [forwardRef(() => OtherModule)]` gives `{ id }` of `OtherModule` when it is on the map, and stays flagged text when it is not.
- [ ] A `forwardRef` that is not from `@nestjs/common`, or whose arrow function has a body block, stays flagged text.
- [ ] `@Inject(forwardRef(() => SomeService))` on a constructor parameter sets that dependency's `from`.
- [ ] Full checks pass ([definition](../../../../../AGENTS.md#commands)).

<br />

<h2 id="docs-to-update">📝 Docs to update</h2>

- [ ] Task status set to `done` in this task's own pull request, with every proven acceptance box ticked, and the module README if its goal, rules or decisions changed
- [ ] Generated blocks refreshed with `pnpm codemap`, never edited by hand (skip until codemap/T-001 wires it)
- [ ] The module README's **Code** section, if it changed
- [ ] Graph notes for every id `pnpm codemap` lists (from codemap/T-001 on; skip before then)
- [ ] Glossary, or a decision written as `proposed`, if this task touched them

<br />

<h2 id="progress">📈 Progress</h2>

Not started yet.

<br />

<h2 id="handoff">🤝 Handoff</h2>

Nothing yet.
