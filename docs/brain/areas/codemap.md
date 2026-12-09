---
id: area:codemap
type: area
code: [packages/codemap/]
plans: [CM-P-001]
decisions: [CM-D-001, CM-D-002, CM-D-003, CM-D-004, CM-D-005, CM-D-006, D-006]
tasks:
    - CM-T-001
    - CM-T-002
    - CM-T-003
    - CM-T-004
    - CM-T-005
    - CM-T-006
    - CM-T-007
    - CM-T-008
    - CM-T-009
    - CM-T-010
    - CM-T-011
    - CM-T-012
    - CM-T-013
    - CM-T-014
    - CM-T-015
    - CM-T-016
    - CM-T-017
    - CM-T-018
    - CM-T-019
    - CM-T-020
    - CM-T-021
    - CM-T-022
    - CM-T-023
    - CM-T-024
    - CM-T-025
    - CM-T-026
    - CM-T-027
    - CM-T-028
    - CM-T-029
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

Read a TypeScript repository into facts, give agents a note to write per node, fail CI on stale notes, and draw the result as a drill-down graph in one HTML file. Its second command, `docs-check`, validates the docs folder against the docs standard. Behaviours 1 to 25 of [CM-P-001](../../packages/codemap/plans/001-codemap-package.md#behaviour).

<br />

<h2 id="code">🧩 Code</h2>

```text
packages/codemap/src/cli/        run-cli, command registry, one file per command         CM-T-001, CM-T-005, CM-T-010, CM-T-012, CM-T-015, CM-T-025
packages/codemap/src/config/     loadConfig, Zod schema, schema/config.json              CM-T-002
packages/codemap/src/extract/    project, declarations, hashes, edges, nest/, react/, next/   CM-T-003 to CM-T-008
packages/codemap/src/facts/      read and write facts files                              CM-T-005
packages/codemap/src/notes/      notes files, stubs, classify, stamp reviewed            CM-T-009, CM-T-012
packages/codemap/src/check/      drift, missing, stale, orphan, prose, view              CM-T-010, CM-T-011, CM-T-015
packages/codemap/src/graph/      layers, ghost nodes, layout, graph.json                 CM-T-013 to CM-T-015
packages/codemap/src/viewer/     browser code and page template                          CM-T-016 to CM-T-020
packages/codemap/src/init/       init                                                    CM-T-025
packages/codemap/src/docs/       docs-check: frontmatter, references, board, links, map   CM-T-021 to CM-T-024
packages/codemap/test/fixtures/  shelf, shelf-notes, config, workspace, docs-ok, docs-bad  CM-T-002, CM-T-003, CM-T-009, CM-T-021 to CM-T-025
```

<br />

<h2 id="behaviour">📏 Behaviour</h2>

- Facts and the view are generated; only `update` and `build` write them (I-3).
- Notes carry meaning only; the tool never writes prose (I-10).
- Commands: two pnpm scripts only. `pnpm codemap` (local, writes) = `update && ack --all-edited && build && check && docs-check`. `pnpm codemap:ci` (CI, read-only) = `check --strict && docs-check && build --check`. Subcommands are advanced, via `pnpm exec codemap <subcommand>` (CM-D-006).
- Agent loop: run `pnpm codemap`, write or fix the listed notes, rerun until green.
- Dependencies: `ts-morph` (pinned), `yaml`, `zod`, `cytoscape` and `cytoscape-fcose`. A new dependency goes in the `catalog:` and needs a reason in the pull request.

**Docs check (`packages/codemap/src/docs/`)**

- Validates `docs/`: frontmatter, ids and statuses, references, header badges, the task board and the plan and decision indexes, the manual's reading list, relative links, and the generated brain map. Behaviours 18 to 20.
- Findings are printed as `path: message`; exit `0` clean, `1` findings, `2` bad call.
- It never loads ts-morph or Cytoscape (CM-D-005).
- `--write` regenerates only the marked blocks of `brain/map.md`; the board is checked, never rewritten.

<br />

<h2 id="invariants">🛡️ Invariants</h2>

I-1 · I-2 · I-3 · I-4 · I-5 · I-6 · I-7 · I-8 · I-9 · I-10 · I-11 → [invariants](../invariants.md)
