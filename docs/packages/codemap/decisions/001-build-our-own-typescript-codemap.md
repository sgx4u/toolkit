---
id: CM-D-001
title: Build our own TypeScript codemap instead of using or forking Graphify
type: decision
status: proposed
decided: null
supersedes: []
superseded_by: null
links:
    - packages/codemap/plans/001-codemap-package.md
    - packages/codemap/tasks/001-package-skeleton.md
    - brain/areas/codemap.md
---

<div align="center">
<h1 align="center">🧱 Build Our Own TypeScript Codemap 🧱</h1>

<h3 align="center">The code graph is a new pure TypeScript package in this repository, with Graphify kept only as a picture of the look we want.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/CM--D--001-0d9488?style=for-the-badge&labelColor=353535" alt="CM-D-001" />
    <img src="https://img.shields.io/badge/GRAPH-db2777?style=for-the-badge&labelColor=353535" alt="Graph" />
    <img src="https://img.shields.io/badge/STATUS_-_PROPOSED-6b7280?style=for-the-badge&labelColor=353535" alt="Status: proposed" />
</p>
</div>

<br />

<h2 id="context">🧭 Context</h2>

The Owner wants a spider-web map of a repository that opens one level at a time (project, packages, folders, files, then functions and components). Each node should show its inputs and outputs, props and types, return type, a summary and its business rules as one-line sentences, never raw code. Agents must keep it in sync, and CI must notice when they do not.

R&D compared the field on 10 December 2026. [Graphify](https://github.com/Graphify-Labs/graphify) (v0.9.129, Python 3.11 to 3.14, tree-sitter) is a good generic tool, but its page is one flat view that loads its script from a CDN, it has no folder nodes, no parameter, return or props types and no summary field, and it rewrites `graph.json` wholesale, so agent-written prose cannot live in it. No other tool covered typed fields, agent-editable prose with staleness detection and real drill-down together. The Owner approved building our own in chat on 2026-12-10, in TypeScript and inside this repository; this record waits for formal acceptance.

<br />

<h2 id="decision">✅ Decision</h2>

Build `@sgx4u/codemap` at `packages/codemap` in this repository, in TypeScript only. Graphify stays a visual reference (dark canvas, coloured groups, search, a detail panel), not a dependency. No Python appears in the toolchain, in CI or in any output. If a better existing package turns up, a new decision supersedes this one.

<br />

<h2 id="options">🔀 Options considered</h2>

- **A pure TypeScript package in the toolkit** — chosen. One language, the same release path as every other `@sgx4u` package, and the data format is ours.
- **Fork Graphify** — rejected. It is Python, its viewer would have to be replaced anyway, a fork carries a permanent merge burden, and its name and logo are trademarks of Graphify Labs.
- **Post-process Graphify's `graph.json`** — rejected as the main route. It keeps the extraction but still puts Python in CI, and we would maintain our own viewer either way.
- **Understand-Anything** — rejected. Its summaries are written by an LLM through a plugin, it has no types on nodes, no static page and no CI gate for stale prose.

<br />

<h2 id="consequences">🌊 Consequences</h2>

- We own the extractor, the viewer and the checks. R&D's rough guess is 8 to 12 working days with agents (an estimate, not a measurement), which this plan splits into [29 tasks](../tasks/README.md).
- The toolkit gets its first package with a command line (`bin`), so [CM-T-001](../tasks/001-package-skeleton.md) settles how that fits the toolkit's conventions.
- An agent may still run Graphify on its own as a side tool; nothing in this repository depends on it.
