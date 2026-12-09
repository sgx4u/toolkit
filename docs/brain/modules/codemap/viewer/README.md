---
id: codemap/viewer
type: module
code: [packages/codemap/src/viewer/]
graph: [dir:packages/codemap/src/viewer]
updated: 2026-12-10
---

<div align="center">
<h1 align="center">🔭 Viewer 🔭</h1>

<h3 align="center">One HTML file that opens from disk and lets you drill from the project down to a function.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/SUB--MODULE-16a34a?style=for-the-badge&labelColor=353535" alt="Sub-module" />
</p>
</div>

<br />

<h2 id="goal">🎯 Goal</h2>

A dark canvas with one small web per level, details on the right, search and filters on the left, and no network request.

1. **The page.** `build` also writes one `index.html` that opens from disk, draws the first layer on a dark canvas, and makes no network request.
2. **Drill-down.** A level opens by double-click or a **Go inside** button; the breadcrumb and the browser's Back button go up; the address holds the current level.
3. **Details.** A selected node shows summary, inputs and outputs, props and parameters with types, return type, business rules as one-line sentences and who uses it, in the right sidebar. No raw code is ever shown.
4. **Left sidebar.** Breadcrumb, search over every node, a colour legend with filters, and a switch that shows only nodes that need attention.
5. **Dialogs.** All callers, the full props table and the reason a note is stale open in keyboard-friendly dialogs.
6. **Browser.** The page works in a real browser from `file://`, which an end-to-end test proves.

**Out of scope:** editing notes from the page (the viewer is read-only), and a GitHub Pages site.
**Done when:** the Owner opens `docs/graph/view/index.html` from disk and can go from the project to a function, then read its summary, inputs, outputs and rules.

<br />

<h2 id="code">🧩 Code</h2>

```text
packages/codemap/src/viewer/  browser code (bundled) and the page template   viewer/T-001 to viewer/T-006
```

<br />

<h2 id="rules">📏 Rules</h2>

- The page makes no network request and loads nothing from outside its own file (I-6).
- No raw code is ever shown (I-2).
- Playwright is only for the optional browser test; `pnpm test` and the required CI jobs never download a browser ([Q-001](#open-questions)).
- Invariants that apply here: I-2, I-6 → [product](../../../product.md#invariants).

<br />

<h2 id="decisions">⚖️ Decisions</h2>

Decisions only this module is affected by. A repo-wide decision goes in [`product.md`](../../../product.md#decisions). Agents write `proposed`; only the Owner accepts.

<h3 id="d-001">🖼️ D-001 · The viewer is a static Cytoscape.js page with precomputed layout and no network</h3>

<img src="https://img.shields.io/badge/STATUS_-_PROPOSED-6b7280?style=for-the-badge&labelColor=353535" alt="Status: proposed" /> proposed 2026-12-10, waiting for the Owner

**Context.** The page must work from `file://` and from GitHub Pages, with no server and no CDN. Each layer is a small web, but force layouts get slow quickly. R&D measured Cytoscape's fcose layout at default quality in headless Node: 0.14 s for 100 nodes, 1.0 s for 300, 8.6 s for 1,000 and 64 s for 3,000 (random graphs, one run; order of magnitude only). A layout that runs in the browser would also move nodes between visits.

**Decision.** Use Cytoscape.js 3 with the fcose layout. Every layer is its own web of at most `layout.maxNodesPerLayer` nodes (300 by default); larger layers fold their smallest members into a `+N more` node. The build step computes the layout in Node and stores `x` and `y` for every node in `graph.json`, and the page draws those positions. `index.html` is a single file with the viewer script (Cytoscape bundled in), the styles and the data inside it, and it makes no network request. Cytoscape and its extensions are MIT licensed and their notices ship with the package.

**Options.**

- **Cytoscape.js with fcose** — chosen. Compound nodes exist if we want folder hulls later, selectors and styles make colours and filters cheap, and it is MIT licensed.
- **force-graph (d3-force)** — the runner-up. Smaller and quick to start, but every panel and style would be hand-built.
- **Sigma.js with graphology** — only if a single layer ever passes about 5,000 nodes. WebGL, but no compound nodes.
- **vis-network** — what Graphify uses. It gives that exact look, but its clustering is not true nesting and Graphify itself switches renderers on large graphs.
- **elkjs** — rejected. EPL-2.0 or GPL licence.
- **Laying out in the browser at open time** — rejected. Slow on big layers, and the picture changes between visits.

**Consequences.**

- Stored positions mean `graph.json` changes when a layout changes; `inputsHash` (not positions) decides whether the committed view is current, so another machine's floating-point result cannot fail CI.
- Cytoscape runs in Node at build time and in the browser at view time, so it is a runtime dependency of the package and is bundled into the page.
- Testing the page needs a real browser for the last mile; [codemap/viewer/T-006](T-006-viewer-browser-test.md) adds that outside the required checks.

<br />

<h2 id="open-questions">❓ Open questions</h2>

- ✅ **Q-001 — May the viewer's browser test use Playwright?** Answered by the Owner on 2026-12-10: yes; use Playwright for the viewer test, in the optional script and optional CI job only. The Owner agreed to the default on toolkit PR #216. Raised during planning on 2026-12-10. It adds a dev dependency and a Chromium download, but only in an optional script and an optional CI job. Affects [viewer/T-006](./T-006-viewer-browser-test.md).

<br />

<h2 id="tasks">✅ Tasks</h2>

<!-- BEGIN GENERATED tasks: do not edit by hand, run `pnpm codemap` -->

> 🤖 Generated from the task files by `pnpm codemap`. Do not edit by hand.

| ID                                                     | Task                                               | Depends on                              | Status  |
| ------------------------------------------------------ | -------------------------------------------------- | --------------------------------------- | ------- |
| [codemap/viewer/T-001](./T-001-viewer-page-shell.md)   | The page shell: one file that opens from disk      | codemap/graph/T-003                     | ⬜ todo |
| [codemap/viewer/T-002](./T-002-drill-down.md)          | Drill-down: go inside, breadcrumb and back         | codemap/viewer/T-001                    | ⬜ todo |
| [codemap/viewer/T-003](./T-003-node-details.md)        | Node cards and the right sidebar                   | codemap/viewer/T-002                    | ⬜ todo |
| [codemap/viewer/T-004](./T-004-left-sidebar.md)        | Left sidebar: search, legend and "needs attention" | codemap/viewer/T-003                    | ⬜ todo |
| [codemap/viewer/T-005](./T-005-dialogs.md)             | Dialogs: callers, props and why a note is stale    | codemap/viewer/T-004                    | ⬜ todo |
| [codemap/viewer/T-006](./T-006-viewer-browser-test.md) | A real browser opens the view                      | codemap/viewer/T-005, codemap/cli/T-003 | ⬜ todo |

<!-- END GENERATED tasks -->

<br />

<h2 id="zoom">🔭 Zoom</h2>

- Up: [codemap](../README.md) · [brain](../../../README.md) · [product](../../../product.md)
- Manual: [`project/codemap/`](../../../../project/codemap/README.md), which stays empty until [codemap/T-003](../T-003-publish-readiness.md) writes its first chapters
- Graph: the `dir:` node of this module's folder, once [codemap/T-001](../T-001-dogfood-wiring.md) creates `docs/graph/`
