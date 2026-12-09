---
id: map
type: brain-note
updated: 2026-12-10
---

<div align="center">
<h1 align="center">🕸️ Map 🕸️</h1>

<h3 align="center">Every edge between docs and code entry points, one node per line, for one-hop navigation.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/EDGES-0891b2?style=for-the-badge&labelColor=353535" alt="Edges" />
    <img src="https://img.shields.io/badge/BACKLINKS-db2777?style=for-the-badge&labelColor=353535" alt="Backlinks" />
</p>
</div>

<br />

> [!NOTE]
> **How to use this file:** the two blocks between the markers are generated from frontmatter (`plan`, `tasks`, `depends_on`, `links`, `graph`, `supersedes`) by the advanced `pnpm exec codemap docs-check --write` once CM-T-024 lands, which also fails when they are out of date. Until then the agent that adds an edge edits its line by hand, in this exact format.

<br />

<h2 id="edges">🔗 Edges</h2>

Format: `node  rel→ targets`. Relations: `plan` `task` `dep` (depends on) `dec` (decision) `area` `graph` `sup` (supersedes).

<!-- docs-map:edges:start -->

```text
CM-P-001  task→ CM-T-001 CM-T-002 CM-T-003 CM-T-004 CM-T-005 CM-T-006 CM-T-007 CM-T-008 CM-T-009 CM-T-010 CM-T-011 CM-T-012 CM-T-013 CM-T-014 CM-T-015 CM-T-016 CM-T-017 CM-T-018 CM-T-019 CM-T-020 CM-T-021 CM-T-022 CM-T-023 CM-T-024 CM-T-025 CM-T-026 CM-T-027 CM-T-028 CM-T-029 · dec→ CM-D-001 CM-D-002 CM-D-003 CM-D-004 CM-D-005 CM-D-006 D-006 · area→ codemap

CM-D-001  plan→ CM-P-001 · task→ CM-T-001 · area→ codemap
CM-D-002  plan→ CM-P-001 · task→ CM-T-004 CM-T-005 · area→ codemap
CM-D-003  plan→ CM-P-001 · task→ CM-T-009 CM-T-010 CM-T-012 · area→ codemap
CM-D-004  plan→ CM-P-001 · task→ CM-T-014 CM-T-016 · area→ codemap
CM-D-005  plan→ CM-P-001 · task→ CM-T-021 · area→ codemap
CM-D-006  plan→ CM-P-001 · task→ CM-T-005 CM-T-010 CM-T-012 CM-T-015 CM-T-021 CM-T-025 CM-T-027 · area→ codemap
D-006  plan→ CM-P-001 · task→ CM-T-002 CM-T-013 · area→ codemap

CM-T-001  plan→ CM-P-001 · dec→ CM-D-001 CM-D-005 · area→ codemap
CM-T-002  plan→ CM-P-001 · dep→ CM-T-001 · dec→ D-006 · area→ codemap
CM-T-003  plan→ CM-P-001 · dep→ CM-T-002 · area→ codemap
CM-T-004  plan→ CM-P-001 · dep→ CM-T-003 · dec→ CM-D-002 · area→ codemap
CM-T-005  plan→ CM-P-001 · dep→ CM-T-004 · dec→ CM-D-002 CM-D-003 CM-D-006 · area→ codemap
CM-T-006  plan→ CM-P-001 · dep→ CM-T-005 · dec→ CM-D-002 · area→ codemap
CM-T-007  plan→ CM-P-001 · dep→ CM-T-006 · dec→ CM-D-002 D-006 · area→ codemap
CM-T-008  plan→ CM-P-001 · dep→ CM-T-006 · dec→ CM-D-002 D-006 · area→ codemap
CM-T-009  plan→ CM-P-001 · dep→ CM-T-005 · dec→ CM-D-003 D-006 · area→ codemap
CM-T-010  plan→ CM-P-001 · dep→ CM-T-009 · dec→ CM-D-003 CM-D-006 · area→ codemap
CM-T-011  plan→ CM-P-001 · dep→ CM-T-010 · dec→ CM-D-003 · area→ codemap
CM-T-012  plan→ CM-P-001 · dep→ CM-T-010 · dec→ CM-D-003 CM-D-006 · area→ codemap
CM-T-013  plan→ CM-P-001 · dep→ CM-T-012 CM-T-007 CM-T-008 · dec→ CM-D-004 D-006 · area→ codemap
CM-T-014  plan→ CM-P-001 · dep→ CM-T-013 · dec→ CM-D-004 · area→ codemap
CM-T-015  plan→ CM-P-001 · dep→ CM-T-014 · dec→ CM-D-004 CM-D-006 · area→ codemap
CM-T-016  plan→ CM-P-001 · dep→ CM-T-015 · dec→ CM-D-004 · area→ codemap
CM-T-017  plan→ CM-P-001 · dep→ CM-T-016 · dec→ CM-D-004 · area→ codemap
CM-T-018  plan→ CM-P-001 · dep→ CM-T-017 · dec→ CM-D-004 · area→ codemap
CM-T-019  plan→ CM-P-001 · dep→ CM-T-018 · dec→ CM-D-004 · area→ codemap
CM-T-020  plan→ CM-P-001 · dep→ CM-T-019 · dec→ CM-D-004 · area→ codemap
CM-T-021  plan→ CM-P-001 · dep→ CM-T-002 · dec→ CM-D-005 CM-D-006 · area→ codemap
CM-T-022  plan→ CM-P-001 · dep→ CM-T-021 CM-T-009 · dec→ CM-D-005 · area→ codemap
CM-T-023  plan→ CM-P-001 · dep→ CM-T-022 · dec→ CM-D-005 · area→ codemap
CM-T-024  plan→ CM-P-001 · dep→ CM-T-023 · dec→ CM-D-005 · area→ codemap
CM-T-025  plan→ CM-P-001 · dep→ CM-T-012 CM-T-024 · dec→ CM-D-006 D-006 · area→ codemap
CM-T-026  plan→ CM-P-001 · dep→ CM-T-020 CM-T-025 · dec→ CM-D-004 · area→ codemap
CM-T-027  plan→ CM-P-001 · dep→ CM-T-020 CM-T-024 CM-T-025 · dec→ CM-D-006 D-006 · area→ codemap
CM-T-028  plan→ CM-P-001 · dep→ CM-T-027 · area→ codemap
CM-T-029  plan→ CM-P-001 · dep→ CM-T-028 · dec→ CM-D-001 · area→ codemap
```

<!-- docs-map:edges:end -->

<br />

<h2 id="backlinks">↩️ Backlinks</h2>

<!-- docs-map:backlinks:start -->

```text
CM-T-001  ← dep of CM-T-002
CM-T-002  ← dep of CM-T-003 CM-T-021
CM-T-003  ← dep of CM-T-004
CM-T-004  ← dep of CM-T-005
CM-T-005  ← dep of CM-T-006 CM-T-009
CM-T-006  ← dep of CM-T-007 CM-T-008
CM-T-007  ← dep of CM-T-013
CM-T-008  ← dep of CM-T-013
CM-T-009  ← dep of CM-T-010 CM-T-022
CM-T-010  ← dep of CM-T-011 CM-T-012
CM-T-012  ← dep of CM-T-013 CM-T-025
CM-T-013  ← dep of CM-T-014
CM-T-014  ← dep of CM-T-015
CM-T-015  ← dep of CM-T-016
CM-T-016  ← dep of CM-T-017
CM-T-017  ← dep of CM-T-018
CM-T-018  ← dep of CM-T-019
CM-T-019  ← dep of CM-T-020
CM-T-020  ← dep of CM-T-026 CM-T-027
CM-T-021  ← dep of CM-T-022
CM-T-022  ← dep of CM-T-023
CM-T-023  ← dep of CM-T-024
CM-T-024  ← dep of CM-T-025 CM-T-027
CM-T-025  ← dep of CM-T-026 CM-T-027
CM-T-027  ← dep of CM-T-028
CM-T-028  ← dep of CM-T-029
CM-D-001  ← invariants I-1
CM-D-002  ← invariants I-4 I-7
CM-D-003  ← invariants I-2 I-3 I-5 I-9 I-10
CM-D-004  ← invariants I-6
CM-D-005  ← invariants I-9
D-006  ← invariants I-8
```

<!-- docs-map:backlinks:end -->
