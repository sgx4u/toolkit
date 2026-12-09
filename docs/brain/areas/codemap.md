---
id: area:codemap
type: area
code: [packages/codemap/]
plans: [P-001]
decisions: [D-001, D-002, D-003, D-004, D-006]
tasks:
    - T-001
    - T-002
    - T-003
    - T-004
    - T-005
    - T-006
    - T-007
    - T-008
    - T-009
    - T-010
    - T-011
    - T-012
    - T-013
    - T-014
    - T-015
    - T-016
    - T-017
    - T-018
    - T-019
    - T-020
    - T-025
    - T-026
    - T-027
    - T-028
    - T-029
graph: []
updated: 2026-12-10
---

<div align="center">
<h1 align="center">🕸️ Codemap 🕸️</h1>

<h3 align="center">The code graph tool: facts, notes, check, build and the viewer.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/AREA-2563eb?style=for-the-badge&labelColor=353535" alt="Area" />
    <img src="https://img.shields.io/badge/TOOLING-db2777?style=for-the-badge&labelColor=353535" alt="tooling" />
</p>
</div>

<br />

> [!NOTE]
> **Planned code.** `packages/codemap/` does not exist yet. The paths below are the plan; each task replaces a line with the real path when it lands.

<br />

<h2 id="purpose">🎯 Purpose</h2>

Read a TypeScript repository into facts, give agents a note to write per node, fail CI on stale notes, and draw the result as a drill-down graph in one HTML file. Behaviours 1 to 17 and 21 to 25 of [P-001](../../plans/001-codemap-package.md#behaviour).

<br />

<h2 id="code">🧩 Code</h2>

```text
packages/codemap/src/cli/        run-cli, command registry, one file per command         T-001, T-005, T-010, T-012, T-015, T-025
packages/codemap/src/config/     loadConfig, Zod schema, schema/config.json              T-002
packages/codemap/src/extract/    project, declarations, hashes, edges, nest/, react/, next/   T-003 to T-008
packages/codemap/src/facts/      read and write facts files                              T-005
packages/codemap/src/notes/      notes files, stubs, classify, stamp reviewed            T-009, T-012
packages/codemap/src/check/      drift, missing, stale, orphan, prose, view              T-010, T-011, T-015
packages/codemap/src/graph/      layers, ghost nodes, layout, graph.json                 T-013 to T-015
packages/codemap/src/viewer/     browser code and page template                          T-016 to T-020
packages/codemap/src/init/       init                                                    T-025
packages/codemap/test/fixtures/  shelf, shelf-notes, config, workspace                   T-002, T-003, T-009, T-025
```

<br />

<h2 id="behaviour">📏 Behaviour</h2>

- Facts and the view are generated; only `update` and `build` write them (I-3).
- Notes carry meaning only; the tool never writes prose (I-10).
- Dependencies: `ts-morph` (pinned), `yaml`, `zod`, `cytoscape` and `cytoscape-fcose`. A new dependency goes in the `catalog:` and needs a reason in the pull request.

<br />

<h2 id="invariants">🛡️ Invariants</h2>

I-1 · I-2 · I-3 · I-4 · I-5 · I-6 · I-7 · I-8 · I-9 · I-10 → [invariants](../invariants.md)
