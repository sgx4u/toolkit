---
id: CM-T-017
title: "Drill-down: go inside, breadcrumb and back"
type: task
status: todo
plan: CM-P-001
depends_on: [CM-T-016]
links:
    - packages/codemap/decisions/004-static-cytoscape-viewer-with-precomputed-layout.md
graph: []
branch: null
pr: null
created: 2026-12-10
updated: 2026-12-10
---

<div align="center">
<h1 align="center">🚪 Drill-down: Go Inside, Breadcrumb and Back 🚪</h1>

<h3 align="center">Double-click a node, or press **Go inside**, to open the web inside it; the breadcrumb and the browser's Back button go up again.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/CM--T--017-0d9488?style=for-the-badge&labelColor=353535" alt="CM-T-017" />
    <img src="https://img.shields.io/badge/PLAN_CM--P--001-db2777?style=for-the-badge&labelColor=353535" alt="Plan CM-P-001" />
    <img src="https://img.shields.io/badge/STATUS_-_TODO-6b7280?style=for-the-badge&labelColor=353535" alt="Status: todo" />
</p>
</div>

<br />

<h2 id="goal">🎯 Goal</h2>

[CM-P-001 behaviour](../plans/001-codemap-package.md#behaviour) 14. Make the page navigable through the layers: project, packages, folders, files, then functions and components.

<br />

<h2 id="scope">📦 Scope</h2>

- **In:**
    - The current layer is held in the URL hash (`#dir:src/bookmarks`), so Back, Forward and links to a place all work from `file://`.
    - Double-click on a node, or **Go inside** in a selection bar that appears over the selected node, replaces the canvas with that node's layer. A node with no layer shows no button and ignores double-click.
    - A ghost node opens the layer of the thing it stands for, with the origin kept in the breadcrumb.
    - The breadcrumb at the top of the left sidebar (`Shelf › src › bookmarks › bookmarks.controller.ts`), each part a link up.
    - An unknown hash shows a clear message and a link to the project layer.
- **Out:** Details, search, filters and dialogs (CM-T-018 onwards).

<br />

<h2 id="files">📂 Files</h2>

Expected files and folders. Names may change inside the source layout settled in [Q-001](../../../brain/open-questions.md#answered); the scope may not.

- `packages/codemap/src/viewer/` (`navigation`, `parse-hash`, `breadcrumb`, `selection-bar`) with tests (a pure navigation module, tested without a DOM)

<br />

<h2 id="acceptance">☑️ Acceptance</h2>

Tick each box only when a test or check proves it.

- [ ] Starting at `project:root`, the navigation module reaches a function's layer in the fixture through four **Go inside** steps, and the breadcrumb lists every step.
- [ ] Back returns to the previous layer and Forward returns again; a pasted hash opens that layer directly.
- [ ] A leaf node has no **Go inside**, and an unknown hash shows the message rather than a blank page.
- [ ] The navigation module has no DOM or Cytoscape dependency and is covered by tests at the package thresholds.
- [ ] The page still builds with no network references (the CM-T-016 scan passes).
- [ ] Full checks pass ([definition](../../../../AGENTS.md#commands)).

<br />

<h2 id="docs-to-update">📝 Docs to update</h2>

- [ ] Status set to `done` in this task's own pull request, with every proven acceptance box ticked
- [ ] Board row and brain state
- [ ] Package README: moving around the map
- [ ] Graph notes for every id `pnpm codemap:update` lists (from CM-T-027 on; skip before then)
- [ ] Glossary, plans or decisions, if this task touched them

<br />

<h2 id="progress">📈 Progress</h2>

Not started yet.
