---
id: codemap/extract/T-005
title: NestJS facts
type: task
status: done
depends_on: [codemap/extract/T-004]
links:
    - brain/modules/codemap/extract/README.md
    - brain/product.md
graph: []
branch: task/codemap-extract-T-005
pr: https://github.com/sgx4u/toolkit/pull/234
created: 2026-12-10
updated: 2026-12-10
---

<div align="center">
<h1 align="center">🐈 NestJS Facts 🐈</h1>

<h3 align="center">NestJS modules, controllers, providers, routes and DTOs show up as what they are, with their HTTP method, full path and injected dependencies.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/T--005-0d9488?style=for-the-badge&labelColor=353535" alt="T-005" />
    <img src="https://img.shields.io/badge/CODEMAP_EXTRACT-db2777?style=for-the-badge&labelColor=353535" alt="Module codemap/extract" />
    <img src="https://img.shields.io/badge/STATUS_-_DONE-16a34a?style=for-the-badge&labelColor=353535" alt="Status: done" />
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

- [x] The fixture controller reports kind `nest-controller`, its five routes report `nest-route` with `POST /bookmarks`-style `http` values including the controller prefix.
- [x] A route with `@Get(':id')` under `@Controller('bookmarks')` gets path `/bookmarks/:id`; a controller with no prefix gets `/:id`.
- [x] Constructor dependencies list each injected type with the id it resolves to, and the matching `calls` edges from codemap/extract/T-004 still exist.
- [x] The module fact lists providers and controllers by id, and an unresolved entry is kept as text with a flag.
- [x] A non-Nest class is never given a Nest kind.
- [x] Full checks pass ([definition](../../../../../AGENTS.md#commands)).

<br />

<h2 id="docs-to-update">📝 Docs to update</h2>

- [x] Task status set to `done` in this task's own pull request, with every proven acceptance box ticked, and the module README if its goal, rules or decisions changed
- [ ] Generated blocks refreshed with `pnpm codemap`, never edited by hand (skip until codemap/T-001 wires it)
- [x] The module README's **Code** section
- [ ] Graph notes for every id `pnpm codemap` lists (from codemap/T-001 on; skip before then)
- [x] Glossary, or a decision written as `proposed`, if this task touched them (Dependency and DTO added; no decision touched)

<br />

<h2 id="progress">📈 Progress</h2>

- 2026-12-10 — Started on `task/codemap-extract-T-005`. No decision is linked, and every decision of the module is accepted.
- 2026-12-10 — Extended the Shelf fixture: the Nest files import from `@nestjs/common`, which `tsconfig.json` maps to the stand-ins; a `ListBookmarksQueryDto` class for `@Query()`, a `GET :id` route (the fifth), a provider written as an object, and a `StatusController` with no prefix.
- 2026-12-10 — Nest kinds, decorators, routes, dependencies, module lists and DTOs built test-first in `src/extract/nest/`; `update` finds the DTOs over every file before extracting.
- 2026-12-10 — Compared every Shelf hash with develop's: only the Nest classes, their methods and the fixture files this task edited changed. The digest test now pins the new values.
- 2026-12-10 — Full checks pass; status set to `done`.
- 2026-12-10 — The Owner chose, in review, to keep decorator arguments but replace any function in them with a placeholder, and to resolve `forwardRef` in a task of its own: added `formatWithoutFunctions` and codemap/extract/T-007.
- 2026-12-10 — CI: CodeQL flagged the fixture's `StatusController.show` for returning the route parameter in text, so it returns an object now. Two Shelf tests passed the 30 s timeout in the shared coverage job, so the package's test and hook timeouts are 60 s.

<br />

<h2 id="handoff">🤝 Handoff</h2>

- **Detection is by import source.** A decorator counts as Nest only when it is imported from `@nestjs/common`, by name, renamed or through a namespace import. The fixture maps that specifier to its stand-ins with `paths` in `tsconfig.json`, so the stand-ins and real Nest take the same path. A decorator re-exported through a local file is not followed, so a project that wraps `@Controller` in its own file gets plain kinds.
- **Order:** a class with several Nest decorators is a module first, then a controller, then a provider. A class with none is a DTO only when a controller route takes it through `@Body()`, `@Query()` or `@Param()` (an array of it counts). An interface or type alias used the same way stays a `type`, since Nest cannot validate it.
- **DTOs need a pre-pass.** A DTO is known only from the controllers that use it, which may be in other files, so `update` runs `findNestDtoIds` over every listed file and passes the ids to `extractFileFacts` as `nestDtoIds`.
- **Decorators are recorded on every class and method**, Nest or not, as one line of text. A parameter's decorators are its `source`, from any package (`@CurrentAccount()` included).
- **Decorator text never carries a function.** Decorators, parameter `source` and flagged module entries keep their argument text, but `formatWithoutFunctions` replaces every arrow function and function expression with `(…) => …`, an object literal's method with `name(…) { … }`, and a class expression with `class { … }`. So `@Transform(({ value }) => value.trim())` becomes `@Transform((…) => …)`, keeping I-2. The factsHash still reads the real tokens, so a change inside such a function still makes a note stale.
- **`forwardRef(() => OtherModule)` stays flagged text** (`forwardRef((…) => …)`); reading through it to the module's id is [codemap/extract/T-007](./T-007-nest-forward-ref.md).
- **Routes:** a path part that is not a string literal, a template literal without substitutions or a constant of a string literal type sets `pathUnresolved`, and is left out of the path.
- **Modules:** only an object literal argument is read; options from a variable give `module: {}`. An entry that is not a class on the map (a provider object, `forwardRef()`, `forRoot()`, a package class) is kept as `{ text, unresolved: true }`.
- **Dependencies** come from constructor parameters of a Nest module, controller or provider. `from` is set only when the type is a class on the map; an `@Inject()` token or an interface type has none.
- **Decorator calls are still call edges** (`BookmarksController.create → src/common/nest.ts#Post` in the fixture). With real Nest the decorators come from a package, so those edges are dropped, as before.
- **The hashes of Nest nodes changed on purpose:** their kind and decorators are in their facts, so their `factsHash` moved. Every other node keeps the hash extract/T-003 wrote.
- `isMappedDeclaration` moved out of `extract-call-edges` into its own folder, since `resolveClassId` uses it too.
- The fixture imports `@nestjs/common`, which is not installed, so `packages/codemap/turbo.json` lists it under `boundaries.implicitDependencies` for `turbo boundaries`.
- The Nest code adds about 0.3 kB to the lazily loaded `update` chunk, which size-limit counts in `runCli` and the root. Their budgets rose by 1 kB each, to 29.5 kB and 30 kB.
- Generated blocks were not refreshed: `pnpm codemap` does not exist until codemap/T-001.
