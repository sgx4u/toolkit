---
id: codemap/extract/T-005
title: NestJS facts
type: task
status: todo
depends_on: [codemap/extract/T-004]
links:
    - brain/modules/codemap/extract/README.md
    - brain/product.md
graph: []
branch: null
pr: null
created: 2026-12-10
updated: 2026-12-10
---

<div align="center">
<h1 align="center">🐈 NestJS Facts 🐈</h1>

<h3 align="center">NestJS modules, controllers, providers, routes and DTOs show up as what they are, with their HTTP method, full path and injected dependencies.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/T--005-0d9488?style=for-the-badge&labelColor=353535" alt="T-005" />
    <img src="https://img.shields.io/badge/CODEMAP_EXTRACT-db2777?style=for-the-badge&labelColor=353535" alt="Module codemap/extract" />
    <img src="https://img.shields.io/badge/STATUS_-_TODO-6b7280?style=for-the-badge&labelColor=353535" alt="Status: todo" />
</p>
</div>

<br />

<h2 id="goal">🎯 Goal</h2>

[codemap/extract Goal](./README.md#goal) 5. Recognise NestJS by its decorators and add the kinds `nest-module`, `nest-controller`, `nest-provider`, `nest-route` and `nest-dto`, plus their framework facts. Detection is by decorator name and import source, so the fixture's stub decorators and the real `@nestjs/common` behave the same.

<br />

<h2 id="scope">📦 Scope</h2>

- **In:**
    - Decorators with their argument text, constructor dependencies as `{ name, type, from }` where `from` is the id of the provider's declaration, and parameters with `source` (`@Body()`, `@Query()`, `@Param('id')`, `@CurrentAccount()`).
    - Routes: method from `@Get`, `@Post`, `@Put`, `@Patch`, `@Delete`, `@Options`, `@Head` or `@All`, and the path joined from the controller prefix and the method path with one slash.
    - Modules: lists of `imports`, `controllers`, `providers` and `exports` as ids where they resolve.
    - DTOs: a class used as the type of a `@Body()`, `@Query()` or `@Param()` parameter.
- **Out:** A Nest-aware call graph through DI tokens; injected classes resolve by type only.

<br />

<h2 id="files">📁 Files</h2>

Expected files and folders. Names may change inside the source layout settled in [codemap/Q-001](../README.md#open-questions); the scope may not.

- `packages/codemap/src/extract/nest/` (`detect-nest-kind`, `read-route`, `read-module`, `read-dependencies`) with tests
- `packages/codemap/test/fixtures/shelf/` (extend with a module and a DTO if missing)

<br />

<h2 id="acceptance">☑️ Acceptance</h2>

Tick each box only when a test or check proves it.

- [ ] The fixture controller reports kind `nest-controller`, its five routes report `nest-route` with `POST /bookmarks`-style `http` values including the controller prefix.
- [ ] A route with `@Get(':id')` under `@Controller('bookmarks')` gets path `/bookmarks/:id`; a controller with no prefix gets `/:id`.
- [ ] Constructor dependencies list each injected type with the id it resolves to, and the matching `calls` edges from codemap/extract/T-004 still exist.
- [ ] The module fact lists providers and controllers by id, and an unresolved entry is kept as text with a flag.
- [ ] A non-Nest class is never given a Nest kind.
- [ ] Full checks pass ([definition](../../../../../AGENTS.md#commands)).

<br />

<h2 id="docs-to-update">📝 Docs to update</h2>

- [ ] Task status set to `done` in this task's own pull request, with every proven acceptance box ticked, and the module README if its goal, rules or decisions changed
- [ ] Generated blocks refreshed with `pnpm codemap`, never edited by hand (skip until codemap/T-001 wires it)
- [ ] The module README's **Code** section
- [ ] Graph notes for every id `pnpm codemap` lists (from codemap/T-001 on; skip before then)
- [ ] Glossary, or a decision written as `proposed`, if this task touched them

<br />

<h2 id="progress">📈 Progress</h2>

Not started yet.

<br />

<h2 id="handoff">🤝 Handoff</h2>

Nothing yet.
