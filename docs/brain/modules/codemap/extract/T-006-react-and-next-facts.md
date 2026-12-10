---
id: codemap/extract/T-006
title: React and Next.js facts
type: task
status: done
depends_on: [codemap/extract/T-004]
links:
    - brain/modules/codemap/extract/README.md
    - brain/product.md
graph: []
branch: task/codemap-extract-T-006
pr: https://github.com/sgx4u/toolkit/pull/236
created: 2026-12-10
updated: 2026-12-10
---

<div align="center">
<h1 align="center">⚛️ React and Next.js Facts ⚛️</h1>

<h3 align="center">React components, hooks and Next.js pages show their props, their route and whether they run in the browser.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/T--006-0d9488?style=for-the-badge&labelColor=353535" alt="T-006" />
    <img src="https://img.shields.io/badge/CODEMAP_EXTRACT-db2777?style=for-the-badge&labelColor=353535" alt="Module codemap/extract" />
    <img src="https://img.shields.io/badge/STATUS_-_DONE-16a34a?style=for-the-badge&labelColor=353535" alt="Status: done" />
</p>
</div>

<br />

<h2 id="goal">🎯 Goal</h2>

[codemap/extract Goal](./README.md#goal) 6. Add the kinds `react-component`, `hook`, `next-page`, `next-layout` and `next-route-handler`, with props and routes.

<br />

<h2 id="scope">📦 Scope</h2>

- **In:**
    - Components: a PascalCase function or const in a `.tsx` file that returns JSX, including ones wrapped in `memo` or `forwardRef`; props come from the first parameter's type, with `optional`, type text and a generic constraint when there is one.
    - Hooks: functions named `use` plus a capital letter.
    - Next.js App Router under `app/` or `src/app/`: `page`, `layout` and `route` files, the default export gets `#default`, and the route is derived from the folder path (`src/app/bookmarks/[id]/page.tsx` becomes `/bookmarks/[id]`; route groups in parentheses disappear). A route handler lists the HTTP methods it exports.
    - `client: true` when the file begins with the `'use client'` directive, and a `server` flag for `'use server'`.
- **Out:** The Pages Router (`pages/`), `.vue` and `.svelte` files.

<br />

<h2 id="files">📁 Files</h2>

Expected files and folders. Names may change inside the source layout settled in [codemap/Q-001](../README.md#open-questions); the scope may not.

- `packages/codemap/src/extract/react/` and `packages/codemap/src/extract/next/` (`detect-component`, `read-props`, `derive-route`) with tests
- `packages/codemap/test/fixtures/shelf/` (extend with a hook and a layout if missing)

<br />

<h2 id="acceptance">☑️ Acceptance</h2>

Tick each box only when a test or check proves it.

- [x] The fixture component lists each prop with name, type, `optional` and a constraint where the component is generic.
- [x] A component wrapped in `memo` and one wrapped in `forwardRef` are both found; a lower-case function that returns JSX is not a component.
- [x] The fixture page and layout report their route, and a route handler reports `GET` and `POST` when it exports both.
- [x] A `(marketing)` route-group folder does not appear in the route.
- [x] A `.ts` file with PascalCase exports and no JSX produces no component.
- [x] Full checks pass ([definition](../../../../../AGENTS.md#commands)).

<br />

<h2 id="docs-to-update">📝 Docs to update</h2>

- [x] Task status set to `done` in this task's own pull request, with every proven acceptance box ticked, and the module README if its goal, rules or decisions changed
- [ ] Generated blocks refreshed with `pnpm codemap`, never edited by hand (skip until codemap/T-001 wires it)
- [x] The module README's **Code** section
- [x] Glossary: Route (already defined for both NestJS and Next.js; unchanged)
- [ ] Graph notes for every id `pnpm codemap` lists (from codemap/T-001 on; skip before then)
- [x] Glossary, or a decision written as `proposed`, if this task touched them (no decision touched)

<br />

<h2 id="progress">📈 Progress</h2>

- 2026-12-10 — Started on `task/codemap-extract-T-006`. No decision is linked, and every decision of the module is accepted.
- 2026-12-10 — Extended the Shelf fixture: a `tag-list.tsx` client file with `memo`, `forwardRef` and generic components and a lower-case JSX function, a hook, a root layout, a page under `(marketing)`, `POST` in the route handler, and a `"use server"` file.
- 2026-12-10 — Component, hook, page, layout and route handler kinds, props, routes and the directive flags built test-first in `src/extract/react/` and `src/extract/next/`.
- 2026-12-10 — Compared every Shelf hash with develop's: only the component, the page and the `GET` handler that gained a kind, and `route.ts` (which gained `POST`), changed; the rest are new files. The digest test now pins the new values.
- 2026-12-10 — Full checks pass; status set to `done`.

<br />

<h2 id="handoff">🤝 Handoff</h2>

- **Components are found by shape**, not by import: a PascalCase name, a `.tsx` or `.jsx` file, and JSX in the function's own return (a JSX value only built inside a nested callback does not count). `memo()` and `forwardRef()` are recognised by name, as identifiers or `React.memo`, and nested; any other wrapper leaves a `const`.
- **Props replace params** on a component, page or layout: one prop per property of the first parameter's type, type text as seen from the component (an optional prop reads `T | undefined`, like an optional parameter). A prop's `constraint` is that of the first generic parameter its type text names.
- **A wrapped component** (`memo`, `forwardRef`) has no `type`: its `props`, `returns` and `generics` come from the function inside.
- **Next.js roles** come from the file name under the package's `app/` or `src/app/`. `listSourceFiles` now gives each entry `packagePath`, and `extractFileFacts` reads routes relative to it. A page or layout is its `#default` node; a route handler is each exported function named `GET`, `HEAD`, `OPTIONS`, `POST`, `PUT`, `PATCH` or `DELETE`, with `http` like a `nest-route`. Route groups and `@slot` folders leave no segment, and a file under a `_private` folder has no role. Dynamic segments are kept as written (`[id]`, `[...slug]`).
- **Directives** are read from the prologue only, onto the `file` node; a `"use server"` inside a function is not read.
- **The hashes of the component, the page and the `GET` handler changed on purpose:** their kind, props and route are in their facts.
- The fixture imports `memo` and `forwardRef` from `react`, which only has `@types/react` installed, so `packages/codemap/turbo.json` lists `react` beside `@nestjs/common` under `boundaries.implicitDependencies`.
- The React and Next.js code adds about 1 kB to the lazily loaded `update` chunk, which size-limit counts in `runCli` and the root. Their budgets rose by 1 kB each, to 30.5 kB and 31 kB.
- Generated blocks were not refreshed: `pnpm codemap` does not exist until codemap/T-001.
