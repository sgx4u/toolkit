---
id: area:docs-check
type: area
code: [packages/codemap/src/docs/]
plans: [P-001]
decisions: [D-005]
tasks: [T-021, T-022, T-023, T-024]
graph: []
updated: 2026-12-10
---

<div align="center">
<h1 align="center">🧾 Docs Check 🧾</h1>

<h3 align="center">The command that checks the docs folder against the docs standard.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/AREA-2563eb?style=for-the-badge&labelColor=353535" alt="Area" />
    <img src="https://img.shields.io/badge/DOCS-db2777?style=for-the-badge&labelColor=353535" alt="docs" />
</p>
</div>

<br />

> [!NOTE]
> **Planned code.** Not built yet. The rules it enforces are in [`GUIDE.md`](../../GUIDE.md); this area note says where the code will live.

<br />

<h2 id="purpose">🎯 Purpose</h2>

Validate `docs/`: frontmatter, ids and statuses, references, header badges, the task board and the plan and decision indexes, the manual's reading list, relative links, and the generated brain map. Behaviours 18 to 20 of [P-001](../../plans/001-codemap-package.md#behaviour).

<br />

<h2 id="code">🧩 Code</h2>

```text
packages/codemap/src/docs/      find-doc-files, read-frontmatter, validate, references, board, indexes, chapters, links, map   T-021 to T-024
packages/codemap/src/cli/       docs-check-command                                                                              T-021, T-024
packages/codemap/test/fixtures/ docs-ok, docs-bad                                                                               T-021 to T-024
```

<br />

<h2 id="behaviour">📏 Behaviour</h2>

- Findings are printed as `path: message`; exit `0` clean, `1` findings, `2` bad call.
- It never loads ts-morph or Cytoscape (D-005).
- `--write` regenerates only the marked blocks of `brain/map.md`; the board is checked, never rewritten.

<br />

<h2 id="invariants">🛡️ Invariants</h2>

I-9 · I-11 → [invariants](../invariants.md)
