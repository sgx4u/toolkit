---
id: codemap/extract/T-006
title: React and Next.js facts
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
<h1 align="center">⚛️ React and Next.js Facts ⚛️</h1>

<h3 align="center">React components, hooks and Next.js pages show their props, their route and whether they run in the browser.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/T--006-0d9488?style=for-the-badge&labelColor=353535" alt="T-006" />
    <img src="https://img.shields.io/badge/CODEMAP_EXTRACT-db2777?style=for-the-badge&labelColor=353535" alt="Module codemap/extract" />
    <img src="https://img.shields.io/badge/STATUS_-_TODO-6b7280?style=for-the-badge&labelColor=353535" alt="Status: todo" />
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

- [ ] The fixture component lists each prop with name, type, `optional` and a constraint where the component is generic.
- [ ] A component wrapped in `memo` and one wrapped in `forwardRef` are both found; a lower-case function that returns JSX is not a component.
- [ ] The fixture page and layout report their route, and a route handler reports `GET` and `POST` when it exports both.
- [ ] A `(marketing)` route-group folder does not appear in the route.
- [ ] A `.ts` file with PascalCase exports and no JSX produces no component.
- [ ] Full checks pass ([definition](../../../../../AGENTS.md#commands)).

<br />

<h2 id="docs-to-update">📝 Docs to update</h2>

- [ ] Task status set to `done` in this task's own pull request, with every proven acceptance box ticked, and the module README if its goal, rules or decisions changed
- [ ] Generated blocks refreshed with `pnpm codemap`, never edited by hand (skip until codemap/T-001 wires it)
- [ ] The module README's **Code** section
- [ ] Glossary: Route
- [ ] Graph notes for every id `pnpm codemap` lists (from codemap/T-001 on; skip before then)
- [ ] Glossary, or a decision written as `proposed`, if this task touched them

<br />

<h2 id="progress">📈 Progress</h2>

Not started yet.

<br />

<h2 id="handoff">🤝 Handoff</h2>

Nothing yet.
