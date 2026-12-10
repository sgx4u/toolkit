# Shelf fixture

A miniature of the invented Shelf bookmarks API from the docs template, for the codemap extractor's tests. It is sample code, not package code: the package's lint skips it, and `pnpm typecheck` compiles it on its own with this folder's `tsconfig.json`.

- `src/common/nest.ts` declares stand-ins for the NestJS decorators, so Nest is not installed.
- `src/bookmarks/` is a Nest-style module: schema, service, controller, module and a barrel `index.ts`.
- `src/components/` holds a React component, and `src/app/` a Next.js App Router page and route handler.
- `bookmarks.service.test.ts`, `src/generated/` and `src/types/globals.d.ts` must never appear in the source list.
- `docs/graph/codemap.config.json` is the docs template's config, unchanged.
