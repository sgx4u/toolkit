# Shelf fixture

A miniature of the invented Shelf bookmarks API from the docs template, for the codemap extractor's tests. It is sample code, not package code: the package's lint skips it, and `pnpm typecheck` compiles it on its own with this folder's `tsconfig.json`.

- `src/common/nest.ts` declares stand-ins for the NestJS decorators, so Nest is not installed.
- `src/bookmarks/` is a Nest-style module: schema, service, controller, module and a barrel `index.ts` that also re-exports a component under another name and everything from `src/search/`. `bookmark-summary.ts` imports through that barrel and from the `react` package, to cover import edges to a barrel and to `node_modules`.
- The Nest files import their decorators from `@nestjs/common`, which `tsconfig.json` maps to the stand-ins in `src/common/nest.ts`. The package's `turbo.json` lists `@nestjs/common` as an implicit dependency, so `turbo boundaries` accepts those imports without Nest being installed. `list-bookmarks-query.dto.ts` is a DTO class used by `@Query()`, the module has a provider written as an object, and `src/status/status.controller.ts` is a controller with no route prefix.
- `src/search/search.ts` covers the remaining declaration kinds: an enum, function-expression and arrow constants, a generic function with a constraint and a default, an overloaded function, a plain constant, and a generic class with a constructor, accessors, static and protected members.
- `src/components/` holds a React component, and `src/app/` a Next.js App Router page and route handler.
- `bookmarks.service.test.ts`, `src/generated/` and `src/types/globals.d.ts` must never appear in the source list.
- `docs/graph/codemap.config.json` is the docs template's config, unchanged.
