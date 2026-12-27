# Shelf fixture

A miniature of the invented Shelf bookmarks API from the docs template, for the codemap extractor's tests. It is sample code, not package code: the package's lint skips it, and `pnpm typecheck` compiles it on its own with this folder's `tsconfig.json`.

- `src/common/nest.ts` declares stand-ins for the NestJS decorators, so Nest is not installed.
- `src/bookmarks/` is a Nest-style module: schema, service, controller, module and a barrel `index.ts` that also re-exports a component under another name and everything from `src/search/`. `bookmark-summary.ts` imports through that barrel and from the `react` package, to cover import edges to a barrel and to `node_modules`.
- The Nest files import their decorators from `@nestjs/common`, which `tsconfig.json` maps to the stand-ins in `src/common/nest.ts`. The package's `turbo.json` lists `@nestjs/common` and `react` as implicit dependencies, so `turbo boundaries` accepts the fixture's imports of them without either being installed (only `@types/react` is). `list-bookmarks-query.dto.ts` is a DTO class used by `@Query()`, the module has a provider written as an object, and `src/status/status.controller.ts` is a controller with no route prefix.
- `src/search/search.ts` covers the remaining declaration kinds: an enum, function-expression and arrow constants, a generic function with a constraint and a default, an overloaded function, a plain constant, and a generic class with a constructor, accessors, static and protected members.
- `src/components/` holds React components: `bookmark-card.tsx`, and `tag-list.tsx` (a `"use client"` file) with a `memo` component, a `forwardRef` component, a generic component and a lower-case function that returns JSX. `src/hooks/` holds a hook.
- `src/app/` is a Next.js App Router: a root layout, a page, a page under the `(marketing)` route group, and a route handler that exports `GET` and `POST`. `src/bookmarks/bookmark-actions.ts` begins with `"use server"`.
- `bookmarks.service.test.ts`, `src/generated/` and `src/types/globals.d.ts` must never appear in the source list.
- `tsconfig.search.json` extends `tsconfig.json` with only `src/search/` and no DOM library, so a test that needs one file loads a small program instead of the whole fixture.
- `docs/graph/codemap.config.json` is the docs template's config, unchanged.
