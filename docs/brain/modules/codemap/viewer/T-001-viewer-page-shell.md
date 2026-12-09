---
id: codemap/viewer/T-001
title: "The page shell: one file that opens from disk"
type: task
status: todo
depends_on: [codemap/graph/T-003]
links:
    - brain/modules/codemap/viewer/README.md
graph: []
branch: null
pr: null
created: 2026-12-10
updated: 2026-12-10
---

<div align="center">
<h1 align="center">🖼️ The Page shell: One File That Opens From Disk 🖼️</h1>

<h3 align="center">`index.html` opens straight from the file system, draws the project's first web on a dark canvas, and never touches the network.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/T--001-0d9488?style=for-the-badge&labelColor=353535" alt="T-001" />
    <img src="https://img.shields.io/badge/CODEMAP_VIEWER-db2777?style=for-the-badge&labelColor=353535" alt="Module codemap/viewer" />
    <img src="https://img.shields.io/badge/STATUS_-_TODO-6b7280?style=for-the-badge&labelColor=353535" alt="Status: todo" />
</p>
</div>

<br />

<h2 id="goal">🎯 Goal</h2>

[codemap/viewer Goal](./README.md#goal) 1. Create the viewer's build pipeline and the page's frame. `build` now also writes `view/index.html`: a single file with the styles, the bundled viewer script and the graph data inside it.

<br />

<h2 id="scope">📦 Scope</h2>

- **In:**
    - A second tsdown build for the browser: `src/viewer/` bundles Cytoscape and the fcose-free viewer code into one script at `dist/viewer/viewer.js` (format `iife`, platform `browser`, the libraries bundled in). The package's `files` ship it.
    - `renderViewerHtml`: inserts the styles, the script and `graph.json` (as `application/json`, with `</` escaped) into one HTML document, and a licence comment for Cytoscape.
    - The frame: a top bar, a left sidebar area, the canvas in the middle and a right sidebar area, dark theme, a fixed colour palette for groups, nodes drawn with the stored positions (`preset` layout), arrows on edges, pan and zoom, and a hatched border for `attention` nodes.
    - `THIRD-PARTY-LICENSES.md` in the package, shipped in `files`.
- **Out:** Clicking, drill-down, panels and search (codemap/viewer/T-002 onwards).

<br />

<h2 id="files">📁 Files</h2>

Expected files and folders. Names may change inside the source layout settled in [codemap/Q-001](../README.md#open-questions); the scope may not.

- `packages/codemap/src/viewer/` (`viewer-main`, `style`, `palette`, `render-layer`), `render-viewer-html`, with tests
- `packages/codemap/tsdown.config.ts`, `packages/codemap/package.json`, `packages/codemap/THIRD-PARTY-LICENSES.md`

<br />

<h2 id="acceptance">☑️ Acceptance</h2>

Tick each box only when a test or check proves it.

- [ ] `build` writes `index.html` for the fixture, and the file contains no `http://` or `https://` in any `src`, `href`, `import` or `fetch`, and no `<link>` or external `<script>` (a test scans it).
- [ ] The viewer script exposes `renderLayer(container, layer)`; a test runs it with Cytoscape in headless mode and checks the node and edge counts of the root layer.
- [ ] Nodes use the stored positions and the viewer never calls a layout; a test fails if `fcose` is bundled into the browser script.
- [ ] The HTML for the fixture is under 1 MB and builds identically twice.
- [ ] `check:package` (publint, attw) still passes with the extra `dist/viewer` output, and the pack list includes the licence file.
- [ ] Full checks pass ([definition](../../../../../AGENTS.md#commands)).

<br />

<h2 id="docs-to-update">📝 Docs to update</h2>

- [ ] Task status set to `done` in this task's own pull request, with every proven acceptance box ticked, and the module README if its goal, rules or decisions changed
- [ ] Generated blocks refreshed with `pnpm codemap`, never edited by hand (skip until codemap/T-001 wires it)
- [ ] Package README: opening the view
- [ ] The module README's **Code** section
- [ ] Graph notes for every id `pnpm codemap` lists (from codemap/T-001 on; skip before then)
- [ ] Glossary, or a decision written as `proposed`, if this task touched them

<br />

<h2 id="progress">📈 Progress</h2>

Not started yet.

<br />

<h2 id="handoff">🤝 Handoff</h2>

Nothing yet.
