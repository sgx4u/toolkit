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
> **How to use this file:** the two blocks between the markers are generated from frontmatter (`plan`, `tasks`, `depends_on`, `links`, `graph`, `supersedes`) by `pnpm docs:check --write` once T-024 lands, which also fails when they are out of date. Until then the agent that adds an edge edits its line by hand, in this exact format.

<br />

<h2 id="edges">🔗 Edges</h2>

Format: `node  rel→ targets`. Relations: `plan` `task` `dep` (depends on) `dec` (decision) `area` `graph` `sup` (supersedes).

<!-- docs-map:edges:start -->

```text
P-001  task→ T-001 T-002 T-003 T-004 T-005 T-006 T-007 T-008 T-009 T-010 T-011 T-012 T-013 T-014 T-015 T-016 T-017 T-018 T-019 T-020 T-021 T-022 T-023 T-024 T-025 T-026 T-027 T-028 T-029 · dec→ D-001 D-002 D-003 D-004 D-005 D-006 · area→ codemap docs-check

D-001  plan→ P-001 · task→ T-001 · area→ codemap
D-002  plan→ P-001 · task→ T-004 T-005 · area→ codemap
D-003  plan→ P-001 · task→ T-009 T-010 T-012 · area→ codemap
D-004  plan→ P-001 · task→ T-014 T-016 · area→ codemap
D-005  plan→ P-001 · task→ T-021 · area→ docs-check
D-006  plan→ P-001 · task→ T-002 T-013 · area→ codemap

T-001  plan→ P-001 · dec→ D-001 D-005 · area→ codemap
T-002  plan→ P-001 · dep→ T-001 · dec→ D-006 · area→ codemap
T-003  plan→ P-001 · dep→ T-002 · area→ codemap
T-004  plan→ P-001 · dep→ T-003 · dec→ D-002 · area→ codemap
T-005  plan→ P-001 · dep→ T-004 · dec→ D-002 D-003 · area→ codemap
T-006  plan→ P-001 · dep→ T-005 · dec→ D-002 · area→ codemap
T-007  plan→ P-001 · dep→ T-006 · dec→ D-002 D-006 · area→ codemap
T-008  plan→ P-001 · dep→ T-006 · dec→ D-002 D-006 · area→ codemap
T-009  plan→ P-001 · dep→ T-005 · dec→ D-003 D-006 · area→ codemap
T-010  plan→ P-001 · dep→ T-009 · dec→ D-003 · area→ codemap
T-011  plan→ P-001 · dep→ T-010 · dec→ D-003 · area→ codemap
T-012  plan→ P-001 · dep→ T-010 · dec→ D-003 · area→ codemap
T-013  plan→ P-001 · dep→ T-012 T-007 T-008 · dec→ D-004 D-006 · area→ codemap
T-014  plan→ P-001 · dep→ T-013 · dec→ D-004 · area→ codemap
T-015  plan→ P-001 · dep→ T-014 · dec→ D-004 · area→ codemap
T-016  plan→ P-001 · dep→ T-015 · dec→ D-004 · area→ codemap
T-017  plan→ P-001 · dep→ T-016 · dec→ D-004 · area→ codemap
T-018  plan→ P-001 · dep→ T-017 · dec→ D-004 · area→ codemap
T-019  plan→ P-001 · dep→ T-018 · dec→ D-004 · area→ codemap
T-020  plan→ P-001 · dep→ T-019 · dec→ D-004 · area→ codemap
T-021  plan→ P-001 · dep→ T-002 · dec→ D-005 · area→ docs-check
T-022  plan→ P-001 · dep→ T-021 T-009 · dec→ D-005 · area→ docs-check
T-023  plan→ P-001 · dep→ T-022 · dec→ D-005 · area→ docs-check
T-024  plan→ P-001 · dep→ T-023 · dec→ D-005 · area→ docs-check
T-025  plan→ P-001 · dep→ T-012 T-024 · dec→ D-006 · area→ codemap
T-026  plan→ P-001 · dep→ T-020 T-025 · dec→ D-004 · area→ codemap
T-027  plan→ P-001 · dep→ T-020 T-024 T-025 · dec→ D-006 · area→ codemap
T-028  plan→ P-001 · dep→ T-027 · area→ codemap
T-029  plan→ P-001 · dep→ T-028 · dec→ D-001 · area→ codemap
```

<!-- docs-map:edges:end -->

<br />

<h2 id="backlinks">↩️ Backlinks</h2>

<!-- docs-map:backlinks:start -->

```text
T-001  ← dep of T-002
T-002  ← dep of T-003 T-021
T-003  ← dep of T-004
T-004  ← dep of T-005
T-005  ← dep of T-006 T-009
T-006  ← dep of T-007 T-008
T-007  ← dep of T-013
T-008  ← dep of T-013
T-009  ← dep of T-010 T-022
T-010  ← dep of T-011 T-012
T-012  ← dep of T-013 T-025
T-013  ← dep of T-014
T-014  ← dep of T-015
T-015  ← dep of T-016
T-016  ← dep of T-017
T-017  ← dep of T-018
T-018  ← dep of T-019
T-019  ← dep of T-020
T-020  ← dep of T-026 T-027
T-021  ← dep of T-022
T-022  ← dep of T-023
T-023  ← dep of T-024
T-024  ← dep of T-025 T-027
T-025  ← dep of T-026 T-027
T-027  ← dep of T-028
T-028  ← dep of T-029
D-001  ← invariants I-1
D-002  ← invariants I-4 I-7
D-003  ← invariants I-2 I-3 I-5 I-9 I-10
D-004  ← invariants I-6
D-005  ← invariants I-9
D-006  ← invariants I-8
```

<!-- docs-map:backlinks:end -->
