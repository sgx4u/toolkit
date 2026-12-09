---
id: CM-D-004
title: The viewer is a static Cytoscape.js page with precomputed layout and no network
type: decision
status: proposed
decided: null
supersedes: []
superseded_by: null
links:
    - packages/codemap/decisions/001-build-our-own-typescript-codemap.md
    - packages/codemap/plans/001-codemap-package.md
    - packages/codemap/tasks/014-layout-positions.md
    - packages/codemap/tasks/016-viewer-page-shell.md
---

<div align="center">
<h1 align="center">🖼️ A Static Cytoscape Viewer With Precomputed Layout 🖼️</h1>

<h3 align="center">The map is one HTML file that opens from disk, draws one small web at a time, and never asks the network for anything.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/CM--D--004-0d9488?style=for-the-badge&labelColor=353535" alt="CM-D-004" />
    <img src="https://img.shields.io/badge/VIEWER-db2777?style=for-the-badge&labelColor=353535" alt="Viewer" />
    <img src="https://img.shields.io/badge/STATUS_-_PROPOSED-6b7280?style=for-the-badge&labelColor=353535" alt="Status: proposed" />
</p>
</div>

<br />

<h2 id="context">🧭 Context</h2>

The page must work from `file://` and from GitHub Pages, with no server and no CDN. Each layer is a small web, but force layouts get slow quickly. R&D measured Cytoscape's fcose layout at default quality in headless Node: 0.14 s for 100 nodes, 1.0 s for 300, 8.6 s for 1,000 and 64 s for 3,000 (random graphs, one run; order of magnitude only). A layout that runs in the browser would also move nodes between visits.

<br />

<h2 id="decision">✅ Decision</h2>

Use Cytoscape.js 3 with the fcose layout. Every layer is its own web of at most `layout.maxNodesPerLayer` nodes (300 by default); larger layers fold their smallest members into a `+N more` node. The build step computes the layout in Node and stores `x` and `y` for every node in `graph.json`, and the page draws those positions. `index.html` is a single file with the viewer script (Cytoscape bundled in), the styles and the data inside it, and it makes no network request. Cytoscape and its extensions are MIT licensed and their notices ship with the package.

<br />

<h2 id="options">🔀 Options considered</h2>

- **Cytoscape.js with fcose** — chosen. Compound nodes exist if we want folder hulls later, selectors and styles make colours and filters cheap, and it is MIT licensed.
- **force-graph (d3-force)** — the runner-up. Smaller and quick to start, but every panel and style would be hand-built.
- **Sigma.js with graphology** — only if a single layer ever passes about 5,000 nodes. WebGL, but no compound nodes.
- **vis-network** — what Graphify uses. It gives that exact look, but its clustering is not true nesting and Graphify itself switches renderers on large graphs.
- **elkjs** — rejected. EPL-2.0 or GPL licence.
- **Laying out in the browser at open time** — rejected. Slow on big layers, and the picture changes between visits.

<br />

<h2 id="consequences">🌊 Consequences</h2>

- Stored positions mean `graph.json` changes when a layout changes; `inputsHash` (not positions) decides whether the committed view is current, so another machine's floating-point result cannot fail CI.
- Cytoscape runs in Node at build time and in the browser at view time, so it is a runtime dependency of the package and is bundled into the page.
- Testing the page needs a real browser for the last mile; [CM-T-026](../tasks/026-viewer-browser-test.md) adds that outside the required checks.
