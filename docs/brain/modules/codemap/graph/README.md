---
id: codemap/graph
type: module
code: [packages/codemap/src/graph/]
graph: [dir:packages/codemap/src/graph]
updated: 2026-12-10
---

<div align="center">
<h1 align="center">🕷️ Graph 🕷️</h1>

<h3 align="center">Turn facts and notes into one small web per layer, with stored positions, written to `graph.json`.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/SUB--MODULE-16a34a?style=for-the-badge&labelColor=353535" alt="Sub-module" />
</p>
</div>

<br />

<h2 id="goal">🎯 Goal</h2>

The data side of the drill-down map: layers, ghost nodes, aggregated edges, needs-attention flags and positions that stay put.

1. **Graph file.** `codemap build` writes `graph.json`: one small web per layer (project, packages, folders, files, then functions and components), with ghost nodes at the layer border, aggregated edges, needs-attention flags and stored positions. `check` fails when the committed `graph.json` is older than its inputs.

**Out of scope:** drawing the page (see [viewer](../viewer/README.md)), and a layout computed in the browser.
**Done when:** `graph.json` for the fixture project matches a committed snapshot, and a second build changes no byte.

<br />

<h2 id="code">🧩 Code</h2>

```text
packages/codemap/src/graph/  layers, ghost nodes, layout positions, graph.json   graph/T-001, graph/T-002, graph/T-003
```

<br />

<h2 id="rules">📏 Rules</h2>

- `inputsHash` covers the config, the facts files and the notes files in a fixed order, and never the positions, so another machine's floating-point result cannot fail CI.
- Node ids are repository-relative paths with `/` on every operating system, so a file move is a rename (I-8).
- `facts/` and `view/` are generated; only `update` and `build` write them (I-3).
- Invariants that apply here: I-3, I-4, I-8 → [product](../../../product.md#invariants).

<br />

<h2 id="decisions">⚖️ Decisions</h2>

Decisions only this module is affected by. A repo-wide decision goes in [`product.md`](../../../product.md#decisions). Agents write `proposed`; only the Owner accepts.

None yet. The choice to store positions is part of [viewer/D-001](../viewer/README.md#d-001).

<br />

<h2 id="open-questions">❓ Open questions</h2>

None open right now.

<br />

<h2 id="tasks">✅ Tasks</h2>

<!-- BEGIN GENERATED tasks: do not edit by hand, run `pnpm codemap` -->

> 🤖 Generated from the task files by `pnpm codemap`. Do not edit by hand.

| ID                                                 | Task                                                       | Depends on                                                        | Status  |
| -------------------------------------------------- | ---------------------------------------------------------- | ----------------------------------------------------------------- | ------- |
| [codemap/graph/T-001](./T-001-graph-model.md)      | Graph model: layers, groups and ghost nodes                | codemap/notes/T-004, codemap/extract/T-005, codemap/extract/T-006 | ⬜ todo |
| [codemap/graph/T-002](./T-002-layout-positions.md) | Layout positions that stay put                             | codemap/graph/T-001                                               | ⬜ todo |
| [codemap/graph/T-003](./T-003-build-graph-json.md) | `build`: graph.json and a view that notices when it is old | codemap/graph/T-002                                               | ⬜ todo |

<!-- END GENERATED tasks -->

<br />

<h2 id="zoom">🔭 Zoom</h2>

- Up: [codemap](../README.md) · [brain](../../../README.md) · [product](../../../product.md)
- Manual: [`project/codemap/`](../../../../project/codemap/README.md), which stays empty until [codemap/T-003](../T-003-publish-readiness.md) writes its first chapters
- Graph: the `dir:` node of this module's folder, once [codemap/T-001](../T-001-dogfood-wiring.md) creates `docs/graph/`
